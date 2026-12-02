from fastapi.testclient import TestClient
import time

from backend.app.main import app


def test_health_and_snapshot_contract() -> None:
    with TestClient(app) as client:
        assert client.get("/api/health/live").json() == {"status": "ok"}
        response = client.get("/api/twins/AMB-001")

    assert response.status_code == 200
    payload = response.json()
    assert payload["type"] == "twin.snapshot"
    assert payload["schemaVersion"] == 2
    assert payload["twinId"] == "AMB-001"
    assert payload["state"]["patient"]["id"] == "P-001"
    assert payload["state"]["patient"]["profile"]["name"] == "Arjun"
    assert payload["state"]["patient"]["profile"]["age"] == 77
    assert payload["state"]["patient"]["vitals"]["heartRateBpm"] == 82.0
    assert payload["state"]["simulation"]["currentStage"] == "idle"
    assert payload["state"]["simulation"]["stageElapsedSeconds"] == 0.0
    assert payload["source"]["simulated"] is True
    assert client.post("/api/simulation/start", json={"scenario": "cardiac", "speed": 0.75}).status_code == 422


def test_stage_commands_update_the_authoritative_simulation_stage() -> None:
    with TestClient(app) as client:
        selected = client.post(
            "/api/simulation/stage",
            json={"stage": "body_scan"},
        ).json()
        started = client.post(
            "/api/simulation/start",
            json={"scenario": "normal", "speed": 1},
        ).json()
        invalid = client.post(
            "/api/simulation/stage",
            json={"stage": "unknown"},
        )

    assert selected["state"]["simulation"]["currentStage"] == "body_scan"
    assert selected["state"]["simulation"]["stageElapsedSeconds"] == 0.0
    assert started["state"]["simulation"]["currentStage"] == "ambulance_approaching"
    assert invalid.status_code == 422


def test_body_scan_and_equipment_activation_are_distinct_authoritative_stages() -> None:
    with TestClient(app) as client:
        scan = client.post("/api/simulation/stage", json={"stage": "body_scan"}).json()
        equipment = client.post("/api/simulation/stage", json={"stage": "sensors_connect"}).json()

    assert scan["state"]["simulation"]["currentStage"] == "body_scan"
    assert equipment["state"]["simulation"]["currentStage"] == "sensors_connect"
    assert equipment["state"]["simulation"]["elapsedSeconds"] > scan["state"]["simulation"]["elapsedSeconds"]


def test_demo_patient_profile_is_shared_in_snapshots_and_validated() -> None:
    with TestClient(app) as client:
        updated = client.patch(
            "/api/twins/AMB-001/patient",
            json={
                "name": "  Demo Case Alpha  ",
                "age": 42,
                "gender": "Unspecified",
                "chiefComplaint": "  Fictional training scenario  ",
            },
        )
        snapshot = client.get("/api/twins/AMB-001")
        invalid = client.patch(
            "/api/twins/AMB-001/patient",
            json={
                "name": " ",
                "age": 42,
                "gender": "Unspecified",
                "chiefComplaint": "Fictional training scenario",
            },
        )

    assert updated.status_code == 200
    assert snapshot.json()["state"]["patient"]["profile"] == {
        "name": "Demo Case Alpha",
        "age": 42,
        "gender": "Unspecified",
        "chiefComplaint": "Fictional training scenario",
    }
    assert invalid.status_code == 422


