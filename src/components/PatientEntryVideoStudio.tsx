import React, { useState, useEffect } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { DigitalTwinCanvas } from './DigitalTwinCanvas';
import type { SimulationStage } from '../types/digitalTwin';
import { soundFX } from '../utils/soundEffects';
import { useCoordination } from '../hooks/useSharedWorkflow';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Camera,
  Activity,
  Heart,
  Droplets,
  ShieldCheck,
  Radio,
  Sliders,
} from 'lucide-react';

const ENTRY_STAGES: Array<{ key: SimulationStage; label: string; desc: string }> = [
  { key: 'AMBULANCE_APPROACHING', label: '1. Ambulance Arrival', desc: 'Ambulance AMB-001 arrives at the simulated emergency scene' },
  { key: 'AMBULANCE_STOPPED', label: '2. Ambulance Stabilized', desc: 'Ambulance AMB-001 is stationed at the emergency scene' },
  { key: 'REAR_DOORS_OPEN', label: '3. Rear Doors Open', desc: 'Dual rear doors open for patient loading' },
  { key: 'STRETCHER_DEPLOYS', label: '4. Empty Stretcher Deployed', desc: 'The empty powered stretcher glides out onto the loading ramp' },
  { key: 'PATIENT_LOADING', label: '5. Patient Secured', desc: 'The patient is secured after the empty stretcher reaches the loading position' },
  { key: 'STRETCHER_ENTERS', label: '6. Patient Enters Ambulance', desc: 'Stretcher glides smoothly into the patient cabin' },
  { key: 'STRETCHER_LOCKS', label: '7. Mechanical Lock Engaged', desc: 'Floor locking mechanism secures the stretcher' },
  { key: 'DOORS_CLOSE', label: '8. Doors Secured', desc: 'Rear doors close around the patient cabin' },
  { key: 'BODY_SCAN', label: '9. In-Ambulance Scan', desc: 'Illustrative scanner sweeps the patient secured on the ambulance stretcher' },
  { key: 'SENSORS_CONNECT', label: '10. Equipment Activation', desc: 'Demonstration sensors connect after the scan' },
  { key: 'MONITOR_POWERS_ON', label: '11. Monitor Starts', desc: 'The simulated bedside monitor powers on' },
  { key: 'MONITORING_ACTIVE', label: '12. Monitoring', desc: 'Synthetic telemetry is displayed during transport' },
  { key: 'ABNORMAL_PATTERN', label: '13. Report Generated', desc: 'A simulated report is compiled from scan status and synthetic readings' },
  { key: 'DOCTOR_ALERTED', label: '14. Doctor Review & Plan', desc: 'The report is made available to the demo doctor for a simulated care plan' },
  { key: 'HOSPITAL_PREPARING', label: '15. Hospital Prepared', desc: 'The hospital notification is shown within the demonstration' },
  { key: 'AMBULANCE_EN_ROUTE', label: '16. Monitored Transport', desc: 'Synthetic monitoring continues during the ambulance journey' },
  { key: 'HOSPITAL_ARRIVAL', label: '17. Hospital Arrival', desc: 'The ambulance reaches the simulated hospital' },
  { key: 'PATIENT_HANDOVER', label: '18. Patient Handover', desc: 'The simulated patient is transferred to the receiving team' },
  { key: 'COMPLETED', label: '19. Demo Complete', desc: 'The simulated journey completes without a scripted adverse event' },
];

