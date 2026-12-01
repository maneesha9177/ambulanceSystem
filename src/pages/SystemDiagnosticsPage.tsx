import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import {
  Cpu,
  Server,
  Radio,
} from 'lucide-react';

export const SystemDiagnosticsPage: React.FC = () => {
  const { state } = useDigitalTwin();
  const backendConnected = state.connectionStatus === 'LIVE';
  const endpoints = [
    { method: 'GET', path: '/api/health/live', desc: 'Backend liveness endpoint' },
    { method: 'GET', path: '/api/twins/AMB-001', desc: 'Synthetic authoritative simulation snapshot' },
    { method: 'POST', path: '/api/simulation/start', desc: 'Start a synthetic scenario' },
    { method: 'POST', path: '/api/simulation/pause', desc: 'Pause the backend simulation' },
    { method: 'POST', path: '/api/simulation/resume', desc: 'Resume the backend simulation' },
    { method: 'POST', path: '/api/simulation/reset', desc: 'Reset the backend simulation' },
    { method: 'POST', path: '/api/simulation/stage', desc: 'Select a simulation timeline stage' },
    { method: 'PATCH', path: '/api/simulation/config', desc: 'Update scenario or playback speed' },
    { method: 'WS', path: '/ws/twins/AMB-001', desc: 'Revisioned simulation snapshot stream' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Header */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              backgroundColor: 'var(--color-navy)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Cpu size={22} color="#FFFFFF" />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <span className={`badge ${backendConnected ? 'badge-live' : 'badge-simulation'}`}>
                {backendConnected ? 'SIM BACKEND CONNECTED' : 'OFFLINE DEMO'}
              </span>
              <span className="badge badge-simulation">ADMIN / DEV VIEW</span>
            </div>
            <h1 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-navy)' }}>
              System Diagnostics & Telemetry Pipeline
            </h1>
            <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>
              Actual API/WebSocket contract, connection state, and integrations that are not implemented.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{ padding: '8px 14px', backgroundColor: 'var(--color-bg-app)', borderRadius: '10px', textAlign: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>
              Backend Connection
            </span>
            <span style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-navy)' }}>
              {backendConnected ? 'CONNECTED' : 'OFFLINE'}
            </span>
          </div>

          <div style={{ padding: '8px 14px', backgroundColor: 'var(--color-bg-app)', borderRadius: '10px', textAlign: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>
              Last Snapshot
            </span>
            <span style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-sky-blue)' }}>
              {state.lastSynchronizedAt}
            </span>
          </div>
        </div>
      </div>

      {/* 2-Column: API Endpoints + MQTT Topics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }}>
        {/* API Gateway Status */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border-subtle)',
            padding: '20px',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Server size={16} color="var(--color-deep-blue)" />
              <h3 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--color-navy)' }}>
                FastAPI & WebSocket Gateway
              </h3>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Port 8000</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {endpoints.map((ep) => (
              <div
                key={ep.path}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  backgroundColor: 'var(--color-bg-app)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        padding: '1px 6px',
                        borderRadius: '4px',
                        backgroundColor: ep.method === 'WS' ? 'var(--color-soft-pink)' : 'var(--color-soft-sky)',
                        color: ep.method === 'WS' ? '#B8476B' : 'var(--color-deep-blue)',
                        fontSize: '10px',
                        fontWeight: 700,
                      }}
                    >
                      {ep.method}
                    </span>
                    <strong style={{ fontFamily: 'var(--font-mono)' }}>{ep.path}</strong>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block', marginTop: '2px' }}>
                    {ep.desc}
                  </span>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span style={{ color: backendConnected ? 'var(--color-success)' : 'var(--color-text-muted)', fontWeight: 700, display: 'block' }}>
                    {ep.method === 'WS' && backendConnected ? 'CONNECTED' : backendConnected ? 'AVAILABLE' : 'NOT VERIFIED'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Future integrations */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border-subtle)',
            padding: '20px',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Radio size={16} color="var(--color-sky-blue)" />
              <h3 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--color-navy)' }}>
                Future Integrations
              </h3>
            </div>
            <span className="badge badge-simulation" style={{ fontSize: '9px', padding: '1px 6px' }}>NOT CONNECTED</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>
            <p>These features require future integration and are not present in this prototype:</p>
            <ul style={{ paddingLeft: '18px', lineHeight: 1.8 }}>
              <li>Medical hardware and sensor gateways</li>
              <li>GPS, dispatch, or traffic-corridor services</li>
              <li>Hospital messaging, patient records, or staff availability</li>
              <li>MQTT broker and production telemetry transport</li>
            </ul>
          </div>
        </div>
      </div>

      {/* WebGL Rendering Engine Metrics */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border-subtle)',
          padding: '18px 20px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '12px' }}>
          Three.js Scene Information
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          <div style={{ padding: '10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>Scene</span>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-deep-blue)' }}>Interactive Three.js</span>
          </div>

          <div style={{ padding: '10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>Environment Background</span>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-deep-blue)' }}>#EEF7FB (Light Studio)</span>
          </div>

          <div style={{ padding: '10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>Scene Background</span>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-navy)' }}>Light medical studio</span>
          </div>

          <div style={{ padding: '10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>Offline behavior</span>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-deep-blue)' }}>Local demo fallback</span>
          </div>
        </div>
      </div>
    </div>
  );
};
