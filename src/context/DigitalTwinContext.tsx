import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import type {
  DigitalTwinState,
  SimulationStage,
  ScenarioType,
  CameraPreset,
  UserRole,
  PatientData,
} from '../types/digitalTwin';
import { downloadReportFile } from '../utils/reportGenerator';
import { clearLocalCoordinationMessages } from '../hooks/useSharedWorkflow';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.PROD ? '' : 'http://127.0.0.1:8000')
).replace(/\/$/, '');
const WS_BASE_URL = (import.meta.env.VITE_WS_BASE_URL || API_BASE_URL.replace(/^http/, 'ws')).replace(/\/$/, '');
const API_SCENARIOS: Record<ScenarioType, string> = {
  NORMAL: 'normal',
  CARDIAC: 'cardiac',
  RESPIRATORY: 'respiratory',
  TRAUMA: 'trauma',
  RECOVERY: 'recovery',
};
const API_STAGES: Record<SimulationStage, string> = {
  IDLE: 'idle',
  AMBULANCE_APPROACHING: 'ambulance_approaching',
  AMBULANCE_STOPPED: 'ambulance_stopped',
  REAR_DOORS_OPEN: 'rear_doors_open',
  STRETCHER_DEPLOYS: 'stretcher_deploys',
  PATIENT_LOADING: 'patient_loading',
  STRETCHER_ENTERS: 'stretcher_enters',
  STRETCHER_LOCKS: 'stretcher_locks',
  DOORS_CLOSE: 'doors_close',
  BODY_SCAN: 'body_scan',
  SENSORS_CONNECT: 'sensors_connect',
  MONITOR_POWERS_ON: 'monitor_powers_on',
  MONITORING_ACTIVE: 'monitoring_active',
  ABNORMAL_PATTERN: 'abnormal_pattern',
  DOCTOR_ALERTED: 'doctor_alerted',
  HOSPITAL_PREPARING: 'hospital_preparing',
  AMBULANCE_EN_ROUTE: 'ambulance_en_route',
  HOSPITAL_ARRIVAL: 'hospital_arrival',
  PATIENT_HANDOVER: 'patient_handover',
  COMPLETED: 'completed',
};
const FRONTEND_STAGES: Record<string, SimulationStage> = {
  idle: 'IDLE',
  ambulance_approaching: 'AMBULANCE_APPROACHING',
  ambulance_stopped: 'AMBULANCE_STOPPED',
  rear_doors_open: 'REAR_DOORS_OPEN',
  stretcher_deploys: 'STRETCHER_DEPLOYS',
  patient_loading: 'PATIENT_LOADING',
  stretcher_enters: 'STRETCHER_ENTERS',
  stretcher_locks: 'STRETCHER_LOCKS',
  doors_close: 'DOORS_CLOSE',
  body_scan: 'BODY_SCAN',
  sensors_connect: 'SENSORS_CONNECT',
  monitor_powers_on: 'MONITOR_POWERS_ON',
  monitoring_active: 'MONITORING_ACTIVE',
  abnormal_pattern: 'ABNORMAL_PATTERN',
  doctor_alerted: 'DOCTOR_ALERTED',
  hospital_preparing: 'HOSPITAL_PREPARING',
  ambulance_en_route: 'AMBULANCE_EN_ROUTE',
  hospital_arrival: 'HOSPITAL_ARRIVAL',
  patient_handover: 'PATIENT_HANDOVER',
  completed: 'COMPLETED',
};

interface DigitalTwinContextType {
  state: DigitalTwinState;
  currentUserRole: UserRole;
  setCurrentUserRole: (role: UserRole) => void;
  currentUserName: string;
  setCurrentUserName: (name: string) => void;
  updateDemoPatient: (profile: Pick<PatientData, 'name' | 'age' | 'gender' | 'chiefComplaint'>) => Promise<'shared' | 'local'>;
  activeView: string;
  setActiveView: (view: string) => void;
  runCompleteSimulation: () => void;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  resetSimulation: () => void;
  jumpToStage: (stage: SimulationStage) => void;
  setScenario: (scenario: ScenarioType) => void;
  setPlaybackSpeed: (speed: number) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setSelected3dObject: (id: string | null) => void;
  toggleRearDoors: () => void;
  toggleStretcher: () => void;
  toggleCutaway: () => void;
  toggleEmergencyLights: () => void;
  acknowledgeAlert: (alertId: string) => void;
  addNotification: (title: string, message: string, type: 'blue' | 'pink' | 'green' | 'red') => void;
  acknowledgeDoctorReport: (notes?: string) => void;
  requestDoctorMoreInfo: () => void;
  downloadDemoReport: () => void;
}

const INITIAL_STATE: DigitalTwinState = {
  connectionStatus: 'SIMULATION',
  lastSynchronizedAt: 'Just now',
  playbackState: 'IDLE',
  playbackSpeed: 1,
  currentStage: 'IDLE',
  stageElapsedSeconds: 0,
  currentScenario: 'NORMAL',
  simulationElapsedSeconds: 0,
  cameraPreset: 'EXTERIOR',
  selected3dObject: null,

  patient: {
    id: 'DEMO-P001',
    name: 'Arjun',
    age: 77,
    gender: 'Male',
    weightKg: 78,
    bloodType: 'O+',
    triageCategory: 'GREEN',
    chiefComplaint: 'Routine simulated monitoring during transport.',
    statusText: 'Monitoring Active - Simulated Data',
  },

  vitals: {
    heartRate: 82,
    spo2: 98,
    bloodPressureSystolic: 120,
    bloodPressureDiastolic: 80,
    temperature: 36.8,
    respiratoryRate: 16,
    perfusionIndex: 4.2,
    glucose: 104,
    timestamp: Date.now(),
  },
  vitalsHistory: [],

  sensors: {
    ecgConnected: false,
    spo2Connected: false,
    bpConnected: false,
    tempConnected: false,
    ivLineConnected: false,
    signalQualityPercent: 0,
  },

  ambulance: {
    id: 'AMB-001',
    callSign: 'Metro Medic 1',
    driverName: 'Robert Lang',
    paramedicLead: 'Sarah Jenkins, CCEMT-P',
    speedKmh: 0,
    batteryPercent: 92,
    oxygenLevelPercent: 94,
    emergencyLightsOn: false,
    sirenOn: false,
    rearDoorsOpen: false,
    stretcherExtended: false,
    stretcherLocked: true,
    cutawayActive: false,
    location: {
      lat: 17.7042,
      lng: 83.2214,
      corridor: 'Gajuwaka Emergency Corridor | Zone 4',
      destination: 'St. Jude Metropolitan Medical Center',
      progressPercent: 8,
      etaMinutes: 9,
      etaSeconds: 14,
      distanceRemainingKm: 4.5,
    },
  },

  equipment: {
    ecgMonitor: 'STANDBY',
    defibrillator: 'STANDBY',
    ventilator: 'STANDBY',
    suctionUnit: 'STANDBY',
    ivInfusionPump: 'STANDBY',
    edgeComputer: 'STANDBY',
  },

  medicalDevices: {
    ecgMonitor: 'STANDBY',
    pulseOximeter: 'STANDBY',
    bpMonitor: 'STANDBY',
    tempSensor: 'STANDBY',
    oxygenSupply: 'STANDBY',
    defibrillator: 'STANDBY',
    ivEquipment: 'STANDBY',
    edgeComputer: 'STANDBY',
    gpsModule: 'STANDBY',
  },

  bodyScan: {
    stage: 'IDLE',
    progressPercent: 0,
    activeRegion: 'NONE',
    scanComplete: false,
    statusLabel: 'Scanner in Standby',
  },

  reportState: {
    status: 'NOT_STARTED',
    reportId: 'DEMO-P001-RPT',
    generatedAt: null,
    reportSummary: 'Awaiting simulated scanning and sensor acquisition.',
  },

  doctorReview: {
    status: 'WAITING',
    acknowledgedAt: null,
    reviewedBy: 'Dr. Evelyn Reed (Cardiology Attending)',
    doctorNotes: 'Awaiting incoming simulated report.',
    moreInfoRequested: false,
  },

  hospitalNotification: {
    received: false,
    receivedAt: null,
    assignedBay: 'Bay 03 (Cath Ready)',
    teamStatus: 'STANDBY',
    notificationBannerVisible: false,
  },

  hospital: {
    hospitalName: 'St. Jude Metropolitan Medical Center',
    emergencyDepartment: 'READY',
    cardiologyUnit: 'PREPARING',
    intensiveCareUnit: 'STANDBY',
    laboratory: 'READY',
    operatingRoom: 'STANDBY',
    traumaBayAssigned: 'Bay 03 (Cath Ready)',
    receivingPhysician: 'Dr. Evelyn Reed (Cardiology Attending)',
    readinessScorePercent: 96,
  },

  hospitalIntake: {
    scanStatus: 'WAITING',
    doctorAccessGranted: false,
    scannedAt: null,
  },

  alerts: [],

  notifications: [],
};

