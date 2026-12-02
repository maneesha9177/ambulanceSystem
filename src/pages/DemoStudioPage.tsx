import React, { useState, useEffect, useRef } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { DigitalTwinCanvas } from '../components/DigitalTwinCanvas';
import type { CameraPreset, SimulationStage } from '../types/digitalTwin';
import { soundFX } from '../utils/soundEffects';
import { generateReportText } from '../utils/reportGenerator';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Activity,
  Heart,
  Droplets,
  Thermometer,
  CheckCircle2,
  Clock,
  FileText,
  Download,
  Building2,
  Stethoscope,
  Layers,
  Radio,
  Sliders,
  ChevronRight,
  Info,
  Maximize2,
  Sparkles,
} from 'lucide-react';

interface StageDefinition {
  key: SimulationStage;
  label: string;
  stepNumber: number;
  shortDesc: string;
}

const DEMO_STAGES: StageDefinition[] = [
  { key: 'AMBULANCE_APPROACHING', label: 'Ambulance Arrival', stepNumber: 1, shortDesc: 'Ambulance AMB-001 arrives at the simulated emergency scene' },
  { key: 'AMBULANCE_STOPPED', label: 'Ambulance Ready', stepNumber: 2, shortDesc: 'Ambulance AMB-001 stationed at emergency scene' },
  { key: 'REAR_DOORS_OPEN', label: 'Doors Open', stepNumber: 3, shortDesc: 'Hydraulic dual doors swing open' },
  { key: 'STRETCHER_DEPLOYS', label: 'Empty Stretcher Deploys', stepNumber: 4, shortDesc: 'Empty powered stretcher rolls out before patient loading' },
  { key: 'PATIENT_LOADING', label: 'Patient Loaded', stepNumber: 5, shortDesc: 'Patient is secured after the empty stretcher reaches the loading position' },
  { key: 'STRETCHER_ENTERS', label: 'Stretcher Enters', stepNumber: 6, shortDesc: 'Stretcher glides inside interior cabin' },
  { key: 'STRETCHER_LOCKS', label: 'Stretcher Locked', stepNumber: 7, shortDesc: 'Floor latch mechanically secures stretcher' },
  { key: 'DOORS_CLOSE', label: 'Doors Secured', stepNumber: 8, shortDesc: 'Rear doors close and cabin seals' },
  { key: 'BODY_SCAN', label: 'Simulated Body Scan', stepNumber: 9, shortDesc: 'Illustrative scan beam moves through the fixed cabin gantry; not medical imaging' },
  { key: 'SENSORS_CONNECT', label: 'Equipment Activation', stepNumber: 10, shortDesc: 'Simulated medical equipment connects in sequence after the scan' },
  { key: 'MONITOR_POWERS_ON', label: 'Monitor Powers On', stepNumber: 11, shortDesc: 'The simulated monitor powers on after sensor connections' },
  { key: 'MONITORING_ACTIVE', label: 'Simulated Telemetry', stepNumber: 12, shortDesc: 'Illustrative biometric signals become available' },
  { key: 'ABNORMAL_PATTERN', label: 'Report Generating', stepNumber: 13, shortDesc: 'An illustrative report is prepared from the shared simulation state' },
  { key: 'DOCTOR_ALERTED', label: 'Doctor Review', stepNumber: 14, shortDesc: 'Simulated report becomes ready for review' },
  { key: 'HOSPITAL_PREPARING', label: 'Hospital Alerted', stepNumber: 15, shortDesc: 'A simulated hospital notification is displayed' },
  { key: 'AMBULANCE_EN_ROUTE', label: 'Corridor Transit', stepNumber: 16, shortDesc: 'Ambulance follows a simulated route toward the hospital' },
  { key: 'HOSPITAL_ARRIVAL', label: 'Hospital Arrival', stepNumber: 17, shortDesc: 'Ambulance reaches the illustrative emergency bay' },
  { key: 'PATIENT_HANDOVER', label: 'Patient Handover', stepNumber: 18, shortDesc: 'Demonstration handover stage completes' },
  { key: 'COMPLETED', label: 'Demo Complete', stepNumber: 19, shortDesc: 'The simulated journey reaches its final stage' },
];