def test_doctor_nurse_coordination_is_shared_acknowledgeable_and_run_scoped() -> None:
    with TestClient(app) as client:
        empty = client.get("/api/twins/AMB-001/coordination").json()
        advice = client.post(
            "/api/twins/AMB-001/coordination/advice",
            json={
                "clinicalObservations": "Synthetic ECG pattern reviewed",
                "conditionAssessment": "Educational scenario review",
                "simulatedAdvice": "Use the demonstration monitoring workflow",
                "immediateCareInstructions": "Continue simulated observation",
                "consultationNotes": "Not a clinical order",
            },
        )
        shared = client.get("/api/twins/AMB-001/coordination").json()
        wrong_recipient = client.patch(
            f"/api/twins/AMB-001/coordination/messages/{advice.json()['id']}/acknowledge",
            json={"role": "DOCTOR"},
        )
        acknowledged = client.patch(
            f"/api/twins/AMB-001/coordination/messages/{advice.json()['id']}/acknowledge",
            json={"role": "PARAMEDIC"},
        )
        observation = client.post(
            "/api/twins/AMB-001/coordination/observations",
            json={"content": "Fictional transport update"},
        )
        doctor_acknowledgement = client.patch(
            f"/api/twins/AMB-001/coordination/messages/{observation.json()['id']}/acknowledge",
            json={"role": "DOCTOR"},
        )
        client.post("/api/simulation/reset")
        next_run = client.get("/api/twins/AMB-001/coordination").json()

    assert empty["messages"] == []
    assert advice.status_code == 201
    assert shared["messages"][0]["kind"] == "DOCTOR_ADVICE"
    assert shared["messages"][0]["status"] == "SENT"
    assert wrong_recipient.status_code == 403
    assert acknowledged.json()["status"] == "ACKNOWLEDGED"
    assert acknowledged.json()["acknowledgedBy"] == "PARAMEDIC"
    assert doctor_acknowledgement.json()["acknowledgedBy"] == "DOCTOR"
    assert next_run["messages"] == []


def test_hospital_workflow_tracks_notification_preparation_arrival_and_handover() -> None:
    with TestClient(app) as client:
        early_prepare = client.post("/api/twins/AMB-001/hospital-workflow/prepare")
        client.post("/api/simulation/stage", json={"stage": "hospital_preparing"})
        notified = client.get("/api/twins/AMB-001/hospital-workflow").json()
        prepared = client.post("/api/twins/AMB-001/hospital-workflow/prepare").json()
        client.post("/api/simulation/stage", json={"stage": "ambulance_en_route"})
        en_route = client.get("/api/twins/AMB-001/hospital-workflow").json()
        client.post("/api/simulation/stage", json={"stage": "hospital_arrival"})
        arrived = client.get("/api/twins/AMB-001/hospital-workflow").json()
        client.post("/api/simulation/stage", json={"stage": "patient_handover"})
        handover = client.get("/api/twins/AMB-001/hospital-workflow").json()

    assert early_prepare.status_code == 409
    assert notified["notificationStatus"] == "RECEIVED"
    assert prepared["teamStatus"] == "PREPARING"
    assert prepared["preparedAt"]
    assert en_route["teamStatus"] == "READY"
    assert en_route["arrivalStatus"] == "EN_ROUTE"
    assert arrived["arrivalStatus"] == "ARRIVED"
    assert handover["arrivalStatus"] == "HANDOVER_COMPLETE"


def test_running_stage_reports_authoritative_elapsed_progress() -> None:
    with TestClient(app) as client:
        client.post("/api/simulation/start", json={"scenario": "normal", "speed": 1})
        selected = client.post(
            "/api/simulation/stage",
            json={"stage": "sensors_connect"},
        ).json()
        time.sleep(0.1)
        progressed = client.get("/api/twins/AMB-001").json()

    assert selected["state"]["simulation"]["currentStage"] == "sensors_connect"
    assert progressed["state"]["simulation"]["currentStage"] == "sensors_connect"
    assert progressed["state"]["simulation"]["stageElapsedSeconds"] > 0


def test_websocket_streams_revisioned_snapshots() -> None:
    with TestClient(app) as client:
        with client.websocket_connect("/ws/twins/AMB-001") as websocket:
            first = websocket.receive_json()
            second = websocket.receive_json()

    assert first["type"] == "twin.snapshot"
    assert second["revision"] > first["revision"]
    assert first["runId"] == second["runId"]


