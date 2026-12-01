import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { DigitalTwinCanvas } from '../components/DigitalTwinCanvas';
import {
  Play,
  Box,
  Shield,
  Heart,
  Truck,
  Building2,
  Stethoscope,
  Zap,
} from 'lucide-react';

interface LandingPageProps {
  onEnterDashboard: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterDashboard }) => {
  const { runCompleteSimulation, setActiveView, setCameraPreset } = useDigitalTwin();

  const handleRunDemo = () => {
    runCompleteSimulation();
    setActiveView('simulation');
    onEnterDashboard();
  };

  const handleExploreTwin = () => {
    setActiveView('digitaltwin');
    setCameraPreset('EXTERIOR');
    onEnterDashboard();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '48px', paddingBottom: '60px' }}>
      {/* Hero Section (Requirement #54) */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--color-border-subtle)',
          padding: '40px 48px',
          boxShadow: 'var(--shadow-md)',
          display: 'grid',
          gridTemplateColumns: '1.1fr 1fr',
          gap: '36px',
          alignItems: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span className="badge badge-simulation">SIMULATED DEMO</span>
            <span className="badge badge-simulation">SYNTHETIC DATA</span>
          </div>

          <h1 style={{ fontSize: '36px', fontWeight: 800, color: 'var(--color-navy)', letterSpacing: '-0.5px', lineHeight: 1.15, marginBottom: '14px' }}>
            SMARTCARE
            <span style={{ display: 'block', fontSize: '20px', fontWeight: 600, color: 'var(--color-sky-blue)', marginTop: '4px' }}>
              Digital Twin Emergency System
            </span>
          </h1>

          <p style={{ fontSize: '15px', color: 'var(--color-text-secondary)', lineHeight: 1.5, marginBottom: '24px', maxWidth: '500px' }}>
            An interactive demonstration of how synthetic patient, ambulance, doctor, and hospital updates can be presented together. It is not connected to dispatch or clinical services.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <button
              onClick={handleRunDemo}
              className="btn btn-primary btn-lg"
            >
              <Play size={16} fill="#FFFFFF" />
              RUN COMPLETE DEMO
            </button>

            <button
              onClick={handleExploreTwin}
              className="btn btn-secondary btn-lg"
            >
              <Box size={16} />
              EXPLORE DIGITAL TWIN
            </button>
          </div>
        </div>

        {/* Hero 3D Ambulance Visual */}
        <div
          style={{
            height: '420px',
            borderRadius: '16px',
            overflow: 'hidden',
            border: '1px solid #DDF0FA',
            boxShadow: '0 8px 30px rgba(79, 175, 227, 0.12)',
            position: 'relative',
          }}
        >
          <DigitalTwinCanvas height="100%" showInspector={false} />
        </div>
      </div>

      {/* How It Works: 5 Clear Stages (Requirement #53, #54) */}
      <div>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-sky-blue)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
            Connected Coordination
          </span>
          <h2 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--color-navy)', marginTop: '4px' }}>
            How SmartCare Works
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
            From transit onset to hospital intake, one single continuous digital twin.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          {[
            { step: '01', title: 'Patient Monitoring', desc: 'Simulated 12-lead ECG, SpO2, and NIBP stream from ambulance leads.', icon: Heart, color: 'var(--color-baby-pink)' },
            { step: '02', title: 'Simulation Sync', desc: 'Synthetic ambulance and stretcher state is reflected in the interactive 3D scene.', icon: Box, color: 'var(--color-sky-blue)' },
            { step: '03', title: 'AI Decision Support', desc: 'Edge analytics flag abnormal physiological patterns before arrival.', icon: Zap, color: 'var(--color-deep-blue)' },
            { step: '04', title: 'Doctor Push Alert', desc: 'Attending cardiologists review telemetry and order cath lab standby.', icon: Stethoscope, color: 'var(--color-sky-blue)' },
            { step: '05', title: 'Hospital Readiness Demo', desc: 'Illustrative readiness indicators appear; no real facility or staff are contacted.', icon: Building2, color: 'var(--color-success)' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--color-border-subtle)',
                  padding: '20px',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--color-soft-sky)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={18} color="var(--color-deep-blue)" />
                  </div>
                  <span style={{ fontSize: '18px', fontWeight: 800, color: '#CBD5E1', fontFamily: 'var(--font-mono)' }}>
                    {item.step}
                  </span>
                </div>

                <h3 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--color-navy)', marginTop: '4px' }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', lineHeight: 1.4 }}>
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feature Highlights Grid */}
      <div>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--color-navy)' }}>
            Simulation Capabilities
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          {[
            { title: 'Illustrative Route', desc: 'A synthetic route marker, speed, distance, and ETA; this demo has no GPS or traffic integration.', icon: Truck },
            { title: 'Interactive 3D Digital Twin', desc: 'Studio medical environment with functional animated stretcher, cutaway, and patient breathing.', icon: Box },
            { title: 'Synthetic Scenario Flags', desc: 'Scenario-generated visual flags only. No clinical interpretation or treatment guidance is provided.', icon: Shield },
            { title: 'Illustrative Hospital Readiness', desc: 'Sample department states for the workflow; no beds, staff, or resources are reserved.', icon: Building2 },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--color-border-subtle)',
                  padding: '22px',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--color-soft-sky)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <Icon size={18} color="var(--color-deep-blue)" />
                </div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '6px' }}>
                  {feat.title}
                </h3>
                <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', lineHeight: 1.4 }}>
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Safety & Research Disclaimer Banner (Requirement #2) */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid rgba(229, 168, 59, 0.4)',
          padding: '16px 22px',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <span className="badge badge-warning" style={{ fontSize: '10.5px' }}>
          SIMULATION DISCLAIMER
        </span>
        <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', lineHeight: 1.4 }}>
          SMARTCARE is an experimental simulation prototype, not a medical device. All vitals, scans, ECG waveforms, reports, routes, and hospital statuses are simulated; no real patient, clinician, hospital, device, or dispatch service is connected.
        </p>
      </div>
    </div>
  );
};
