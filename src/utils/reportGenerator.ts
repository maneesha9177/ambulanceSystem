import type { DigitalTwinState } from '../types/digitalTwin';
import type { CoordinationMessage, HospitalWorkflowSnapshot } from '../hooks/useSharedWorkflow';
import { getSimulationAnalysis } from './simulationAnalysis';

export interface ReportExtras {
  coordinationMessages?: CoordinationMessage[];
  hospitalWorkflow?: HospitalWorkflowSnapshot | null;
}

const SIMULATION_STAGES: DigitalTwinState['currentStage'][] = [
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

export function generateReportText(state: DigitalTwinState, extras: ReportExtras = {}): string {
  const dateStr = state.reportState.generatedAt ?? 'Not generated';
  const stageIndex = SIMULATION_STAGES.indexOf(state.currentStage);
  const analysis = getSimulationAnalysis(state);
  const timeline = SIMULATION_STAGES.map((stage, index) => {
    const status = index < stageIndex ? 'COMPLETED' : index === stageIndex ? 'CURRENT' : 'PENDING';
    return `- ${stage}: ${status}`;
  }).join('\n');
  const vitalsHistory = state.vitalsHistory.length > 0
    ? state.vitalsHistory.map((sample) =>
      `- ${new Date(sample.timestamp).toLocaleString()}: HR ${Math.round(sample.heartRate)} BPM; SpO2 ${Math.round(sample.spo2)}%; BP ${Math.round(sample.bloodPressureSystolic)}/${Math.round(sample.bloodPressureDiastolic)} mmHg; RR ${Math.round(sample.respiratoryRate)}/min; Temp ${sample.temperature.toFixed(1)} C`
    ).join('\n')
    : 'No simulated vitals history has been recorded.';
  const consultationHistory = extras.coordinationMessages?.length
    ? extras.coordinationMessages.map((message) => {
      const body = message.kind === 'DOCTOR_ADVICE'
        ? [
          message.clinicalObservations && `Observations: ${message.clinicalObservations}`,
          message.conditionAssessment && `Assessment: ${message.conditionAssessment}`,
          message.simulatedAdvice && `Simulated doctor care plan: ${message.simulatedAdvice}`,
          message.immediateCareInstructions && `Instructions: ${message.immediateCareInstructions}`,
          message.consultationNotes && `Notes: ${message.consultationNotes}`,
        ].filter(Boolean).join('\n  ')
        : message.content ?? '';
      return `- ${new Date(message.createdAt).toLocaleString()} | ${message.senderRole} to ${message.recipientRole} | ${message.status}\n  ${body}`;
    }).join('\n')
    : 'No shared consultation messages are available for this simulation run.';
  const activeAlerts = state.alerts.length
    ? state.alerts.map((alert) => `- ${alert.timestamp} | ${alert.severity} | ${alert.title}: ${alert.message}`).join('\n')
    : 'No simulated event flags are active.';
  const hospitalWorkflow = extras.hospitalWorkflow
    ? `Notification: ${extras.hospitalWorkflow.notificationStatus}\nMedical Team: ${extras.hospitalWorkflow.teamStatus}\nArrival / Handover: ${extras.hospitalWorkflow.arrivalStatus}`
    : 'Hospital workflow service unavailable; no shared workflow status was included.';

  return `================================================================================
SMARTCARE SIMULATION REPORT — EMERGENCY DIGITAL TWIN
================================================================================
Generated At:      ${dateStr}
Report ID:         ${state.reportState.reportId}
Report Type:       Simulated Emergency Monitoring Report
Scenario:          ${state.currentScenario}
Playback State:    ${state.playbackState} (Speed: ${state.playbackSpeed}x)
Current Stage:     ${state.currentStage}

--------------------------------------------------------------------------------
PATIENT INFORMATION (DEMONSTRATION PLACEHOLDER)
--------------------------------------------------------------------------------
Patient ID:        ${state.patient.id}
Name:              ${state.patient.name}
Age / Sex:         ${state.patient.age} / ${state.patient.gender}
Blood Type:        ${state.patient.bloodType}
Weight:            ${state.patient.weightKg} kg
Triage Category:   ${state.patient.triageCategory}
Chief Complaint:   ${state.patient.chiefComplaint}
Journey Status:    ${state.patient.statusText}

--------------------------------------------------------------------------------
SIMULATED BODY SCAN STATUS
--------------------------------------------------------------------------------
Scan Stage:        ${state.bodyScan.stage}
Progress:          ${state.bodyScan.progressPercent}%
Active Region:     ${state.bodyScan.activeRegion}
Scan Complete:     ${state.bodyScan.scanComplete ? 'YES (100%)' : 'NO / IN PROGRESS'}
Scan Note:         Simulated scanning sequence for visual demonstration only.
                   Not a real CT, MRI, or diagnostic imaging scanner.

--------------------------------------------------------------------------------
SIMULATED PHYSIOLOGICAL MEASUREMENTS
--------------------------------------------------------------------------------
Heart Rate:        ${state.sensors.ecgConnected ? `${Math.round(state.vitals.heartRate)} BPM` : 'WAITING FOR SENSOR'}
SpO2 Saturation:   ${state.sensors.spo2Connected ? `${Math.round(state.vitals.spo2)} %` : 'WAITING FOR SENSOR'}
Blood Pressure:    ${state.sensors.bpConnected ? `${Math.round(state.vitals.bloodPressureSystolic)}/${Math.round(state.vitals.bloodPressureDiastolic)} mmHg` : 'WAITING FOR SENSOR'}
Temperature:       ${state.sensors.tempConnected ? `${state.vitals.temperature.toFixed(1)} °C` : 'WAITING FOR SENSOR'}
Respiratory Rate:  ${state.sensors.ecgConnected ? `${Math.round(state.vitals.respiratoryRate)} breaths/min` : 'WAITING FOR SENSOR'}
Data Status:       ${state.sensors.ecgConnected ? 'SIMULATED READINGS ACTIVE' : 'WAITING FOR SENSORS'}

--------------------------------------------------------------------------------
AMBULANCE & MEDICAL EQUIPMENT STATUS
--------------------------------------------------------------------------------
Ambulance ID:      ${state.ambulance.id} (${state.ambulance.callSign})
Lead Paramedic:    ${state.ambulance.paramedicLead}
Driver:            ${state.ambulance.driverName}
Corridor Location: ${state.ambulance.location.corridor}
Destination:       ${state.ambulance.location.destination}
Transit ETA:       ${state.ambulance.location.etaMinutes}m ${state.ambulance.location.etaSeconds}s
Oxygen Capacity:   ${state.ambulance.oxygenLevelPercent}% (Onboard Medical Gas Tank)
Battery Reserve:   ${state.ambulance.batteryPercent}%

Equipment Lifecycle:
- ECG Monitor:            ${state.medicalDevices.ecgMonitor}
- Pulse Oximeter:         ${state.medicalDevices.pulseOximeter}
- Blood Pressure System:  ${state.medicalDevices.bpMonitor}
- Temperature Sensor:     ${state.medicalDevices.tempSensor}
- Oxygen Supply Delivery: ${state.medicalDevices.oxygenSupply}
- Defibrillator & Pacer:  ${state.medicalDevices.defibrillator}
- IV Infusion Pump:       ${state.medicalDevices.ivEquipment}
- Edge Computing Gateway: ${state.medicalDevices.edgeComputer}
- GPS Corridor Module:    ${state.medicalDevices.gpsModule}

--------------------------------------------------------------------------------
RECEIVING HOSPITAL COORDINATION
--------------------------------------------------------------------------------
Receiving Facility:    ${state.hospital.hospitalName}
Emergency Department:  ${state.hospital.emergencyDepartment}
Cardiology / Cath Lab: ${state.hospital.cardiologyUnit}
Intensive Care Unit:   ${state.hospital.intensiveCareUnit}
Assigned Trauma Bay:   ${state.hospital.traumaBayAssigned}
Attending Physician:   ${state.hospital.receivingPhysician}
Readiness Score:       ${state.hospital.readinessScorePercent}%
Hospital Notification: ${state.hospitalNotification.received ? `RECEIVED (${state.hospitalNotification.receivedAt || 'Active'})` : 'STANDBY'}
Shared Workflow Status:
${hospitalWorkflow}

--------------------------------------------------------------------------------
SIMULATED SCENARIO ANALYSIS · NOT A DIAGNOSIS
--------------------------------------------------------------------------------
Analysis Status:    ${analysis.status}
Scenario Label:     ${analysis.riskLabel}
Summary:            ${analysis.summary}
${analysis.systems.map((system) => `- ${system.label}: ${system.status}`).join('\n')}

--------------------------------------------------------------------------------
SIMULATED VITALS HISTORY
--------------------------------------------------------------------------------
${vitalsHistory}

--------------------------------------------------------------------------------
SHARED DOCTOR / NURSE CONSULTATION HISTORY · SIMULATED
--------------------------------------------------------------------------------
${consultationHistory}

--------------------------------------------------------------------------------
SIMULATED EVENT FLAGS · NOT CLINICAL ALERTS
--------------------------------------------------------------------------------
${activeAlerts}

--------------------------------------------------------------------------------
SIMULATION TIMELINE
--------------------------------------------------------------------------------
${timeline}

--------------------------------------------------------------------------------
DOCTOR REVIEW & CLINICAL DECISION SUPPORT
--------------------------------------------------------------------------------
Report Delivery:   ${state.doctorReview.status === 'WAITING' ? 'Not yet available to the demo doctor' : 'Available to the demo doctor inside this app only'}
Review Status:     ${state.doctorReview.status}
Reviewing Doctor:  ${state.doctorReview.reviewedBy}
Acknowledged At:   ${state.doctorReview.acknowledgedAt || 'Pending clinical review'}
Doctor Notes:      ${state.doctorReview.doctorNotes}
Additional Info:   ${state.doctorReview.moreInfoRequested ? 'Requested by Attending Doctor' : 'None requested'}

--------------------------------------------------------------------------------
MANDATORY DEMONSTRATION DISCLAIMER
--------------------------------------------------------------------------------
"This is a software demonstration using simulated values. It is not a real medical
report and must not be used for diagnosis or treatment. All telemetry, waveforms,
patient identities, and hospital communications are synthetically generated for
research, engineering, and user-experience demonstration purposes only."
================================================================================
`;
}

export function downloadReportFile(state: DigitalTwinState, extras: ReportExtras = {}): void {
  const reportText = generateReportText(state, extras);
  const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SmartCare_Demo_Report_${state.patient.id}_${state.currentScenario.toLowerCase()}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