export const PatientEntryVideoStudio: React.FC = () => {
  const {
    state,
    runCompleteSimulation,
    jumpToStage,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    setPlaybackSpeed,
    setCameraPreset,
    setActiveView,
    toggleCutaway,
    toggleRearDoors,
    toggleStretcher,
    toggleEmergencyLights,
  } = useDigitalTwin();
  const {
    messages,
    status: coordinationStatus,
    error: coordinationError,
  } = useCoordination();

  const [soundEnabled, setSoundEnabled] = useState(false);
  const activeCam = state.cameraPreset;
  const latestDoctorPlan = [...messages].reverse().find((message) => message.kind === 'DOCTOR_ADVICE');
  const isAwaitingDoctorPlan = state.currentStage === 'DOCTOR_ALERTED' &&
    state.reportState.status === 'READY' &&
    !latestDoctorPlan &&
    coordinationStatus === 'CONNECTED';

  // Sync sound setting
  const handleToggleSound = () => {
    const newState = soundFX.toggle();
    setSoundEnabled(newState);
  };

  // Play subtle heartbeat audio when sound is enabled
  useEffect(() => {
    if (!soundEnabled) return;
    const interval = setInterval(() => {
      soundFX.playHeartbeat(state.vitals.heartRate);
    }, (60 / state.vitals.heartRate) * 1000);
    return () => clearInterval(interval);
  }, [soundEnabled, state.vitals.heartRate]);

  // Find index of current stage in sequence
  const currentStageIndex = Math.max(
    0,
    ENTRY_STAGES.findIndex((s) => s.key === state.currentStage)
  );

  const handleCameraChange = (preset: 'EXTERIOR' | 'REAR_ENTRY' | 'CINEMATIC' | 'INTERIOR' | 'CUTAWAY' | 'TOP_VIEW') => {
    setCameraPreset(preset);
    if (soundEnabled) soundFX.playRecSnap();
  };

  const handleStageSelect = (stageKey: SimulationStage) => {
    jumpToStage(stageKey);
    if (soundEnabled) {
      if (stageKey === 'STRETCHER_LOCKS') soundFX.playLock();
      else if (stageKey === 'STRETCHER_ENTERS' || stageKey === 'STRETCHER_DEPLOYS') soundFX.playHydraulic();
      else soundFX.playRecSnap();
    }
  };

  const handlePlayPatientEntry = () => {
    if (isAwaitingDoctorPlan) {
      setActiveView('doctor');
      return;
    }
    if (state.playbackState === 'IDLE' || state.currentStage === 'COMPLETED') {
      runCompleteSimulation();
    } else if (state.playbackState === 'PAUSED') {
      resumeSimulation();
    }
    setCameraPreset('REAR_ENTRY');
    if (soundEnabled) {
      soundFX.playHydraulic();
    }
  };

  return (
    <div className="patient-entry-studio" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Banner / Studio Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          padding: '18px 24px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(234, 247, 252, 0.9))',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          boxShadow: '0 8px 30px rgba(56, 189, 248, 0.12)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #0ea5e9, #f43f5e)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 18px rgba(244, 63, 94, 0.35)',
            }}
          >
            <Camera size={24} color="#FFFFFF" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.3px' }}>
                Interactive Patient Entry Demo
              </h1>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  fontSize: '11px',
                  fontWeight: 700,
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                  color: '#10b981',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                }}
              >
                SIMULATION MODE
              </span>
            </div>
            <p style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>
              Interactive 3D animation showing the patient-loading stages of the simulated ambulance journey.
            </p>
          </div>
        </div>

        {/* Quick Launch Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={handlePlayPatientEntry}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '13.5px',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 4px 16px rgba(14, 165, 233, 0.35)',
              transition: 'transform 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
          >
            <Play size={16} fill="#FFFFFF" />
            PLAY PATIENT ENTRY DEMO
          </button>

          <button
            onClick={handleToggleSound}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 16px',
              borderRadius: '12px',
              backgroundColor: soundEnabled ? 'rgba(244, 63, 94, 0.12)' : '#FFFFFF',
              color: soundEnabled ? '#f43f5e' : '#475569',
              border: `1px solid ${soundEnabled ? '#f43f5e' : '#cbd5e1'}`,
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {soundEnabled ? 'Audio: ON (880Hz)' : 'Audio: Muted'}
          </button>
        </div>
      </div>

      {/* Main Video Viewport Section */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          borderRadius: '24px',
          overflow: 'hidden',
          background: '#EEF7FB',
          border: '2px solid #DDF0FA',
          boxShadow: '0 12px 32px rgba(24, 50, 74, 0.08)',
        }}
      >
        {/* Top Video HUD Bar (Cinematic Broadcast Overlay) */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 20,
            padding: '14px 20px',
            background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.78) 100%)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          {/* Simulation status and selected view */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 10px',
                borderRadius: '6px',
                backgroundColor: 'rgba(98, 196, 242, 0.15)',
                border: '1px solid rgba(98, 196, 242, 0.4)',
              }}
            >
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#258DC7', letterSpacing: '1px' }}>
                SIMULATION MODE
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#258DC7', letterSpacing: '0.5px' }}>
                {activeCam === 'REAR_ENTRY'
                  ? 'REAR PATIENT BAY'
                  : activeCam === 'CINEMATIC'
                  ? 'CINEMATIC VIEW'
                  : activeCam === 'INTERIOR'
                  ? 'AMBULANCE CABIN'
                  : activeCam === 'CUTAWAY'
                  ? 'CUTAWAY VIEW'
                  : 'TOP VIEW'}
              </span>
              <span style={{ fontSize: '11px', color: '#526B82' }}>
                {ENTRY_STAGES.find((stage) => stage.key === state.currentStage)?.label || 'Ready'}
              </span>
            </div>
          </div>

          {/* Right: Live Biometric Summary (Pink, Sky Blue, Green) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '8px',
                backgroundColor: 'rgba(246, 184, 208, 0.2)',
                border: '1px solid rgba(244, 127, 174, 0.35)',
              }}
            >
              <Heart size={14} color="#F47FAE" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#18324A', fontFamily: 'monospace' }}>
                HR {state.sensors.ecgConnected ? `${Math.round(state.vitals.heartRate)} BPM` : 'WAITING'}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '8px',
                backgroundColor: 'rgba(98, 196, 242, 0.15)',
                border: '1px solid rgba(98, 196, 242, 0.35)',
              }}
            >
              <Droplets size={14} color="#258DC7" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#18324A', fontFamily: 'monospace' }}>
                SpO2 {state.sensors.spo2Connected ? `${Math.round(state.vitals.spo2)}%` : 'WAITING'}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '8px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
              }}
            >
              <Activity size={14} color="#10b981" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#34d399', fontFamily: 'monospace' }}>
                BP {Math.round(state.vitals.bloodPressureSystolic)}/{Math.round(state.vitals.bloodPressureDiastolic)}
              </span>
            </div>
          </div>
        </div>

        {/* Center Target Crosshairs & Viewfinder Frame */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 10,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Viewfinder Corner Brackets */}
          <div style={{ position: 'absolute', top: 30, left: 30, width: 24, height: 24, borderTop: '2px solid rgba(56, 189, 248, 0.6)', borderLeft: '2px solid rgba(56, 189, 248, 0.6)' }} />
          <div style={{ position: 'absolute', top: 30, right: 30, width: 24, height: 24, borderTop: '2px solid rgba(56, 189, 248, 0.6)', borderRight: '2px solid rgba(56, 189, 248, 0.6)' }} />
          <div style={{ position: 'absolute', bottom: 70, left: 30, width: 24, height: 24, borderBottom: '2px solid rgba(56, 189, 248, 0.6)', borderLeft: '2px solid rgba(56, 189, 248, 0.6)' }} />
          <div style={{ position: 'absolute', bottom: 70, right: 30, width: 24, height: 24, borderBottom: '2px solid rgba(56, 189, 248, 0.6)', borderRight: '2px solid rgba(56, 189, 248, 0.6)' }} />

          {(state.currentStage === 'PATIENT_LOADING' || state.currentStage === 'STRETCHER_ENTERS' || state.currentStage === 'BODY_SCAN') && (
            <div
              style={{
                position: 'absolute',
                width: '320px',
                height: '180px',
                borderRadius: '16px',
                border: '1.5px dashed rgba(16, 185, 129, 0.8)',
                boxShadow: '0 0 25px rgba(16, 185, 129, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#10b981', fontWeight: 700, fontFamily: 'monospace' }}>
                <span>
                  {state.currentStage === 'BODY_SCAN'
                    ? 'IN-AMBULANCE SCAN · SIMULATED'
                    : 'PATIENT STRETCHER TRANSFER'}
                </span>
                <span>
                  {state.currentStage === 'BODY_SCAN'
                    ? `${state.bodyScan.progressPercent}%`
                    : `${Math.min(100, Math.round((state.stageElapsedSeconds / 4) * 100))}%`}
                </span>
              </div>

              {/* Scanning laser line */}
              <div
                style={{
                  width: '100%',
                  height: '2px',
                  background: 'linear-gradient(90deg, transparent, #10b981, #f43f5e, #38bdf8, transparent)',
                  boxShadow: '0 0 10px #10b981, 0 0 20px #38bdf8',
                  animation: 'laserScan 1.6s ease-in-out infinite alternate',
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#38bdf8', fontWeight: 600, fontFamily: 'monospace' }}>
                <span>
                  {state.currentStage === 'BODY_SCAN'
                    ? state.bodyScan.statusLabel.toUpperCase()
                    : state.currentStage === 'STRETCHER_ENTERS'
                      ? 'MOVING INTO AMBULANCE CABIN'
                      : 'PATIENT SECURED ON STRETCHER'}
                </span>
                <span>
                  {state.currentStage === 'BODY_SCAN'
                    ? state.bodyScan.activeRegion
                    : 'SIMULATED TRANSFER'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 3D Ambulance & Stretcher Canvas Viewport */}
        <div style={{ height: '540px', width: '100%' }}>
          <DigitalTwinCanvas height="100%" showInspector={false} />
        </div>

        {/* Bottom Video Controller Bar */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 25,
            padding: '14px 24px',
            background: 'linear-gradient(0deg, rgba(9, 13, 22, 0.95) 0%, rgba(9, 13, 22, 0.7) 80%, rgba(9, 13, 22, 0) 100%)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          {/* Interactive Scrub Progress Bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700, fontFamily: 'monospace' }}>
              PHASE {currentStageIndex + 1}/{ENTRY_STAGES.length}
            </span>

            <div
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: `repeat(${ENTRY_STAGES.length}, 1fr)`,
                gap: '4px',
                height: '7px',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderRadius: '4px',
                padding: '1px',
              }}
            >
              {ENTRY_STAGES.map((s, idx) => {
                const isPassed = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                return (
                  <div
                    key={s.key}
                    onClick={() => handleStageSelect(s.key)}
                    style={{
                      height: '100%',
                      borderRadius: '3px',
                      cursor: 'pointer',
                      background: isCurrent
                        ? 'linear-gradient(90deg, #f43f5e, #10b981)'
                        : isPassed
                        ? '#0ea5e9'
                        : 'rgba(255, 255, 255, 0.15)',
                      boxShadow: isCurrent ? '0 0 10px #10b981' : 'none',
                      transition: 'all 0.2s ease',
                    }}
                    title={s.label}
                  />
                );
              })}
            </div>

            <span style={{ fontSize: '11.5px', color: '#f43f5e', fontWeight: 700, fontFamily: 'monospace' }}>
              {ENTRY_STAGES[currentStageIndex]?.label || 'Ready'}
            </span>
          </div>

          {/* Bottom Control Buttons & Camera Switcher */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            {/* Playback Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {state.playbackState === 'PLAYING' ? (
                <button
                  onClick={pauseSimulation}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 14px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(244, 63, 94, 0.2)',
                    color: '#fb7185',
                    border: '1px solid rgba(244, 63, 94, 0.5)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Pause size={14} /> Pause
                </button>
              ) : (
                <button
                  onClick={handlePlayPatientEntry}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 16px',
                    borderRadius: '8px',
                    backgroundColor: '#0ea5e9',
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 2px 10px rgba(14, 165, 233, 0.4)',
                  }}
                >
                  <Play size={14} fill="#FFFFFF" />
                  {isAwaitingDoctorPlan ? 'Open Doctor Review' : state.currentStage === 'DOCTOR_ALERTED' && latestDoctorPlan ? 'Continue to Hospital' : 'Play Video'}
                </button>
              )}

              <button
                onClick={resetSimulation}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  color: '#94a3b8',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={13} /> Replay
              </button>

              {/* Speed Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '6px' }}>
                {[0.5, 1, 2].map((spd) => (
                  <button
                    key={spd}
                    onClick={() => setPlaybackSpeed(spd)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 700,
                      backgroundColor: state.playbackSpeed === spd ? '#10b981' : 'rgba(255, 255, 255, 0.08)',
                      color: state.playbackSpeed === spd ? '#FFFFFF' : '#94a3b8',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            {/* Camera Presets Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600, marginRight: '4px' }}>
                CAMERA:
              </span>
              {(
                [
                  { id: 'EXTERIOR', label: 'Full Ambulance' },
                  { id: 'REAR_ENTRY', label: 'Rear Bay' },
                  { id: 'CINEMATIC', label: 'Cinematic' },
                  { id: 'INTERIOR', label: 'Cabin Interior' },
                  { id: 'CUTAWAY', label: 'Cutaway X-Ray' },
                  { id: 'TOP_VIEW', label: 'Top View' },
                ] as const
              ).map((cam) => {
                const isSelected = activeCam === cam.id;
                return (
                  <button
                    key={cam.id}
                    onClick={() => handleCameraChange(cam.id)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '8px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      backgroundColor: isSelected ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.06)',
                      color: isSelected ? '#38bdf8' : '#cbd5e1',
                      border: `1px solid ${isSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.12)'}`,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {cam.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Step-by-Step Interactive Cards (The "When Patient Enters" Walkthrough) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '16px',
        }}
      >
        {/* Step Card 1: Stretcher & Door Mechanism */}
        <div
          style={{
            padding: '20px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(240, 249, 255, 0.85))',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            boxShadow: '0 4px 20px rgba(56, 189, 248, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'rgba(56, 189, 248, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sliders size={20} color="#0ea5e9" />
            </div>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Ambulance Access Controls</h3>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Interactive simulated mechanical controls</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              onClick={() => {
                toggleRearDoors();
                if (soundEnabled) soundFX.playHydraulic();
              }}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                borderRadius: '10px',
                backgroundColor: state.ambulance.rearDoorsOpen ? 'rgba(14, 165, 233, 0.12)' : '#f8fafc',
                border: `1px solid ${state.ambulance.rearDoorsOpen ? '#0ea5e9' : '#e2e8f0'}`,
                color: '#0f172a',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span>Rear Double Doors:</span>
              <span style={{ color: state.ambulance.rearDoorsOpen ? '#0ea5e9' : '#64748b', fontWeight: 700 }}>
                {state.ambulance.rearDoorsOpen ? 'OPEN (85°)' : 'CLOSED'}
              </span>
            </button>

            <button
              onClick={() => {
                toggleStretcher();
                if (soundEnabled) soundFX.playHydraulic();
              }}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                borderRadius: '10px',
                backgroundColor: state.ambulance.stretcherExtended ? 'rgba(244, 63, 94, 0.12)' : '#f8fafc',
                border: `1px solid ${state.ambulance.stretcherExtended ? '#f43f5e' : '#e2e8f0'}`,
                color: '#0f172a',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span>Hydraulic Stretcher:</span>
              <span style={{ color: state.ambulance.stretcherExtended ? '#f43f5e' : '#64748b', fontWeight: 700 }}>
                {state.ambulance.stretcherExtended ? 'DEPLOYED OUTSIDE' : 'LOCKED INSIDE'}
              </span>
            </button>

            <button
              onClick={() => {
                toggleCutaway();
                if (soundEnabled) soundFX.playRecSnap();
              }}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                borderRadius: '10px',
                backgroundColor: state.ambulance.cutawayActive ? 'rgba(16, 185, 129, 0.12)' : '#f8fafc',
                border: `1px solid ${state.ambulance.cutawayActive ? '#10b981' : '#e2e8f0'}`,
                color: '#0f172a',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span>Cabin Cutaway View:</span>
              <span style={{ color: state.ambulance.cutawayActive ? '#10b981' : '#64748b', fontWeight: 700 }}>
                {state.ambulance.cutawayActive ? 'X-RAY ACTIVE' : 'SOLID SHELL'}
              </span>
            </button>
          </div>
        </div>

        {/* Step Card 2: Patient Admission Vitals (Pink, Sky Blue, Green) */}
        <div
          style={{
            padding: '20px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(254, 242, 242, 0.85))',
            border: '1px solid rgba(244, 63, 94, 0.25)',
            boxShadow: '0 4px 20px rgba(244, 63, 94, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'rgba(244, 63, 94, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Heart size={20} color="#f43f5e" />
            </div>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Simulated Patient Monitoring</h3>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Synthetic readings from the shared simulation · no physical sensors</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: '1px solid #fee2e2' }}>
              <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600 }}>PATIENT</span>
              <p style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{state.patient.name}</p>
              <span style={{ fontSize: '10.5px', color: '#f43f5e', fontWeight: 700 }}>
                {state.patient.age} years · {state.patient.gender} · DEMO TRIAGE: {state.patient.triageCategory}
              </span>
            </div>

            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: '1px solid #e0f2fe' }}>
              <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600 }}>HEART RATE</span>
              <p style={{ fontSize: '13px', fontWeight: 700, color: '#0ea5e9' }}>{Math.round(state.vitals.heartRate)} BPM</p>
              <span style={{ fontSize: '10.5px', color: '#10b981', fontWeight: 700 }}>SYNTHETIC READING</span>
            </div>

            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: '1px solid #d1fae5' }}>
              <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600 }}>OXYGENATION</span>
              <p style={{ fontSize: '13px', fontWeight: 700, color: '#10b981' }}>{Math.round(state.vitals.spo2)}% SpO2</p>
              <span style={{ fontSize: '10.5px', color: '#10b981', fontWeight: 700 }}>SYNTHETIC READING</span>
            </div>

            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: '1px solid #fee2e2' }}>
              <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600 }}>BLOOD PRESSURE</span>
              <p style={{ fontSize: '13px', fontWeight: 700, color: '#f43f5e' }}>
                {Math.round(state.vitals.bloodPressureSystolic)}/{Math.round(state.vitals.bloodPressureDiastolic)}
              </p>
              <span style={{ fontSize: '10.5px', color: '#64748b' }}>TEMP: {state.vitals.temperature}°C</span>
            </div>
          </div>
        </div>

        {/* Step Card 3: Emergency Dispatch & Hospital Readiness */}
        <div
          style={{
            padding: '20px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(236, 253, 245, 0.85))',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            boxShadow: '0 4px 20px rgba(16, 185, 129, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={20} color="#10b981" />
            </div>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Hospital Readiness · Demo</h3>
              <span style={{ fontSize: '11px', color: '#64748b' }}>{state.hospital.hospitalName}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #d1fae5' }}>
              <span style={{ fontSize: '12px', color: '#334155', fontWeight: 600 }}>Emergency department:</span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#10b981' }}>{state.hospital.emergencyDepartment}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #e0f2fe' }}>
              <span style={{ fontSize: '12px', color: '#334155', fontWeight: 600 }}>Simulated arrival estimate:</span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#0ea5e9' }}>
                {state.ambulance.location.etaMinutes}m {state.ambulance.location.etaSeconds}s
              </span>
            </div>

            <button
              onClick={() => {
                toggleEmergencyLights();
                if (soundEnabled) soundFX.playSirenSweep();
              }}
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '8px',
                padding: '9px',
                borderRadius: '10px',
                background: state.ambulance.emergencyLightsOn ? 'linear-gradient(135deg, #0ea5e9, #f43f5e)' : '#f1f5f9',
                color: state.ambulance.emergencyLightsOn ? '#FFFFFF' : '#475569',
                border: 'none',
                fontWeight: 700,
                fontSize: '12.5px',
                cursor: 'pointer',
                marginTop: '4px',
              }}
            >
              <Radio size={14} />
              {state.ambulance.emergencyLightsOn ? 'EMERGENCY LIGHTS ACTIVE' : 'ACTIVATE DEMO EMERGENCY LIGHTS'}
            </button>
          </div>
        </div>
      </div>

      <section
        aria-label="Simulated patient report and hospital handoff"
        style={{
          padding: '20px',
          borderRadius: '16px',
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 20px rgba(24, 50, 74, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div>
          <span style={{ fontSize: '10px', fontWeight: 800, letterSpacing: '0.1em', color: '#087E78' }}>
            SIMULATED CARE HANDOFF
          </span>
          <h3 style={{ margin: '4px 0', fontSize: '16px', color: '#18324A' }}>
            Scan → doctor review → monitored hospital arrival
          </h3>
          <p style={{ margin: 0, fontSize: '11.5px', color: '#526575' }}>
            This workflow is an academic simulation. The scan is illustrative and the doctor plan is not a real prescription or treatment advice.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
          <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#18324A' }}>In-ambulance scan</strong>
            <span style={{ fontSize: '11px', color: '#526575' }}>
              {state.bodyScan.statusLabel} · {state.bodyScan.progressPercent}%
            </span>
          </div>

          <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#18324A' }}>Report to demo doctor</strong>
            <span style={{ fontSize: '11px', color: '#526575' }}>
              {state.reportState.status === 'READY'
                ? `Report ${state.reportState.reportId} · ${state.doctorReview.status === 'READY_FOR_REVIEW' ? 'sent to the demo doctor in this app' : state.doctorReview.status.replaceAll('_', ' ').toLowerCase()}`
                : state.reportState.reportSummary}
            </span>
          </div>

          <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#18324A' }}>Doctor’s simulated care plan</strong>
            <span style={{ fontSize: '11px', color: '#526575' }}>
              {latestDoctorPlan
                ? (
                  <>
                    <span style={{ display: 'block', marginBottom: '4px' }}>
                      <strong>Plan:</strong> {latestDoctorPlan.simulatedAdvice || 'No plan text provided.'}
                    </span>
                    <span style={{ display: 'block' }}>
                      <strong>Transfer instructions:</strong> {latestDoctorPlan.immediateCareInstructions || 'No instructions provided.'}
                    </span>
                  </>
                )
                : state.reportState.status === 'READY'
                  ? coordinationStatus === 'CONNECTED'
                    ? 'Waiting for the doctor to review the report and send a demo plan.'
                    : coordinationError ?? 'Doctor messaging is unavailable; this demo can continue without an external connection.'
                  : 'Available after the simulated report is ready.'}
            </span>
          </div>

          <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <strong style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#18324A' }}>Hospital transport</strong>
            <span style={{ fontSize: '11px', color: '#526575' }}>{state.patient.statusText}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {state.reportState.status === 'READY' && !latestDoctorPlan && coordinationStatus === 'CONNECTED' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveView('doctor')}>
              <ShieldCheck size={14} /> Open Doctor Consultation
            </button>
          )}
          {state.currentStage === 'DOCTOR_ALERTED' && latestDoctorPlan && state.playbackState === 'PAUSED' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={resumeSimulation}>
              <Play size={14} /> Continue to Hospital
            </button>
          )}
        </div>
      </section>

      <style>
        {`
          @keyframes laserScan {
            0% { transform: translateY(0px); }
            100% { transform: translateY(120px); }
          }
        `}
      </style>
    </div>
  );
};
