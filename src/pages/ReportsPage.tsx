import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { useCoordination, useHospitalWorkflow, useReportsDb } from '../hooks/useSharedWorkflow';
import { DigitalTwinCanvas } from '../components/DigitalTwinCanvas';
import { ConsultationPanel } from '../components/ConsultationPanel';
import {
  SIMULATED_TRAUMA_FINDINGS,
  VISUALIZED_ORGANS,
  SAFETY_SIMULATION_DISCLAIMER,
} from '../data/traumaFindings';
import { downloadReportFile } from '../utils/reportGenerator';
import { AlertTriangle, CheckCircle2, Database, Download, Printer } from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { state, acknowledgeDoctorReport } = useDigitalTwin();
  const { messages } = useCoordination();
  const { snapshot: hospitalWorkflow } = useHospitalWorkflow();
  const { reports: dbReports } = useReportsDb();
  const { patient, ambulance, vitals, hospital, doctorReview } = state;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Report Header */}
      <div
        style={{
          background: 'linear-gradient(90deg, #FFFFFF 0%, #F0F9FF 55%, #FDF2F8 100%)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid #BAE6FD',
          padding: '18px 22px',
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span className="badge badge-pink">SIMULATED PATIENT</span>
            <span className="badge badge-simulation">AI ASSESSMENT: SIMULATED</span>
            <span className="badge badge-green">SCAN STATUS: COMPLETED</span>
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-navy)' }}>
            AI Internal Trauma Scan Digital Report
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            Coverage: Chest, abdomen and anatomical visualization &bull; Stored in SQLite database &bull; Clinician review required.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            onClick={() => acknowledgeDoctorReport('Clinician reviewed AI trauma report and notified hospital bay.')}
            className="btn btn-sm btn-secondary"
          >
            <CheckCircle2 size={14} />
            {doctorReview.status === 'ACKNOWLEDGED' ? 'Clinician Reviewed ✓' : 'Approve & Mark Reviewed'}
          </button>
          <button
            type="button"
            onClick={() => downloadReportFile(state, { coordinationMessages: messages, hospitalWorkflow })}
            className="btn btn-sm btn-primary"
          >
            <Download size={14} /> Download Report
          </button>
          <button type="button" onClick={() => window.print()} className="btn btn-sm btn-outline">
            <Printer size={14} /> Print
          </button>
        </div>
      </div>

      {/* Patient & Ambulance 3D View BESIDE the Problem-Focused AI Scan Report */}
      <div
        className="doctor-workflow-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(340px, 1fr) minmax(0, 1.35fr)',
          gap: '18px',
          alignItems: 'start',
        }}
      >
        {/* Left: Clean 3D Smart Ambulance + Ratio-Matched Hardware Placement (No Organs on Patient) */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--color-border-subtle)',
            padding: '14px',
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '13px', color: 'var(--color-navy)' }}>
              3D SMART AMBULANCE &amp; HARDWARE TWIN
            </strong>
            <span className="badge badge-simulation" style={{ fontSize: '10px' }}>
              1:1 RATIO · BELOW / ABOVE RACKS
            </span>
          </div>
          <DigitalTwinCanvas
            height="450px"
            showInspector={false}
            initialPreset="INTERIOR"
            skipRollIn
          />
          <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
            Patient remains solid on the 1.92 m × 0.68 m cot with 7 BELOW + 7 ABOVE hardware stations (7 Life-Saving + 7 Observing). All detected trauma problems are itemized in the report at right.
          </p>
        </div>

        {/* Right: Problem-Focused AI Scan Digital Report */}
        <div
          style={{
            background: 'linear-gradient(155deg, #07162b 0%, #0d2544 100%)',
            borderRadius: 'var(--radius-xl)',
            border: '1.5px solid rgba(56, 189, 248, 0.4)',
            padding: '20px 22px',
            color: '#ffffff',
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px', fontSize: '11.5px' }}>
            <div style={{ padding: '9px 10px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.06)' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '10px' }}>PATIENT ID</span>
              <strong style={{ color: '#38bdf8' }}>SIMULATED PATIENT</strong>
              <div style={{ fontSize: '10.5px', color: '#cbd5e1' }}>{patient.name}</div>
            </div>
            <div style={{ padding: '9px 10px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.06)' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '10px' }}>CLINICIAN REVIEW</span>
              <strong style={{ color: doctorReview.status === 'ACKNOWLEDGED' ? '#6ee7b7' : '#fbbf24' }}>
                {doctorReview.status === 'ACKNOWLEDGED' ? 'REVIEWED' : 'REVIEW REQUIRED'}
              </strong>
              <div style={{ fontSize: '10.5px', color: '#cbd5e1' }}>{doctorReview.reviewedBy}</div>
            </div>
            <div style={{ padding: '9px 10px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.06)' }}>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '10px' }}>HOSPITAL TRANSMISSION</span>
              <strong style={{ color: '#6ee7b7' }}>
                {hospitalWorkflow?.notificationStatus === 'RECEIVED' ? 'TRANSMITTED ✓' : 'QUEUED TO BAY 03'}
              </strong>
              <div style={{ fontSize: '10.5px', color: '#cbd5e1' }}>{hospital.hospitalName}</div>
            </div>
          </div>

          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#38bdf8', display: 'block', marginBottom: '6px' }}>
              ANATOMICAL REGIONS VISUALIZED:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {VISUALIZED_ORGANS.map((org) => (
                <span
                  key={org.id}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    backgroundColor: 'rgba(56, 189, 248, 0.16)',
                    border: '1px solid rgba(56, 189, 248, 0.45)',
                    color: '#e0f2fe',
                  }}
                >
                  {org.name} ({org.cavity})
                </span>
              ))}
            </div>
          </div>

          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#f87171', display: 'block', marginBottom: '6px' }}>
              DETECTED TRAUMA PROBLEMS (SIMULATED FINDINGS — REPORT):
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px' }}>
              {SIMULATED_TRAUMA_FINDINGS.map((f) => (
                <div
                  key={f.code}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(127, 29, 29, 0.32)',
                    border: '1px solid rgba(248, 113, 113, 0.55)',
                    fontSize: '11px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                    <strong style={{ color: '#fecaca' }}>
                      {f.code}. {f.organName}
                    </strong>
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: '999px',
                        backgroundColor: f.severity === 'CRITICAL' ? '#dc2626' : '#d97706',
                        color: '#ffffff',
                      }}
                    >
                      {f.severity}
                    </span>
                  </div>
                  <div style={{ color: '#fca5a5', fontSize: '10.5px', fontWeight: 600 }}>{f.label}</div>
                  <span style={{ color: '#cbd5e1', fontSize: '10.5px' }}>{f.description}</span>
                  {f.clinicalNote && (
                    <div style={{ color: '#fde68a', fontSize: '10px', marginTop: '3px' }}>⚠ {f.clinicalNote}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.06)', fontSize: '11.5px', lineHeight: 1.45 }}>
            <strong style={{ color: '#38bdf8' }}>AI-Generated Simulation Summary: </strong>
            Conceptual trauma scan completed on {ambulance.id} ({Math.round(vitals.heartRate)} BPM, SpO₂ {Math.round(vitals.spo2)}%, BP {vitals.bloodPressureSystolic}/{vitals.bloodPressureDiastolic} mmHg). Simulated internal markers highlighted for abdominal free fluid, hepatic/splenic/renal regions, thoracic cavity, cardiac motion, and cranial assessment.
          </div>

          <div style={{ fontSize: '10.5px', color: '#fde68a', display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{SAFETY_SIMULATION_DISCLAIMER}</span>
          </div>
        </div>
      </div>

      {/* Bottom Row: Saved SQLite Database Reports + Doctor Consultation Orders */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(320px, 1fr)', gap: '18px', alignItems: 'start' }}>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border-subtle)',
            padding: '18px 20px',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Database size={16} color="var(--color-sky-blue)" />
              <h3 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--color-navy)' }}>
                Persisted Scan Reports (SQLite Database)
              </h3>
            </div>
            <span className="badge badge-simulation">{dbReports.length} SAVED</span>
          </div>

          {dbReports.length === 0 ? (
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
              Completed 3D internal trauma scans are stored automatically in the SQLite database.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '8px' }}>
              {dbReports.map((r) => (
                <div
                  key={r.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--color-bg-app)',
                    border: '1px solid var(--color-border-subtle)',
                    fontSize: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <strong style={{ color: 'var(--color-navy)' }}>
                      {r.patientId} ({r.patientName}) &bull; {r.triageStatus}
                    </strong>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      {new Date(r.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ color: 'var(--color-text-secondary)', marginTop: '3px' }}>
                    Coverage: {r.scanCoverage} &bull; AI: {r.aiAssessment} &bull; HR {Math.round(r.heartRate)} BPM · SpO₂ {Math.round(r.spo2)}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <ConsultationPanel role="DOCTOR" />
      </div>
    </div>
  );
};
