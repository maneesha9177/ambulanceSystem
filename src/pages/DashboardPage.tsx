import React from 'react';
import { Activity, Building2, HeartPulse, MapPin, Pause, Play, RotateCcw, ShieldCheck, Truck, UserRound } from 'lucide-react';
import { DigitalTwinCanvas } from '../components/DigitalTwinCanvas';
import { RouteCorridorMap } from '../components/RouteCorridorMap';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import type { CameraPreset, ScenarioType } from '../types/digitalTwin';

const CAMERA_PRESETS: CameraPreset[] = ['EXTERIOR', 'INTERIOR', 'PATIENT', 'CUTAWAY'];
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
  } = useDigitalTwin();
  const { patient, ambulance, hospital, vitals } = state;
  const isPlaying = state.playbackState === 'PLAYING';
  const progress = state.currentStage === 'COMPLETED'
    ? 100
    : Math.min(100, Math.round(ambulance.location.progressPercent));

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
              <h2>Ambulance and patient</h2>
            </div>
            <div className="overview-simple-camera-controls" aria-label="3D camera view">
              {CAMERA_PRESETS.map((preset) => (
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

          <div className="overview-simple-canvas">
            <DigitalTwinCanvas height="100%" showInspector={false} />
            <div className="overview-simple-scene-label">
              <Activity size={14} />
              {state.currentStage === 'IDLE' ? 'Ready to start' : state.currentStage.replace(/_/g, ' ')}
            </div>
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
