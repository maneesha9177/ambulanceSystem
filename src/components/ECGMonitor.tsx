import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { Activity, Volume2, VolumeX } from 'lucide-react';

interface ECGMonitorProps {
  height?: number;
  showLeadSelector?: boolean;
  active?: boolean;
}

const POST_ENTRY_STAGES = new Set([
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
]);

export const ECGMonitor: React.FC<ECGMonitorProps> = ({
  height = 140,
  showLeadSelector = true,
  active,
}) => {
  const { state } = useDigitalTwin();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  const activeRef = useRef(active);

  useEffect(() => {
    stateRef.current = state;
    activeRef.current = active;
  }, [state, active]);

  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [selectedLead, setSelectedLead] = useState<string>('II');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastBeatTimeRef = useRef<number>(0);

  const playHeartBeep = useCallback(
    (freq: number = 880) => {
      if (!audioEnabled) return;
      try {
        if (!audioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      } catch {
        // Ignore audio autoplay restrictions
      }
    },
    [audioEnabled],
  );

  const isEcgActive =
    active !== undefined
      ? active
      : state.sensors.ecgConnected || POST_ENTRY_STAGES.has(state.currentStage);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let sweepX = 0;
    let lastTimestamp = performance.now();
    let simPhaseTime = 0;
    const sampleHistory: number[] = new Array(canvas.width || 600).fill(height / 2 + 4);

    const render = (now: number) => {
      animationId = requestAnimationFrame(render);
      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      const currentState = stateRef.current;
      const monitoringActive =
        activeRef.current !== undefined
          ? activeRef.current
          : currentState.sensors.ecgConnected || POST_ENTRY_STAGES.has(currentState.currentStage);

      const width = canvas.width;
      const h = canvas.height;
      const midY = h / 2 + 4;

      // Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#0B1F3A');
      bgGrad.addColorStop(1, '#112A4C');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, h);

      // Oscilloscope grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1;
      const gridSize = 16;
      ctx.beginPath();
      for (let x = 0; x < width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      if (!monitoringActive) {
        // Flat standby baseline + clear status until patient enters ambulance
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#7DD3FC';
        ctx.font = '700 12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('STANDBY · AWAITING PATIENT ENTRY ON STRETCHER', width / 2, midY - 10);
        ctx.textAlign = 'start';
        sweepX = 0;
        sampleHistory.fill(midY);
        return;
      }

      const isPaused = currentState.playbackState === 'PAUSED';
      if (!isPaused) {
        const speedMult = currentState.currentStage === 'IDLE' ? 1 : currentState.playbackSpeed;
        simPhaseTime += dt * speedMult;
      }

      const bpm = Math.max(40, currentState.vitals.heartRate);
      const p = (simPhaseTime * (bpm / 60)) % 1;
      const isCardiac = currentState.currentScenario === 'CARDIAC';
      const isElevated = bpm > 110 || isCardiac;

      let waveY = 0;
      if (p > 0.1 && p < 0.22) {
        waveY = Math.sin(((p - 0.1) / 0.12) * Math.PI) * 7;
      } else if (p >= 0.28 && p < 0.32) {
        waveY = -((p - 0.28) / 0.04) * 8;
      } else if (p >= 0.32 && p < 0.37) {
        const rNorm = (p - 0.32) / 0.05;
        waveY = Math.sin(rNorm * Math.PI) * 34;

        if (!isPaused && now - lastBeatTimeRef.current > 400 && rNorm > 0.4 && rNorm < 0.6) {
          lastBeatTimeRef.current = now;
          playHeartBeep(isCardiac ? 950 : 880);
        }
      } else if (p >= 0.37 && p < 0.41) {
        waveY = -Math.sin(((p - 0.37) / 0.04) * Math.PI) * 13;
      } else if (p >= 0.48 && p < 0.68) {
        const stElevation = isCardiac ? 12 : 0;
        waveY = Math.sin(((p - 0.48) / 0.2) * Math.PI) * (10 + stElevation * 0.45) + stElevation;
      }

      const wander = Math.sin(simPhaseTime * 2) * 1.5;
      const finalY = midY - (waveY + wander);

      if (!isPaused) {
        sampleHistory[Math.floor(sweepX)] = finalY;
      }

      const strokeColor = isElevated ? '#F472B6' : '#38BDF8';
      ctx.lineWidth = 2.3;
      ctx.strokeStyle = strokeColor;
      ctx.shadowColor = isElevated ? 'rgba(244, 114, 182, 0.75)' : 'rgba(56, 189, 248, 0.75)';
      ctx.shadowBlur = 7;

      ctx.beginPath();
      let started = false;
      for (let x = 0; x < width; x++) {
        if (Math.abs(x - sweepX) < 14) {
          started = false;
          continue;
        }
        const yVal = sampleHistory[x];
        if (!started) {
          ctx.moveTo(x, yVal);
          started = true;
        } else {
          ctx.lineTo(x, yVal);
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      const eraseWidth = 14;
      const eraseGradient = ctx.createLinearGradient(sweepX, 0, sweepX + eraseWidth, 0);
      eraseGradient.addColorStop(0, 'rgba(11, 31, 58, 0.95)');
      eraseGradient.addColorStop(1, 'rgba(11, 31, 58, 0)');
      ctx.fillStyle = eraseGradient;
      ctx.fillRect(sweepX, 0, eraseWidth, h);

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sweepX, finalY, 3, 0, Math.PI * 2);
      ctx.fill();

      if (!isPaused) {
        const pxPerFrame = 2 * (currentState.currentStage === 'IDLE' ? 1 : currentState.playbackSpeed);
        sweepX = (sweepX + pxPerFrame) % width;
      }
    };

    animationId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [height, playHeartBeep]);

  const isElevated = isEcgActive && (state.vitals.heartRate > 110 || state.currentScenario === 'CARDIAC');

  return (
    <div
      style={{
        background: 'linear-gradient(145deg, #0D2340 0%, #142F54 100%)',
        borderRadius: '14px',
        padding: '12px 14px',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        boxShadow: '0 6px 18px rgba(14, 165, 233, 0.16)',
        position: 'relative',
        color: '#FFFFFF',
      }}
    >
      {/* Header bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
          borderBottom: '1px solid rgba(56, 189, 248, 0.2)',
          paddingBottom: '6px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={15} color={isElevated ? '#F472B6' : '#38BDF8'} />
          <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.4px' }}>
            ECG OSCILLOSCOPE
          </span>
          <span
            style={{
              fontSize: '10px',
              background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.25), rgba(244, 114, 182, 0.25))',
              color: '#E0F2FE',
              padding: '2px 7px',
              borderRadius: '999px',
              border: '1px solid rgba(244, 114, 182, 0.35)',
              fontWeight: 700,
            }}
          >
            LEAD {selectedLead}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {showLeadSelector && (
            <div style={{ display: 'flex', gap: '3px' }}>
              {['I', 'II', 'III', 'V5'].map((lead) => (
                <button
                  key={lead}
                  type="button"
                  onClick={() => setSelectedLead(lead)}
                  style={{
                    fontSize: '10.5px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    color: selectedLead === lead ? '#FFFFFF' : '#94A3B8',
                    backgroundColor: selectedLead === lead ? '#0EA5E9' : 'transparent',
                    border: 'none',
                    fontWeight: 600,
                  }}
                >
                  {lead}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setAudioEnabled(!audioEnabled)}
            title={audioEnabled ? 'Mute Heart Tone' : 'Enable Heart Tone'}
            style={{
              color: audioEnabled ? '#38BDF8' : '#94A3B8',
              display: 'flex',
              alignItems: 'center',
              border: 'none',
              background: 'none',
            }}
          >
            {audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '18px',
                fontWeight: 700,
                color: !isEcgActive ? '#94A3B8' : isElevated ? '#F472B6' : '#38BDF8',
              }}
            >
              {isEcgActive ? Math.round(state.vitals.heartRate) : '--'}
            </span>
            <span style={{ fontSize: '10px', color: '#94A3B8' }}>BPM</span>
          </div>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={580}
        height={height}
        style={{
          width: '100%',
          height: `${height}px`,
          display: 'block',
          borderRadius: '8px',
        }}
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '6px',
          fontSize: '10px',
          color: '#94A3B8',
        }}
      >
        <span>25 mm/s | 10 mm/mV | DSP: 0.05–150 Hz</span>
        <span style={{ color: isEcgActive ? '#F472B6' : '#7DD3FC', fontWeight: 600 }}>
          {isEcgActive ? '● LIVE TELEMETRY' : '● STANDBY'}
        </span>
      </div>
    </div>
  );
};
