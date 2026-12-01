import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import type { ScenarioType, SimulationStage } from '../types/digitalTwin';
import { DigitalTwinCanvas } from '../components/DigitalTwinCanvas';
import { ECGMonitor } from '../components/ECGMonitor';
import { RouteCorridorMap } from '../components/RouteCorridorMap';
import { ConsultationPanel } from '../components/ConsultationPanel';
import { getSimulationAnalysis } from '../utils/simulationAnalysis';
import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  Clock3,
  HeartPulse,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Stethoscope,
  Truck,
  UserRound,
  Wind,
} from 'lucide-react';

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

const JOURNEY_STEPS = [
  { title: 'Patient entry', subtitle: 'Identity & intake', icon: UserRound, view: 'patient', first: 0, last: 7 },
  { title: 'Virtual scan', subtitle: 'Illustrative body scan', icon: ScanLine, view: 'patient', first: 8, last: 8 },
  { title: 'Digital Twin', subtitle: 'Analysis & monitoring', icon: Activity, view: 'digitaltwin', first: 9, last: 12 },
  { title: 'Doctor review', subtitle: 'Remote consultation', icon: Stethoscope, view: 'doctor', first: 13, last: 14 },
  { title: 'Ambulance journey', subtitle: 'Route & live status', icon: Truck, view: 'ambulance', first: 15, last: 16 },
  { title: 'Hospital handover', subtitle: 'Arrival & transfer', icon: Building2, view: 'hospital', first: 17, last: 18 },
] as const;

const SCENARIOS: ScenarioType[] = ['NORMAL', 'CARDIAC', 'RESPIRATORY', 'TRAUMA', 'RECOVERY'];

const formatStage = (stage: SimulationStage) => (
  stage === 'IDLE' ? 'Ready to start' : stage.replace(/_/g, ' ')
);

