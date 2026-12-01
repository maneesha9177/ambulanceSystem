import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';

export const ClinicalAlertBanner: React.FC = () => {
  const { state, acknowledgeAlert, setActiveView, setCameraPreset } = useDigitalTwin();

  const unacknowledgedAlerts = state.alerts.filter((a) => !a.acknowledged);
  const activeAlert = unacknowledgedAlerts[0] || state.alerts[0];

  if (!activeAlert) return null;

  return (
    <div
      style={{
        backgroundColor: activeAlert.acknowledged ? '#FFFFFF' : '#FFF5F5',
        borderRadius: 'var(--radius-lg)',
        border: `1.5px solid ${
          activeAlert.acknowledged ? 'var(--color-border-subtle)' : 'rgba(217, 83, 79, 0.35)'
        }`,
        padding: '16px 20px',
        boxShadow: activeAlert.acknowledged ? 'var(--shadow-sm)' : '0 4px 16px rgba(217, 83, 79, 0.12)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        position: 'relative',
        transition: 'all 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              backgroundColor: activeAlert.acknowledged ? '#E8F6EF' : '#FDECEC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {activeAlert.acknowledged ? (
              <ShieldCheck size={18} color="var(--color-success)" />
            ) : (
              <AlertCircle size={18} color="var(--color-critical)" />
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: activeAlert.acknowledged ? 'var(--color-success)' : 'var(--color-critical)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px',
                }}
              >
                {activeAlert.acknowledged ? 'Clinical Alert Acknowledged' : 'High-Priority Clinical Alert'}
              </span>
              <span className="badge badge-simulation" style={{ fontSize: '9.5px', padding: '1px 6px' }}>
                SIMULATION
              </span>
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-navy)' }}>
              {activeAlert.title}
            </h3>
          </div>
        </div>

        <span style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap' }}>
          {activeAlert.timestamp}
        </span>
      </div>

      <div style={{ fontSize: '13px', color: 'var(--color-text-primary)', lineHeight: 1.4 }}>
        <p style={{ marginBottom: '6px' }}>{activeAlert.message}</p>
        <p style={{ fontWeight: 600, color: 'var(--color-navy)' }}>
          Recommendation:{' '}
          <span style={{ fontWeight: 500, color: 'var(--color-text-secondary)' }}>
            {activeAlert.recommendation}
          </span>
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
          paddingTop: '8px',
          borderTop: '1px solid rgba(226, 232, 240, 0.8)',
        }}
      >
        {!activeAlert.acknowledged ? (
          <button
            onClick={() => acknowledgeAlert(activeAlert.id)}
            className="btn btn-sm btn-danger"
            style={{ fontSize: '12px', padding: '6px 14px' }}
          >
            <CheckCircle2 size={13} />
            Acknowledge Alert
          </button>
        ) : (
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--color-success)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <CheckCircle2 size={13} />
            Acknowledged by Dr. Reed
          </span>
        )}

        <button
          onClick={() => {
            setActiveView('digitaltwin');
            setCameraPreset('PATIENT');
          }}
          className="btn btn-sm btn-secondary"
          style={{ fontSize: '12px', padding: '6px 14px' }}
        >
          View Digital Twin
        </button>

        <button
          onClick={() => setActiveView('hospital')}
          className="btn btn-sm btn-outline"
          style={{ fontSize: '12px', padding: '6px 14px' }}
        >
          Hospital Readiness
        </button>
      </div>
    </div>
  );
};
