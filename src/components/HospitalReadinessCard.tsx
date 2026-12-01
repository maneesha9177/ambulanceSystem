import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { Building2, CheckCircle, Clock, AlertTriangle } from 'lucide-react';

export const HospitalReadinessCard: React.FC = () => {
  const { state } = useDigitalTwin();
  const { hospital } = state;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'READY':
        return (
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--color-success)',
              backgroundColor: 'var(--color-success-bg)',
              padding: '2px 8px',
              borderRadius: 'var(--radius-full)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <CheckCircle size={11} /> DEMO READY
          </span>
        );
      case 'PREPARING':
        return (
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--color-warning)',
              backgroundColor: 'var(--color-warning-bg)',
              padding: '2px 8px',
              borderRadius: 'var(--radius-full)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Clock size={11} /> DEMO PREPARING
          </span>
        );
      case 'ALERTED':
        return (
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--color-critical)',
              backgroundColor: 'var(--color-critical-bg)',
              padding: '2px 8px',
              borderRadius: 'var(--radius-full)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <AlertTriangle size={11} /> DEMO ALERTED
          </span>
        );
      default:
        return (
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--color-text-secondary)',
              backgroundColor: 'var(--color-bg-app)',
              padding: '2px 8px',
              borderRadius: 'var(--radius-full)',
            }}
          >
            {status}
          </span>
        );
    }
  };

  const departments = [
    { name: 'Emergency Department', status: hospital.emergencyDepartment, detail: 'Illustrative intake status' },
    { name: 'Cardiology (Cath Lab)', status: hospital.cardiologyUnit, detail: 'Illustrative unit status' },
    { name: 'Intensive Care Unit (ICU)', status: hospital.intensiveCareUnit, detail: 'Illustrative unit status' },
    { name: 'Diagnostic Laboratory', status: hospital.laboratory, detail: 'Illustrative lab status' },
    { name: 'Operating Room (OR)', status: hospital.operatingRoom, detail: 'Illustrative room status' },
  ];

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border-subtle)',
        padding: '18px 20px',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              backgroundColor: 'var(--color-soft-sky)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Building2 size={16} color="var(--color-deep-blue)" />
          </div>
          <div>
            <h3 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--color-navy)', lineHeight: 1.2 }}>
              Simulated Hospital Readiness
            </h3>
            <span style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
              Illustrative destination · not connected
            </span>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'block' }}>
            SIMULATED READINESS
          </span>
          <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-success)', fontFamily: 'var(--font-mono)' }}>
            {hospital.readinessScorePercent}%
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {departments.map((dept) => (
          <div
            key={dept.name}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 12px',
              backgroundColor: 'var(--color-bg-app)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border-subtle)',
            }}
          >
            <div>
              <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-navy)' }}>
                {dept.name}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                {dept.detail}
              </div>
            </div>

            <div>{getStatusBadge(dept.status)}</div>
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: '12px',
          paddingTop: '10px',
          borderTop: '1px solid var(--color-border-subtle)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '11.5px',
          color: 'var(--color-text-secondary)',
        }}
      >
        <span>Receiving physician:</span>
        <strong style={{ color: 'var(--color-navy)' }}>Demo role only</strong>
      </div>
    </div>
  );
};
