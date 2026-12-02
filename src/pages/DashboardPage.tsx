import React from 'react';
import { Activity, Building2, HeartPulse, MapPin, Pause, Play, RotateCcw, ShieldCheck, Truck, UserRound } from 'lucide-react';
import { DigitalTwinCanvas } from '../components/DigitalTwinCanvas';
import { RouteCorridorMap } from '../components/RouteCorridorMap';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import type { CameraPreset, ScenarioType } from '../types/digitalTwin';

type OverviewCameraPreset = Extract<CameraPreset, 'EXTERIOR' | 'INTERIOR' | 'PATIENT' | 'CUTAWAY'>;

const CAMERA_PRESETS: { value: OverviewCameraPreset; label: string }[] = [
  { value: 'EXTERIOR', label: 'Exterior' },
  { value: 'INTERIOR', label: 'Cabin interior' },
  { value: 'PATIENT', label: 'Patient & stretcher' },
  { value: 'CUTAWAY', label: 'Cutaway layout' },
];

const CAMERA_GUIDES: Record<OverviewCameraPreset, { title: string; description: string; parts: string[] }> = {
  EXTERIOR: {
    title: 'Full ambulance exterior',
    description: 'High-roof emergency van with driver cab, roof lightbar, reflective markings and rear doors.',
    parts: ['Driver cab', 'Medical cabin', 'Roof lightbar', 'Rear access'],
  },
  INTERIOR: {
    title: 'Patient-care cabin',
    description: 'The opened view separates the cab from the treatment bay and shows storage, oxygen equipment and cot rails.',
    parts: ['Cab partition', 'ECG/SpO₂ monitors', 'Ventilator & suction', 'Oxygen cylinders', 'Defibrillator'],
  },
  PATIENT: {
    title: 'Stretcher and patient restraints',
    description: 'Close view of the padded orange cot, safety belts, side rails and wheeled locking frame.',
    parts: ['Padded cot', '3 safety belts', 'Side rails', 'Locking wheels'],
  },
  CUTAWAY: {
    title: 'Ambulance interior layout',
    description: 'Side cutaway makes the patient bay, built-in equipment and rear loading ramp easier to inspect.',
    parts: ['Driver partition', 'Monitor rail', 'Lower equipment shelf', 'Oxygen manifold', 'Loading ramp'],
  },
};

const SCENARIOS: ScenarioType[] = ['NORMAL', 'CARDIAC', 'RESPIRATORY', 'TRAUMA', 'RECOVERY'];

