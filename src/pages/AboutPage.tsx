import React from 'react';
import { Box, Activity, Cpu, Stethoscope, Building2, Truck, Server } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div style={{ maxWidth: '920px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '26px' }}>
      {/* Header */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--color-border-subtle)',
          padding: '28px 32px',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <span className="badge badge-simulation" style={{ marginBottom: '8px' }}>
          ABOUT THE PLATFORM
        </span>
        <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--color-navy)', marginBottom: '8px' }}>
          SMARTCARE: Emergency Simulation Prototype
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
          An interactive demonstration of simulated ambulance, patient, equipment, and hospital workflows. It is not connected to emergency responders, live telemetry, or hospital departments.
        </p>
      </div>

      {/* What is a Digital Twin? */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border-subtle)',
          padding: '24px 28px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '10px' }}>
          What is a Healthcare Digital Twin?
        </h2>
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-primary)', lineHeight: 1.6, marginBottom: '12px' }}>
          A digital twin can represent a physical object using connected data. This prototype instead uses synthetic values to demonstrate how such a workflow might be visualized; it does not ingest live device data or make clinical decisions.
        </p>
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
          The 3D ambulance, patient, sensor readings, waveforms, and hospital readiness shown here are illustrative. No real patient is monitored, no scan or diagnosis is performed, and no doctor or hospital receives this information.
        </p>
      </div>

      {/* System Architecture Diagram (Requirement #55) */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border-subtle)',
          padding: '24px 28px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '14px' }}>
          System Data Flow Architecture
        </h2>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            backgroundColor: '#EEF7FB',
            padding: '20px',
            borderRadius: '12px',
            border: '1px solid #DDF0FA',
          }}
        >
          {[
            { label: 'SIMULATED INPUT', sub: 'Synthetic vitals', icon: Activity },
            { label: 'AMBULANCE', sub: 'Transit Unit', icon: Truck },
            { label: 'EDGE DEVICE', sub: 'Local Analytics', icon: Cpu },
            { label: 'BACKEND', sub: 'FastAPI / WebSocket', icon: Server },
            { label: 'DIGITAL TWIN', sub: 'Authoritative State', icon: Box },
            { label: 'DOCTOR', sub: 'Clinical Review', icon: Stethoscope },
            { label: 'HOSPITAL', sub: 'Readiness & Bay 03', icon: Building2 },
          ].map((node, index, arr) => {
            const Icon = node.icon;
            return (
              <React.Fragment key={node.label}>
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    textAlign: 'center',
                    boxShadow: '0 2px 6px rgba(24, 50, 74, 0.05)',
                    border: '1px solid var(--color-border-subtle)',
                    minWidth: '95px',
                  }}
                >
                  <Icon size={16} color="var(--color-sky-blue)" style={{ margin: '0 auto 4px' }} />
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-navy)' }}>
                    {node.label}
                  </div>
                  <div style={{ fontSize: '9.5px', color: 'var(--color-text-secondary)' }}>
                    {node.sub}
                  </div>
                </div>

                {index < arr.length - 1 && (
                  <span style={{ color: 'var(--color-sky-blue)', fontWeight: 800, fontSize: '14px' }}>
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <section
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border-subtle)',
          padding: '24px 28px',
          boxShadow: 'var(--shadow-sm)',
        }}
        aria-labelledby="academic-guide-heading"
      >
        <span className="badge badge-simulation" style={{ marginBottom: '8px' }}>ACADEMIC DEMONSTRATION</span>
        <h2 id="academic-guide-heading" style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '14px' }}>
          Learning objectives and evaluation
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
          {[
            {
              title: 'Workflow modeling',
              text: 'Follow a staged emergency journey from fictional patient intake through monitoring, consultation, hospital readiness, and handover.',
            },
            {
              title: 'Shared state',
              text: 'Observe how a backend snapshot, scenario selection, vitals history, and role-based presentation are reflected across the interface.',
            },
            {
              title: 'Human communication',
              text: 'Demonstrate simulated doctor advice, ambulance-nurse observations, message acknowledgement, and hospital team preparation.',
            },
            {
              title: 'Evaluation boundaries',
              text: 'Discuss usability and information flow only. The project has no live devices, clinical validation, real identity scan, or real service integrations.',
            },
          ].map((item) => (
            <article key={item.title} style={{ padding: '14px', borderRadius: '9px', background: 'var(--color-bg-app)' }}>
              <h3 style={{ fontSize: '13px', color: 'var(--color-navy)', marginBottom: '6px' }}>{item.title}</h3>
              <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', lineHeight: 1.55 }}>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Technologies & Safety Disclaimers */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border-subtle)',
            padding: '22px',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '8px' }}>
            Technology Stack
          </h3>
          <ul style={{ paddingLeft: '18px', fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
            <li><strong>Frontend:</strong> React 19, TypeScript, Vite</li>
            <li><strong>3D Graphics:</strong> Three.js studio rendering engine</li>
            <li><strong>Styling:</strong> Vanilla CSS system (Inter & JetBrains Mono)</li>
            <li><strong>Protocols:</strong> WebSocket simulation stream; MQTT is not implemented</li>
            <li><strong>Backend Architecture:</strong> Python FastAPI & Pydantic</li>
          </ul>
        </div>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            border: '1.5px solid rgba(229, 168, 59, 0.4)',
            padding: '22px',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-warning)', marginBottom: '8px' }}>
            Safety & Ethical Positioning
          </h3>
          <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', lineHeight: 1.5, marginBottom: '8px' }}>
            SMARTCARE is a demonstration prototype. It does not generate diagnoses, clinical recommendations, or treatment decisions.
          </p>
          <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
            Pattern flags are synthetic display events only and are not sent to clinicians or hospitals.
          </p>
        </div>
      </div>
    </div>
  );
};
