export type UserRole = 'DOCTOR' | 'PARAMEDIC' | 'HOSPITAL' | 'PATIENT' | 'ADMIN';

export type ScenarioType = 'NORMAL' | 'CARDIAC' | 'RESPIRATORY' | 'TRAUMA' | 'RECOVERY';

export type SimulationStage =
  | 'IDLE'
  | 'AMBULANCE_APPROACHING'   // 1. Vehicle smoothly moves into position
  | 'AMBULANCE_STOPPED'       // 2. Vehicle stops smoothly
  | 'REAR_DOORS_OPEN'         // 3. Doors rotate around hinges
  | 'STRETCHER_DEPLOYS'       // 4. Stretcher slides outward
  | 'PATIENT_LOADING'         // 5. Patient loaded on stretcher
  | 'STRETCHER_ENTERS'        // 6. Stretcher smoothly enters ambulance
  | 'STRETCHER_LOCKS'         // 7. Locking mechanism activates
  | 'DOORS_CLOSE'             // 8. Rear doors close
  | 'BODY_SCAN'               // 9. Illustrative body-scan simulation
  | 'SENSORS_CONNECT'         // 10. Equipment initializes and sensors connect
  | 'MONITOR_POWERS_ON'       // 11. Multiparameter screen illuminates
  | 'MONITORING_ACTIVE'       // 12. Simulated telemetry and waveforms activate
  | 'ABNORMAL_PATTERN'        // 13. Illustrative pattern is flagged for review
  | 'DOCTOR_ALERTED'          // 14. Simulated report is ready for doctor review
  | 'HOSPITAL_PREPARING'      // 15. Simulated hospital notification
  | 'AMBULANCE_EN_ROUTE'      // 16. Ambulance travels towards hospital
  | 'HOSPITAL_ARRIVAL'        // 17. Vehicle arrives at emergency bay
  | 'PATIENT_HANDOVER'        // 18. Patient handed over to clinical team
  | 'COMPLETED';              // 19. Simulation cycle completed

export type CameraPreset = 'EXTERIOR' | 'INTERIOR' | 'CUTAWAY' | 'PATIENT' | 'EQUIPMENT' | 'TOP_VIEW' | 'HOSPITAL' | 'REAR_ENTRY' | 'CINEMATIC';

export interface PatientData {
  id: string;
  name: string;
  age: number;
  gender: string;
  weightKg: number;
  bloodType: string;
  triageCategory: 'GREEN' | 'YELLOW' | 'RED';
  chiefComplaint: string;
  statusText: string;
}

export interface VitalsData {
  heartRate: number;              // BPM
  spo2: number;                   // %
  bloodPressureSystolic: number;  // mmHg
  bloodPressureDiastolic: number; // mmHg
  temperature: number;            // °C
  respiratoryRate: number;        // breaths/min
  perfusionIndex: number;         // %
  glucose: number;                // mg/dL
  timestamp: number;
}

export interface SensorConnections {
  ecgConnected: boolean;
  spo2Connected: boolean;
  bpConnected: boolean;
  tempConnected: boolean;
  ivLineConnected: boolean;
  signalQualityPercent: number;
}

export interface AmbulanceState {
  id: string;
  callSign: string;
  driverName: string;
  paramedicLead: string;
  speedKmh: number;
  batteryPercent: number;
  oxygenLevelPercent: number;
  emergencyLightsOn: boolean;
  sirenOn: boolean;
  rearDoorsOpen: boolean;
  stretcherExtended: boolean;
  stretcherLocked: boolean;
  cutawayActive: boolean;
  location: {
    lat: number;
    lng: number;
    corridor: string;
    destination: string;
    progressPercent: number;
    etaMinutes: number;
    etaSeconds: number;
    distanceRemainingKm: number;
  };
}

export type DeviceLifecycleState = 'STANDBY' | 'INITIALIZING' | 'CONNECTED' | 'ACTIVE';

