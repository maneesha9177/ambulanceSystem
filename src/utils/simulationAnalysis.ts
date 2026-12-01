import type { DigitalTwinState, ScenarioType } from '../types/digitalTwin';

export interface SimulationAnalysis {
  status: 'WAITING' | 'SCANNING' | 'ANALYZING' | 'COMPLETE';
  riskLabel: 'ROUTINE PROFILE' | 'ELEVATED DEMO PROFILE';
  summary: string;
  systems: Array<{ label: string; status: string }>;
}

const SCENARIO_SUMMARIES: Record<ScenarioType, string> = {
  NORMAL: 'Baseline demonstration profile selected. No abnormal pattern is asserted by this scenario.',
  CARDIAC: 'Cardiac-pattern demonstration profile selected to exercise monitoring and consultation workflow.',
  RESPIRATORY: 'Respiratory-pattern demonstration profile selected to exercise monitoring and consultation workflow.',
  TRAUMA: 'Trauma-pattern demonstration profile selected to exercise the transport workflow.',
  RECOVERY: 'Recovery demonstration profile selected to show changing synthetic values over time.',
};

export function getSimulationAnalysis(state: DigitalTwinState): SimulationAnalysis {
  const isScanning = state.currentStage === 'BODY_SCAN' && state.bodyScan.stage === 'SCANNING';
  const isAnalyzing = state.bodyScan.scanComplete && state.reportState.status !== 'READY';
  const isComplete = state.reportState.status === 'READY';
  const sensorStatus = (connected: boolean) => connected ? 'SIMULATED SIGNAL' : 'WAITING FOR DEMO STAGE';

  return {
    status: isScanning ? 'SCANNING' : isComplete ? 'COMPLETE' : isAnalyzing ? 'ANALYZING' : 'WAITING',
    riskLabel: state.currentScenario === 'NORMAL' || state.currentScenario === 'RECOVERY'
      ? 'ROUTINE PROFILE'
      : 'ELEVATED DEMO PROFILE',
    summary: SCENARIO_SUMMARIES[state.currentScenario],
    systems: [
      { label: 'Cardiovascular', status: sensorStatus(state.sensors.ecgConnected) },
      { label: 'Respiratory', status: sensorStatus(state.sensors.spo2Connected) },
      { label: 'Neurological', status: state.bodyScan.scanComplete ? 'VISUAL ONLY' : 'QUEUED' },
      { label: 'Blood oxygen', status: sensorStatus(state.sensors.spo2Connected) },
      { label: 'Body temperature', status: sensorStatus(state.sensors.tempConnected) },
      { label: 'Other simulated vitals', status: sensorStatus(state.sensors.bpConnected) },
    ],
  };
}