export const DashboardPage: React.FC = () => {
  const {
    state,
    runCompleteSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    setScenario,
    setActiveView,
    setCameraPreset,
    toggleCutaway,
    toggleRearDoors,
  } = useDigitalTwin();
  const { patient, ambulance, hospital, vitals } = state;
  const isPlaying = state.playbackState === 'PLAYING';
  const progress = state.currentStage === 'COMPLETED'
    ? 100
    : Math.min(100, Math.round(ambulance.location.progressPercent));
  const activeCamera = CAMERA_PRESETS.find(({ value }) => value === state.cameraPreset) ?? CAMERA_PRESETS[0];
  const activeGuide = CAMERA_GUIDES[activeCamera.value];

  const selectCamera = (preset: OverviewCameraPreset) => {
    const showInterior = preset !== 'EXTERIOR';
    if (ambulance.cutawayActive !== showInterior) toggleCutaway();
    if (ambulance.rearDoorsOpen !== showInterior) toggleRearDoors();
    setCameraPreset(preset);
  };

  return (
    <div className="overview-simple-page">
      <header className="overview-simple-header">
        <div>
          <span className="overview-simple-kicker">SMARTCARE · DEMO</span>
          <h1>Emergency response overview</h1>
          <p>Run the animated ambulance demo and follow its simulated route.</p>
        </div>
        <span className={`overview-simple-status${isPlaying ? ' is-running' : ''}`}>
          <span />
          {isPlaying ? 'LIVE DEMO' : state.playbackState === 'PAUSED' ? 'DEMO PAUSED' : 'READY TO DEMO'}
        </span>
      </header>

      <section className="overview-simple-summary" aria-label="Demo summary">
        <article className="overview-simple-card">
          <span><UserRound size={16} /> PATIENT</span>
          <strong>{patient.name}, {patient.age}</strong>
          <small>{patient.id} · Simulated profile</small>
        </article>
        <article className="overview-simple-card">
          <span><Truck size={16} /> AMBULANCE</span>
          <strong>{ambulance.id} · {ambulance.callSign}</strong>
          <small>{isPlaying ? 'Moving in demo' : 'Demo vehicle'}</small>
        </article>
        <article className="overview-simple-card">
          <span><Building2 size={16} /> DESTINATION</span>
          <strong>{hospital.hospitalName}</strong>
          <small>Demo ETA {ambulance.location.etaMinutes.toString().padStart(2, '0')}:{ambulance.location.etaSeconds.toString().padStart(2, '0')}</small>
        </article>
      </section>

      <section className="overview-simple-main">
        <article className="overview-simple-panel overview-simple-scene">
          <div className="overview-simple-panel-heading">
            <div>
              <span className="overview-simple-kicker">ANIMATED 3D DEMO</span>
              <h2>Ambulance structure</h2>
            </div>
            <div className="overview-simple-camera-controls" aria-label="3D camera view">
              {CAMERA_PRESETS.map(({ value, label }) => (
                <button
                  type="button"
                  key={value}
                  className={state.cameraPreset === value ? 'is-selected' : ''}
                  onClick={() => selectCamera(value)}
                  aria-pressed={state.cameraPreset === value}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="overview-simple-canvas">
            <DigitalTwinCanvas height="100%" showInspector={false} />
            <div className="overview-simple-scene-label">
              <Activity size={14} />
              {state.currentStage === 'IDLE' ? 'Ready to start' : state.currentStage.replace(/_/g, ' ')}
            </div>
          </div>

          <div className="overview-simple-anatomy" aria-live="polite">
            <div>
              <span>{activeCamera.label}</span>
              <strong>{activeGuide.title}</strong>
              <p>{activeGuide.description}</p>
            </div>
            <ul aria-label="Visible ambulance components">
              {activeGuide.parts.map((part) => <li key={part}>{part}</li>)}
            </ul>
          </div>

          <div className="overview-simple-controls">
            {isPlaying ? (
              <button type="button" className="btn btn-primary" onClick={pauseSimulation}>
                <Pause size={15} /> Pause demo
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={state.playbackState === 'PAUSED' ? resumeSimulation : runCompleteSimulation}
              >
                <Play size={15} /> {state.playbackState === 'PAUSED' ? 'Resume demo' : 'Start demo'}
              </button>
            )}
            <button type="button" className="btn btn-outline" onClick={resetSimulation}>
              <RotateCcw size={14} /> Reset
            </button>
            <label className="overview-simple-scenario">
              <span>Scenario</span>
              <select value={state.currentScenario} onChange={(event) => setScenario(event.target.value as ScenarioType)}>
                {SCENARIOS.map((scenario) => <option key={scenario} value={scenario}>{scenario}</option>)}
              </select>
            </label>
            <div className="overview-simple-progress" aria-label={`Demo route progress ${progress}%`}>
              <div><span style={{ width: `${progress}%` }} /></div>
              <small>{progress}%</small>
            </div>
          </div>

          <div className="overview-simple-vitals">
            <span><HeartPulse size={14} /> Heart rate <strong>{vitals.heartRate} bpm</strong></span>
            <span><Activity size={14} /> SpO₂ <strong>{vitals.spo2}%</strong></span>
            <small>Illustrative values only</small>
          </div>
        </article>

        <div className="overview-simple-route">
          <RouteCorridorMap />
          <aside className="overview-simple-note">
            <MapPin size={15} />
            <span><strong>Demo location only.</strong> No real ambulance GPS or vehicle connection is configured.</span>
          </aside>
        </div>
      </section>

      <nav className="overview-simple-links" aria-label="More demo sections">
        <span>MORE DETAILS</span>
        <button type="button" onClick={() => setActiveView('tracking')}><MapPin size={15} /> Tracking &amp; route</button>
        <button type="button" onClick={() => setActiveView('patient')}><UserRound size={15} /> Patient &amp; alerts</button>
        <button type="button" onClick={() => setActiveView('hospital')}><Building2 size={15} /> Hospital</button>
      </nav>

      <footer className="overview-simple-disclaimer">
        <ShieldCheck size={15} />
        This is an academic software simulation. It is not connected to an ambulance, GPS device, patient monitor, or emergency service.
      </footer>
    </div>
  );
};