export const DashboardPage: React.FC = () => {
  const {
    state,
    runCompleteSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    setScenario,
    setPlaybackSpeed,
    setActiveView,
    setCameraPreset,
  } = useDigitalTwin();
  const { patient, vitals, ambulance, bodyScan, doctorReview, hospitalNotification, hospital } = state;
  const currentStageIndex = STAGE_ORDER.indexOf(state.currentStage);
  const analysis = getSimulationAnalysis(state);
  const progressPercent = currentStageIndex < 0
    ? 0
    : Math.round(((currentStageIndex + 1) / STAGE_ORDER.length) * 100);
  const activeWorkflowIndex = state.currentStage === 'COMPLETED'
    ? JOURNEY_STEPS.length - 1
    : Math.max(0, JOURNEY_STEPS.findIndex(
      (step) => currentStageIndex >= step.first && currentStageIndex <= step.last,
    ));
  const routeProgress = currentStageIndex < 0 ? 0 : progressPercent;
  const monitoringReady = state.sensors.ecgConnected || state.sensors.spo2Connected;
  const connectionLabel = state.connectionStatus === 'LIVE'
    ? 'BACKEND CONNECTED'
    : state.connectionStatus === 'RECONNECTING'
      ? 'RECONNECTING'
      : state.connectionStatus === 'OFFLINE'
        ? 'OFFLINE DEMO'
        : 'LOCAL SIMULATION';

  return (
    <div className="smartcare-dashboard">
      <header className="dashboard-heading">
        <div>
          <span className="dashboard-kicker">AI-ENABLED EMERGENCY SIMULATION</span>
          <h2>SMARTCARE — AI DIGITAL TWIN AMBULANCE</h2>
          <p>From Patient Entry to Hospital Arrival Through an Intelligent Emergency Simulation.</p>
        </div>
        <div className="dashboard-live-status">
          <span className={`connection-indicator connection-${state.connectionStatus.toLowerCase()}`} />
          <span>{connectionLabel}</span>
          <span className="dashboard-status-divider" />
          <span className="dashboard-stage-label">{formatStage(state.currentStage)}</span>
        </div>
      </header>

      <section className="journey-stepper" aria-label="Emergency journey workflow">
        {JOURNEY_STEPS.map((step, index) => {
          const Icon = step.icon;
          const isComplete = state.currentStage === 'COMPLETED' || index < activeWorkflowIndex;
          const isCurrent = index === activeWorkflowIndex && state.currentStage !== 'COMPLETED';
          return (
            <React.Fragment key={step.title}>
              <button
                type="button"
                className={`journey-step${isCurrent ? ' is-current' : ''}${isComplete ? ' is-complete' : ''}`}
                onClick={() => setActiveView(step.view)}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span className="journey-step-marker">
                  {isComplete ? <Check size={15} strokeWidth={3} /> : <Icon size={15} />}
                  <span>{String(index + 1).padStart(2, '0')}</span>
                </span>
                <span className="journey-step-copy">
                  <strong>{step.title}</strong>
                  <small>{step.subtitle}</small>
                </span>
              </button>
              {index < JOURNEY_STEPS.length - 1 && (
                <span className={`journey-step-connector${isComplete ? ' is-complete' : ''}`}>
                  <ArrowRight size={14} />
                </span>
              )}
            </React.Fragment>
          );
        })}
      </section>

      <main className="dashboard-main-grid">
        <aside className="dashboard-side-column">
          <section className="technical-panel patient-panel">
            <div className="panel-title-row">
              <div className="panel-icon"><UserRound size={16} /></div>
              <div>
                <span className="panel-eyebrow">PATIENT PROFILE</span>
                <h3>Emergency case</h3>
              </div>
              <span className="data-tag">SIMULATED</span>
            </div>
            <div className="patient-identity">
              <strong>{patient.name}</strong>
              <span>{patient.id} · {patient.age} years · {patient.gender}</span>
            </div>
            <div className="patient-details">
              <div><span>Emergency type</span><strong>{state.currentScenario}</strong></div>
              <div><span>Priority</span><strong className={`priority-${patient.triageCategory.toLowerCase()}`}>{patient.triageCategory}</strong></div>
            </div>
            <p className="patient-symptoms">{patient.chiefComplaint}</p>
            <div className="panel-divider" />
            <div className="subpanel-heading">
              <span className="panel-icon scan-icon"><ScanLine size={15} /></span>
              <div>
                <span className="panel-eyebrow">VIRTUAL SCANNING</span>
                <strong>{bodyScan.statusLabel}</strong>
              </div>
              <span className="numeric-readout">{bodyScan.progressPercent}%</span>
            </div>
            <div className="thin-progress-track" role="progressbar" aria-label="Virtual scan progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={bodyScan.progressPercent}>
              <span style={{ width: `${bodyScan.progressPercent}%` }} />
            </div>
            <small className="panel-footnote">Visual simulation only · not medical imaging</small>
          </section>

          <section className="technical-panel analysis-panel">
            <div className="panel-title-row">
              <div className="panel-icon analysis-icon"><ShieldCheck size={16} /></div>
              <div>
                <span className="panel-eyebrow">SIMULATED ANALYSIS</span>
                <h3>Scenario summary</h3>
              </div>
              <span className="data-tag">RULE-BASED</span>
            </div>
            <p className="analysis-summary">
              {analysis.summary}
            </p>
            <div className="analysis-status">
              <span>{analysis.riskLabel}</span>
              <strong>{analysis.status}</strong>
            </div>
            <small className="panel-footnote">Predefined scenario rules · no trained AI model, diagnosis, or treatment advice</small>
          </section>
        </aside>

        <section className="dashboard-scene-column">
          <div className="scene-toolbar">
            <div>
              <span className="panel-eyebrow">LIVE 3D VISUALIZATION</span>
              <strong>AMBULANCE {ambulance.id} · {ambulance.callSign}</strong>
            </div>
            <div className="scene-camera-controls" aria-label="3D camera view">
              {(['EXTERIOR', 'INTERIOR', 'PATIENT', 'CUTAWAY'] as const).map((preset) => (
                <button
                  type="button"
                  key={preset}
                  className={state.cameraPreset === preset ? 'is-selected' : ''}
                  onClick={() => setCameraPreset(preset)}
                  aria-pressed={state.cameraPreset === preset}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <div className="dashboard-twin-viewport">
            <DigitalTwinCanvas height="100%" showInspector={false} />
            <div className="scene-overlay">
              <span><span className="scene-live-dot" /> STAGE {currentStageIndex < 0 ? '00' : String(currentStageIndex + 1).padStart(2, '0')} / {STAGE_ORDER.length}</span>
              <strong>{formatStage(state.currentStage)}</strong>
            </div>
          </div>
          <div className="scene-footer">
            <span>Drag to orbit · Scroll to zoom</span>
            <span>SCENE AND MOTION ARE SIMULATED</span>
          </div>
        </section>

        <aside className="dashboard-side-column dashboard-right-column">
          <section className="technical-panel vitals-panel">
            <div className="panel-title-row">
              <div className="panel-icon vitals-icon"><HeartPulse size={16} /></div>
              <div>
                <span className="panel-eyebrow">PATIENT DIGITAL TWIN</span>
                <h3>Vital signs</h3>
              </div>
              <span className={`monitor-state${monitoringReady ? ' is-active' : ''}`}>
                <span />{monitoringReady ? 'ACTIVE' : 'STANDBY'}
              </span>
            </div>
            <div className="vitals-grid">
              <div className="vital-readout"><HeartPulse size={14} /><span>Heart rate</span><strong>{vitals.heartRate}<small> BPM</small></strong></div>
              <div className="vital-readout"><Wind size={14} /><span>SpO₂</span><strong>{vitals.spo2}<small> %</small></strong></div>
              <div className="vital-readout"><Activity size={14} /><span>Blood pressure</span><strong>{vitals.bloodPressureSystolic}/{vitals.bloodPressureDiastolic}<small> mmHg</small></strong></div>
              <div className="vital-readout"><Clock3 size={14} /><span>Temperature</span><strong>{vitals.temperature}<small> °C</small></strong></div>
            </div>
            <div className="mini-ecg">
              <ECGMonitor height={88} showLeadSelector={false} />
            </div>
            <small className="panel-footnote">Values and waveform are simulated</small>
          </section>

          <section className="technical-panel coordination-panel">
            <div className="panel-title-row">
              <div className="panel-icon doctor-icon"><Stethoscope size={16} /></div>
              <div>
                <span className="panel-eyebrow">REMOTE REVIEW</span>
                <h3>Doctor consultation</h3>
              </div>
            </div>
            <div className="coordination-row">
              <span>Review status</span><strong>{doctorReview.status.replace(/_/g, ' ')}</strong>
            </div>
            <div className="coordination-row">
              <span>Doctor</span><strong>{doctorReview.reviewedBy}</strong>
            </div>
            <ConsultationPanel role="DOCTOR" compact />
            <button type="button" className="panel-link" onClick={() => setActiveView('doctor')}>
              Open doctor review <ArrowRight size={14} />
            </button>
          </section>

          <section className="technical-panel hospital-panel">
            <div className="panel-title-row">
              <div className="panel-icon hospital-icon"><Building2 size={16} /></div>
              <div>
                <span className="panel-eyebrow">RECEIVING HOSPITAL</span>
                <h3>{hospital.hospitalName}</h3>
              </div>
            </div>
            <div className="coordination-row">
              <span>Notification</span>
              <strong>{hospitalNotification.received ? 'RECEIVED' : 'AWAITING SIMULATION'}</strong>
            </div>
            <div className="coordination-row">
              <span>Readiness</span><strong>{hospital.readinessScorePercent}% · simulated</strong>
            </div>
            <div className="coordination-row">
              <span>Estimated arrival</span>
              <strong>{ambulance.location.etaMinutes.toString().padStart(2, '0')}:{ambulance.location.etaSeconds.toString().padStart(2, '0')}</strong>
            </div>
            <button type="button" className="panel-link" onClick={() => setActiveView('hospital')}>
              Open hospital view <ArrowRight size={14} />
            </button>
          </section>
        </aside>
      </main>

      <section className="dashboard-bottom-grid">
        <div className="route-panel">
          <RouteCorridorMap />
        </div>
        <section className="technical-panel simulation-controls">
          <div className="panel-title-row">
            <div className="panel-icon controls-icon"><Play size={15} /></div>
            <div>
              <span className="panel-eyebrow">SIMULATION CONTROL</span>
              <h3>Journey controls</h3>
            </div>
            <span className="control-current-stage">{formatStage(state.currentStage)}</span>
          </div>
          <div className="simulation-actions">
            {state.playbackState === 'PLAYING' ? (
              <button type="button" className="simulation-primary" onClick={pauseSimulation}><Pause size={15} /> Pause</button>
            ) : (
              <button
                type="button"
                className="simulation-primary"
                onClick={state.playbackState === 'PAUSED' ? resumeSimulation : runCompleteSimulation}
              >
                <Play size={15} /> {state.playbackState === 'PAUSED' ? 'Resume' : 'Start Emergency Simulation'}
              </button>
            )}
            <button type="button" className="simulation-secondary" onClick={resetSimulation}><RotateCcw size={14} /> Reset</button>
          </div>
          <div className="simulation-options">
            <label>
              <span>Scenario</span>
              <select value={state.currentScenario} onChange={(event) => setScenario(event.target.value as ScenarioType)}>
                {SCENARIOS.map((scenario) => <option key={scenario} value={scenario}>{scenario}</option>)}
              </select>
            </label>
            <label>
              <span>Speed</span>
              <select value={state.playbackSpeed} onChange={(event) => setPlaybackSpeed(Number(event.target.value))}>
                {[0.5, 1, 2].map((speed) => <option key={speed} value={speed}>{speed}x</option>)}
              </select>
            </label>
          </div>
          <div className="journey-progress-row">
            <div className="thin-progress-track" role="progressbar" aria-label="Emergency journey progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={routeProgress}>
              <span style={{ width: `${routeProgress}%` }} />
            </div>
            <strong>{routeProgress}%</strong>
          </div>
          <small className="panel-footnote">All simulation controls use the existing shared timeline.</small>
        </section>
      </section>

      <footer className="dashboard-disclaimer">
        <ShieldCheck size={15} />
        <span>Academic software simulation. No physical sensors, real patient records, or clinical services are connected. This system does not provide medical advice.</span>
      </footer>
    </div>
  );
};
