import React, { useEffect, useState } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { HospitalReadinessCard } from '../components/HospitalReadinessCard';
import { RouteCorridorMap } from '../components/RouteCorridorMap';
import { DigitalTwinCanvas } from '../components/DigitalTwinCanvas';
import { ConsultationPanel } from '../components/ConsultationPanel';
import { useHospitalWorkflow } from '../hooks/useSharedWorkflow';
import {
  Building2,
  Layers,
} from 'lucide-react';

export const HospitalPage: React.FC = () => {
  const { state, setCameraPreset, setActiveView } = useDigitalTwin();
  const { snapshot: workflow, error: workflowError, isPreparing, prepareTeam } = useHospitalWorkflow();
  const [actionError, setActionError] = useState<string | null>(null);
  const { hospital, ambulance, patient } = state;

  useEffect(() => {
    setCameraPreset('HOSPITAL');
  }, [setCameraPreset]);

  const handlePrepareTeam = async () => {
    setActionError(null);
    try {
      await prepareTeam();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The simulated team could not be prepared.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Hospital Ops Banner (Requirement #15) */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: 'var(--color-soft-sky)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Building2 size={24} color="var(--color-deep-blue)" />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
              <span className="badge badge-simulation">SIMULATED HOSPITAL STATUS</span>
            </div>
            <h1 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--color-navy)' }}>
              {hospital.hospitalName} — Simulated Command
            </h1>
            <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>
              Illustrative readiness for patient {patient.id}. No hospital, clinician, or dispatch service is connected.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>
              INBOUND AMBULANCE
            </span>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-navy)' }}>
              {ambulance.id} ({ambulance.callSign})
            </span>
          </div>

          <div
            style={{
              padding: '8px 18px',
              backgroundColor: 'var(--color-soft-sky)',
              borderRadius: 'var(--radius-lg)',
              textAlign: 'center',
              border: '1px solid var(--color-soft-sky-dark)',
            }}
          >
            <span style={{ fontSize: '10.5px', color: 'var(--color-deep-blue)', fontWeight: 600, display: 'block' }}>
              SIMULATED ETA
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '20px',
                fontWeight: 800,
                color: 'var(--color-deep-blue)',
              }}
            >
              {ambulance.location.etaMinutes.toString().padStart(2, '0')}:{ambulance.location.etaSeconds.toString().padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>

      <div className="hospital-intake-grid" style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border-subtle)',
        padding: '16px 18px',
        boxShadow: 'var(--shadow-sm)',
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1.7fr) minmax(220px, 1fr)',
        gap: '18px',
        alignItems: 'center',
      }}>
        <div>
          <h2 style={{ fontSize: '16px', marginBottom: '4px' }}>Hospital arrival and intake scan</h2>
          <p style={{ fontSize: '12px', marginBottom: '12px' }}>SIMULATED ambulance-bay view and patient transfer.</p>
          <DigitalTwinCanvas height="300px" showInspector={false} />
        </div>
        <div style={{ padding: '16px', background: 'var(--color-bg-app)', borderRadius: '12px' }}>
          <span className="badge badge-simulation">
            {state.hospitalIntake.scanStatus === 'WAITING' ? 'ARRIVAL SCAN · WAITING' :
              state.hospitalIntake.scanStatus === 'SCANNING' ? 'INTAKE SCAN · IN PROGRESS' : 'INTAKE SCAN · COMPLETE'}
          </span>
          <h3 style={{ fontSize: '15px', margin: '12px 0 5px' }}>
            {state.hospitalIntake.scanStatus === 'COMPLETE' ? 'Illustrative intake step complete' : 'Simulated patient intake'}
          </h3>
          <p style={{ fontSize: '12px', lineHeight: 1.55 }}>
            {state.hospitalIntake.scanStatus === 'COMPLETE'
              ? `Illustrative intake step completed${state.hospitalIntake.scannedAt ? ` at ${state.hospitalIntake.scannedAt}` : ''}. It does not verify a real identity or share data externally.`
              : 'At the simulated arrival stage, this demo advances an illustrative intake workflow. It does not verify identity or contact a hospital.'}
          </p>
          <div className="hospital-workflow-status">
            <div><span>Notification</span><strong>{workflow?.notificationStatus ?? 'CONNECTING'}</strong></div>
            <div><span>Medical team</span><strong>{workflow?.teamStatus ?? 'UNKNOWN'}</strong></div>
            <div><span>Arrival / handover</span><strong>{workflow?.arrivalStatus ?? 'UNKNOWN'}</strong></div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => { void handlePrepareTeam(); }}
              disabled={!workflow || workflow.notificationStatus !== 'RECEIVED' || isPreparing}
            >
              {isPreparing ? 'Preparing demo team…' : 'Prepare simulated medical team'}
            </button>
            {(actionError || workflowError) && (
              <p className="consultation-error" role="alert">{actionError ?? workflowError}</p>
            )}
          </div>
          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--color-border-subtle)', fontSize: '12px' }}>
            Doctor record access: <strong style={{ color: state.hospitalIntake.doctorAccessGranted ? 'var(--color-success)' : 'var(--color-text-secondary)' }}>
              {state.hospitalIntake.doctorAccessGranted ? 'DEMO VIEW AVAILABLE' : 'PENDING DEMO STEP'}
            </strong>
          </div>
          <span style={{ display: 'block', marginTop: '10px', fontSize: '10.5px', color: 'var(--color-text-muted)' }}>SIMULATED INTAKE · NOT A REAL IDENTITY SCAN</span>
        </div>
      </div>

      {/* Grid: Architectural Bay Layout + Readiness Status Cards */}
      <div
        className="hospital-ops-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '1.3fr 1fr',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left Column: Architectural Bay & Resource Map */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Architectural Hospital Layout (Requirement #31) */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '20px',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-navy)' }}>
                  Architectural Digital Twin — Emergency Intake
                </h3>
                <span style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
                  Floor 01 Emergency Corridor, Decontamination & Resuscitation Bays
                </span>
              </div>

              <button
                onClick={() => {
                  setActiveView('digitaltwin');
                  setCameraPreset('HOSPITAL');
                }}
                className="btn btn-sm btn-outline"
                style={{ fontSize: '11px', padding: '4px 10px' }}
              >
                <Layers size={12} /> View Hospital 3D
              </button>
            </div>

            {/* Architectural Blueprint Vector Grid */}
            <div
              className="hospital-resource-grid"
              style={{
                backgroundColor: '#EEF7FB',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                border: '1px solid #DDF0FA',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '12px',
              }}
            >
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '10px',
                  padding: '14px',
                  border: '2px solid var(--color-success)',
                  boxShadow: '0 2px 8px rgba(66, 168, 121, 0.15)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-navy)' }}>Bay 03 (Intake)</span>
                  <span className="badge badge-simulation" style={{ fontSize: '9px', padding: '1px 5px' }}>SIMULATED</span>
                </div>
                <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', lineHeight: 1.3 }}>
                  Example equipment list only; no real bay or equipment is reserved.
                </p>
              </div>

              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '10px',
                  padding: '14px',
                  border: '1px solid var(--color-border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-navy)' }}>Cath Lab Suite 1</span>
                  <span className="badge badge-simulation" style={{ fontSize: '9px', padding: '1px 5px' }}>SIMULATED</span>
                </div>
                <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', lineHeight: 1.3 }}>
                  Illustrative team-preparation status; no real team was notified.
                </p>
              </div>

              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '10px',
                  padding: '14px',
                  border: '1px solid var(--color-border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-navy)' }}>Ambulance Bay A</span>
                  <span className="badge badge-simulation" style={{ fontSize: '9px', padding: '1px 5px' }}>SIMULATED</span>
                </div>
                <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', lineHeight: 1.3 }}>
                  Example transfer-corridor status; not connected to a real facility.
                </p>
              </div>
            </div>
          </div>

          {/* Clinical Team On-Duty Roster */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '18px 20px',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '12px' }}>
              Receiving Emergency Roster
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '6px' }}>
                  <span>Cardiology attending: <strong>Demo role</strong></span>
                  <span style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>SIMULATED</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '6px' }}>
                <span>Interventional role: <strong>Demo role</strong></span>
                <span style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>SIMULATED</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '6px' }}>
                <span>Trauma nursing role: <strong>Demo role</strong></span>
                <span style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>SIMULATED</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Hospital Readiness Breakdown & Route */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <HospitalReadinessCard />
          <RouteCorridorMap />
          <ConsultationPanel role="DOCTOR" compact />
        </div>
      </div>
    </div>
  );
};