const STAGE_ORDER: SimulationStage[] = [
  'AMBULANCE_APPROACHING',
  'AMBULANCE_STOPPED',
  'REAR_DOORS_OPEN',
  'STRETCHER_DEPLOYS',
  'PATIENT_LOADING',
  'STRETCHER_ENTERS',
  'STRETCHER_LOCKS',
  'DOORS_CLOSE',
  'BODY_SCAN',
  'SENSORS_CONNECT',
  'MONITOR_POWERS_ON',
  'MONITORING_ACTIVE',
  'ABNORMAL_PATTERN',
  'DOCTOR_ALERTED',
  'HOSPITAL_PREPARING',
  'AMBULANCE_EN_ROUTE',
  'HOSPITAL_ARRIVAL',
  'PATIENT_HANDOVER',
  'COMPLETED',
];

// Stage timing configuration in seconds (at 1x speed)
const STAGE_DURATIONS: Record<SimulationStage, number> = {
  IDLE: 0,
  AMBULANCE_APPROACHING: 4,
  AMBULANCE_STOPPED: 3,
  REAR_DOORS_OPEN: 3,
  STRETCHER_DEPLOYS: 4,
  PATIENT_LOADING: 4,
  STRETCHER_ENTERS: 4,
  STRETCHER_LOCKS: 3,
  DOORS_CLOSE: 3,
  BODY_SCAN: 8,
  SENSORS_CONNECT: 4,
  MONITOR_POWERS_ON: 3,
  MONITORING_ACTIVE: 6,
  ABNORMAL_PATTERN: 6,
  DOCTOR_ALERTED: 6,
  HOSPITAL_PREPARING: 7,
  AMBULANCE_EN_ROUTE: 10,
  HOSPITAL_ARRIVAL: 5,
  PATIENT_HANDOVER: 5,
  COMPLETED: 0,
};

type BackendPatientProfile = Pick<PatientData, 'name' | 'age' | 'gender' | 'chiefComplaint'>;

const isBackendPatientProfile = (candidate: unknown): candidate is BackendPatientProfile => {
  if (!candidate || typeof candidate !== 'object') return false;
  const profile = candidate as Record<string, unknown>;
  return typeof profile.name === 'string' &&
    profile.name.trim().length > 0 &&
    typeof profile.age === 'number' &&
    Number.isInteger(profile.age) &&
    profile.age >= 1 &&
    profile.age <= 120 &&
    typeof profile.gender === 'string' &&
    profile.gender.trim().length > 0 &&
    typeof profile.chiefComplaint === 'string' &&
    profile.chiefComplaint.trim().length > 0;
};

const DigitalTwinContext = createContext<DigitalTwinContextType | undefined>(undefined);

