import React, { useEffect, useRef, useState } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { useNotifications, type NotificationRecord } from '../hooks/useSharedWorkflow';
import { Bell, CheckCheck, Database, Pause, Play, RotateCcw, X } from 'lucide-react';

const viewTitles: Record<string, string> = {
  dashboard: 'SMARTCARE Emergency Coordination Overview',
  digitaltwin: 'AI Internal Trauma Scanning & 3D Twin',
  monitor: 'Live Patient Telemetry Monitor',
  reports: 'AI Scan Report & 3D Body Twin',
  tracking: 'Live Patient Tracking & Hospital Entry',
  patient: 'Patient Profile & Alerts',
  doctor: 'Doctor Review & Consultation',
  ambulance: 'Ambulance Crew Workspace',
  hospital: 'Hospital Readiness & Handover',
  simulation: 'Full Journey Simulation',
  diagnostics: 'System Diagnostics',
  about: 'About SMARTCARE',
};

export const TopBar: React.FC = () => {
  const {
    state,
    runCompleteSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    activeView,
  } = useDigitalTwin();
  const { notifications, unreadCount, dbStats, connected, markRead, markAllRead } = useNotifications();

  const [currentTime, setCurrentTime] = useState('');
  const [bellOpen, setBellOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<NotificationRecord | null>(null);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      );
    };
    updateTime();
    const interval = window.setInterval(updateTime, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  // Show real live toast whenever a new notification arrives in the database
  useEffect(() => {
    if (!initializedRef.current) {
      if (notifications.length > 0) {
        notifications.forEach((n) => seenNotifIdsRef.current.add(n.id));
        initializedRef.current = true;
      }
      return;
    }

    const newestUnread = notifications.find((n) => !n.read && !seenNotifIdsRef.current.has(n.id));
    notifications.forEach((n) => seenNotifIdsRef.current.add(n.id));

    if (newestUnread) {
      setActiveToast(newestUnread);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(newestUnread.title, { body: newestUnread.message });
        } catch {
          // Ignore browser notification failure
        }
      }
      const timer = window.setTimeout(() => {
        setActiveToast((curr) => (curr?.id === newestUnread.id ? null : curr));
      }, 6500);
      return () => window.clearTimeout(timer);
    }
  }, [notifications]);

  const connectionLabel =
    state.connectionStatus === 'LIVE' || connected
      ? 'DB & API Live'
      : state.connectionStatus === 'RECONNECTING'
        ? 'Connecting'
        : 'Local 3D Twin';

  return (
    <>
      <header className="app-topbar">
        <div className="topbar-page-title">
          <span className="topbar-eyebrow">SMARTCARE · UNIT {state.ambulance.id}</span>
          <h1>{viewTitles[activeView] ?? '3D Smart Ambulance & Doctor Console'}</h1>
        </div>

        <div className="topbar-actions">
          <span className={`topbar-connection${state.connectionStatus === 'LIVE' || connected ? ' is-live' : ''}`}>
            <span className="topbar-connection-dot" />
            {connectionLabel}
          </span>

          {dbStats && (
            <span
              title={`SQLite DB: ${dbStats.dbPath}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 10px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #E0F2FE 0%, #FCE7F3 100%)',
                border: '1px solid #BAE6FD',
                color: '#0369A1',
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              <Database size={12} />
              SQLite ({dbStats.reports} rpts · {dbStats.messages} msgs)
            </span>
          )}

          {/* Live Notifications Bell */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => {
                setBellOpen((o) => !o);
                if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                  void Notification.requestPermission().catch(() => undefined);
                }
              }}
              aria-label="Live hospital notifications"
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '999px',
                backgroundColor: unreadCount > 0 ? '#FCE7F3' : '#FFFFFF',
                border: unreadCount > 0 ? '1px solid #F472B6' : '1px solid var(--color-border-subtle)',
                color: unreadCount > 0 ? '#BE185D' : 'var(--color-navy)',
              }}
            >
              <Bell size={16} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    minWidth: '18px',
                    height: '18px',
                    padding: '0 4px',
                    borderRadius: '999px',
                    backgroundColor: '#EC4899',
                    color: '#FFFFFF',
                    fontSize: '10px',
                    fontWeight: 800,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '44px',
                  right: 0,
                  width: '360px',
                  maxHeight: '420px',
                  overflowY: 'auto',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #BAE6FD',
                  borderRadius: '14px',
                  boxShadow: '0 14px 36px rgba(14, 165, 233, 0.2)',
                  zIndex: 80,
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '6px', borderBottom: '1px solid var(--color-border-subtle)' }}>
                  <strong style={{ fontSize: '12.5px', color: 'var(--color-navy)' }}>
                    Live Hospital &amp; Crew Notifications
                  </strong>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllRead()}
                      style={{ fontSize: '11px', color: '#0284C7', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <CheckCheck size={13} /> Mark all read
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', padding: '10px 0' }}>
                    No notifications recorded in database yet.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => void markRead(n.id)}
                      style={{
                        padding: '9px 10px',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        backgroundColor: n.read
                          ? '#F8FAFC'
                          : n.severity === 'CRITICAL'
                            ? '#FFF1F2'
                            : '#F0F9FF',
                        border: n.read
                          ? '1px solid var(--color-border-subtle)'
                          : n.severity === 'CRITICAL'
                            ? '1px solid #F472B6'
                            : '1px solid #7DD3FC',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <strong style={{ fontSize: '12px', color: n.severity === 'CRITICAL' ? '#BE123C' : 'var(--color-navy)' }}>
                          {n.title}
                        </strong>
                        <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <span className="topbar-time" aria-label="Current time">
            {currentTime}
          </span>

          {state.playbackState === 'PLAYING' ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={pauseSimulation}>
              <Pause size={14} />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={state.playbackState === 'PAUSED' ? resumeSimulation : runCompleteSimulation}
            >
              <Play size={14} />
              <span>{state.playbackState === 'PAUSED' ? 'Resume' : 'Run Full Journey'}</span>
            </button>
          )}
          <button
            type="button"
            className="topbar-reset"
            onClick={resetSimulation}
            aria-label="Reset simulation"
            title="Reset simulation"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </header>

      {/* Live Notification Toast */}
      {activeToast && (
        <div
          role="status"
          aria-live="assertive"
          style={{
            position: 'fixed',
            top: '84px',
            right: '24px',
            width: '360px',
            maxWidth: 'calc(100vw - 32px)',
            zIndex: 120,
            padding: '12px 14px',
            borderRadius: '14px',
            background:
              activeToast.severity === 'CRITICAL'
                ? 'linear-gradient(135deg, #FFF1F2 0%, #FCE7F3 100%)'
                : 'linear-gradient(135deg, #F0F9FF 0%, #FFFFFF 100%)',
            border: activeToast.severity === 'CRITICAL' ? '1.5px solid #EC4899' : '1.5px solid #38BDF8',
            boxShadow: '0 12px 30px rgba(14, 165, 233, 0.22)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '10px',
          }}
        >
          <div>
            <span
              style={{
                fontSize: '10px',
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: activeToast.severity === 'CRITICAL' ? '#BE185D' : '#0284C7',
              }}
            >
              {activeToast.category.replace(/_/g, ' ')} · SAVED TO DB
            </span>
            <strong style={{ display: 'block', fontSize: '13px', color: 'var(--color-navy)', marginTop: '2px' }}>
              {activeToast.title}
            </strong>
            <p style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
              {activeToast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void markRead(activeToast.id);
              setActiveToast(null);
            }}
            aria-label="Dismiss notification"
            style={{ color: 'var(--color-text-muted)', padding: '2px' }}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </>
  );
};