export interface MedicalDevicesState {
  ecgMonitor: DeviceLifecycleState;
  pulseOximeter: DeviceLifecycleState;
  bpMonitor: DeviceLifecycleState;
  tempSensor: DeviceLifecycleState;
  oxygenSupply: DeviceLifecycleState;
  defibrillator: DeviceLifecycleState;
  ivEquipment: DeviceLifecycleState;
  edgeComputer: DeviceLifecycleState;
  gpsModule: DeviceLifecycleState;
}

export interface BodyScanState {
  stage: 'IDLE' | 'INITIALIZING' | 'PREPARING_PATIENT' | 'SCANNING' | 'PROCESSING_DATA' | 'COMPLETE';
  progressPercent: number;
  activeRegion: 'NONE' | 'HEAD' | 'CHEST' | 'ABDOMEN' | 'LIMBS' | 'FULL';
  scanComplete: boolean;
  statusLabel: string;
}

export interface DemoReportState {
  status: 'NOT_STARTED' | 'PREPARING' | 'PROCESSING' | 'READY';
  reportId: string;
  generatedAt: string | null;
  reportSummary: string;
}

export interface DoctorReviewState {
  status: 'WAITING' | 'READY_FOR_REVIEW' | 'REVIEWED' | 'ACKNOWLEDGED';
  acknowledgedAt: string | null;
  reviewedBy: string;
  doctorNotes: string;
  moreInfoRequested: boolean;
}

export interface HospitalNotificationState {
  received: boolean;
  receivedAt: string | null;
  assignedBay: string;
  teamStatus: 'STANDBY' | 'MOBILIZED' | 'BAY_READY';
  notificationBannerVisible: boolean;
}

export interface EquipmentStatus {
  ecgMonitor: 'ONLINE' | 'STANDBY' | 'CALIBRATING';
  defibrillator: 'READY' | 'CHARGING' | 'STANDBY';
  ventilator: 'ACTIVE' | 'STANDBY' | 'OFF';
  suctionUnit: 'READY' | 'STANDBY';
  ivInfusionPump: 'ACTIVE' | 'STANDBY';
  edgeComputer: 'ONLINE' | 'STANDBY' | 'OFFLINE';
}

export interface HospitalReadiness {
  hospitalName: string;
  emergencyDepartment: 'READY' | 'PREPARING' | 'FULL';
  cardiologyUnit: 'READY' | 'STANDBY' | 'PREPARING' | 'ALERTED';
  intensiveCareUnit: 'READY' | 'STANDBY' | 'PREPARING';
  laboratory: 'READY' | 'PREPARING' | 'BUSY';
  operatingRoom: 'READY' | 'STANDBY' | 'OCCUPIED';
  traumaBayAssigned: string;
  receivingPhysician: string;
  readinessScorePercent: number;
}

export interface HospitalIntake {
  scanStatus: 'WAITING' | 'SCANNING' | 'COMPLETE';
  doctorAccessGranted: boolean;
  scannedAt: string | null;
}

export interface ClinicalAlert {
  id: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  recommendation: string;
  timestamp: string;
  acknowledged: boolean;
  source: string;
}

export interface DigitalTwinState {
  connectionStatus: 'LIVE' | 'SIMULATION' | 'RECONNECTING' | 'OFFLINE';
  lastSynchronizedAt: string;
  playbackState: 'PLAYING' | 'PAUSED' | 'IDLE';
  playbackSpeed: number; // 0.5, 1, 2
  currentStage: SimulationStage;
  stageElapsedSeconds: number;
  currentScenario: ScenarioType;
  simulationElapsedSeconds: number;
  cameraPreset: CameraPreset;
  selected3dObject: string | null;
  
  patient: PatientData;
  vitals: VitalsData;
  vitalsHistory: VitalsData[];
  sensors: SensorConnections;
  ambulance: AmbulanceState;
  equipment: EquipmentStatus;
  medicalDevices: MedicalDevicesState;
  bodyScan: BodyScanState;
  reportState: DemoReportState;
  doctorReview: DoctorReviewState;
  hospitalNotification: HospitalNotificationState;
  hospital: HospitalReadiness;
  hospitalIntake: HospitalIntake;
  alerts: ClinicalAlert[];
  
  // Notification history
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    type: 'blue' | 'pink' | 'green' | 'red';
    time: string;
  }>;
}
