import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import type { SimulationStage } from '../types/digitalTwin';
import { Check } from 'lucide-react';

interface StageConfig {
  key: SimulationStage;
  label: string;
  isEmergencyAlert?: boolean;
}

const STAGES: StageConfig[] = [
  { key: 'AMBULANCE_APPROACHING', label: 'Ambulance Arrival' },
  { key: 'REAR_DOORS_OPEN', label: 'Doors Open' },
  { key: 'STRETCHER_DEPLOYS', label: 'Stretcher Deployed' },
  { key: 'STRETCHER_ENTERS', label: 'Patient Enters' },
  { key: 'STRETCHER_LOCKS', label: 'Stretcher Locked' },
  { key: 'BODY_SCAN', label: 'Simulated Body Scan' },
  { key: 'SENSORS_CONNECT', label: 'Equipment Activation' },
  { key: 'MONITOR_POWERS_ON', label: 'Monitor Powers On' },
  { key: 'MONITORING_ACTIVE', label: 'Monitoring Active' },
  { key: 'ABNORMAL_PATTERN', label: 'Abnormal Pattern', isEmergencyAlert: true },
  { key: 'DOCTOR_ALERTED', label: 'Doctor Alerted' },
  { key: 'HOSPITAL_PREPARING', label: 'Hospital Prep' },
  { key: 'AMBULANCE_EN_ROUTE', label: 'En Route Transport' },
  { key: 'HOSPITAL_ARRIVAL', label: 'Hospital Bay Arrival' },
  { key: 'PATIENT_HANDOVER', label: 'Clinical Handover' },
  { key: 'COMPLETED', label: 'Mission Complete' },
];

export const JourneyTimeline: React.FC = () => {
  const { state, jumpToStage } = useDigitalTwin();

  const currentStageIndex = STAGES.findIndex((s) => s.key === state.currentStage);
  const activeIndex = currentStageIndex === -1 ? 0 : currentStageIndex;

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border-subtle)',
        padding: '16px 20px',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--color-sky-blue)',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            Digital Twin Timeline
          </span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-navy)' }}>
            Emergency Transit Progression
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            Stage {activeIndex + 1} of {STAGES.length}
          </span>
          <span
            className={
              state.currentStage === 'ABNORMAL_PATTERN' || state.currentStage === 'DOCTOR_ALERTED'
                ? 'badge badge-emergency'
                : 'badge badge-live'
            }
            style={{ fontSize: '10.5px' }}
          >
            {STAGES[activeIndex]?.label || 'Active'}
          </span>
        </div>
      </div>

      {/* Horizontal Steps Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          overflowX: 'auto',
          paddingBottom: '8px',
          gap: '4px',
        }}
      >
        {STAGES.map((stage, idx) => {
          const isCompleted = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          const isAlert = stage.isEmergencyAlert;

          let circleBg = '#E2E8F0';
          let textColor = '#70808D';
          let borderColor = '#E2E8F0';
          let boxShadow = 'none';

          if (isCurrent) {
            circleBg = isAlert ? 'var(--color-critical)' : 'var(--color-sky-blue)';
            textColor = isAlert ? 'var(--color-critical)' : 'var(--color-deep-blue)';
            borderColor = isAlert ? 'var(--color-critical)' : 'var(--color-sky-blue)';
            boxShadow = isAlert
              ? '0 0 10px rgba(217, 83, 79, 0.45)'
              : '0 0 10px rgba(79, 175, 227, 0.45)';
          } else if (isCompleted) {
            circleBg = isAlert ? 'var(--color-critical)' : 'var(--color-sky-blue)';
            textColor = 'var(--color-navy)';
            borderColor = isAlert ? 'var(--color-critical)' : 'var(--color-sky-blue)';
          }

          return (
            <div
              key={stage.key}
              onClick={() => jumpToStage(stage.key)}
              title={`Click to jump to ${stage.label}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                flexShrink: 0,
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  width: '92px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: circleBg,
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 700,
                    marginBottom: '6px',
                    border: `2px solid ${borderColor}`,
                    boxShadow,
                    transition: 'all 0.2s ease',
                  }}
                >
                  {isCompleted ? <Check size={12} strokeWidth={3} /> : idx + 1}
                </div>

                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: isCurrent ? 700 : 500,
                    color: textColor,
                    lineHeight: 1.2,
                  }}
                >
                  {stage.label}
                </span>
              </div>

              {idx < STAGES.length - 1 && (
                <div
                  style={{
                    width: '24px',
                    height: '2px',
                    backgroundColor: idx < activeIndex ? 'var(--color-sky-blue)' : '#E2E8F0',
                    transition: 'background-color 0.2s ease',
                    marginBottom: '16px',
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
