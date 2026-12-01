from __future__ import annotations

import asyncio
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any, Literal
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.app.database import SmartCareDatabase
from backend.app.workflow import (
    AcknowledgeCommand,
    CoordinationMessage,
    CoordinationSnapshot,
    DoctorAdviceCommand,
    HospitalWorkflowSnapshot,
    NurseObservationCommand,
    SharedWorkflowStore,
)

Scenario = Literal["normal", "cardiac", "respiratory", "trauma", "recovery"]
SimulationStage = Literal[
    "idle",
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
]
STAGE_DURATIONS: dict[SimulationStage, float] = {
    "ambulance_approaching": 4,
    "ambulance_stopped": 3,
    "rear_doors_open": 3,
    "stretcher_deploys": 4,
    "patient_loading": 4,
    "stretcher_enters": 4,
    "stretcher_locks": 3,
    "doors_close": 3,
    "body_scan": 8,
    "sensors_connect": 4,
    "monitor_powers_on": 3,
    "monitoring_active": 6,
    "abnormal_pattern": 6,
    "doctor_alerted": 6,
    "hospital_preparing": 7,
    "ambulance_en_route": 10,
    "hospital_arrival": 5,
    "patient_handover": 5,
}
STAGE_ORDER: tuple[SimulationStage, ...] = (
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
SIMULATION_DURATION = sum(STAGE_DURATIONS.values())


class Vitals(BaseModel):
    model_config = ConfigDict(extra="forbid")

    heartRateBpm: float = Field(ge=0, le=300)
    spo2Percent: float = Field(ge=0, le=100)
    systolicMmHg: float = Field(ge=0, le=350)
    diastolicMmHg: float = Field(ge=0, le=250)
    temperatureCelsius: float = Field(ge=20, le=50)
    respiratoryRatePerMinute: float = Field(ge=0, le=120)


class DemoPatientProfile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(default="David Vance (Simulated)", min_length=1, max_length=80)
    age: int = Field(default=58, ge=1, le=120)
    gender: str = Field(default="Male", min_length=1, max_length=30)
    chiefComplaint: str = Field(
        default="Routine simulated monitoring during transport.",
        min_length=1,
        max_length=300,
    )

    @field_validator("name", "gender", "chiefComplaint", mode="before")
    @classmethod
    def trim_required_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class PatientSnapshot(BaseModel):
    id: Literal["P-001"] = "P-001"
    profile: DemoPatientProfile = Field(default_factory=DemoPatientProfile)
    vitals: Vitals


class DemoPatientProfileCommand(DemoPatientProfile):
    pass


class SimulationSnapshot(BaseModel):
    mode: Literal["backend_simulation"] = "backend_simulation"
    status: Literal["idle", "running", "paused", "completed"]
    scenario: Scenario
    elapsedSeconds: float = Field(ge=0)
    speed: float = Field(ge=0.5, le=2)
    currentStage: SimulationStage
    stageElapsedSeconds: float = Field(ge=0)


class SnapshotState(BaseModel):
    patient: PatientSnapshot
    simulation: SimulationSnapshot


class TwinSnapshot(BaseModel):
    type: Literal["twin.snapshot"] = "twin.snapshot"
    schemaVersion: Literal[2] = 2
    twinId: Literal["AMB-001"] = "AMB-001"
    runId: str
    revision: int = Field(ge=0)
    serverTimestamp: str
    state: SnapshotState
    source: dict[Literal["type", "simulated"], str | bool]


class SimulationCommand(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scenario: Scenario = "normal"
    speed: Literal[0.5, 1, 2] = 1


class SimulationStageCommand(BaseModel):
    model_config = ConfigDict(extra="forbid")

    stage: SimulationStage


class NotificationCommand(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category: str = Field(default="SYSTEM", min_length=1, max_length=40)
    title: str = Field(min_length=1, max_length=120)
    message: str = Field(min_length=1, max_length=500)
    severity: Literal["INFO", "WARNING", "CRITICAL"] = "INFO"
    eventKey: str | None = Field(default=None, max_length=80)


class NotificationRecord(BaseModel):
    id: str
    runId: str
    category: str
    title: str
    message: str
    severity: str
    read: bool
    createdAt: str


class NotificationFeedSnapshot(BaseModel):
    unreadCount: int
    notifications: list[NotificationRecord]


class HospitalEntryResponse(BaseModel):
    workflow: HospitalWorkflowSnapshot
    notification: NotificationRecord


class ReportCommand(BaseModel):
    model_config = ConfigDict(extra="forbid")

    patientId: str = Field(default="SIMULATED PATIENT", min_length=1, max_length=40)
    patientName: str = Field(min_length=1, max_length=100)
    scenario: str = Field(default="NORMAL", min_length=1, max_length=40)
    triageStatus: str = Field(min_length=1, max_length=60)
    scanCoverage: str = Field(default="Chest, abdomen and anatomical visualization", max_length=160)
    aiAssessment: str = Field(default="SIMULATED", max_length=40)
    findings: list[str] = Field(default_factory=list)
    heartRate: float = Field(ge=0, le=300)
    spo2: float = Field(ge=0, le=100)
    bp: str = Field(min_length=1, max_length=30)
    temperature: float = Field(ge=20, le=50)
    respiratoryRate: float = Field(ge=0, le=120)
    recommendation: str = Field(min_length=1, max_length=500)
    doctorAcknowledged: bool = False
    hospitalTransmitted: bool = False


class ReportRecord(BaseModel):
    id: str
    runId: str
    patientId: str
    patientName: str
    scenario: str
    triageStatus: str
    scanCoverage: str
    aiAssessment: str
    findings: list[str]
    heartRate: float
    spo2: float
    bp: str
    temperature: float
    respiratoryRate: float
    recommendation: str
    doctorAcknowledged: bool
    hospitalTransmitted: bool
    createdAt: str


class Simulator:
    def __init__(self, db: SmartCareDatabase) -> None:
        self._db = db
        self.run_id = str(uuid4())
        self.revision = 0
        self.elapsed_seconds = 0.0
        self._clock = asyncio.get_running_loop().time()
        self.status: Literal["idle", "running", "paused", "completed"] = "idle"
        self.scenario: Scenario = "normal"
        self.speed = 1.0
        self.stage_override: SimulationStage | None = None
        saved = db.get_patient_profile("P-001")
        if saved is not None:
            self.patient_profile = DemoPatientProfile(
                name=saved["name"],
                age=saved["age"],
                gender=saved["gender"],
                chiefComplaint=saved["chiefComplaint"],
            )
        else:
            self.patient_profile = DemoPatientProfile()

    def _emit_stage_notifications(self, stage: SimulationStage) -> None:
        patient_name = self.patient_profile.name
        if stage == "stretcher_locks":
            self._db.create_notification(
                run_id=self.run_id,
                category="AMBULANCE_ENTRY",
                title="Patient Entered Ambulance Bay",
                message=f"{patient_name} loaded on smart stretcher inside AMB-001.",
                severity="INFO",
                event_key=f"amb_entry_{self.run_id}",
            )
        elif stage == "hospital_preparing":
            self._db.create_notification(
                run_id=self.run_id,
                category="HOSPITAL_ALERT",
                title="Hospital Alerted: Inbound Ambulance",
                message=f"St. Jude Medical Center notified for incoming patient {patient_name}.",
                severity="WARNING",
                event_key=f"hosp_alert_{self.run_id}",
            )
        elif stage == "hospital_arrival":
            self._db.create_notification(
                run_id=self.run_id,
                category="HOSPITAL_ENTRY",
                title="PATIENT ENTERED HOSPITAL BAY",
                message=f"{patient_name} has arrived and entered the hospital emergency bay (Bay 03).",
                severity="CRITICAL",
                event_key=f"hosp_arrival_{self.run_id}",
            )
        elif stage == "patient_handover":
            self._db.create_notification(
                run_id=self.run_id,
                category="HOSPITAL_HANDOVER",
                title="Hospital Handover Complete",
                message=f"{patient_name} handed over to hospital receiving team.",
                severity="INFO",
                event_key=f"hosp_handover_{self.run_id}",
            )

    def _advance(self) -> None:
        now = asyncio.get_running_loop().time()
        if self.status == "running":
            self.elapsed_seconds += (now - self._clock) * self.speed
            if self.elapsed_seconds >= SIMULATION_DURATION:
                self.elapsed_seconds = SIMULATION_DURATION
                self.status = "completed"
        self._clock = now
        self._emit_stage_notifications(self._current_stage())

    def start(self, command: SimulationCommand) -> None:
        self.run_id = str(uuid4())
        self.revision = 0
        self.elapsed_seconds = 0.0
        self.status = "running"
        self.scenario = command.scenario
        self.speed = command.speed
        self.stage_override = None
        self._clock = asyncio.get_running_loop().time()

    def pause(self) -> None:
        self._advance()
        if self.status == "running":
            self.status = "paused"

    def resume(self) -> None:
        self.stage_override = None
        self._clock = asyncio.get_running_loop().time()
        self.status = "running"

    def reset(self) -> None:
        self.run_id = str(uuid4())
        self.revision = 0
        self.elapsed_seconds = 0.0
        self.status = "idle"
        self.stage_override = None
        self._clock = asyncio.get_running_loop().time()

    def set_stage(self, stage: SimulationStage) -> None:
        if stage == "idle":
            self.reset()
            return
        if stage == "completed":
            self.elapsed_seconds = SIMULATION_DURATION
            self.status = "completed"
            self.stage_override = None
            self._clock = asyncio.get_running_loop().time()
            self._emit_stage_notifications("hospital_arrival")
            self._emit_stage_notifications("patient_handover")
            return

        previous_status = self.status
        self._advance()
        self.elapsed_seconds = sum(
            STAGE_DURATIONS[earlier_stage]
            for earlier_stage in STAGE_ORDER
            if earlier_stage != "completed"
            and STAGE_ORDER.index(earlier_stage) < STAGE_ORDER.index(stage)
        )
        if previous_status == "running":
            self.status = "running"
        elif previous_status == "completed":
            self.status = "paused"
        self.stage_override = stage if self.status == "idle" else None
        self._clock = asyncio.get_running_loop().time()
        self._emit_stage_notifications(stage)

    def configure(self, command: SimulationCommand) -> None:
        self._advance()
        self.scenario = command.scenario
        self.speed = command.speed

    def snapshot(self) -> TwinSnapshot:
        self._advance()
        self.revision += 1
        progress = min(self.elapsed_seconds / 60, 1)
        profiles: dict[Scenario, tuple[float, float, float, float, float, float]] = {
            "normal": (82, 98, 120, 80, 36.8, 16),
            "cardiac": (
                82 + 54 * progress,
                98 - 7 * progress,
                120 - 28 * progress,
                80 - 20 * progress,
                36.8 + progress,
                16 + 8 * progress,
            ),
            "respiratory": (
                82 + 32 * progress,
                98 - 11 * progress,
                120,
                80,
                36.8 + 1.4 * progress,
                16 + 16 * progress,
            ),
            "trauma": (
                82 + 40 * progress,
                98 - 4 * progress,
                120 - 22 * progress,
                80 - 18 * progress,
                36.8 - 0.4 * progress,
                16 + 6 * progress,
            ),
            "recovery": (
                136 - 54 * progress,
                91 + 7 * progress,
                92 + 28 * progress,
                60 + 20 * progress,
                37.8 - progress,
                24 - 8 * progress,
            ),
        }
        values = profiles[self.scenario]
        vitals = Vitals(
            heartRateBpm=round(values[0], 1),
            spo2Percent=round(values[1], 1),
            systolicMmHg=round(values[2], 1),
            diastolicMmHg=round(values[3], 1),
            temperatureCelsius=round(values[4], 1),
            respiratoryRatePerMinute=round(values[5], 1),
        )
        return TwinSnapshot(
            runId=self.run_id,
            revision=self.revision,
            serverTimestamp=datetime.now(timezone.utc).isoformat(),
            state=SnapshotState(
                patient=PatientSnapshot(profile=self.patient_profile, vitals=vitals),
                simulation=SimulationSnapshot(
                    status=self.status,
                    scenario=self.scenario,
                    elapsedSeconds=round(self.elapsed_seconds, 1),
                    speed=self.speed,
                    currentStage=self._current_stage(),
                    stageElapsedSeconds=round(self._stage_elapsed(), 1),
                ),
            ),
            source={"type": "internal_simulator", "simulated": True},
        )

    def _current_stage(self) -> SimulationStage:
        if self.status == "completed":
            return "completed"
        if self.status == "idle":
            return self.stage_override or "idle"
        elapsed = 0.0
        for stage in STAGE_ORDER:
            if stage == "completed":
                return "completed"
            duration = STAGE_DURATIONS[stage]
            if self.elapsed_seconds < elapsed + duration:
                return stage
            elapsed += duration
        return "completed"

    def _stage_elapsed(self) -> float:
        stage = self._current_stage()
        if stage in ("idle", "completed"):
            return 0.0
        stage_start = sum(
            STAGE_DURATIONS[earlier_stage]
            for earlier_stage in STAGE_ORDER
            if earlier_stage != "completed"
            and STAGE_ORDER.index(earlier_stage) < STAGE_ORDER.index(stage)
        )
        return max(0.0, min(self.elapsed_seconds - stage_start, STAGE_DURATIONS[stage]))


db = SmartCareDatabase()
simulator: Simulator
shared_workflow = SharedWorkflowStore(db)


@asynccontextmanager
async def lifespan(_: FastAPI):
    global simulator
    if "PYTEST_CURRENT_TEST" in os.environ:
        db.reset_for_tests()
    simulator = Simulator(db)
    shared_workflow.reset()
    yield


app = FastAPI(title="SMARTCARE Digital Twin API", version="0.2.0", lifespan=lifespan)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:5175,http://127.0.0.1:5175",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["*"],
)


@app.get("/api/health/live")
async def health_live() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/twins/AMB-001", response_model=TwinSnapshot)
async def get_twin_snapshot() -> TwinSnapshot:
    return simulator.snapshot()


@app.patch("/api/twins/AMB-001/patient", response_model=TwinSnapshot)
async def update_demo_patient_profile(command: DemoPatientProfileCommand) -> TwinSnapshot:
    profile = DemoPatientProfile.model_validate(command.model_dump())
    simulator.patient_profile = profile
    db.save_patient_profile(
        "P-001",
        profile.name,
        profile.age,
        profile.gender,
        profile.chiefComplaint,
    )
    return simulator.snapshot()


@app.get("/api/twins/AMB-001/coordination", response_model=CoordinationSnapshot)
async def get_coordination(scope: Literal["run", "all"] = Query(default="run")) -> CoordinationSnapshot:
    return shared_workflow.snapshot(simulator.run_id, include_all=(scope == "all"))


@app.post(
    "/api/twins/AMB-001/coordination/advice",
    response_model=CoordinationMessage,
    status_code=201,
)
async def send_doctor_advice(command: DoctorAdviceCommand) -> CoordinationMessage:
    return shared_workflow.send_doctor_advice(simulator.run_id, command)


@app.post(
    "/api/twins/AMB-001/coordination/observations",
    response_model=CoordinationMessage,
    status_code=201,
)
async def send_nurse_observation(command: NurseObservationCommand) -> CoordinationMessage:
    return shared_workflow.send_nurse_observation(simulator.run_id, command)


@app.patch(
    "/api/twins/AMB-001/coordination/messages/{message_id}/acknowledge",
    response_model=CoordinationMessage,
)
async def acknowledge_coordination_message(
    message_id: str,
    command: AcknowledgeCommand,
) -> CoordinationMessage:
    try:
        message = shared_workflow.acknowledge(simulator.run_id, message_id, command.role)
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    if message is None:
        raise HTTPException(status_code=404, detail="Coordination message not found in the current simulation run")
    return message


@app.get("/api/twins/AMB-001/hospital-workflow", response_model=HospitalWorkflowSnapshot)
async def get_hospital_workflow() -> HospitalWorkflowSnapshot:
    snapshot = simulator.snapshot()
    return shared_workflow.hospital_snapshot(
        simulator.run_id,
        snapshot.state.simulation.currentStage,
    )


@app.post("/api/twins/AMB-001/hospital-workflow/prepare", response_model=HospitalWorkflowSnapshot)
async def prepare_hospital_team() -> HospitalWorkflowSnapshot:
    snapshot = simulator.snapshot()
    current_stage = snapshot.state.simulation.currentStage
    workflow = shared_workflow.hospital_snapshot(simulator.run_id, current_stage)
    if workflow.notificationStatus != "RECEIVED":
        raise HTTPException(status_code=409, detail="Hospital preparation is available after the simulated notification")
    shared_workflow.prepare_hospital_team(simulator.run_id)
    return shared_workflow.hospital_snapshot(simulator.run_id, current_stage)


@app.post("/api/twins/AMB-001/hospital-workflow/notify-entry", response_model=HospitalEntryResponse)
async def notify_hospital_entry() -> HospitalEntryResponse:
    snapshot = simulator.snapshot()
    current_stage = snapshot.state.simulation.currentStage
    shared_workflow.notify_hospital_entry(simulator.run_id, simulator.patient_profile.name)
    latest_notifs = db.list_notifications(limit=1)
    workflow = shared_workflow.hospital_snapshot(simulator.run_id, current_stage)
    return HospitalEntryResponse(
        workflow=workflow,
        notification=NotificationRecord.model_validate(latest_notifs[0]),
    )


@app.get("/api/twins/AMB-001/notifications", response_model=NotificationFeedSnapshot)
async def list_notifications() -> NotificationFeedSnapshot:
    rows = db.list_notifications(limit=50)
    records = [NotificationRecord.model_validate(row) for row in rows]
    unread = sum(1 for item in records if not item.read)
    return NotificationFeedSnapshot(unreadCount=unread, notifications=records)


@app.post("/api/twins/AMB-001/notifications", response_model=NotificationRecord, status_code=201)
async def create_notification(command: NotificationCommand) -> NotificationRecord:
    row = db.create_notification(
        run_id=simulator.run_id,
        category=command.category,
        title=command.title,
        message=command.message,
        severity=command.severity,
        event_key=command.eventKey,
    )
    return NotificationRecord.model_validate(row)


@app.patch("/api/twins/AMB-001/notifications/{notification_id}/read", response_model=NotificationRecord)
async def mark_notification_read(notification_id: str) -> NotificationRecord:
    row = db.mark_notification_read(notification_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return NotificationRecord.model_validate(row)


@app.post("/api/twins/AMB-001/notifications/read-all")
async def mark_all_notifications_read() -> dict[str, bool]:
    db.mark_all_notifications_read()
    return {"ok": True}


@app.get("/api/twins/AMB-001/reports", response_model=list[ReportRecord])
async def list_reports() -> list[ReportRecord]:
    rows = db.list_reports(limit=25)
    return [ReportRecord.model_validate(row) for row in rows]


@app.post("/api/twins/AMB-001/reports", response_model=ReportRecord, status_code=201)
async def save_report(command: ReportCommand) -> ReportRecord:
    row = db.save_report({**command.model_dump(), "runId": simulator.run_id})
    db.create_notification(
        run_id=simulator.run_id,
        category="REPORT_READY",
        title="Clinical Health Report Saved",
        message=f"3D scan report for {command.patientName} ({command.triageStatus}) stored in database.",
        severity="WARNING" if "CRITICAL" in command.triageStatus.upper() else "INFO",
        event_key=f"report_{row['id']}",
    )
    return ReportRecord.model_validate(row)


@app.get("/api/twins/AMB-001/database/stats")
async def get_database_stats() -> dict[str, Any]:
    return db.stats()


@app.post("/api/simulation/start", response_model=TwinSnapshot)
async def start_simulation(command: SimulationCommand) -> TwinSnapshot:
    simulator.start(command)
    return simulator.snapshot()


@app.post("/api/simulation/pause", response_model=TwinSnapshot)
async def pause_simulation() -> TwinSnapshot:
    if simulator.status != "running":
        raise HTTPException(status_code=409, detail="Simulation is not running")
    simulator.pause()
    return simulator.snapshot()


@app.post("/api/simulation/resume", response_model=TwinSnapshot)
async def resume_simulation() -> TwinSnapshot:
    if simulator.status != "paused":
        raise HTTPException(status_code=409, detail="Simulation is not paused")
    simulator.resume()
    return simulator.snapshot()


@app.post("/api/simulation/reset", response_model=TwinSnapshot)
async def reset_simulation() -> TwinSnapshot:
    simulator.reset()
    return simulator.snapshot()


@app.post("/api/simulation/stage", response_model=TwinSnapshot)
async def set_simulation_stage(command: SimulationStageCommand) -> TwinSnapshot:
    simulator.set_stage(command.stage)
    return simulator.snapshot()


@app.patch("/api/simulation/config", response_model=TwinSnapshot)
async def configure_simulation(command: SimulationCommand) -> TwinSnapshot:
    simulator.configure(command)
    return simulator.snapshot()


@app.websocket("/ws/twins/AMB-001")
async def twin_stream(websocket: WebSocket) -> None:
    origin = websocket.headers.get("origin")
    if origin is not None and origin not in allowed_origins:
        await websocket.close(code=1008, reason="Origin not allowed")
        return
    await websocket.accept()
    try:
        while True:
            await websocket.send_json(simulator.snapshot().model_dump())
            await asyncio.sleep(0.2)
    except (WebSocketDisconnect, RuntimeError):
        return
