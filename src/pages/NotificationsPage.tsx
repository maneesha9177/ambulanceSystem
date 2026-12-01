import React, { useState } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { Bell } from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const { state } = useDigitalTwin();
  const [filter, setFilter] = useState<string>('all');

  const filteredNotifs = state.notifications.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'critical') return n.type === 'red';
    if (filter === 'patient') return n.type === 'pink';
    if (filter === 'hospital') return n.type === 'green';
    return true;
  });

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
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--color-navy)', marginBottom: '4px' }}>
            In-App Simulation Events
          </h1>
          <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>
            Events are generated within this demo session only. Nothing is delivered to a real clinician, hospital, or dispatch service.
          </p>
        </div>

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {[
            { id: 'all', label: 'All Feeds' },
            { id: 'critical', label: 'Alerts (Red)' },
            { id: 'patient', label: 'Care (Pink)' },
            { id: 'hospital', label: 'Hospital (Green)' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setFilter(btn.id)}
              className={`btn btn-sm ${filter === btn.id ? 'btn-primary' : 'btn-outline'}`}
              style={{ fontSize: '11.5px', padding: '5px 12px' }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications List */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border-subtle)',
          padding: '20px',
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {filteredNotifs.length === 0 ? (
          <div style={{ padding: '30px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
            No notifications in this category.
          </div>
        ) : (
          filteredNotifs.map((notif) => {
            let iconBg = 'var(--color-soft-sky)';
            let iconColor = 'var(--color-deep-blue)';
            let borderLeftColor = 'var(--color-sky-blue)';

            if (notif.type === 'red') {
              iconBg = 'var(--color-critical-bg)';
              iconColor = 'var(--color-critical)';
              borderLeftColor = 'var(--color-critical)';
            } else if (notif.type === 'pink') {
              iconBg = 'var(--color-soft-pink)';
              iconColor = '#B8476B';
              borderLeftColor = 'var(--color-baby-pink)';
            } else if (notif.type === 'green') {
              iconBg = 'var(--color-success-bg)';
              iconColor = 'var(--color-success)';
              borderLeftColor = 'var(--color-success)';
            }

            return (
              <div
                key={notif.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '14px',
                  padding: '14px 16px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--color-bg-app)',
                  borderLeft: `4px solid ${borderLeftColor}`,
                  borderTop: '1px solid var(--color-border-subtle)',
                  borderRight: '1px solid var(--color-border-subtle)',
                  borderBottom: '1px solid var(--color-border-subtle)',
                }}
              >
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    backgroundColor: iconBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Bell size={16} color={iconColor} />
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                    <h3 style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-navy)' }}>
                      {notif.title}
                    </h3>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      {notif.time}
                    </span>
                  </div>
                  <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', lineHeight: 1.35 }}>
                    {notif.message}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
