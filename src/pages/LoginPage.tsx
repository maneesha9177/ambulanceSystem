import React, { useState } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import type { UserRole } from '../types/digitalTwin';
import { DigitalTwinCanvas } from '../components/DigitalTwinCanvas';
import {
  Shield,
  Stethoscope,
  Truck,
  Building2,
  User,
  ArrowRight,
} from 'lucide-react';

interface LoginPageProps {
  onEnterDemo: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onEnterDemo }) => {
  const {
    currentUserRole,
    setCurrentUserRole,
    currentUserName,
    setCurrentUserName,
    setActiveView,
    addNotification,
  } = useDigitalTwin();
  const [nameInput, setNameInput] = useState(currentUserName);

  const handleRoleSelect = (role: UserRole) => setCurrentUserRole(role);

  const handleEnterDemo = () => {
    const name = nameInput.trim();
    if (!name) return;
    setCurrentUserName(name);
    addNotification('Demo role selected', `${currentUserRole} presentation selected. This is not authentication.`, 'blue');
    const roleViews: Record<UserRole, string> = {
      DOCTOR: 'doctor',
      PARAMEDIC: 'ambulance',
      HOSPITAL: 'hospital',
      PATIENT: 'patient',
      ADMIN: 'diagnostics',
    };
    setActiveView(roleViews[currentUserRole]);
    onEnterDemo();
  };

  const roles: Array<{ id: UserRole; title: string; subtitle: string; icon: typeof Stethoscope }> = [
    { id: 'DOCTOR', title: 'Doctor', subtitle: 'Cardiology Attending', icon: Stethoscope },
    { id: 'PARAMEDIC', title: 'Paramedic', subtitle: 'Ambulance Lead EMT', icon: Truck },
    { id: 'HOSPITAL', title: 'Hospital', subtitle: 'Emergency Command', icon: Building2 },
    { id: 'PATIENT', title: 'Patient', subtitle: 'Care status', icon: User },
    { id: 'ADMIN', title: 'Admin', subtitle: 'System Diagnostics', icon: Shield },
  ];

  return (
    <div
      className="login-page"
      style={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
        backgroundColor: '#F7FAFC',
      }}
    >
      {/* Left 55%: Brand, 3D Ambulance Preview & Visual Story (Requirement #10) */}
      <div
        className="login-brand-panel"
        style={{
          flex: '1.2',
          backgroundColor: '#EEF7FB',
          borderRight: '1px solid #DDF0FA',
          padding: '40px 48px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Soft decorative background circles */}
        <div
          className="login-entry-panel"
          style={{
            position: 'absolute',
            top: '-10%',
            right: '-10%',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(79, 175, 227, 0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <div
          className="login-3d-preview"
          style={{
            position: 'absolute',
            bottom: '-10%',
            left: '-10%',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(243, 182, 200, 0.2) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        {/* Top Brand */}
        <div className="login-story" style={{ zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                backgroundColor: 'var(--color-sky-blue)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(79, 175, 227, 0.4)',
              }}
            >
              <Shield size={24} color="#FFFFFF" />
            </div>
            <div>
              <h1 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--color-navy)', letterSpacing: '-0.3px' }}>
                SMARTCARE
              </h1>
              <span style={{ fontSize: '12px', color: 'var(--color-deep-blue)', fontWeight: 600 }}>
                Digital Twin Emergency System
              </span>
            </div>
          </div>

          <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', maxWidth: '440px', marginTop: '10px' }}>
            Demonstrating simulated coordination between a patient, ambulance, doctor, and hospital before arrival.
          </p>
        </div>

        {/* Center: Live 3D Ambulance Preview */}
        <div
          style={{
            margin: '24px 0',
            height: '380px',
            borderRadius: '18px',
            overflow: 'hidden',
            boxShadow: '0 10px 30px rgba(79, 175, 227, 0.15)',
            border: '1px solid #D2EBF8',
            position: 'relative',
            zIndex: 10,
          }}
        >
          <DigitalTwinCanvas height="100%" showInspector={false} />
        </div>

        {/* Bottom Story Flow */}
        <div style={{ zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--color-navy)', fontWeight: 600 }}>
            <span>PATIENT</span>
            <span style={{ color: 'var(--color-sky-blue)' }}>→</span>
            <span>AMBULANCE</span>
            <span style={{ color: 'var(--color-sky-blue)' }}>→</span>
            <span style={{ color: 'var(--color-deep-blue)' }}>DIGITAL TWIN</span>
            <span style={{ color: 'var(--color-sky-blue)' }}>→</span>
            <span>DOCTOR</span>
            <span style={{ color: 'var(--color-sky-blue)' }}>→</span>
            <span>HOSPITAL</span>
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'block', marginTop: '4px' }}>
            Simulated Demonstration & Research Coordination Platform
          </span>
        </div>
      </div>

      {/* Right 45%: Login Panel (Requirement #10, #22) */}
      <div
        style={{
          flex: '1',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '40px',
          backgroundColor: '#FFFFFF',
        }}
      >
        <div style={{ width: '100%', maxWidth: '380px' }}>
          <div style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--color-navy)', marginBottom: '6px' }}>
              Explore the SMARTCARE demo
            </h2>
            <p style={{ fontSize: '13.5px', color: 'var(--color-text-secondary)' }}>
              Enter your name and choose a role-specific presentation. No account or password is required.
            </p>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label
              htmlFor="demo-user-name"
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                color: 'var(--color-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                display: 'block',
                marginBottom: '8px',
              }}
            >
              Your name
            </label>
            <input
              id="demo-user-name"
              type="text"
              autoComplete="name"
              maxLength={80}
              placeholder="Enter your name"
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          {/* Role Selection Cards Grid (Requirement #10) */}
          <div style={{ marginBottom: '20px' }}>
            <label
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                color: 'var(--color-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                display: 'block',
                marginBottom: '8px',
              }}
            >
              Select Operating Role
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {roles.map((r) => {
                const Icon = r.icon;
                const isSelected = currentUserRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleSelect(r.id)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: isSelected ? 'var(--color-soft-sky)' : 'var(--color-bg-app)',
                      border: isSelected
                        ? '1.5px solid var(--color-sky-blue)'
                        : '1px solid var(--color-border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: '4px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      textAlign: 'left',
                    }}
                  >
                    <Icon
                      size={16}
                      color={isSelected ? 'var(--color-deep-blue)' : 'var(--color-text-secondary)'}
                    />
                    <span
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 700,
                        color: isSelected ? 'var(--color-deep-blue)' : 'var(--color-navy)',
                      }}
                    >
                      {r.title}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                      {r.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <button
              type="button"
              onClick={handleEnterDemo}
              disabled={!nameInput.trim()}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '10px',
                fontSize: '13.5px',
                fontWeight: 700,
                marginTop: '6px',
                borderRadius: 'var(--radius-md)',
                opacity: nameInput.trim() ? 1 : 0.55,
                cursor: nameInput.trim() ? 'pointer' : 'not-allowed',
              }}
            >
              <span>CONTINUE AS {currentUserRole}</span>
              <ArrowRight size={15} />
            </button>
            <p style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', textAlign: 'center' }}>
              Your name stays in this browser session. Role selection does not authenticate a user or grant real-world access.
            </p>
          </div>

          <div
            style={{
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px solid var(--color-border-subtle)',
              fontSize: '11.5px',
              color: 'var(--color-text-muted)',
              textAlign: 'center',
            }}
          >
            SIMULATED DATA • Non-diagnostic research prototype
          </div>
        </div>
      </div>
    </div>
  );
};
