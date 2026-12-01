import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface VitalMetricCardProps {
  label: string;
  value: string | number;
  unit: string;
  icon: LucideIcon;
  status?: 'normal' | 'warning' | 'critical';
  trend?: string;
  subtext?: string;
  accentColor?: string;
}

export const VitalMetricCard: React.FC<VitalMetricCardProps> = ({
  label,
  value,
  unit,
  icon: Icon,
  status = 'normal',
  trend,
  subtext,
  accentColor = 'var(--color-sky-blue)',
}) => {
  let badgeColor = 'var(--color-success)';
  let badgeBg = 'var(--color-success-bg)';
  let borderColor = 'var(--color-border-subtle)';

  if (status === 'critical') {
    badgeColor = 'var(--color-critical)';
    badgeBg = 'var(--color-critical-bg)';
    borderColor = 'rgba(217, 83, 79, 0.3)';
  } else if (status === 'warning') {
    badgeColor = 'var(--color-warning)';
    badgeBg = 'var(--color-warning-bg)';
    borderColor = 'rgba(229, 168, 59, 0.3)';
  }

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        border: `1px solid ${borderColor}`,
        padding: '16px 18px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'all 0.2s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top accent line */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          backgroundColor: status === 'critical' ? 'var(--color-critical)' : accentColor,
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              backgroundColor: status === 'critical' ? 'var(--color-critical-bg)' : 'var(--color-soft-sky)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon
              size={16}
              color={status === 'critical' ? 'var(--color-critical)' : accentColor}
            />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            {label}
          </span>
          <span className="badge badge-simulation" style={{ fontSize: '8px', padding: '1px 5px' }}>
            SIMULATED
          </span>
        </div>

        {trend && (
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              padding: '2px 6px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: badgeBg,
              color: badgeColor,
            }}
          >
            {trend}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '4px' }}>
        <span
          className="stat-value"
          style={{
            fontSize: '28px',
            color: status === 'critical' ? 'var(--color-critical)' : 'var(--color-navy)',
          }}
        >
          {value}
        </span>
        <span style={{ fontSize: '12.5px', fontWeight: 500, color: 'var(--color-text-secondary)' }}>
          {unit}
        </span>
      </div>

      {subtext && (
        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', lineHeight: 1.2 }}>
          {subtext}
        </span>
      )}
    </div>
  );
};