def test_scenario_commands_change_authoritative_synthetic_vitals() -> None:
    with TestClient(app) as client:
        started = client.post(
            "/api/simulation/start",
            json={"scenario": "cardiac", "speed": 2},
        ).json()
        time.sleep(0.2)
        paused = client.post("/api/simulation/pause").json()
        snapshot_a = client.get("/api/twins/AMB-001").json()
        snapshot_b = client.get("/api/twins/AMB-001").json()

    assert started["state"]["simulation"]["status"] == "running"
    assert started["state"]["simulation"]["scenario"] == "cardiac"
    assert started["state"]["simulation"]["currentStage"] == "ambulance_approaching"
    assert paused["state"]["simulation"]["status"] == "paused"
    assert snapshot_a["state"]["patient"]["vitals"]["heartRateBpm"] > 82
    assert snapshot_a["state"]["simulation"]["elapsedSeconds"] == snapshot_b["state"]["simulation"]["elapsedSeconds"]


def test_pause_resume_reset_and_stage_commands_preserve_authoritative_state() -> None:
    with TestClient(app) as client:
        started = client.post(
            "/api/simulation/start",
            json={"scenario": "normal", "speed": 1},
        ).json()
        time.sleep(0.1)
        paused = client.post("/api/simulation/pause").json()
        paused_elapsed = paused["state"]["simulation"]["elapsedSeconds"]
        time.sleep(0.1)
        still_paused = client.get("/api/twins/AMB-001").json()
        resumed = client.post("/api/simulation/resume").json()
        time.sleep(0.1)
        progressed = client.get("/api/twins/AMB-001").json()
        selected = client.post(
            "/api/simulation/stage",
            json={"stage": "body_scan"},
        ).json()
        reset = client.post("/api/simulation/reset").json()

    assert started["state"]["simulation"]["status"] == "running"
    assert paused["state"]["simulation"]["status"] == "paused"
    assert still_paused["state"]["simulation"]["elapsedSeconds"] == paused_elapsed
    assert resumed["state"]["simulation"]["status"] == "running"
    assert progressed["state"]["simulation"]["elapsedSeconds"] > paused_elapsed
    assert selected["state"]["simulation"]["currentStage"] == "body_scan"
    assert reset["state"]["simulation"]["status"] == "idle"
    assert reset["state"]["simulation"]["currentStage"] == "idle"
    assert reset["state"]["simulation"]["elapsedSeconds"] == 0


def test_database_notifications_hospital_entry_and_reports() -> None:
    with TestClient(app) as client:
        entry = client.post("/api/twins/AMB-001/hospital-workflow/notify-entry")
        assert entry.status_code == 200
        entry_payload = entry.json()
        assert entry_payload["workflow"]["notificationStatus"] == "RECEIVED"
        assert entry_payload["workflow"]["arrivalStatus"] == "ARRIVED"
        assert entry_payload["notification"]["category"] == "HOSPITAL_ENTRY"

        saved_report = client.post(
            "/api/twins/AMB-001/reports",
            json={
                "patientId": "P-001",
                "patientName": "David Vance (Simulated)",
                "scenario": "CARDIAC",
                "triageStatus": "CRITICAL / STABILIZING",
                "heartRate": 132,
                "spo2": 90,
                "bp": "92/60",
                "temperature": 37.6,
                "respiratoryRate": 24,
                "recommendation": "Activate Cath Lab and high-flow oxygen.",
                "doctorAcknowledged": True,
            },
        )
        assert saved_report.status_code == 201

        feed = client.get("/api/twins/AMB-001/notifications").json()
        assert feed["unreadCount"] >= 2
        notif_id = feed["notifications"][0]["id"]
        marked = client.patch(f"/api/twins/AMB-001/notifications/{notif_id}/read")
        assert marked.status_code == 200
        assert marked.json()["read"] is True

        reports = client.get("/api/twins/AMB-001/reports").json()
        assert len(reports) == 1
        assert reports[0]["scenario"] == "CARDIAC"

        stats = client.get("/api/twins/AMB-001/database/stats").json()
        assert stats["engine"] == "sqlite3"
        assert stats["reports"] == 1
        assert stats["notifications"] >= 2

