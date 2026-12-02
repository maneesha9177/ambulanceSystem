import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { JourneyTimeline } from '../components/JourneyTimeline';
import type { ScenarioType, SimulationStage } from '../types/digitalTwin';
import {
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';

const STAGE_DETAILS: Array<{ key: SimulationStage; title: string; description: string }> = [
  { key: 'AMBULANCE_APPROACHING', title: '1. Ambulance Approaches Scene', description: 'Ambulance AMB-001 smoothly arrives at pickup point.' },
  { key: 'AMBULANCE_STOPPED', title: '2. Ambulance Stops', description: 'Vehicle safely decelerates and sets emergency park brakes.' },
  { key: 'REAR_DOORS_OPEN', title: '3. Rear Doors Open', description: 'Double rear doors rotate outward on mechanical hinges.' },
  { key: 'STRETCHER_DEPLOYS', title: '4. Empty Stretcher Deploys', description: 'The empty powered stretcher rolls outward onto the loading ramp before the patient is loaded.' },
  { key: 'PATIENT_LOADING', title: '5. Patient Loaded', description: 'After the empty stretcher reaches the loading position, the patient is secured with safety belts.' },
  { key: 'STRETCHER_ENTERS', title: '6. Stretcher Enters', description: 'Stretcher slides smoothly into ambulance along floor guide rails.' },
  { key: 'STRETCHER_LOCKS', title: '7. Stretcher Locks', description: 'Mechanical latch secures stretcher firmly in travel position.' },
  { key: 'DOORS_CLOSE', title: '8. Rear Doors Close', description: 'Rear doors shut tightly and illuminate patient cabin.' },
  { key: 'BODY_SCAN', title: '9. Simulated Body Scan', description: 'An illustrative scan animation moves through the fixed cabin gantry; it is not medical imaging equipment.' },
  { key: 'SENSORS_CONNECT', title: '10. Equipment Activation', description: 'Demonstration equipment initializes and sensors connect in sequence.' },
  { key: 'MONITOR_POWERS_ON', title: '11. Monitor Powers On', description: 'The simulated multiparameter monitor powers on after sensor connections.' },
  { key: 'MONITORING_ACTIVE', title: '12. Simulated Monitoring', description: 'Illustrative readings and waveform become available from connected sensors.' },
  { key: 'ABNORMAL_PATTERN', title: '13. Report Generation', description: 'An illustrative report is prepared from the shared simulation state.' },
  { key: 'DOCTOR_ALERTED', title: '14. Doctor Review', description: 'The demonstration report becomes available for simulated review.' },
  { key: 'HOSPITAL_PREPARING', title: '15. Hospital Notification', description: 'A simulated incoming-ambulance notification appears.' },
  { key: 'AMBULANCE_EN_ROUTE', title: '16. Ambulance En Route', description: 'The ambulance moves through an illustrative route toward the hospital.' },
  { key: 'HOSPITAL_ARRIVAL', title: '17. Hospital Bay Arrival', description: 'The vehicle reaches the illustrative emergency bay.' },
  { key: 'PATIENT_HANDOVER', title: '18. Demonstration Handover', description: 'The simulated handover stage completes.' },
  { key: 'COMPLETED', title: '19. Demo Complete', description: 'The simulated journey reaches its final stage.' },
];

export const SimulationPage: React.FC = () => {
  const {
    state,
    runCompleteSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    jumpToStage,
    setScenario,
    setPlaybackSpeed,
  } = useDigitalTwin();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Simulation Master Header */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--color-border-subtle)',
          padding: '24px 28px',
          boxShadow: 'var(--shadow-md)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span className="badge badge-simulation">END-TO-END SCENARIO RUNNER</span>
            <span className="badge badge-simulation">{state.playbackState} · SIMULATED</span>
          </div>

          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--color-navy)', marginBottom: '4px' }}>
            Complete Emergency Journey Simulation
          </h1>

          <p style={{ fontSize: '13.5px', color: 'var(--color-text-secondary)', maxWidth: '640px' }}>
            Demonstrates the full life cycle of the SMARTCARE Digital Twin from initial ambulance dispatch to pre-arrival hospital handover.
          </p>
        </div>

        {/* Master Run Controls */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          {state.playbackState === 'PLAYING' ? (
            <button
              onClick={pauseSimulation}
              className="btn btn-secondary btn-lg"
            >
              <Pause size={16} /> Pause Simulation
            </button>
          ) : (
            <button
              onClick={state.playbackState === 'PAUSED' ? resumeSimulation : runCompleteSimulation}
              className="btn btn-primary btn-lg"
            >
              <Play size={16} fill="#FFFFFF" />
              {state.playbackState === 'PAUSED' ? 'Resume Simulation' : '▶ RUN COMPLETE SIMULATION'}
            </button>
          )}

          <button
            onClick={resetSimulation}
            className="btn btn-outline"
            style={{ padding: '11px 18px' }}
          >
            <RotateCcw size={15} /> Reset
          </button>
        </div>
      </div>

      {/* Scenario Selection & Speed Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border-subtle)',
          padding: '14px 20px',
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--color-navy)' }}>
            Select Scenario:
          </span>
          {(['NORMAL', 'CARDIAC', 'RESPIRATORY', 'TRAUMA', 'RECOVERY'] as ScenarioType[]).map((sc) => {
            const isSelected = state.currentScenario === sc;
            return (
              <button
                key={sc}
                onClick={() => setScenario(sc)}
                className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: '11.5px', padding: '5px 12px' }}
              >
                {sc}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Playback Speed:
          </span>
          {[0.5, 1, 2].map((spd) => (
            <button
              key={spd}
              onClick={() => setPlaybackSpeed(spd)}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '11.5px',
                fontWeight: 600,
                color: state.playbackSpeed === spd ? '#FFFFFF' : 'var(--color-navy)',
                backgroundColor: state.playbackSpeed === spd ? 'var(--color-sky-blue)' : 'var(--color-bg-app)',
                border: 'none',
              }}
            >
              {spd}x
            </button>
          ))}
        </div>
      </div>

      {/* Journey Timeline */}
      <JourneyTimeline />

      {/* Step by Step Execution Table */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border-subtle)',
          padding: '20px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '14px' }}>
          Simulation Stages & Automated Event Sequence
        </h3>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '12px',
          }}
        >
          {STAGE_DETAILS.map((stage) => {
            const isCurrent = state.currentStage === stage.key;
            return (
              <div
                key={stage.key}
                onClick={() => jumpToStage(stage.key)}
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: isCurrent ? 'var(--color-soft-sky)' : 'var(--color-bg-app)',
                  border: isCurrent
                    ? '2px solid var(--color-sky-blue)'
                    : '1px solid var(--color-border-subtle)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 700,
                      color: isCurrent ? 'var(--color-deep-blue)' : 'var(--color-navy)',
                    }}
                  >
                    {stage.title}
                  </span>
                  {isCurrent && (
                    <span className="badge badge-live" style={{ fontSize: '9px', padding: '1px 5px' }}>
                      ACTIVE
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', lineHeight: 1.3 }}>
                  {stage.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
