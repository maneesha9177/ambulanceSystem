from __future__ import annotations

from datetime import datetime, timezone
from threading import RLock
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.app.database import SmartCareDatabase

CoordinationRole = Literal["DOCTOR", "PARAMEDIC"]


class DoctorAdviceCommand(BaseModel):
    model_config = ConfigDict(extra="forbid")

    clinicalObservations: str = Field(default="", max_length=500)
    conditionAssessment: str = Field(min_length=1, max_length=500)
    simulatedAdvice: str = Field(min_length=1, max_length=500)
    immediateCareInstructions: str = Field(min_length=1, max_length=500)
    consultationNotes: str = Field(default="", max_length=500)

    @field_validator(
        "clinicalObservations",
        "conditionAssessment",
        "simulatedAdvice",
        "immediateCareInstructions",
        "consultationNotes",
        mode="before",
    )
    @classmethod
    def trim_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class NurseObservationCommand(BaseModel):
    model_config = ConfigDict(extra="forbid")

    content: str = Field(min_length=1, max_length=500)

    @field_validator("content", mode="before")
    @classmethod
    def trim_content(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class AcknowledgeCommand(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: CoordinationRole


class CoordinationMessage(BaseModel):
    id: str
    runId: str
    kind: Literal["DOCTOR_ADVICE", "NURSE_OBSERVATION"]
    senderRole: CoordinationRole
    recipientRole: CoordinationRole
    clinicalObservations: str | None = None
    conditionAssessment: str | None = None
    simulatedAdvice: str | None = None
    immediateCareInstructions: str | None = None
    consultationNotes: str | None = None
    content: str | None = None
    status: Literal["SENT", "ACKNOWLEDGED"]
    createdAt: str
    acknowledgedAt: str | None = None
    acknowledgedBy: CoordinationRole | None = None


class CoordinationSnapshot(BaseModel):
    runId: str
    revision: int
    messages: list[CoordinationMessage]


class HospitalWorkflowSnapshot(BaseModel):
    runId: str
    currentStage: str
    notificationStatus: Literal["WAITING", "RECEIVED"]
    teamStatus: Literal["STANDBY", "PREPARING", "READY"]
    preparedAt: str | None
    arrivalStatus: Literal["NOT_STARTED", "EN_ROUTE", "ARRIVED", "HANDOVER_COMPLETE"]


class SharedWorkflowStore:
    _hospital_notification_index = 14
    _route_index = 15
    _arrival_index = 16
    _handover_index = 17

    def __init__(self, db: SmartCareDatabase) -> None:
        self._lock = RLock()
        self._db = db
        self._revision = 0

    def reset(self) -> None:
        with self._lock:
            self._revision = 0

    def snapshot(self, run_id: str, include_all: bool = False) -> CoordinationSnapshot:
        with self._lock:
            rows = self._db.list_messages(None if include_all else run_id)
            return CoordinationSnapshot(
                runId=run_id,
                revision=self._revision,
                messages=[CoordinationMessage.model_validate(row) for row in rows],
            )

    def send_doctor_advice(self, run_id: str, command: DoctorAdviceCommand) -> CoordinationMessage:
        message = CoordinationMessage(
            id=str(uuid4()),
            runId=run_id,
            kind="DOCTOR_ADVICE",
            senderRole="DOCTOR",
            recipientRole="PARAMEDIC",
            clinicalObservations=command.clinicalObservations,
            conditionAssessment=command.conditionAssessment,
            simulatedAdvice=command.simulatedAdvice,
            immediateCareInstructions=command.immediateCareInstructions,
            consultationNotes=command.consultationNotes,
            status="SENT",
            createdAt=self._now(),
        )
        with self._lock:
            self._db.insert_message(message.model_dump())
            self._db.create_notification(
                run_id=run_id,
                category="DOCTOR_ORDER",
                title="Doctor Order Sent to Ambulance",
                message=f"{command.conditionAssessment}: {command.immediateCareInstructions}",
                severity="INFO",
            )
            self._revision += 1
        return message

    def send_nurse_observation(self, run_id: str, command: NurseObservationCommand) -> CoordinationMessage:
        message = CoordinationMessage(
            id=str(uuid4()),
            runId=run_id,
            kind="NURSE_OBSERVATION",
            senderRole="PARAMEDIC",
            recipientRole="DOCTOR",
            content=command.content,
            status="SENT",
            createdAt=self._now(),
        )
        with self._lock:
            self._db.insert_message(message.model_dump())
            self._db.create_notification(
                run_id=run_id,
                category="PARAMEDIC_UPDATE",
                title="Ambulance Crew Update",
                message=command.content,
                severity="INFO",
            )
            self._revision += 1
        return message

    def acknowledge(
        self,
        run_id: str,
        message_id: str,
        role: CoordinationRole,
    ) -> CoordinationMessage | None:
        with self._lock:
            updated = self._db.acknowledge_message(run_id, message_id, role)
            if updated is None:
                return None
            self._revision += 1
            return CoordinationMessage.model_validate(updated)

    def prepare_hospital_team(self, run_id: str) -> str:
        prepared_at = self._now()
        with self._lock:
            self._db.set_hospital_prepared(run_id, prepared_at)
            self._db.create_notification(
                run_id=run_id,
                category="HOSPITAL_TEAM",
                title="Receiving Medical Team Mobilized",
                message="Hospital trauma/cardiology team and Bay 03 are actively preparing.",
                severity="INFO",
                event_key=f"team_prepared_{run_id}",
            )
            self._revision += 1
        return prepared_at

    def notify_hospital_entry(self, run_id: str, patient_name: str) -> str:
        notified_at = self._now()
        with self._lock:
            self._db.set_hospital_entry_notified(run_id, notified_at)
            self._db.create_notification(
                run_id=run_id,
                category="HOSPITAL_ENTRY",
                title="PATIENT ENTERED HOSPITAL BAY",
                message=f"{patient_name} has entered the hospital emergency bay (Bay 03). Receiving team alerted.",
                severity="CRITICAL",
            )
            self._revision += 1
        return notified_at

    def hospital_snapshot(self, run_id: str, current_stage: str) -> HospitalWorkflowSnapshot:
        stage_index = self._stage_index(current_stage)
        with self._lock:
            run_row = self._db.get_hospital_run(run_id)
            prepared_at = run_row["preparedAt"] if run_row else None
            entry_notified_at = run_row["entryNotifiedAt"] if run_row else None

        notification_received = stage_index >= self._hospital_notification_index or entry_notified_at is not None
        if stage_index >= self._route_index and entry_notified_at is None:
            team_status: Literal["STANDBY", "PREPARING", "READY"] = "READY"
        elif entry_notified_at is not None:
            team_status = "READY"
        elif prepared_at is not None:
            team_status = "PREPARING"
        else:
            team_status = "STANDBY"

        if stage_index >= self._handover_index:
            arrival_status: Literal["NOT_STARTED", "EN_ROUTE", "ARRIVED", "HANDOVER_COMPLETE"] = "HANDOVER_COMPLETE"
        elif stage_index >= self._arrival_index or entry_notified_at is not None:
            arrival_status = "ARRIVED"
        elif stage_index >= self._route_index:
            arrival_status = "EN_ROUTE"
        else:
            arrival_status = "NOT_STARTED"

        return HospitalWorkflowSnapshot(
            runId=run_id,
            currentStage=current_stage,
            notificationStatus="RECEIVED" if notification_received else "WAITING",
            teamStatus=team_status,
            preparedAt=prepared_at,
            arrivalStatus=arrival_status,
        )

    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()

    @classmethod
    def _stage_index(cls, stage: str) -> int:
        stages = (
            "ambulance_approaching",
            "ambulance_stopped",
            "rear_doors_open",
            "stretcher_deploys",
            "patient_loading",
            "stretcher_enters",
            "stretcher_locks",
            "doors_close",
            "body_scan",
            "sensors_connect",
            "monitor_powers_on",
            "monitoring_active",
            "abnormal_pattern",
            "doctor_alerted",
            "hospital_preparing",
            "ambulance_en_route",
            "hospital_arrival",
            "patient_handover",
            "completed",
        )
        return stages.index(stage) if stage in stages else -1