export const DemoStudioPage: React.FC = () => {
  const {
    state,
    runCompleteSimulation,
    jumpToStage,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    setPlaybackSpeed,
    setCameraPreset,
    setSelected3dObject,
    toggleCutaway,
    toggleRearDoors,
    toggleStretcher,
    toggleEmergencyLights,
    acknowledgeDoctorReport,
    requestDoctorMoreInfo,
    downloadDemoReport,
  } = useDigitalTwin();

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const miniEcgRef = useRef<HTMLCanvasElement | null>(null);

  // Toggle Web Audio synthesizer
  const handleToggleSound = () => {
    const nextState = soundFX.toggle();
    setSoundEnabled(nextState);
  };

  // Heartbeat sound sync
  useEffect(() => {
    if (!soundEnabled || !state.sensors.ecgConnected || state.playbackState !== 'PLAYING') return;
    const interval = setInterval(() => {
      soundFX.playHeartbeat(state.vitals.heartRate);
    }, (60 / Math.max(40, state.vitals.heartRate)) * 1000);
    return () => clearInterval(interval);
  }, [soundEnabled, state.sensors.ecgConnected, state.vitals.heartRate, state.playbackState]);

  // Draw from simulation time so the waveform pauses with the shared timeline.
  useEffect(() => {
    const canvas = miniEcgRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const offset = (state.simulationElapsedSeconds * 25) % 360;
    ctx.fillStyle = '#0F2233';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(79, 175, 227, 0.15)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 15) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (!state.sensors.ecgConnected) {
      ctx.fillStyle = '#78D2F5';
      ctx.font = '11px sans-serif';
      ctx.fillText('WAITING FOR SENSOR...', 16, h / 2 + 4);
      return;
    }

    ctx.strokeStyle = '#4FAFE3';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const baseMid = h / 2;
    for (let x = 0; x < w; x += 2) {
      const phase = ((x + offset) / 80) % 1;
      let amp = 0;
      if (phase > 0.15 && phase < 0.22) amp = Math.sin(((phase - 0.15) / 0.07) * Math.PI) * 6;
      if (phase > 0.35 && phase < 0.4) amp = Math.sin(((phase - 0.35) / 0.05) * Math.PI) * 26;
      if (phase > 0.42 && phase < 0.48) amp = -Math.sin(((phase - 0.42) / 0.06) * Math.PI) * 12;
      if (phase > 0.58 && phase < 0.75) amp = Math.sin(((phase - 0.58) / 0.17) * Math.PI) * 8;
      const y = baseMid - amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, [state.sensors.ecgConnected, state.simulationElapsedSeconds]);

  // Stage selection
  const handleStageSelect = (stageKey: SimulationStage) => {
    jumpToStage(stageKey);
    if (soundEnabled) {
      if (stageKey === 'STRETCHER_LOCKS') soundFX.playLock();
      else if (stageKey === 'STRETCHER_ENTERS' || stageKey === 'STRETCHER_DEPLOYS') soundFX.playHydraulic();
      else soundFX.playRecSnap();
    }
  };

  const handleStartFullDemo = () => {
    runCompleteSimulation();
    setCameraPreset('REAR_ENTRY');
    if (soundEnabled) soundFX.playHydraulic();
  };

  const formatSimTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const currentStageIdx = DEMO_STAGES.findIndex((s) => s.key === state.currentStage);

  return (
    <div className="demo-studio-page" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* 1. Header & Authentic Demonstration Status Bar */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          padding: '18px 22px',
          borderRadius: '18px',
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 18px rgba(98, 196, 242, 0.08)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: '#62C4F2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(98, 196, 242, 0.35)',
                }}
              >
                <Activity size={22} color="#FFFFFF" />
              </div>
              <div>
                <h1 style={{ fontSize: '20px', fontWeight: 800, color: '#18324A', margin: 0, letterSpacing: '-0.3px' }}>
                  Interactive 3D Demo Studio
                </h1>
                <span style={{ fontSize: '12px', color: '#526575' }}>
                  Patient Entry → Body Scan Simulation → Medical Equipment → Telemetry → Report → Doctor Review → Hospital Alert
                </span>
              </div>
            </div>
          </div>

          {/* Authentic Metrics Bar (Replacing fake video tags) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div className="badge badge-simulation" style={{ padding: '6px 12px', fontSize: '11.5px', fontWeight: 700 }}>
              SIMULATION MODE
            </div>
            <div className="badge badge-simulation" style={{ padding: '6px 12px', fontSize: '11.5px', fontWeight: 700 }}>
              <Clock size={13} style={{ marginRight: '5px' }} />
              SIMULATION TIME: {formatSimTime(state.simulationElapsedSeconds)}
            </div>

            <div
              className="badge"
              style={{
                padding: '6px 12px',
                fontSize: '11.5px',
                fontWeight: 700,
                backgroundColor: state.connectionStatus === 'LIVE' ? '#EAF8F1' : '#FFF8F0',
                color: state.connectionStatus === 'LIVE' ? '#24865A' : '#985317',
                border: `1px solid ${state.connectionStatus === 'LIVE' ? 'rgba(54, 184, 121, 0.28)' : 'rgba(255, 191, 134, 0.55)'}`,
              }}
            >
              {state.connectionStatus === 'LIVE'
                ? 'BACKEND CONNECTED'
                : state.connectionStatus === 'RECONNECTING'
                  ? 'RECONNECTING'
                  : 'BACKEND OFFLINE · LOCAL DEMO'}
            </div>

            <div
              style={{
                padding: '6px 12px',
                borderRadius: '9999px',
                fontSize: '11.5px',
                fontWeight: 700,
                backgroundColor: state.bodyScan.stage === 'SCANNING' ? 'rgba(98, 196, 242, 0.2)' : '#F0F4F8',
                color: state.bodyScan.stage === 'SCANNING' ? '#258DC7' : '#526575',
                border: `1px solid ${state.bodyScan.stage === 'SCANNING' ? '#62C4F2' : '#CBD5E1'}`,
              }}
            >
              SCAN: {state.bodyScan.stage === 'SCANNING' ? `${state.bodyScan.progressPercent}% (${state.bodyScan.activeRegion})` : state.bodyScan.scanComplete ? 'COMPLETED (100%)' : 'STANDBY'}
            </div>

            <div
              style={{
                padding: '6px 12px',
                borderRadius: '9999px',
                fontSize: '11.5px',
                fontWeight: 700,
                backgroundColor: state.reportState.status === 'READY' ? 'rgba(54, 184, 121, 0.15)' : 'rgba(255, 191, 134, 0.2)',
                color: state.reportState.status === 'READY' ? '#36B879' : '#C05621',
              }}
            >
              REPORT: {state.reportState.status}
            </div>

            <button
              onClick={handleToggleSound}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '9999px',
                fontSize: '11.5px',
                fontWeight: 600,
                border: '1px solid #CBD5E1',
                backgroundColor: soundEnabled ? 'rgba(244, 127, 174, 0.15)' : '#FFFFFF',
                color: soundEnabled ? '#F47FAE' : '#526575',
                cursor: 'pointer',
              }}
            >
              {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              {soundEnabled ? 'Synthesizer: Active' : 'Sound: Off'}
            </button>
          </div>
        </div>

        {/* Playback Controls & Speed Toggle */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            paddingTop: '12px',
            borderTop: '1px solid #EDF2F7',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={handleStartFullDemo}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: '10px',
                backgroundColor: '#62C4F2',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '12.5px',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 3px 10px rgba(98, 196, 242, 0.35)',
              }}
            >
              <Play size={15} fill="#FFFFFF" />
              PLAY 3D DEMO
            </button>

            {state.playbackState === 'PLAYING' ? (
              <button
                onClick={pauseSimulation}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  backgroundColor: '#FFFFFF',
                  color: '#18324A',
                  fontWeight: 600,
                  fontSize: '12px',
                  border: '1px solid #CBD5E1',
                  cursor: 'pointer',
                }}
              >
                <Pause size={14} />
                PAUSE
              </button>
            ) : (
              <button
                onClick={state.playbackState === 'PAUSED' ? resumeSimulation : runCompleteSimulation}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  backgroundColor: '#FFFFFF',
                  color: '#258DC7',
                  fontWeight: 600,
                  fontSize: '12px',
                  border: '1px solid #62C4F2',
                  cursor: 'pointer',
                }}
              >
                <Play size={14} />
                {state.playbackState === 'PAUSED' ? 'RESUME' : 'PLAY'}
              </button>
            )}

            <button
              onClick={resetSimulation}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '10px',
                backgroundColor: '#FFFFFF',
                color: '#526575',
                fontWeight: 600,
                fontSize: '12px',
                border: '1px solid #CBD5E1',
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={14} />
              RESTART
            </button>

            {/* Speed Pills: 0.5x, 1x, 2x */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '6px' }}>
              <span style={{ fontSize: '11px', color: '#70808D', fontWeight: 600 }}>SPEED:</span>
              {[0.5, 1, 2].map((spd) => (
                <button
                  key={spd}
                  onClick={() => setPlaybackSpeed(spd as 0.5 | 1 | 2)}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: 700,
                    border: '1px solid',
                    borderColor: state.playbackSpeed === spd ? '#258DC7' : '#E2E8F0',
                    backgroundColor: state.playbackSpeed === spd ? '#258DC7' : '#F8FAFC',
                    color: state.playbackSpeed === spd ? '#FFFFFF' : '#526575',
                    cursor: 'pointer',
                  }}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* Quick View Presets */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', color: '#70808D', fontWeight: 600 }}>VIEW:</span>
            {(['EXTERIOR', 'INTERIOR', 'CUTAWAY', 'PATIENT', 'EQUIPMENT', 'REAR_ENTRY'] as CameraPreset[]).map((preset) => (
              <button
                key={preset}
                onClick={() => setCameraPreset(preset)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  fontSize: '11px',
                  fontWeight: 600,
                  border: 'none',
                  backgroundColor: state.cameraPreset === preset ? '#62C4F2' : '#F1F5F9',
                  color: state.cameraPreset === preset ? '#FFFFFF' : '#475569',
                  cursor: 'pointer',
                }}
              >
                {preset.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Interactive Stage Timeline Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          overflowX: 'auto',
          padding: '12px 16px',
          borderRadius: '16px',
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)',
        }}
      >
        {DEMO_STAGES.map((s, idx) => {
          const isPassed = currentStageIdx > idx;
          const isCurrent = state.currentStage === s.key;
          return (
            <button
              key={s.key}
              onClick={() => handleStageSelect(s.key)}
              title={s.shortDesc}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 10px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: isCurrent ? '#62C4F2' : isPassed ? 'rgba(54, 184, 121, 0.12)' : 'transparent',
                color: isCurrent ? '#FFFFFF' : isPassed ? '#36B879' : '#70808D',
                fontWeight: isCurrent ? 700 : 500,
                fontSize: '11.5px',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <span
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '10px',
                  fontWeight: 700,
                  backgroundColor: isCurrent ? '#FFFFFF' : isPassed ? '#36B879' : '#E2E8F0',
                  color: isCurrent ? '#258DC7' : isPassed ? '#FFFFFF' : '#70808D',
                }}
              >
                {isPassed ? '✓' : s.stepNumber}
              </span>
              <span>{s.label}</span>
              {idx < DEMO_STAGES.length - 1 && (
                <ChevronRight size={12} color="#CBD5E1" style={{ marginLeft: '4px' }} />
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Main Demonstration Layout: 70% 3D Viewport on Left, 30% Information Panels on Right */}
      <div className="demo-studio-grid">
        {/* Left: 3D Ambulance Viewport + Hospital Notification Banner */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Simulated Hospital Alert Banner (Animated entry when triggered) */}
          {state.hospitalNotification.received && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 18px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, rgba(98, 196, 242, 0.15), rgba(54, 184, 121, 0.15))',
                border: '1.5px solid #36B879',
                boxShadow: '0 4px 16px rgba(54, 184, 121, 0.15)',
                animation: 'fade-slide-down 0.4s ease-out',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: '#36B879',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Building2 size={18} color="#FFFFFF" />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: '#18324A', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                      SIMULATED HOSPITAL NOTIFICATION
                    </span>
                    <span className="badge badge-green" style={{ fontSize: '10px', padding: '2px 8px' }}>
                      {state.hospitalNotification.teamStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <span style={{ fontSize: '12px', color: '#2D3748' }}>
                    Incoming demo ambulance <strong>AMB-001</strong> | Patient: <strong>{state.patient.id}</strong> | Assigned: <strong>{state.hospitalNotification.assignedBay}</strong> | Simulated ETA: <strong>{state.ambulance.location.etaMinutes}m remaining</strong>
                  </span>
                </div>
              </div>

              <span style={{ fontSize: '11px', color: '#70808D', fontStyle: 'italic' }}>
                Illustrative reception event
              </span>
            </div>
          )}

          {/* 3D Ambulance Studio Viewport (Light Background #EEF7FB) */}
          <div className="demo-studio-viewport">
            <DigitalTwinCanvas height="100%" showInspector={false} />
          </div>

          {/* Stage Narrative Description Card */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 18px',
              borderRadius: '14px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Info size={18} color="#258DC7" />
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#258DC7', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Current Demonstration Step
                </span>
                <p style={{ fontSize: '13px', color: '#18324A', margin: '2px 0 0', fontWeight: 600 }}>
                  {DEMO_STAGES.find((s) => s.key === state.currentStage)?.shortDesc || 'Ambulance digital twin simulation active'}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button onClick={toggleCutaway} className="btn btn-outline btn-sm" style={{ fontSize: '11px' }}>
                <Layers size={12} />
                {state.ambulance.cutawayActive ? 'Cutaway (On)' : 'Cutaway'}
              </button>
              <button onClick={toggleRearDoors} className="btn btn-outline btn-sm" style={{ fontSize: '11px' }}>
                <Maximize2 size={12} />
                {state.ambulance.rearDoorsOpen ? 'Doors Open' : 'Doors'}
              </button>
              <button onClick={toggleStretcher} className="btn btn-outline btn-sm" style={{ fontSize: '11px' }}>
                <Sliders size={12} />
                {state.ambulance.stretcherExtended ? 'Stretcher Out' : 'Stretcher'}
              </button>
              <button onClick={toggleEmergencyLights} className="btn btn-outline btn-sm" style={{ fontSize: '11px' }}>
                <Sparkles size={12} />
                {state.ambulance.emergencyLightsOn ? 'Lights Active' : 'Strobe'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Telemetry, Equipment Status, Body Scan, Reports & Review Panels */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Card 1: SIMULATED BODY SCAN Progress */}
          <div
            style={{
              padding: '16px',
              borderRadius: '16px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              boxShadow: '0 2px 12px rgba(98, 196, 242, 0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Radio size={16} color="#258DC7" />
                <h3 style={{ fontSize: '13.5px', fontWeight: 700, color: '#18324A', margin: 0 }}>
                  SIMULATED BODY SCAN
                </h3>
              </div>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: state.bodyScan.scanComplete ? '#36B879' : '#258DC7',
                }}
              >
                {state.bodyScan.progressPercent}%
              </span>
            </div>

            {/* Progress bar */}
            <div
              style={{
                width: '100%',
                height: '8px',
                borderRadius: '9999px',
                backgroundColor: '#EDF2F7',
                overflow: 'hidden',
                marginBottom: '10px',
              }}
            >
              <div
                style={{
                  width: `${state.bodyScan.progressPercent}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #62C4F2, #36B879)',
                  transition: 'width 0.3s ease',
                  borderRadius: '9999px',
                }}
              />
            </div>

            {/* Anatomical Regions */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', textAlign: 'center' }}>
              {(['HEAD', 'CHEST', 'ABDOMEN', 'LIMBS'] as const).map((region) => {
                const isActive = state.bodyScan.activeRegion === region || state.bodyScan.activeRegion === 'FULL';
                return (
                  <div
                    key={region}
                    style={{
                      padding: '5px 4px',
                      borderRadius: '8px',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      backgroundColor: isActive ? 'rgba(98, 196, 242, 0.2)' : '#F8FAFC',
                      color: isActive ? '#258DC7' : '#94A3B8',
                      border: `1px solid ${isActive ? '#62C4F2' : '#E2E8F0'}`,
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {region}
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: '8px', fontSize: '10.5px', color: '#70808D', fontStyle: 'italic' }}>
              * Simulated demonstration sequence — not actual clinical CT/MRI imaging.
            </div>
          </div>

          {/* Card 2: Simulated Measurements & ECG Waveform */}
          <div
            style={{
              padding: '16px',
              borderRadius: '16px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              boxShadow: '0 2px 12px rgba(0, 0, 0, 0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={16} color="#62C4F2" />
                <h3 style={{ fontSize: '13.5px', fontWeight: 700, color: '#18324A', margin: 0 }}>
                  Simulated Patient Measurements
                </h3>
              </div>
              <span className={`badge ${state.sensors.ecgConnected ? 'badge-green' : 'badge-simulation'}`} style={{ fontSize: '10px' }}>
                {state.sensors.ecgConnected ? 'SIMULATED READING' : 'WAITING FOR SENSOR'}
              </span>
            </div>

            {/* Mini ECG Canvas Screen */}
            <div style={{ borderRadius: '10px', overflow: 'hidden', marginBottom: '12px' }}>
              <canvas ref={miniEcgRef} width={340} height={70} style={{ width: '100%', height: '70px', display: 'block' }} />
            </div>

            {/* Measurement Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div style={{ padding: '8px 10px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EDF2F7' }}>
                <span style={{ fontSize: '11px', color: '#526575', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Heart size={12} color="#F47FAE" /> Heart Rate
                </span>
                <strong style={{ fontSize: '16px', color: '#18324A', display: 'block', marginTop: '2px' }}>
                  {state.sensors.ecgConnected ? `${Math.round(state.vitals.heartRate)} BPM` : 'WAITING'}
                </strong>
              </div>

              <div style={{ padding: '8px 10px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EDF2F7' }}>
                <span style={{ fontSize: '11px', color: '#526575', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Droplets size={12} color="#62C4F2" /> Patient SpO2
                </span>
                <strong style={{ fontSize: '16px', color: '#18324A', display: 'block', marginTop: '2px' }}>
                  {state.sensors.spo2Connected ? `${Math.round(state.vitals.spo2)}%` : 'WAITING'}
                </strong>
              </div>

              <div style={{ padding: '8px 10px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EDF2F7' }}>
                <span style={{ fontSize: '11px', color: '#526575', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Activity size={12} color="#FFBF86" /> Blood Pressure
                </span>
                <strong style={{ fontSize: '14px', color: '#18324A', display: 'block', marginTop: '2px' }}>
                  {state.sensors.bpConnected ? `${Math.round(state.vitals.bloodPressureSystolic)}/${Math.round(state.vitals.bloodPressureDiastolic)}` : 'WAITING'}
                </strong>
              </div>

              <div style={{ padding: '8px 10px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EDF2F7' }}>
                <span style={{ fontSize: '11px', color: '#526575', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Thermometer size={12} color="#FFE27A" /> Temperature
                </span>
                <strong style={{ fontSize: '14px', color: '#18324A', display: 'block', marginTop: '2px' }}>
                  {state.sensors.tempConnected ? `${state.vitals.temperature.toFixed(1)} °C` : 'WAITING'}
                </strong>
              </div>
            </div>

            {/* Note distinguishing Patient SpO2 from Ambulance Oxygen */}
            <div style={{ marginTop: '10px', padding: '6px 10px', borderRadius: '8px', backgroundColor: 'rgba(98, 196, 242, 0.08)', fontSize: '10.5px', color: '#258DC7' }}>
              <strong>Oxygen Distinction:</strong> Patient SpO2 is {state.sensors.spo2Connected ? `${Math.round(state.vitals.spo2)}%` : 'waiting'}, separate from ambulance tank capacity ({state.ambulance.oxygenLevelPercent}%).
            </div>
          </div>

          {/* Card 3: 9 Clickable Medical Equipment Status Items */}
          <div
            style={{
              padding: '16px',
              borderRadius: '16px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h3 style={{ fontSize: '13.5px', fontWeight: 700, color: '#18324A', margin: 0 }}>
                Interactive Equipment (Click to Inspect)
              </h3>
              <span style={{ fontSize: '11px', color: '#70808D' }}>9 Devices</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
              {[
                { id: 'MONITOR', label: 'ECG Monitor', st: state.medicalDevices.ecgMonitor },
                { id: 'PULSE_OXIMETER', label: 'Pulse Ox', st: state.medicalDevices.pulseOximeter },
                { id: 'BP_CUFF', label: 'NIBP Cuff', st: state.medicalDevices.bpMonitor },
                { id: 'TEMP_SENSOR', label: 'Temp Probe', st: state.medicalDevices.tempSensor },
                { id: 'OXYGEN', label: `O2 Tank (${state.ambulance.oxygenLevelPercent}%)`, st: state.medicalDevices.oxygenSupply },
                { id: 'DEFIBRILLATOR', label: 'Defibrillator', st: state.medicalDevices.defibrillator },
                { id: 'IV_STAND', label: 'IV Pump', st: state.medicalDevices.ivEquipment },
                { id: 'EDGE_COMPUTER', label: 'Edge IoT', st: state.medicalDevices.edgeComputer },
                { id: 'GPS_MODULE', label: 'GPS Module', st: state.medicalDevices.gpsModule },
              ].map((dev) => {
                const isOnline = dev.st === 'ACTIVE' || dev.st === 'CONNECTED';
                const isInit = dev.st === 'INITIALIZING';
                return (
                  <button
                    key={dev.id}
                    onClick={() => setSelected3dObject(dev.id)}
                    style={{
                      padding: '8px 6px',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      backgroundColor: isOnline ? 'rgba(54, 184, 121, 0.08)' : isInit ? 'rgba(255, 191, 134, 0.1)' : '#F8FAFC',
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '11px', fontWeight: 600, color: '#18324A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {dev.label}
                    </div>
                    <span
                      style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        color: isOnline ? '#36B879' : isInit ? '#C05621' : '#94A3B8',
                      }}
                    >
                      ● {dev.st}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 4: Report Generation & Doctor Review Action */}
          <div
            style={{
              padding: '16px',
              borderRadius: '16px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={16} color="#36B879" />
                <h3 style={{ fontSize: '13.5px', fontWeight: 700, color: '#18324A', margin: 0 }}>
                  Simulation Report & Doctor Review
                </h3>
              </div>
              <span className={`badge ${state.reportState.status === 'READY' ? 'badge-green' : 'badge-simulation'}`} style={{ fontSize: '10px' }}>
                {state.reportState.status}
              </span>
            </div>

            <p style={{ fontSize: '12px', color: '#526575', margin: '0 0 12px' }}>
              {state.reportState.reportSummary}
            </p>

            {/* Actions: View Report & Download Report */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <button
                onClick={() => setShowReportModal(true)}
                className="btn btn-primary btn-sm"
                style={{ flex: 1, fontSize: '11.5px', justifyContent: 'center' }}
                disabled={state.reportState.status !== 'READY'}
              >
                <FileText size={13} />
                VIEW REPORT
              </button>

              <button
                onClick={downloadDemoReport}
                className="btn btn-outline btn-sm"
                style={{ flex: 1, fontSize: '11.5px', justifyContent: 'center' }}
                disabled={state.reportState.status !== 'READY'}
              >
                <Download size={13} />
                DOWNLOAD REPORT
              </button>
            </div>

            {/* Doctor Review Workflow */}
            <div style={{ paddingTop: '10px', borderTop: '1px solid #EDF2F7' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <Stethoscope size={14} color="#258DC7" />
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#18324A' }}>
                  Doctor Review Status:
                </span>
              </div>

              {state.doctorReview.status === 'ACKNOWLEDGED' ? (
                <div
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(54, 184, 121, 0.12)',
                    color: '#22543D',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <CheckCircle2 size={14} color="#36B879" />
                  DOCTOR REVIEW ACKNOWLEDGED — DEMO ({state.doctorReview.reviewedBy})
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={() => acknowledgeDoctorReport('Simulated telemetry noted, alert acknowledged.')}
                    className="btn btn-green btn-sm"
                    style={{ flex: 1, fontSize: '11px', padding: '6px 8px', justifyContent: 'center' }}
                    disabled={state.doctorReview.status !== 'READY_FOR_REVIEW'}
                  >
                    <CheckCircle2 size={12} />
                    ACKNOWLEDGE DEMO ALERT
                  </button>

                  <button
                    onClick={requestDoctorMoreInfo}
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '11px', padding: '6px 8px' }}
                    disabled={state.doctorReview.status !== 'READY_FOR_REVIEW'}
                  >
                    REQUEST INFO
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Report View Modal (Pop-up on View Report click) */}
      {showReportModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(24, 50, 74, 0.65)',
            backdropFilter: 'blur(6px)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '720px',
              maxHeight: '85vh',
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 22px',
                borderBottom: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={18} color="#258DC7" />
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#18324A', margin: 0 }}>
                  SMARTCARE SIMULATION REPORT
                </h3>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                style={{
                  border: 'none',
                  background: 'none',
                  fontSize: '18px',
                  color: '#70808D',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ flex: 1, padding: '20px', overflowY: 'auto', backgroundColor: '#F8FAFC' }}>
              <pre
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  color: '#18324A',
                  backgroundColor: '#FFFFFF',
                  padding: '16px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.5,
                }}
              >
                {generateReportText(state)}
              </pre>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 22px',
                borderTop: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
              }}
            >
              <span style={{ fontSize: '11px', color: '#70808D', fontStyle: 'italic' }}>
                Demonstration report generated from active simulation state.
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={downloadDemoReport} className="btn btn-primary btn-sm">
                  <Download size={13} />
                  DOWNLOAD DEMO REPORT (.TXT)
                </button>
                <button onClick={() => setShowReportModal(false)} className="btn btn-outline btn-sm">
                  CLOSE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
