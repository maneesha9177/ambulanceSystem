from __future__ import annotations

import json
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from threading import RLock
from typing import Any
from uuid import uuid4

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "smartcare.db"


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class SmartCareDatabase:
    """Thread-safe SQLite persistence for patients, messages, reports, notifications, and hospital workflow."""

    def __init__(self, db_path: str | Path | None = None) -> None:
        self._lock = RLock()
        resolved = self._resolve_db_path(db_path)
        self.db_path = resolved
        if resolved != ":memory:":
            Path(resolved).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(resolved, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_schema()

    @staticmethod
    def _resolve_db_path(explicit: str | Path | None) -> str:
        if explicit is not None:
            return str(explicit)
        env_path = os.getenv("SMARTCARE_DB_PATH")
        if env_path:
            return env_path
        if "PYTEST_CURRENT_TEST" in os.environ:
            return ":memory:"
        return str(DEFAULT_DB_PATH)

    def _init_schema(self) -> None:
        with self._lock:
            self._conn.executescript(
                """
                PRAGMA journal_mode=WAL;

                CREATE TABLE IF NOT EXISTS patient_profiles (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    age INTEGER NOT NULL,
                    gender TEXT NOT NULL,
                    chief_complaint TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS coordination_messages (
                    id TEXT PRIMARY KEY,
                    run_id TEXT NOT NULL,
                    kind TEXT NOT NULL,
                    sender_role TEXT NOT NULL,
                    recipient_role TEXT NOT NULL,
                    clinical_observations TEXT,
                    condition_assessment TEXT,
                    simulated_advice TEXT,
                    immediate_care_instructions TEXT,
                    consultation_notes TEXT,
                    content TEXT,
                    status TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    acknowledged_at TEXT,
                    acknowledged_by TEXT
                );
                CREATE INDEX IF NOT EXISTS idx_messages_run ON coordination_messages(run_id, created_at);

                CREATE TABLE IF NOT EXISTS hospital_workflow_runs (
                    run_id TEXT PRIMARY KEY,
                    prepared_at TEXT,
                    entry_notified_at TEXT,
                    assigned_bay TEXT NOT NULL DEFAULT 'Bay 03 (Cath Ready)'
                );

                CREATE TABLE IF NOT EXISTS notifications (
                    id TEXT PRIMARY KEY,
                    run_id TEXT NOT NULL,
                    category TEXT NOT NULL,
                    title TEXT NOT NULL,
                    message TEXT NOT NULL,
                    severity TEXT NOT NULL,
                    is_read INTEGER NOT NULL DEFAULT 0,
                    event_key TEXT,
                    created_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_notif_created ON notifications(created_at DESC);
                CREATE UNIQUE INDEX IF NOT EXISTS idx_notif_run_event
                    ON notifications(run_id, event_key)
                    WHERE event_key IS NOT NULL;

                CREATE TABLE IF NOT EXISTS clinical_reports (
                    id TEXT PRIMARY KEY,
                    run_id TEXT NOT NULL,
                    patient_id TEXT NOT NULL,
                    patient_name TEXT NOT NULL,
                    scenario TEXT NOT NULL,
                    triage_status TEXT NOT NULL,
                    scan_coverage TEXT NOT NULL DEFAULT 'Chest, abdomen and anatomical visualization',
                    ai_assessment TEXT NOT NULL DEFAULT 'SIMULATED',
                    findings_json TEXT NOT NULL DEFAULT '[]',
                    heart_rate REAL NOT NULL,
                    spo2 REAL NOT NULL,
                    bp TEXT NOT NULL,
                    temperature REAL NOT NULL,
                    respiratory_rate REAL NOT NULL,
                    recommendation TEXT NOT NULL,
                    doctor_acknowledged INTEGER NOT NULL DEFAULT 0,
                    hospital_transmitted INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_reports_created ON clinical_reports(created_at DESC);
                """
            )
            # Safe schema migration for existing smartcare.db files
            existing_cols = {
                row[1] for row in self._conn.execute("PRAGMA table_info(clinical_reports)").fetchall()
            }
            for col_name, col_def in (
                ("scan_coverage", "TEXT NOT NULL DEFAULT 'Chest, abdomen and anatomical visualization'"),
                ("ai_assessment", "TEXT NOT NULL DEFAULT 'SIMULATED'"),
                ("findings_json", "TEXT NOT NULL DEFAULT '[]'"),
                ("hospital_transmitted", "INTEGER NOT NULL DEFAULT 0"),
            ):
                if col_name not in existing_cols:
                    self._conn.execute(f"ALTER TABLE clinical_reports ADD COLUMN {col_name} {col_def}")
            self._conn.commit()

    def reset_for_tests(self) -> None:
        with self._lock:
            self._conn.executescript(
                """
                DELETE FROM coordination_messages;
                DELETE FROM hospital_workflow_runs;
                DELETE FROM notifications;
                DELETE FROM clinical_reports;
                DELETE FROM patient_profiles;
                """
            )
            self._conn.commit()

    # ---- Patients ----
    def save_patient_profile(
        self,
        patient_id: str,
        name: str,
        age: int,
        gender: str,
        chief_complaint: str,
    ) -> dict[str, Any]:
        now = _utc_now()
        with self._lock:
            self._conn.execute(
                """
                INSERT INTO patient_profiles (id, name, age, gender, chief_complaint, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    name = excluded.name,
                    age = excluded.age,
                    gender = excluded.gender,
                    chief_complaint = excluded.chief_complaint,
                    updated_at = excluded.updated_at
                """,
                (patient_id, name, age, gender, chief_complaint, now),
            )
            self._conn.commit()
        return {
            "id": patient_id,
            "name": name,
            "age": age,
            "gender": gender,
            "chiefComplaint": chief_complaint,
            "updatedAt": now,
        }

    def get_patient_profile(self, patient_id: str = "P-001") -> dict[str, Any] | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT id, name, age, gender, chief_complaint, updated_at FROM patient_profiles WHERE id = ?",
                (patient_id,),
            ).fetchone()
        if row is None:
            return None
        return {
            "id": row["id"],
            "name": row["name"],
            "age": row["age"],
            "gender": row["gender"],
            "chiefComplaint": row["chief_complaint"],
            "updatedAt": row["updated_at"],
        }

    # ---- Coordination Messages ----
    def insert_message(self, msg: dict[str, Any]) -> None:
        with self._lock:
            self._conn.execute(
                """
                INSERT INTO coordination_messages (
                    id, run_id, kind, sender_role, recipient_role,
                    clinical_observations, condition_assessment, simulated_advice,
                    immediate_care_instructions, consultation_notes, content,
                    status, created_at, acknowledged_at, acknowledged_by
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    msg["id"],
                    msg["runId"],
                    msg["kind"],
                    msg["senderRole"],
                    msg["recipientRole"],
                    msg.get("clinicalObservations"),
                    msg.get("conditionAssessment"),
                    msg.get("simulatedAdvice"),
                    msg.get("immediateCareInstructions"),
                    msg.get("consultationNotes"),
                    msg.get("content"),
                    msg["status"],
                    msg["createdAt"],
                    msg.get("acknowledgedAt"),
                    msg.get("acknowledgedBy"),
                ),
            )
            self._conn.commit()

    def list_messages(self, run_id: str | None = None, limit: int = 200) -> list[dict[str, Any]]:
        with self._lock:
            if run_id is not None:
                rows = self._conn.execute(
                    """
                    SELECT * FROM coordination_messages
                    WHERE run_id = ?
                    ORDER BY created_at ASC
                    LIMIT ?
                    """,
                    (run_id, limit),
                ).fetchall()
            else:
                rows = self._conn.execute(
                    """
                    SELECT * FROM coordination_messages
                    ORDER BY created_at DESC
                    LIMIT ?
                    """,
                    (limit,),
                ).fetchall()
        return [self._row_to_message(r) for r in rows]

    def get_message(self, run_id: str, message_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM coordination_messages WHERE run_id = ? AND id = ?",
                (run_id, message_id),
            ).fetchone()
        return self._row_to_message(row) if row is not None else None

    def acknowledge_message(
        self,
        run_id: str,
        message_id: str,
        role: str,
    ) -> dict[str, Any] | None:
        now = _utc_now()
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM coordination_messages WHERE run_id = ? AND id = ?",
                (run_id, message_id),
            ).fetchone()
            if row is None:
                return None
            if row["recipient_role"] != role:
                raise PermissionError("Only the recipient role can acknowledge this message.")
            self._conn.execute(
                """
                UPDATE coordination_messages
                SET status = 'ACKNOWLEDGED', acknowledged_at = ?, acknowledged_by = ?
                WHERE id = ?
                """,
                (now, role, message_id),
            )
            self._conn.commit()
            updated = self._conn.execute(
                "SELECT * FROM coordination_messages WHERE id = ?",
                (message_id,),
            ).fetchone()
        return self._row_to_message(updated) if updated is not None else None

    @staticmethod
    def _row_to_message(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "runId": row["run_id"],
            "kind": row["kind"],
            "senderRole": row["sender_role"],
            "recipientRole": row["recipient_role"],
            "clinicalObservations": row["clinical_observations"],
            "conditionAssessment": row["condition_assessment"],
            "simulatedAdvice": row["simulated_advice"],
            "immediateCareInstructions": row["immediate_care_instructions"],
            "consultationNotes": row["consultation_notes"],
            "content": row["content"],
            "status": row["status"],
            "createdAt": row["created_at"],
            "acknowledgedAt": row["acknowledged_at"],
            "acknowledgedBy": row["acknowledged_by"],
        }

    # ---- Hospital Workflow ----
    def set_hospital_prepared(self, run_id: str, prepared_at: str) -> None:
        with self._lock:
            self._conn.execute(
                """
                INSERT INTO hospital_workflow_runs (run_id, prepared_at)
                VALUES (?, ?)
                ON CONFLICT(run_id) DO UPDATE SET prepared_at = excluded.prepared_at
                """,
                (run_id, prepared_at),
            )
            self._conn.commit()

    def set_hospital_entry_notified(self, run_id: str, notified_at: str) -> None:
        with self._lock:
            self._conn.execute(
                """
                INSERT INTO hospital_workflow_runs (run_id, prepared_at, entry_notified_at)
                VALUES (?, ?, ?)
                ON CONFLICT(run_id) DO UPDATE SET
                    prepared_at = COALESCE(hospital_workflow_runs.prepared_at, excluded.prepared_at),
                    entry_notified_at = excluded.entry_notified_at
                """,
                (run_id, notified_at, notified_at),
            )
            self._conn.commit()

    def get_hospital_run(self, run_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT run_id, prepared_at, entry_notified_at, assigned_bay FROM hospital_workflow_runs WHERE run_id = ?",
                (run_id,),
            ).fetchone()
        if row is None:
            return None
        return {
            "runId": row["run_id"],
            "preparedAt": row["prepared_at"],
            "entryNotifiedAt": row["entry_notified_at"],
            "assignedBay": row["assigned_bay"],
        }

    # ---- Notifications ----
    def create_notification(
        self,
        run_id: str,
        category: str,
        title: str,
        message: str,
        severity: str = "INFO",
        event_key: str | None = None,
    ) -> dict[str, Any]:
        notif_id = str(uuid4())
        created_at = _utc_now()
        with self._lock:
            if event_key is not None:
                existing = self._conn.execute(
                    "SELECT * FROM notifications WHERE run_id = ? AND event_key = ?",
                    (run_id, event_key),
                ).fetchone()
                if existing is not None:
                    return self._row_to_notification(existing)
            self._conn.execute(
                """
                INSERT INTO notifications (id, run_id, category, title, message, severity, is_read, event_key, created_at)
                VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
                """,
                (notif_id, run_id, category, title, message, severity, event_key, created_at),
            )
            self._conn.commit()
            row = self._conn.execute("SELECT * FROM notifications WHERE id = ?", (notif_id,)).fetchone()
        assert row is not None
        return self._row_to_notification(row)

    def list_notifications(self, limit: int = 50) -> list[dict[str, Any]]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM notifications ORDER BY created_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [self._row_to_notification(r) for r in rows]

    def mark_notification_read(self, notification_id: str) -> dict[str, Any] | None:
        with self._lock:
            self._conn.execute(
                "UPDATE notifications SET is_read = 1 WHERE id = ?",
                (notification_id,),
            )
            self._conn.commit()
            row = self._conn.execute(
                "SELECT * FROM notifications WHERE id = ?",
                (notification_id,),
            ).fetchone()
        return self._row_to_notification(row) if row is not None else None

    def mark_all_notifications_read(self) -> None:
        with self._lock:
            self._conn.execute("UPDATE notifications SET is_read = 1 WHERE is_read = 0")
            self._conn.commit()

    @staticmethod
    def _row_to_notification(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "runId": row["run_id"],
            "category": row["category"],
            "title": row["title"],
            "message": row["message"],
            "severity": row["severity"],
            "read": bool(row["is_read"]),
            "createdAt": row["created_at"],
        }

    # ---- Clinical Reports ----
    def save_report(self, report: dict[str, Any]) -> dict[str, Any]:
        report_id = report.get("id") or f"RPT-{uuid4().hex[:8].upper()}"
        created_at = _utc_now()
        findings_json = json.dumps(report.get("findings") or [])
        with self._lock:
            self._conn.execute(
                """
                INSERT INTO clinical_reports (
                    id, run_id, patient_id, patient_name, scenario, triage_status,
                    scan_coverage, ai_assessment, findings_json,
                    heart_rate, spo2, bp, temperature, respiratory_rate,
                    recommendation, doctor_acknowledged, hospital_transmitted, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    report_id,
                    report["runId"],
                    report["patientId"],
                    report["patientName"],
                    report["scenario"],
                    report["triageStatus"],
                    report.get("scanCoverage") or "Chest, abdomen and anatomical visualization",
                    report.get("aiAssessment") or "SIMULATED",
                    findings_json,
                    report["heartRate"],
                    report["spo2"],
                    report["bp"],
                    report["temperature"],
                    report["respiratoryRate"],
                    report["recommendation"],
                    1 if report.get("doctorAcknowledged") else 0,
                    1 if report.get("hospitalTransmitted") else 0,
                    created_at,
                ),
            )
            self._conn.commit()
            row = self._conn.execute("SELECT * FROM clinical_reports WHERE id = ?", (report_id,)).fetchone()
        assert row is not None
        return self._row_to_report(row)

    def list_reports(self, limit: int = 25) -> list[dict[str, Any]]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM clinical_reports ORDER BY created_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [self._row_to_report(r) for r in rows]

    @staticmethod
    def _row_to_report(row: sqlite3.Row) -> dict[str, Any]:
        try:
            findings = json.loads(row["findings_json"]) if row["findings_json"] else []
        except (json.JSONDecodeError, TypeError):
            findings = []
        return {
            "id": row["id"],
            "runId": row["run_id"],
            "patientId": row["patient_id"],
            "patientName": row["patient_name"],
            "scenario": row["scenario"],
            "triageStatus": row["triage_status"],
            "scanCoverage": row["scan_coverage"],
            "aiAssessment": row["ai_assessment"],
            "findings": findings,
            "heartRate": row["heart_rate"],
            "spo2": row["spo2"],
            "bp": row["bp"],
            "temperature": row["temperature"],
            "respiratoryRate": row["respiratory_rate"],
            "recommendation": row["recommendation"],
            "doctorAcknowledged": bool(row["doctor_acknowledged"]),
            "hospitalTransmitted": bool(row["hospital_transmitted"]),
            "createdAt": row["created_at"],
        }

    # ---- Stats ----
    def stats(self) -> dict[str, Any]:
        with self._lock:
            patients = self._conn.execute("SELECT COUNT(*) FROM patient_profiles").fetchone()[0]
            messages = self._conn.execute("SELECT COUNT(*) FROM coordination_messages").fetchone()[0]
            notifications = self._conn.execute("SELECT COUNT(*) FROM notifications").fetchone()[0]
            unread = self._conn.execute("SELECT COUNT(*) FROM notifications WHERE is_read = 0").fetchone()[0]
            reports = self._conn.execute("SELECT COUNT(*) FROM clinical_reports").fetchone()[0]
        return {
            "engine": "sqlite3",
            "dbPath": self.db_path,
            "patients": patients,
            "messages": messages,
            "notifications": notifications,
            "unreadNotifications": unread,
            "reports": reports,
        }
