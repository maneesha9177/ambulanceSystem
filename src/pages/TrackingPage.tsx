import React, { useState } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { RouteCorridorMap } from '../components/RouteCorridorMap';
import { JourneyTimeline } from '../components/JourneyTimeline';
import { HospitalReadinessCard } from '../components/HospitalReadinessCard';
import { useHospitalWorkflow } from '../hooks/useSharedWorkflow';
import { BellRing, Building2, MapPin, Play, Pause, RotateCcw } from 'lucide-react';

export const TrackingPage: React.FC = () => {
  const {
    state,
    runCompleteSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
  } = useDigitalTwin();
  const {
    snapshot: workflow,
    error: workflowError,
    isPreparing,
    prepareTeam,
    notifyPatientEntered,
  } = useHospitalWorkflow();
  const [actionError, setActionError] = useState<string | null>(null);
  const [entrySuccess, setEntrySuccess] = useState<string | null>(null);
  const { ambulance, hospital } = state;

  const handlePrepareTeam = async () => {
    setActionError(null);
    try {
      await prepareTeam();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to prepare medical team.');
    }
  };

  const handleNotifyHospitalEntry = async () => {
    setActionError(null);
    setEntrySuccess(null);
    try {
      const res = await notifyPatientEntered();
      setEntrySuccess(`Hospital notified (${res.notification.title}) and saved to SQLite database.`);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to notify hospital.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Live Route Header */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--color-border-subtle)',
          padding: '18px 22px',
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: 'var(--color-soft-sky)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MapPin size={20} color="var(--color-deep-blue)" />
          </div>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-navy)' }}>
              {ambulance.id} ({ambulance.callSign}) &rarr; {hospital.hospitalName}
            </h2>
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
              Corridor: {ambulance.location.corridor} &bull; Speed: {ambulance.speedKmh} km/h &bull; Remaining: {ambulance.location.distanceRemainingKm} km
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '6px 14px', borderRadius: '10px', backgroundColor: 'var(--color-soft-sky)', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--color-deep-blue)' }}>
            ETA {ambulance.location.etaMinutes.toString().padStart(2, '0')}:
            {ambulance.location.etaSeconds.toString().padStart(2, '0')}
          </div>
          {state.playbackState === 'PLAYING' ? (
            <button type="button" onClick={pauseSimulation} className="btn btn-sm btn-secondary">
              <Pause size={14} /> Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={state.playbackState === 'PAUSED' ? resumeSimulation : runCompleteSimulation}
              className="btn btn-sm btn-primary"
            >
              <Play size={14} /> {state.playbackState === 'PAUSED' ? 'Resume' : 'Start Live Transit'}
            </button>
          )}
          <button type="button" onClick={resetSimulation} className="btn btn-sm btn-outline">
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      <JourneyTimeline />

      <div
        className="hospital-ops-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.35fr) minmax(300px, 1fr)',
          gap: '18px',
          alignItems: 'start',
        }}
      >
        <RouteCorridorMap />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <HospitalReadinessCard />

          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '16px 18px',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={16} color="var(--color-deep-blue)" />
              <strong style={{ fontSize: '14px', color: 'var(--color-navy)' }}>
                Hospital Entry &amp; Team Notification
              </strong>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'grid', gap: '4px' }}>
              <div>Assigned Bay: <strong>{hospital.traumaBayAssigned}</strong></div>
              <div>Notification: <strong>{workflow?.notificationStatus ?? 'CONNECTING'}</strong></div>
              <div>Team Status: <strong>{workflow?.teamStatus ?? state.hospitalNotification.teamStatus}</strong></div>
              <div>Arrival Status: <strong>{workflow?.arrivalStatus ?? 'NOT_STARTED'}</strong></div>
            </div>

            <button
              type="button"
              className="btn btn-pink btn-sm"
              onClick={() => void handleNotifyHospitalEntry()}
              disabled={isPreparing}
            >
              <BellRing size={14} /> Patient Entered Hospital — Send Notification
            </button>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void handlePrepareTeam()}
              disabled={!workflow || workflow.notificationStatus !== 'RECEIVED' || isPreparing}
            >
              {isPreparing ? 'Preparing team…' : 'Mobilize Receiving Medical Team'}
            </button>

            {entrySuccess && (
              <p style={{ fontSize: '12px', fontWeight: 600, color: '#059669' }} role="status">
                ✓ {entrySuccess}
              </p>
            )}
            {(actionError || workflowError) && (
              <p className="consultation-error" role="alert">
                {actionError ?? workflowError}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