const applyStageState = (current: DigitalTwinState, targetStage: SimulationStage): DigitalTwinState => {
  const updatedPatient = { ...current.patient };
  const updatedAmbulance = { ...current.ambulance };
  const updatedSensors = { ...current.sensors };
  const updatedEquipment = { ...current.equipment };
  const updatedMedicalDevices = { ...current.medicalDevices };
  const updatedBodyScan = { ...current.bodyScan };
  const updatedReportState = { ...current.reportState };
  const updatedDoctorReview = { ...current.doctorReview };
  const updatedHospitalNotification = { ...current.hospitalNotification };
  let updatedHospitalIntake = { ...current.hospitalIntake };
  const updatedHospital = { ...current.hospital };
  let newPreset = current.cameraPreset;

  switch (targetStage) {
    case 'IDLE':
      updatedAmbulance.rearDoorsOpen = true;
      updatedAmbulance.stretcherExtended = false;
      updatedAmbulance.stretcherLocked = true;
      updatedAmbulance.speedKmh = 0;
      updatedAmbulance.emergencyLightsOn = false;
      updatedAmbulance.sirenOn = false;
      updatedAmbulance.cutawayActive = true;
      updatedAmbulance.location = { ...INITIAL_STATE.ambulance.location };
      updatedSensors.ecgConnected = false;
      updatedSensors.spo2Connected = false;
      updatedSensors.bpConnected = false;
      updatedSensors.tempConnected = false;
      updatedSensors.ivLineConnected = false;
      updatedSensors.signalQualityPercent = 0;
      updatedEquipment.ecgMonitor = 'STANDBY';
      updatedEquipment.defibrillator = 'STANDBY';
      updatedEquipment.ventilator = 'STANDBY';
      updatedEquipment.suctionUnit = 'STANDBY';
      updatedEquipment.ivInfusionPump = 'STANDBY';
      updatedEquipment.edgeComputer = 'STANDBY';
      Object.keys(updatedMedicalDevices).forEach((k) => {
        (updatedMedicalDevices as Record<string, string>)[k] = 'STANDBY';
      });
      updatedBodyScan.stage = 'IDLE';
      updatedBodyScan.progressPercent = 0;
      updatedBodyScan.activeRegion = 'NONE';
      updatedBodyScan.scanComplete = false;
      updatedBodyScan.statusLabel = 'Scanner in Standby';
      updatedReportState.status = 'NOT_STARTED';
      updatedReportState.generatedAt = null;
      updatedReportState.reportSummary = 'Awaiting simulated scanning and sensor acquisition.';
      updatedDoctorReview.status = 'WAITING';
      updatedDoctorReview.acknowledgedAt = null;
      updatedDoctorReview.doctorNotes = INITIAL_STATE.doctorReview.doctorNotes;
      updatedDoctorReview.moreInfoRequested = false;
      updatedHospitalNotification.received = false;
      updatedHospitalNotification.receivedAt = null;
      updatedHospitalNotification.teamStatus = 'STANDBY';
      updatedHospitalNotification.notificationBannerVisible = false;
      updatedHospitalIntake = { ...INITIAL_STATE.hospitalIntake };
      updatedHospital.emergencyDepartment = INITIAL_STATE.hospital.emergencyDepartment;
      updatedHospital.cardiologyUnit = INITIAL_STATE.hospital.cardiologyUnit;
      updatedHospital.intensiveCareUnit = INITIAL_STATE.hospital.intensiveCareUnit;
      updatedHospital.laboratory = INITIAL_STATE.hospital.laboratory;
      updatedHospital.operatingRoom = INITIAL_STATE.hospital.operatingRoom;
      newPreset = 'EXTERIOR';
      break;

    case 'AMBULANCE_APPROACHING':
      updatedAmbulance.rearDoorsOpen = false;
      updatedAmbulance.stretcherExtended = false;
      updatedAmbulance.stretcherLocked = true;
      updatedAmbulance.speedKmh = 35;
      updatedSensors.ecgConnected = false;
      updatedSensors.spo2Connected = false;
      updatedSensors.bpConnected = false;
      updatedSensors.tempConnected = false;
      updatedSensors.ivLineConnected = false;
      updatedSensors.signalQualityPercent = 0;
      updatedEquipment.ecgMonitor = 'STANDBY';
      updatedEquipment.defibrillator = 'STANDBY';
      updatedEquipment.ventilator = 'STANDBY';
      updatedEquipment.suctionUnit = 'STANDBY';
      updatedEquipment.ivInfusionPump = 'STANDBY';
      updatedEquipment.edgeComputer = 'STANDBY';
      Object.keys(updatedMedicalDevices).forEach((k) => {
        (updatedMedicalDevices as Record<string, string>)[k] = 'STANDBY';
      });
      updatedBodyScan.stage = 'IDLE';
      updatedBodyScan.progressPercent = 0;
      updatedBodyScan.activeRegion = 'NONE';
      updatedBodyScan.scanComplete = false;
      updatedBodyScan.statusLabel = 'Scanner in Standby';
      updatedReportState.status = 'NOT_STARTED';
      updatedReportState.generatedAt = null;
      updatedReportState.reportSummary = 'Awaiting simulated scanning and sensor acquisition.';
      updatedDoctorReview.status = 'WAITING';
      updatedDoctorReview.acknowledgedAt = null;
      updatedDoctorReview.doctorNotes = INITIAL_STATE.doctorReview.doctorNotes;
      updatedDoctorReview.moreInfoRequested = false;
      updatedHospitalNotification.received = false;
      updatedHospitalNotification.receivedAt = null;
      updatedHospitalNotification.teamStatus = 'STANDBY';
      updatedHospitalNotification.notificationBannerVisible = false;
      updatedHospitalIntake = { ...INITIAL_STATE.hospitalIntake };
      updatedHospital.emergencyDepartment = INITIAL_STATE.hospital.emergencyDepartment;
      updatedHospital.cardiologyUnit = INITIAL_STATE.hospital.cardiologyUnit;
      updatedHospital.intensiveCareUnit = INITIAL_STATE.hospital.intensiveCareUnit;
      updatedHospital.laboratory = INITIAL_STATE.hospital.laboratory;
      updatedHospital.operatingRoom = INITIAL_STATE.hospital.operatingRoom;
      newPreset = 'EXTERIOR';
      break;

    case 'AMBULANCE_STOPPED':
      updatedAmbulance.rearDoorsOpen = false;
      updatedAmbulance.stretcherExtended = false;
      updatedAmbulance.speedKmh = 0;
      break;

    case 'REAR_DOORS_OPEN':
      updatedAmbulance.rearDoorsOpen = true;
      updatedAmbulance.stretcherExtended = false;
      updatedAmbulance.stretcherLocked = true;
      newPreset = 'REAR_ENTRY';
      break;

    case 'STRETCHER_DEPLOYS':
    case 'PATIENT_LOADING':
      updatedAmbulance.rearDoorsOpen = true;
      updatedAmbulance.stretcherExtended = true;
      updatedAmbulance.stretcherLocked = false;
      updatedSensors.ivLineConnected = false;
      newPreset = 'REAR_ENTRY';
      break;

    case 'STRETCHER_ENTERS':
      updatedAmbulance.rearDoorsOpen = true;
      updatedAmbulance.stretcherExtended = false;
      updatedAmbulance.stretcherLocked = false;
      updatedAmbulance.cutawayActive = true;
      newPreset = 'INTERIOR';
      break;

    case 'STRETCHER_LOCKS':
      updatedAmbulance.rearDoorsOpen = true;
      updatedAmbulance.stretcherExtended = false;
      updatedAmbulance.stretcherLocked = true;
      updatedAmbulance.cutawayActive = true;
      break;

    case 'DOORS_CLOSE':
      updatedAmbulance.rearDoorsOpen = false;
      updatedAmbulance.stretcherExtended = false;
      updatedAmbulance.stretcherLocked = true;
      updatedAmbulance.cutawayActive = true;
      break;

    case 'BODY_SCAN':
      updatedAmbulance.cutawayActive = true;
      updatedBodyScan.stage = 'INITIALIZING';
      updatedBodyScan.progressPercent = 0;
      updatedBodyScan.activeRegion = 'HEAD';
      updatedBodyScan.scanComplete = false;
      updatedBodyScan.statusLabel = 'Initializing 3D Scanner';
      newPreset = 'INTERIOR';
      break;

    case 'SENSORS_CONNECT':
      updatedAmbulance.cutawayActive = true;
      updatedBodyScan.stage = 'COMPLETE';
      updatedBodyScan.progressPercent = 100;
      updatedBodyScan.activeRegion = 'FULL';
      updatedBodyScan.scanComplete = true;
      updatedBodyScan.statusLabel = 'Simulated body scan complete (100%)';
      updatedMedicalDevices.ecgMonitor = 'INITIALIZING';
      updatedMedicalDevices.pulseOximeter = 'INITIALIZING';
      updatedMedicalDevices.bpMonitor = 'INITIALIZING';
      updatedMedicalDevices.tempSensor = 'INITIALIZING';
      updatedMedicalDevices.oxygenSupply = 'CONNECTED';
      updatedMedicalDevices.ivEquipment = 'INITIALIZING';
      updatedMedicalDevices.edgeComputer = 'CONNECTED';
      updatedMedicalDevices.gpsModule = 'ACTIVE';
      newPreset = 'INTERIOR';
      break;

    case 'MONITOR_POWERS_ON':
      updatedAmbulance.cutawayActive = true;
      updatedSensors.ecgConnected = true;
      updatedSensors.spo2Connected = true;
      updatedSensors.bpConnected = true;
      updatedSensors.tempConnected = true;
      updatedSensors.ivLineConnected = true;
      updatedEquipment.ecgMonitor = 'ONLINE';
      updatedEquipment.edgeComputer = 'ONLINE';
      updatedSensors.signalQualityPercent = 98;
      updatedMedicalDevices.ecgMonitor = 'CONNECTED';
      updatedMedicalDevices.pulseOximeter = 'CONNECTED';
      updatedMedicalDevices.bpMonitor = 'CONNECTED';
      updatedMedicalDevices.tempSensor = 'CONNECTED';
      updatedMedicalDevices.ivEquipment = 'CONNECTED';
      newPreset = 'INTERIOR';
      break;

    case 'MONITORING_ACTIVE':
      updatedAmbulance.cutawayActive = true;
      updatedSensors.ecgConnected = true;
      updatedSensors.spo2Connected = true;
      updatedSensors.bpConnected = true;
      updatedSensors.tempConnected = true;
      updatedSensors.ivLineConnected = true;
      updatedEquipment.ecgMonitor = 'ONLINE';
      updatedEquipment.edgeComputer = 'ONLINE';
      updatedSensors.signalQualityPercent = 98;
      updatedMedicalDevices.ecgMonitor = 'ACTIVE';
      updatedMedicalDevices.pulseOximeter = 'ACTIVE';
      updatedMedicalDevices.bpMonitor = 'ACTIVE';
      updatedMedicalDevices.tempSensor = 'ACTIVE';
      updatedMedicalDevices.oxygenSupply = 'CONNECTED';
      updatedMedicalDevices.defibrillator = 'STANDBY';
      updatedMedicalDevices.ivEquipment = 'ACTIVE';
      updatedMedicalDevices.edgeComputer = 'ACTIVE';
      updatedMedicalDevices.gpsModule = 'ACTIVE';
      updatedReportState.status = 'PREPARING';
      updatedReportState.reportSummary = 'Preparing a demonstration report from simulated telemetry...';
      newPreset = 'INTERIOR';
      break;

    case 'ABNORMAL_PATTERN':
      updatedAmbulance.cutawayActive = true;
      updatedAmbulance.emergencyLightsOn = true;
      updatedEquipment.edgeComputer = 'ONLINE';
      updatedReportState.status = 'PROCESSING';
      updatedReportState.reportSummary = 'Illustrative pattern detected — generating emergency report.';
      newPreset = 'INTERIOR';
      break;

    case 'DOCTOR_ALERTED':
      updatedEquipment.edgeComputer = 'ONLINE';
      updatedReportState.status = 'READY';
      updatedReportState.generatedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      updatedReportState.reportSummary = 'Emergency Simulation Report Ready for Clinical Review';
      updatedDoctorReview.status = 'READY_FOR_REVIEW';
      updatedPatient.statusText = 'Simulated scan report is available to the demo doctor; monitoring continues.';
      break;

    case 'HOSPITAL_PREPARING':
      updatedAmbulance.cutawayActive = false;
      updatedHospital.cardiologyUnit = 'PREPARING';
      updatedHospital.emergencyDepartment = 'READY';
      updatedHospitalNotification.received = true;
      updatedHospitalNotification.receivedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      updatedHospitalNotification.teamStatus = 'MOBILIZED';
      updatedHospitalNotification.notificationBannerVisible = true;
      updatedPatient.statusText = 'Simulated monitoring continues while the hospital prepares.';
      newPreset = 'EXTERIOR';
      break;

    case 'AMBULANCE_EN_ROUTE':
      updatedAmbulance.cutawayActive = false;
      updatedAmbulance.speedKmh = 62;
      updatedAmbulance.emergencyLightsOn = true;
      updatedHospitalNotification.teamStatus = 'BAY_READY';
      updatedPatient.statusText = 'No adverse event is scripted; simulated monitoring continues through transport.';
      newPreset = 'EXTERIOR';
      break;

    case 'HOSPITAL_ARRIVAL':
      updatedAmbulance.speedKmh = 0;
      updatedAmbulance.rearDoorsOpen = true;
      updatedAmbulance.stretcherExtended = true;
      updatedAmbulance.cutawayActive = true;
      updatedPatient.statusText = 'Arrived at the simulated hospital; handover is pending.';
      updatedHospitalIntake = {
        scanStatus: 'SCANNING',
        doctorAccessGranted: false,
        scannedAt: null,
      };
      newPreset = 'HOSPITAL';
      break;

    case 'PATIENT_HANDOVER':
    case 'COMPLETED':
      updatedAmbulance.speedKmh = 0;
      updatedAmbulance.rearDoorsOpen = true;
      updatedHospitalIntake = {
        scanStatus: 'COMPLETE',
        doctorAccessGranted: true,
        scannedAt: updatedHospitalIntake.scannedAt ?? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      updatedPatient.statusText = 'Simulated handover complete; no adverse event is scripted in this demo.';
      newPreset = 'PATIENT';
      break;

    default:
      break;
  }

  return {
    ...current,
    currentStage: targetStage,
    stageElapsedSeconds: 0,
    patient: updatedPatient,
    cameraPreset: newPreset,
    ambulance: updatedAmbulance,
    sensors: updatedSensors,
    equipment: updatedEquipment,
    medicalDevices: updatedMedicalDevices,
    bodyScan: updatedBodyScan,
    reportState: updatedReportState,
    doctorReview: updatedDoctorReview,
    hospitalNotification: updatedHospitalNotification,
    hospitalIntake: updatedHospitalIntake,
    hospital: updatedHospital,
  };
};

const applyStageProgress = (
  current: DigitalTwinState,
  stage: SimulationStage,
  elapsedSeconds: number,
): DigitalTwinState => {
  if (stage === 'BODY_SCAN') {
    const duration = STAGE_DURATIONS.BODY_SCAN || 8;
    const progress = Math.min(1, Math.max(0, elapsedSeconds / duration));
    const percent = Math.round(progress * 100);

    let activeRegion: 'NONE' | 'HEAD' | 'CHEST' | 'ABDOMEN' | 'LIMBS' | 'FULL' = 'HEAD';
    if (progress < 0.25) activeRegion = 'HEAD';
    else if (progress < 0.5) activeRegion = 'CHEST';
    else if (progress < 0.75) activeRegion = 'ABDOMEN';
    else if (progress < 1.0) activeRegion = 'LIMBS';
    else activeRegion = 'FULL';

    return {
      ...current,
      bodyScan: {
        stage: 'SCANNING',
        progressPercent: percent,
        activeRegion,
        scanComplete: progress >= 1.0,
        statusLabel: `Scanning ${activeRegion} (${percent}%)`,
      },
    };
  }

  if (stage === 'SENSORS_CONNECT') {
    const duration = STAGE_DURATIONS.SENSORS_CONNECT || 4;
    const progress = Math.min(1, Math.max(0, elapsedSeconds / duration));
    return {
      ...current,
      sensors: {
        ...current.sensors,
        ecgConnected: progress >= 0.2,
        spo2Connected: progress >= 0.35,
        bpConnected: progress >= 0.5,
        tempConnected: progress >= 0.65,
        ivLineConnected: progress >= 0.8,
        signalQualityPercent: Math.round(progress * 98),
      },
      medicalDevices: {
        ...current.medicalDevices,
        ecgMonitor: progress >= 0.2 ? 'CONNECTED' : 'INITIALIZING',
        pulseOximeter: progress >= 0.35 ? 'CONNECTED' : 'INITIALIZING',
        bpMonitor: progress >= 0.5 ? 'CONNECTED' : 'INITIALIZING',
        tempSensor: progress >= 0.65 ? 'CONNECTED' : 'INITIALIZING',
        oxygenSupply: 'CONNECTED',
        defibrillator: 'STANDBY',
        ivEquipment: progress >= 0.8 ? 'CONNECTED' : 'INITIALIZING',
        edgeComputer: 'CONNECTED',
        gpsModule: 'ACTIVE',
      },
    };
  }

  if (stage === 'ABNORMAL_PATTERN') {
    const duration = STAGE_DURATIONS.ABNORMAL_PATTERN || 6;
    const progress = Math.min(1, Math.max(0, elapsedSeconds / duration));
    return {
      ...current,
      reportState: {
        ...current.reportState,
        status: progress >= 0.5 ? 'PROCESSING' : 'PREPARING',
        reportSummary: progress >= 0.5 ? 'Formatting diagnostic report and waveforms...' : 'Compiling telemetry...',
      },
    };
  }

  return current;
};

const buildStageState = (current: DigitalTwinState, targetStage: SimulationStage): DigitalTwinState => {
  const baseline: DigitalTwinState = {
    ...INITIAL_STATE,
    connectionStatus: current.connectionStatus,
    lastSynchronizedAt: current.lastSynchronizedAt,
    playbackState: current.playbackState,
    playbackSpeed: current.playbackSpeed,
    currentScenario: current.currentScenario,
    vitals: current.vitals,
    vitalsHistory: current.vitalsHistory,
    patient: current.patient,
    notifications: current.notifications,
    alerts: current.alerts,
  };
  if (targetStage === 'IDLE') return baseline;

  const targetIndex = STAGE_ORDER.indexOf(targetStage);
  return STAGE_ORDER.slice(0, targetIndex + 1).reduce(applyStageState, baseline);
};

export const DigitalTwinProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<DigitalTwinState>(INITIAL_STATE);
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>('DOCTOR');
  const [currentUserName, setCurrentUserName] = useState('');
  const [activeView, setActiveView] = useState<string>('digitaltwin');

  const lastTickTimeRef = useRef<number>(0);
  const stageElapsedRef = useRef<number>(0);
  const wsRef = useRef<WebSocket | null>(null);
  const backendConnectedRef = useRef(false);
  const lastBackendRevisionRef = useRef(-1);
  const backendRunIdRef = useRef<string | null>(null);
  const snapshotHandlerRef = useRef<(candidate: unknown) => void>(() => undefined);
  // Add Notification Helper
  const addNotification = useCallback((title: string, message: string, type: 'blue' | 'pink' | 'green' | 'red') => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          title,
          message,
          type,
          time: 'Just now',
        },
        ...prev.notifications.slice(0, 19),
      ],
    }));
  }, []);

  const updateDemoPatient = useCallback(async (
    profile: Pick<PatientData, 'name' | 'age' | 'gender' | 'chiefComplaint'>,
  ): Promise<'shared' | 'local'> => {
    const normalizedProfile = {
      name: profile.name.trim(),
      age: profile.age,
      gender: profile.gender.trim(),
      chiefComplaint: profile.chiefComplaint.trim(),
    };
    if (
      !normalizedProfile.name ||
      !normalizedProfile.gender ||
      !normalizedProfile.chiefComplaint ||
      !Number.isInteger(normalizedProfile.age) ||
      normalizedProfile.age < 1 ||
      normalizedProfile.age > 120
    ) {
      throw new Error('Enter a demo name, age from 1 to 120, gender, and scenario description.');
    }

    if (!backendConnectedRef.current) {
      setState((prev) => ({ ...prev, patient: { ...prev.patient, ...normalizedProfile } }));
      return 'local';
    }

    const response = await fetch(`${API_BASE_URL}/api/twins/AMB-001/patient`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(normalizedProfile),
    });
    if (!response.ok) {
      throw new Error(`Could not save the demo patient profile (${response.status}).`);
    }
    snapshotHandlerRef.current(await response.json());
    return 'shared';
  }, []);

  useEffect(() => {
    if (state.currentStage !== 'HOSPITAL_ARRIVAL' || state.hospitalIntake.scanStatus !== 'SCANNING') return;

    const startNotificationTimeout = window.setTimeout(() => {
      addNotification('Simulated intake step started', `The demo advanced the illustrative intake step for ${state.patient.id}.`, 'blue');
    }, 0);
    const scanTimeout = window.setTimeout(() => {
      setState((prev) => ({
        ...prev,
        hospitalIntake: {
          scanStatus: 'COMPLETE',
          doctorAccessGranted: true,
          scannedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      }));
      addNotification('Demo intake step complete', `The simulated intake view for ${state.patient.id} is available in this app only; no external record was shared.`, 'green');
    }, 1800);

    return () => {
      window.clearTimeout(startNotificationTimeout);
      window.clearTimeout(scanTimeout);
    };
  }, [state.currentStage, state.hospitalIntake.scanStatus, state.patient.id, addNotification]);

  // Set Camera Preset
  const setCameraPreset = useCallback((preset: CameraPreset) => {
    setState((prev) => ({ ...prev, cameraPreset: preset }));
  }, []);

  // Set Selected 3D Object
  const setSelected3dObject = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, selected3dObject: id }));
  }, []);

  // Toggles for physical ambulance items
  const toggleRearDoors = useCallback(() => {
    setState((prev) => ({
      ...prev,
      ambulance: {
        ...prev.ambulance,
        rearDoorsOpen: !prev.ambulance.rearDoorsOpen,
      },
    }));
  }, []);

  const toggleStretcher = useCallback(() => {
    setState((prev) => ({
      ...prev,
      ambulance: {
        ...prev.ambulance,
        stretcherExtended: !prev.ambulance.stretcherExtended,
        stretcherLocked: prev.ambulance.stretcherExtended,
      },
    }));
  }, []);

  const toggleCutaway = useCallback(() => {
    setState((prev) => ({
      ...prev,
      ambulance: {
        ...prev.ambulance,
        cutawayActive: !prev.ambulance.cutawayActive,
      },
    }));
  }, []);

  const toggleEmergencyLights = useCallback(() => {
    setState((prev) => ({
      ...prev,
      ambulance: {
        ...prev.ambulance,
        emergencyLightsOn: !prev.ambulance.emergencyLightsOn,
      },
    }));
  }, []);

  // Acknowledge Alert
  const acknowledgeAlert = useCallback((alertId: string) => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)),
    }));
    addNotification('Simulated alert acknowledged', 'This demo acknowledgement is stored in the current app session only.', 'blue');
  }, [addNotification]);

  const acknowledgeDoctorReport = useCallback((notes?: string) => {
    if (state.reportState.status !== 'READY') {
      addNotification('Report Not Ready', 'The simulated report must be ready before it can be reviewed.', 'red');
      return;
    }
    setState((prev) => ({
      ...prev,
      doctorReview: {
        ...prev.doctorReview,
        status: 'ACKNOWLEDGED',
        acknowledgedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        doctorNotes: notes || prev.doctorReview.doctorNotes || 'Doctor reviewed and acknowledged simulated report.',
      },
    }));
    addNotification('Demo review acknowledged', 'This simulated acknowledgement was not sent to a clinician or hospital.', 'blue');
  }, [addNotification, state.reportState.status]);

  const requestDoctorMoreInfo = useCallback(() => {
    if (state.doctorReview.status !== 'READY_FOR_REVIEW') {
      addNotification('Report Not Ready', 'Additional information can be requested after the simulated report is ready for review.', 'red');
      return;
    }
    setState((prev) => ({
      ...prev,
      doctorReview: {
        ...prev.doctorReview,
        moreInfoRequested: true,
      },
    }));
    addNotification('Simulated information request', 'The demo recorded an illustrative request; nothing was sent externally.', 'pink');
  }, [addNotification, state.doctorReview.status]);

  const downloadDemoReport = useCallback(() => {
    if (state.reportState.status !== 'READY') {
      addNotification('Report Not Ready', 'The simulated report has not finished generating.', 'red');
      return;
    }
    downloadReportFile(state);
    addNotification('Report Downloaded', `Downloaded simulation report for ${state.patient.id}.`, 'green');
  }, [addNotification, state]);

  const requestBackendCommand = useCallback((
    path: string,
    body?: { scenario: string; speed: number } | { stage: string },
  ) => {
    if (!backendConnectedRef.current) return;
    void fetch(`${API_BASE_URL}${path}`, {
      method: path.endsWith('/config') ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }).then((response) => {
      if (!response.ok) throw new Error(`Backend command failed (${response.status})`);
      return response.json();
    }).then((snapshot: unknown) => {
      snapshotHandlerRef.current(snapshot);
    }).catch((error: unknown) => {
      addNotification(
        'Backend command failed',
        error instanceof Error ? error.message : 'The backend command could not be completed.',
        'red',
      );
    });
  }, [addNotification]);

  // Jump to specific simulation stage
  const jumpToStage = useCallback((targetStage: SimulationStage) => {
    requestBackendCommand('/api/simulation/stage', { stage: API_STAGES[targetStage] });
    stageElapsedRef.current = 0;
    setState((prev) => {
      const stageState = buildStageState(prev, targetStage);
      return targetStage === 'IDLE' ? { ...stageState, playbackState: 'IDLE' } : stageState;
    });
  }, [requestBackendCommand]);

  // Run complete simulation
  const runCompleteSimulation = useCallback(() => {
    requestBackendCommand('/api/simulation/start', {
      scenario: API_SCENARIOS[state.currentScenario],
      speed: state.playbackSpeed,
    });
    stageElapsedRef.current = 0;
    const scenarioAlert: Partial<Record<ScenarioType, Omit<DigitalTwinState['alerts'][number], 'id' | 'timestamp' | 'acknowledged'>>> = {
      CARDIAC: {
        severity: 'WARNING',
        title: 'Illustrative cardiac-related pattern — demo only',
        message: 'An abnormal-looking synthetic waveform is shown for this demonstration scenario.',
        recommendation: 'Clinical review would be required in a real deployment; this is not a diagnosis or treatment recommendation.',
        source: 'Illustrative simulation scenario',
      },
      RESPIRATORY: {
        severity: 'WARNING',
        title: 'Illustrative respiratory-related pattern — demo only',
        message: 'Synthetic readings are changed for this demonstration scenario.',
        recommendation: 'Clinical review would be required in a real deployment; this is not a diagnosis or treatment recommendation.',
        source: 'Illustrative simulation scenario',
      },
      TRAUMA: {
        severity: 'WARNING',
        title: 'Simulated trauma-monitoring pattern flagged for review.',
        message: 'Synthetic readings changed in the trauma demonstration scenario; no injury is inferred.',
        recommendation: 'Clinical review recommended. This simulation does not infer injuries or provide treatment recommendations.',
        source: 'Deterministic simulation rules',
      },
    };
    const alertContent = scenarioAlert[state.currentScenario];
    setState((prev) => ({
      ...INITIAL_STATE,
      connectionStatus: prev.connectionStatus,
      lastSynchronizedAt: prev.lastSynchronizedAt,
      playbackSpeed: prev.playbackSpeed,
      currentScenario: prev.currentScenario,
      vitals: prev.vitals,
      patient: {
        ...INITIAL_STATE.patient,
        triageCategory: prev.patient.triageCategory,
        chiefComplaint: prev.patient.chiefComplaint,
      },
      notifications: prev.notifications,
      playbackState: 'PLAYING',
      simulationElapsedSeconds: 0,
      currentStage: 'AMBULANCE_APPROACHING',
      stageElapsedSeconds: 0,
      ambulance: {
        ...INITIAL_STATE.ambulance,
        rearDoorsOpen: false,
        stretcherExtended: false,
        stretcherLocked: true,
        speedKmh: 45,
        location: {
          ...INITIAL_STATE.ambulance.location,
          progressPercent: 5,
          etaMinutes: 8,
          etaSeconds: 15,
        },
      },
      alerts: alertContent
        ? [
          {
            id: 'alt-sim-' + Date.now(),
            ...alertContent,
            timestamp: 'Just now',
            acknowledged: false,
          },
        ]
        : [],
    }));
    addNotification('Simulation Started', 'Executing the complete 19-stage Digital Twin demonstration.', 'blue');
  }, [addNotification, requestBackendCommand, state.currentScenario, state.playbackSpeed]);

  const pauseSimulation = useCallback(() => {
    requestBackendCommand('/api/simulation/pause');
    setState((prev) => ({ ...prev, playbackState: 'PAUSED' }));
  }, [requestBackendCommand]);

  const resumeSimulation = useCallback(() => {
    requestBackendCommand('/api/simulation/resume');
    setState((prev) => ({ ...prev, playbackState: 'PLAYING' }));
  }, [requestBackendCommand]);

  const resetSimulation = useCallback(() => {
    requestBackendCommand('/api/simulation/reset');
    clearLocalCoordinationMessages();
    stageElapsedRef.current = 0;
    setState((prev) => ({
      ...INITIAL_STATE,
      currentStage: 'IDLE',
      stageElapsedSeconds: 0,
      playbackState: 'IDLE',
      simulationElapsedSeconds: 0,
      currentScenario: prev.currentScenario,
    }));
    addNotification('Simulation Reset', 'Digital Twin returned to initial baseline state.', 'blue');
  }, [addNotification, requestBackendCommand]);

  const setScenario = useCallback((scenario: ScenarioType) => {
    const scenarioComplaints: Record<ScenarioType, string> = {
      NORMAL: 'Routine observational transit post-minor syncope.',
      CARDIAC: 'Abnormal cardiac-related pattern detected with chest discomfort.',
      RESPIRATORY: 'Simulated acute respiratory distress with wheezing.',
      TRAUMA: 'Blunt trauma evaluation with cervical stabilization.',
      RECOVERY: 'Recovery demonstration profile selected; values are synthetic and do not represent clinical treatment.',
    };
    requestBackendCommand('/api/simulation/config', {
      scenario: API_SCENARIOS[scenario],
      speed: state.playbackSpeed,
    });
    setState((prev) => {
      let vitals = { ...prev.vitals };
      let triageCategory: 'GREEN' | 'YELLOW' | 'RED' = 'YELLOW';
      let chiefComplaint = '';

      switch (scenario) {
        case 'NORMAL':
          vitals = {
            ...vitals,
            heartRate: 74,
            spo2: 99,
            bloodPressureSystolic: 118,
            bloodPressureDiastolic: 76,
            temperature: 36.7,
            respiratoryRate: 14,
          };
          triageCategory = 'GREEN';
          chiefComplaint = 'Routine observational transit post-minor syncope.';
          break;
        case 'CARDIAC':
          vitals = {
            ...vitals,
            heartRate: 136,
            spo2: 91,
            bloodPressureSystolic: 92,
            bloodPressureDiastolic: 60,
            temperature: 37.8,
            respiratoryRate: 24,
          };
          triageCategory = 'RED';
          chiefComplaint = 'Abnormal cardiac-related pattern detected with chest discomfort.';
          break;
        case 'RESPIRATORY':
          vitals = {
            ...vitals,
            heartRate: 112,
            spo2: 87,
            bloodPressureSystolic: 138,
            bloodPressureDiastolic: 88,
            temperature: 38.2,
            respiratoryRate: 32,
          };
          triageCategory = 'RED';
          chiefComplaint = 'Simulated acute respiratory distress with wheezing.';
          break;
        case 'TRAUMA':
          vitals = {
            ...vitals,
            heartRate: 122,
            spo2: 94,
            bloodPressureSystolic: 98,
            bloodPressureDiastolic: 62,
            temperature: 36.4,
            respiratoryRate: 22,
          };
          triageCategory = 'RED';
          chiefComplaint = 'Blunt trauma evaluation with cervical stabilization.';
          break;
        case 'RECOVERY':
          vitals = {
            ...vitals,
            heartRate: 80,
            spo2: 98,
            bloodPressureSystolic: 122,
            bloodPressureDiastolic: 80,
            temperature: 36.9,
            respiratoryRate: 16,
          };
          triageCategory = 'GREEN';
          chiefComplaint = 'Recovery demonstration profile selected; values are synthetic and do not represent clinical treatment.';
          break;
      }

      return {
        ...prev,
        currentScenario: scenario,
        vitals,
        patient: {
          ...prev.patient,
          triageCategory,
          chiefComplaint,
        },
      };
    });
    void updateDemoPatient({
      ...state.patient,
      chiefComplaint: scenarioComplaints[scenario],
    }).catch((error: unknown) => {
      addNotification(
        'Patient profile sync failed',
        error instanceof Error ? error.message : 'The patient profile could not be synchronized.',
        'red',
      );
    });
    addNotification('Scenario Updated', `Switched simulation profile to ${scenario}.`, 'pink');
  }, [addNotification, requestBackendCommand, state.patient, state.playbackSpeed, updateDemoPatient]);

  const setPlaybackSpeed = useCallback((speed: number) => {
    requestBackendCommand('/api/simulation/config', {
      scenario: API_SCENARIOS[state.currentScenario],
      speed,
    });
    setState((prev) => ({ ...prev, playbackSpeed: speed }));
  }, [requestBackendCommand, state.currentScenario]);

  // Main Simulation Timeline & Physiological Loop
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const dt = (now - lastTickTimeRef.current) / 1000;
      lastTickTimeRef.current = now;
      if (backendConnectedRef.current) return;

      setState((prev) => {
        if (prev.playbackState !== 'PLAYING') {
          return prev;
        }

        const effectiveDt = Math.min(dt, 0.25) * prev.playbackSpeed;
        let nextStage = prev.currentStage;
        let nextStageElapsed = prev.stageElapsedSeconds;
        let stageState = prev;

        if (!backendConnectedRef.current) {
          stageElapsedRef.current += effectiveDt;
          const currentStageDuration = STAGE_DURATIONS[prev.currentStage] ?? 5;
          if (stageElapsedRef.current >= currentStageDuration) {
            stageElapsedRef.current = 0;
            const currentIndex = STAGE_ORDER.indexOf(prev.currentStage);
            if (currentIndex >= 0 && currentIndex < STAGE_ORDER.length - 1) {
              nextStage = STAGE_ORDER[currentIndex + 1];
            } else if (currentIndex === STAGE_ORDER.length - 1) {
              return {
                ...prev,
                playbackState: 'IDLE',
                currentStage: 'COMPLETED',
                stageElapsedSeconds: 0,
              };
            }
          }
          stageState = nextStage !== prev.currentStage ? applyStageState(prev, nextStage) : prev;
          nextStageElapsed = stageElapsedRef.current;
          stageState = applyStageProgress(stageState, nextStage, nextStageElapsed);
        }

        // Physiological vital modulation with subtle natural noise
        const noise = (Math.sin(now * 0.003) * 0.8);
        let targetHR = prev.vitals.heartRate;
        let targetSpO2 = prev.vitals.spo2;

        if (nextStage === 'ABNORMAL_PATTERN' || nextStage === 'DOCTOR_ALERTED' || nextStage === 'HOSPITAL_PREPARING') {
          if (prev.currentScenario === 'CARDIAC') {
            targetHR = 136 + noise;
            targetSpO2 = 91 + (Math.cos(now * 0.002) * 0.4);
          } else if (prev.currentScenario === 'RESPIRATORY') {
            targetHR = 114 + noise;
            targetSpO2 = 87 + (Math.cos(now * 0.002) * 0.5);
          }
        } else if (nextStage === 'PATIENT_HANDOVER' || nextStage === 'COMPLETED') {
          targetHR = 88 + noise;
          targetSpO2 = 97;
        }

        // Smooth location / ETA update
        const progressDelta = effectiveDt * 1.5;
        const newProgress = Math.min(100, stageState.ambulance.location.progressPercent + progressDelta);
        const remainingFraction = (100 - newProgress) / 100;
        const etaTotalSec = Math.max(0, Math.floor(remainingFraction * 400));
        const etaMinutes = Math.floor(etaTotalSec / 60);
        const etaSeconds = etaTotalSec % 60;
        const nextVitals = backendConnectedRef.current
          ? stageState.vitals
          : {
            ...stageState.vitals,
            heartRate: Math.round(targetHR * 10) / 10,
            spo2: Math.min(100, Math.max(70, Math.round(targetSpO2 * 10) / 10)),
            timestamp: now,
          };
        const lastSample = stageState.vitalsHistory.at(-1);
        const hasConnectedVitalsSensor = stageState.sensors.ecgConnected ||
          stageState.sensors.spo2Connected ||
          stageState.sensors.bpConnected ||
          stageState.sensors.tempConnected;
        const vitalsHistory = hasConnectedVitalsSensor && (!lastSample || now - lastSample.timestamp >= 1000)
          ? [...stageState.vitalsHistory, nextVitals].slice(-120)
          : stageState.vitalsHistory;

        return {
          ...stageState,
          simulationElapsedSeconds: backendConnectedRef.current
            ? stageState.simulationElapsedSeconds
            : stageState.simulationElapsedSeconds + effectiveDt,
          currentStage: nextStage,
          stageElapsedSeconds: nextStageElapsed,
          vitals: nextVitals,
          vitalsHistory,
          ambulance: {
            ...stageState.ambulance,
            speedKmh: nextStage === 'HOSPITAL_ARRIVAL' ? 0 : stageState.ambulance.speedKmh,
            rearDoorsOpen: nextStage === 'HOSPITAL_ARRIVAL' ? true : stageState.ambulance.rearDoorsOpen,
            stretcherExtended: nextStage === 'HOSPITAL_ARRIVAL' ? true : stageState.ambulance.stretcherExtended,
            cutawayActive: nextStage === 'HOSPITAL_ARRIVAL' ? true : stageState.ambulance.cutawayActive,
            location: {
              ...stageState.ambulance.location,
              progressPercent: Math.round(newProgress * 10) / 10,
              etaMinutes,
              etaSeconds,
              distanceRemainingKm: Math.round(remainingFraction * 5.2 * 10) / 10,
            },
          },
        };
      });

    };

    lastTickTimeRef.current = Date.now();
    const intervalId = window.setInterval(tick, 100);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  // One WebSocket per provider; snapshots are validated and ordered by run and revision.
  useEffect(() => {
    const apiBase = API_BASE_URL;
    const socketBase = WS_BASE_URL;
    let reconnectTimeout: number | undefined;
    let initialConnectTimeout: number | undefined;
    let staleTimeout: number | undefined;
    let disposed = false;
    let retryDelay = 1000;

    const markConnection = (status: DigitalTwinState['connectionStatus'], synchronizedAt: string) => {
      setState((prev) => ({ ...prev, connectionStatus: status, lastSynchronizedAt: synchronizedAt }));
    };

    if (!apiBase || !socketBase) {
      markConnection('OFFLINE', 'Static demo · backend is not configured');
      return () => {
        disposed = true;
        backendConnectedRef.current = false;
        snapshotHandlerRef.current = () => undefined;
      };
    }

    const applySnapshot = (candidate: unknown) => {
      if (!candidate || typeof candidate !== 'object') return;
      const message = candidate as {
        type?: unknown;
        schemaVersion?: unknown;
        runId?: unknown;
        revision?: unknown;
        serverTimestamp?: unknown;
        state?: {
          patient?: { profile?: Record<string, unknown>; vitals?: Record<string, unknown> };
          simulation?: Record<string, unknown>;
        };
      };
      const vitals = message.state?.patient?.vitals;
      const profile = message.state?.patient?.profile;
      const backendPatientProfile = profile === undefined
        ? null
        : isBackendPatientProfile(profile)
          ? profile
          : undefined;
      const simulation = message.state?.simulation;
      if (
        message.type !== 'twin.snapshot' ||
        message.schemaVersion !== 2 ||
        typeof message.runId !== 'string' ||
        message.runId.trim().length === 0 ||
        typeof message.revision !== 'number' ||
        !Number.isInteger(message.revision) ||
        !vitals ||
        typeof vitals !== 'object'
      ) {
        markConnection('RECONNECTING', 'Rejected malformed backend snapshot');
        return;
      }
      if (backendPatientProfile === undefined) {
        markConnection('RECONNECTING', 'Rejected backend snapshot with an invalid patient profile');
        return;
      }

      const isWithinRange = (value: unknown, min: number, max: number): value is number =>
        typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
      const currentStage = typeof simulation?.currentStage === 'string'
        ? FRONTEND_STAGES[simulation.currentStage] ?? null
        : null;
      const stageElapsedSeconds = currentStage !== null &&
        isWithinRange(simulation?.stageElapsedSeconds, 0, STAGE_DURATIONS[currentStage])
        ? simulation.stageElapsedSeconds
        : null;
      if (currentStage === null || stageElapsedSeconds === null) {
        markConnection('RECONNECTING', 'Rejected backend snapshot with an invalid simulation stage');
        return;
      }
      const heartRate = isWithinRange(vitals.heartRateBpm, 0, 300) ? vitals.heartRateBpm : null;
      const spo2 = isWithinRange(vitals.spo2Percent, 0, 100) ? vitals.spo2Percent : null;
      const bloodPressureSystolic = isWithinRange(vitals.systolicMmHg, 0, 350) ? vitals.systolicMmHg : null;
      const bloodPressureDiastolic = isWithinRange(vitals.diastolicMmHg, 0, 250) ? vitals.diastolicMmHg : null;
      const temperature = isWithinRange(vitals.temperatureCelsius, 20, 50) ? vitals.temperatureCelsius : null;
      const respiratoryRate = isWithinRange(vitals.respiratoryRatePerMinute, 0, 120)
        ? vitals.respiratoryRatePerMinute
        : null;
      if (
        heartRate === null ||
        spo2 === null ||
        bloodPressureSystolic === null ||
        bloodPressureDiastolic === null ||
        temperature === null ||
        respiratoryRate === null
      ) {
        markConnection('RECONNECTING', 'Rejected backend snapshot with out-of-range vitals');
        return;
      }
      if (message.runId !== backendRunIdRef.current) {
        backendRunIdRef.current = message.runId;
        lastBackendRevisionRef.current = -1;
      }
      if (message.revision <= lastBackendRevisionRef.current) return;
      const playbackState = simulation?.status === 'running'
        ? 'PLAYING'
        : simulation?.status === 'paused'
          ? 'PAUSED'
          : simulation?.status === 'idle' || simulation?.status === 'completed'
            ? 'IDLE'
            : null;
      const scenario = (Object.entries(API_SCENARIOS).find(([, value]) => value === simulation?.scenario)?.[0]
        ?? null) as ScenarioType | null;
      const scenarioTriageCategory = scenario === null
        ? null
        : scenario === 'NORMAL' || scenario === 'RECOVERY'
          ? 'GREEN'
          : 'RED';
      const stageIndex = STAGE_ORDER.indexOf(currentStage);
      const routeStageIndex = STAGE_ORDER.indexOf('AMBULANCE_EN_ROUTE');
      const routeProgressPercent = stageIndex < routeStageIndex
        ? 8
        : stageIndex === routeStageIndex
          ? 8 + (stageElapsedSeconds / STAGE_DURATIONS.AMBULANCE_EN_ROUTE) * 92
          : 100;
      const etaRemainingSeconds = Math.ceil(((100 - routeProgressPercent) / 92) * 554);
      const speedKmh = simulation?.status === 'running'
        ? currentStage === 'AMBULANCE_APPROACHING'
          ? 35
          : currentStage === 'AMBULANCE_EN_ROUTE'
            ? 62
            : 0
        : 0;
      lastBackendRevisionRef.current = message.revision;
      backendConnectedRef.current = true;
      retryDelay = 1000;
      if (staleTimeout !== undefined) window.clearTimeout(staleTimeout);
      staleTimeout = window.setTimeout(() => {
        backendConnectedRef.current = false;
        markConnection('OFFLINE', 'Backend snapshot is stale');
      }, 5000);
      stageElapsedRef.current = stageElapsedSeconds;

      setState((prev) => {
        const stageState = currentStage !== prev.currentStage
          ? applyStageState(prev, currentStage)
          : prev;
        const progressedStageState = applyStageProgress(stageState, currentStage, stageElapsedSeconds);
        const synchronizedAt = Date.now();
        const synchronizedVitals = {
          ...progressedStageState.vitals,
          heartRate,
          spo2,
          bloodPressureSystolic,
          bloodPressureDiastolic,
          temperature,
          respiratoryRate,
          timestamp: synchronizedAt,
        };
        const lastSample = progressedStageState.vitalsHistory.at(-1);
        const hasConnectedVitalsSensor = progressedStageState.sensors.ecgConnected ||
          progressedStageState.sensors.spo2Connected ||
          progressedStageState.sensors.bpConnected ||
          progressedStageState.sensors.tempConnected;
        const vitalsHistory = hasConnectedVitalsSensor && (!lastSample || synchronizedAt - lastSample.timestamp >= 1000)
          ? [...progressedStageState.vitalsHistory, synchronizedVitals].slice(-120)
          : progressedStageState.vitalsHistory;
        return {
          ...progressedStageState,
          connectionStatus: 'LIVE',
          lastSynchronizedAt: typeof message.serverTimestamp === 'string' ? message.serverTimestamp : 'Just now',
          currentStage,
          stageElapsedSeconds,
          ...(playbackState ? { playbackState } : {}),
          ...(scenario ? { currentScenario: scenario } : {}),
          ...(simulation && (simulation.speed === 0.5 || simulation.speed === 1 || simulation.speed === 2)
            ? { playbackSpeed: simulation.speed }
            : {}),
          patient: {
          ...progressedStageState.patient,
          ...(backendPatientProfile ?? {}),
          ...(scenarioTriageCategory ? { triageCategory: scenarioTriageCategory } : {}),
          },
          ambulance: {
            ...progressedStageState.ambulance,
            speedKmh,
            location: {
              ...progressedStageState.ambulance.location,
              progressPercent: Math.round(routeProgressPercent * 10) / 10,
              etaMinutes: Math.floor(etaRemainingSeconds / 60),
              etaSeconds: etaRemainingSeconds % 60,
              distanceRemainingKm: Math.round(((100 - routeProgressPercent) / 100) * 4.5 * 10) / 10,
            },
          },
          vitals: synchronizedVitals,
          vitalsHistory,
          ...(typeof simulation?.elapsedSeconds === 'number' && Number.isFinite(simulation.elapsedSeconds)
            ? { simulationElapsedSeconds: simulation.elapsedSeconds }
            : {}),
        };
      });
      snapshotHandlerRef.current = applySnapshot;
    };

    const connect = () => {
      if (disposed) return;
      markConnection('RECONNECTING', 'Connecting to backend...');
      try {
        const socket = new WebSocket(`${socketBase}/ws/twins/AMB-001`);
        wsRef.current = socket;
        socket.onopen = async () => {
          retryDelay = 1000;
          try {
            const response = await fetch(`${apiBase}/api/twins/AMB-001`);
            if (!response.ok) throw new Error(`Snapshot request failed (${response.status})`);
            applySnapshot(await response.json());
          } catch (error) {
            markConnection('RECONNECTING', error instanceof Error ? error.message : 'Snapshot request failed');
          }
        };
        socket.onmessage = (event) => {
          try {
            applySnapshot(JSON.parse(event.data));
          } catch {
            markConnection('RECONNECTING', 'Received an invalid backend message');
          }
        };
        socket.onclose = () => {
          backendConnectedRef.current = false;
          if (disposed) return;
          markConnection('OFFLINE', 'Last backend snapshot may be stale; local demo available');
          const jitter = Math.random() * 500;
          reconnectTimeout = window.setTimeout(connect, retryDelay + jitter);
          retryDelay = Math.min(retryDelay * 2, 30000);
        };
        socket.onerror = () => socket.close();
      } catch (error) {
        backendConnectedRef.current = false;
        markConnection('OFFLINE', error instanceof Error ? error.message : 'Backend connection failed');
        reconnectTimeout = window.setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30000);
      }
    };

    initialConnectTimeout = window.setTimeout(connect, 0);
    return () => {
      disposed = true;
      if (initialConnectTimeout !== undefined) window.clearTimeout(initialConnectTimeout);
      if (reconnectTimeout !== undefined) window.clearTimeout(reconnectTimeout);
      if (staleTimeout !== undefined) window.clearTimeout(staleTimeout);
      backendConnectedRef.current = false;
      snapshotHandlerRef.current = () => undefined;
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, []);

  return (
    <DigitalTwinContext.Provider
      value={{
        state,
        currentUserRole,
        setCurrentUserRole,
        currentUserName,
        setCurrentUserName,
        updateDemoPatient,
        activeView,
        setActiveView,
        runCompleteSimulation,
        pauseSimulation,
        resumeSimulation,
        resetSimulation,
        jumpToStage,
        setScenario,
        setPlaybackSpeed,
        setCameraPreset,
        setSelected3dObject,
        toggleRearDoors,
        toggleStretcher,
        toggleCutaway,
        toggleEmergencyLights,
        acknowledgeAlert,
        addNotification,
        acknowledgeDoctorReport,
        requestDoctorMoreInfo,
        downloadDemoReport,
      }}
    >
      {children}
    </DigitalTwinContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useDigitalTwin = () => {
  const context = useContext(DigitalTwinContext);
  if (!context) {
    throw new Error('useDigitalTwin must be used within a DigitalTwinProvider');
  }
  return context;
};
