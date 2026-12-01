import React, { useState } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { ECGMonitor } from '../components/ECGMonitor';
import { useCoordination } from '../hooks/useSharedWorkflow';
import type { ScenarioType } from '../types/digitalTwin';
import { Activity, Brain, HeartPulse, Send, ShieldAlert, Wind } from 'lucide-react';

export const MonitorPage: React.FC = () => {
  const { state, setScenario } = useDigitalTwin();
  const { vitals, patient, ambulance } = state;
  const { sendDoctorAdvice, isSubmitting } = useCoordination();
  const [orderText, setOrderText] = useState('');
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  const isCritical =
    state.currentScenario === 'CARDIAC' ||
    state.currentScenario === 'RESPIRATORY' ||
    state.currentScenario === 'TRAUMA' ||
    vitals.heartRate > 120 ||
    vitals.spo2 < 91;

  const mapValue = Math.round((vitals.bloodPressureSystolic + 2 * vitals.bloodPressureDiastolic) / 3);

  const handleSendOrder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!orderText.trim()) return;
    setOrderFeedback(null);
    try {
      await sendDoctorAdvice({
        clinicalObservations: `Monitor HR ${Math.round(vitals.heartRate)} BPM, SpO2 ${Math.round(vitals.spo2)}%, BP ${vitals.bloodPressureSystolic}/${vitals.bloodPressureDiastolic}`,
        conditionAssessment: `${state.currentScenario} telemetry monitoring`,
        simulatedAdvice: orderText.trim(),
        immediateCareInstructions: orderText.trim(),
        consultationNotes: 'Sent from Live Patient Monitor',
      });
      setOrderText('');
      setOrderFeedback('Order sent to ambulance & saved in SQLite database.');
    } catch {
      setOrderFeedback('Could not reach backend API on port 8000.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #09192e 0%, #102a49 100%)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          padding: '18px 22px',
          color: '#ffffff',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div>
          <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.08em' }}>
            DEDICATED PATIENT TELEMETRY MONITOR &bull; UNIT {ambulance.id}
          </span>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#ffffff', marginTop: '2px' }}>
            SIMULATED PATIENT ({patient.name}) &bull; {patient.triageCategory} TRIAGE
          </h2>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {(['NORMAL', 'CARDIAC', 'RESPIRATORY', 'TRAUMA', 'RECOVERY'] as ScenarioType[]).map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => setScenario(sc)}
              style={{
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                border: 'none',
                color: '#ffffff',
                backgroundColor:
                  state.currentScenario === sc
                    ? sc === 'CARDIAC' || sc === 'TRAUMA'
                      ? '#e11d48'
                      : '#0ea5e9'
                    : 'rgba(255, 255, 255, 0.12)',
              }}
            >
              {sc}
            </button>
          ))}
        </div>
      </div>

      {/* Main ECG Oscilloscope (Dedicated full-width monitor) */}
      <ECGMonitor height={180} showLeadSelector active />

      {/* Vitals & Internal Organ Telemetry Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', padding: '16px', border: '1px solid #FBCFE8', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#be185d', fontSize: '11.5px', fontWeight: 700 }}>
            <span>HEART RATE</span>
            <HeartPulse size={16} />
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '30px', fontWeight: 800, color: isCritical ? '#e11d48' : 'var(--color-navy)', margin: '6px 0' }}>
            {Math.round(vitals.heartRate)} <small style={{ fontSize: '13px' }}>BPM</small>
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>3D Echo Doppler synchronized</span>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', padding: '16px', border: '1px solid #BAE6FD', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0284c7', fontSize: '11.5px', fontWeight: 700 }}>
            <span>SpO₂ SATURATION</span>
            <Wind size={16} />
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '30px', fontWeight: 800, color: vitals.spo2 < 92 ? '#e11d48' : '#0c4a6e', margin: '6px 0' }}>
            {Math.round(vitals.spo2)} <small style={{ fontSize: '13px' }}>%</small>
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Thoracic EIT lung monitoring</span>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', padding: '16px', border: '1px solid #BAE6FD', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0284c7', fontSize: '11.5px', fontWeight: 700 }}>
            <span>ARTERIAL BP / MAP</span>
            <Activity size={16} />
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '26px', fontWeight: 800, color: '#0c4a6e', margin: '6px 0' }}>
            {vitals.bloodPressureSystolic}/{vitals.bloodPressureDiastolic}
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>MAP: {mapValue} mmHg</span>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', padding: '16px', border: '1px solid #FBCFE8', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#be185d', fontSize: '11.5px', fontWeight: 700 }}>
            <span>RESPIRATORY / PERFUSION</span>
            <Brain size={16} />
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '26px', fontWeight: 800, color: '#831843', margin: '6px 0' }}>
            {vitals.respiratoryRate} <small style={{ fontSize: '13px' }}>/min</small>
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Perfusion Index: {vitals.perfusionIndex}%</span>
        </div>
      </div>

      {/* Internal Trauma Telemetry Channels + Quick Doctor Order */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(300px, 1fr)', gap: '16px' }}>
        <div style={{ backgroundColor: '#09192e', borderRadius: '16px', padding: '18px 20px', color: '#ffffff', border: '1px solid rgba(56, 189, 248, 0.35)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <strong style={{ fontSize: '13.5px', color: '#38bdf8', letterSpacing: '0.04em' }}>
              INTERNAL TRAUMA SCANNER TELEMETRY CHANNELS
            </strong>
            <span style={{ fontSize: '11px', color: '#f87171', fontWeight: 700 }}>SIMULATED INDICATORS</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px' }}>
            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(248,113,113,0.4)' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '10.5px' }}>ABDOMINAL eFAST</span>
              <strong style={{ color: '#f87171' }}>Simulated Free Fluid Detection</strong>
            </div>
            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(248,113,113,0.4)' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '10.5px' }}>CARDIAC DOPPLER</span>
              <strong style={{ color: '#f87171' }}>Cardiac Assessment – Simulation</strong>
            </div>
            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(56,189,248,0.35)' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '10.5px' }}>THORACIC EIT</span>
              <strong style={{ color: '#38bdf8' }}>Chest Assessment – Simulated Finding</strong>
            </div>
            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(244,114,182,0.4)' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '10.5px' }}>CRANIAL NIRS</span>
              <strong style={{ color: '#f9a8d4' }}>Head Injury Assessment – Simulation</strong>
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '18px 20px', border: '1px solid var(--color-border-subtle)', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldAlert size={16} color="var(--color-pink)" />
            <strong style={{ fontSize: '14px', color: 'var(--color-navy)' }}>Send Live Order to Ambulance Crew</strong>
          </div>
          <form onSubmit={(e) => void handleSendOrder(e)} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <textarea
              rows={3}
              required
              value={orderText}
              onChange={(e) => setOrderText(e.target.value)}
              placeholder="Enter immediate crew instruction (saved to SQLite DB)…"
            />
            <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-sm">
              <Send size={13} /> {isSubmitting ? 'Sending…' : 'Send & Save Order'}
            </button>
          </form>
          {orderFeedback && <p style={{ fontSize: '12px', fontWeight: 600, color: '#059669' }}>✓ {orderFeedback}</p>}
        </div>
      </div>
    </div>
  );
};
