import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { Navigation, Clock } from 'lucide-react';

export const RouteCorridorMap: React.FC = () => {
  const { state } = useDigitalTwin();
  const { location, speedKmh } = state.ambulance;
  const isPlaying = state.playbackState === 'PLAYING';
  const routeStatus = isPlaying
    ? 'LIVE DEMO'
    : state.currentStage === 'COMPLETED'
      ? 'ARRIVED'
      : state.playbackState === 'PAUSED'
        ? 'PAUSED'
        : 'READY';

  // Calculate animated position along SVG curve based on location.progressPercent (0 - 100)
  const progress = Math.min(100, Math.max(0, location.progressPercent));

  // Bezier curve coordinate approximations:
  // Start: (40, 90) -> Control 1: (140, 20) -> Control 2: (260, 110) -> End: (360, 40)
  const t = progress / 100;
  // Cubic Bezier interpolation
  const p0 = { x: 30, y: 100 };
  const p1 = { x: 130, y: 30 };
  const p2 = { x: 250, y: 110 };
  const p3 = { x: 360, y: 40 };

  const cx = Math.pow(1 - t, 3) * p0.x + 3 * Math.pow(1 - t, 2) * t * p1.x + 3 * (1 - t) * Math.pow(t, 2) * p2.x + Math.pow(t, 3) * p3.x;
  const cy = Math.pow(1 - t, 3) * p0.y + 3 * Math.pow(1 - t, 2) * t * p1.y + 3 * (1 - t) * Math.pow(t, 2) * p2.y + Math.pow(t, 3) * p3.y;

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border-subtle)',
        padding: '16px 18px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: 'var(--color-soft-sky)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Navigation size={14} color="var(--color-deep-blue)" />
          </div>
          <div>
            <h4 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-navy)', lineHeight: 1.1 }}>
              Live Demo Route
            </h4>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
              {location.corridor} · simulated, not GPS
            </span>
          </div>
        </div>

        <span className={`badge ${isPlaying ? 'badge-live' : 'badge-simulation'}`} style={{ fontSize: '10px' }}>
          {routeStatus}
        </span>
      </div>

      {/* Stylized Vector Route Canvas/SVG */}
      <div
        style={{
          width: '100%',
          height: '140px',
          backgroundColor: '#EEF7FB',
          borderRadius: 'var(--radius-md)',
          position: 'relative',
          overflow: 'hidden',
          border: '1px solid #DDF0FA',
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 400 140" preserveAspectRatio="none">
          {/* Subtle grid lines */}
          <line x1="0" y1="35" x2="400" y2="35" stroke="rgba(79, 175, 227, 0.15)" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="0" y1="70" x2="400" y2="70" stroke="rgba(79, 175, 227, 0.15)" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="0" y1="105" x2="400" y2="105" stroke="rgba(79, 175, 227, 0.15)" strokeWidth="1" strokeDasharray="4 4" />

          {/* Route Road Corridor Base */}
          <path
            d="M 30,100 C 130,30 250,110 360,40"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Route Active Green Light Wave */}
          <path
            d="M 30,100 C 130,30 250,110 360,40"
            fill="none"
            stroke="#0ea5e9"
            strokeWidth="6"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={`${progress} 100`}
          />

          {/* Start Point (Pickup) */}
          <circle cx="30" cy="100" r="5" fill="#4FAFE3" stroke="#FFFFFF" strokeWidth="2" />
          <text x="18" y="122" fill="#70808D" fontSize="10" fontWeight="600">
            Pickup
          </text>

          {/* Destination Point (Hospital) */}
          <circle cx="360" cy="40" r="7" fill="#D9534F" stroke="#FFFFFF" strokeWidth="2" />
          <text x="325" y="24" fill="#D9534F" fontSize="10" fontWeight="700">
            Destination
          </text>

          {/* Live Moving Ambulance Marker */}
          <g transform={`translate(${cx}, ${cy})`}>
            {/* Pulsing beacon ring */}
            <circle cx="0" cy="0" r="12" fill="none" stroke="rgba(79, 175, 227, 0.4)" strokeWidth="2">
              <animate attributeName="r" values="8;16;8" dur="1.8s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0.1;0.8" dur="1.8s" repeatCount="indefinite" />
            </circle>

            {/* Vehicle dot */}
            <circle cx="0" cy="0" r="7" fill="var(--color-deep-blue)" stroke="#FFFFFF" strokeWidth="2" />
          </g>
        </svg>

        {/* Floating ETA Tag on map */}
        <div
          style={{
            position: 'absolute',
            bottom: '8px',
            right: '8px',
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            backdropFilter: 'blur(6px)',
            borderRadius: 'var(--radius-sm)',
            padding: '4px 8px',
            fontSize: '11px',
            fontWeight: 700,
            color: 'var(--color-navy)',
            border: '1px solid var(--color-border-subtle)',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <Clock size={12} color="var(--color-sky-blue)" />
          Demo ETA: {location.etaMinutes.toString().padStart(2, '0')}:{location.etaSeconds.toString().padStart(2, '0')}
        </div>
      </div>

      {/* Telemetry Bar below map */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center' }}>
        <div style={{ padding: '6px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
          <span style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)', display: 'block' }}>
            Demo speed
          </span>
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-navy)', fontFamily: 'var(--font-mono)' }}>
            {speedKmh} km/h
          </span>
        </div>

        <div style={{ padding: '6px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
          <span style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)', display: 'block' }}>
            Demo distance
          </span>
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-navy)', fontFamily: 'var(--font-mono)' }}>
            {location.distanceRemainingKm} km
          </span>
        </div>

        <div style={{ padding: '6px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
          <span style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)', display: 'block' }}>
            Corridor status
          </span>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-success)' }}>
            DEMO
          </span>
        </div>
      </div>
    </div>
  );
};
