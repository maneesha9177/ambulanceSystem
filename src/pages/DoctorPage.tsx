import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { ECGMonitor } from '../components/ECGMonitor';
import { VitalMetricCard } from '../components/VitalMetricCard';
import { SimulationAnalysisPanel } from '../components/SimulationAnalysisPanel';
import { ConsultationPanel } from '../components/ConsultationPanel';
import {
  Activity,
  Heart,
  Wind,
  Droplet,
  Thermometer,
  AlertCircle,
  CheckCircle2,
  FileText,
} from 'lucide-react';

export const DoctorPage: React.FC = () => {
  const { state, acknowledgeAlert, setActiveView, setCameraPreset } = useDigitalTwin();
  const { patient, ambulance, vitals, alerts, reportState, doctorReview, bodyScan } = state;

  const routineScenario = state.currentScenario === 'NORMAL' || state.currentScenario === 'RECOVERY';
  const activeAlert = routineScenario ? undefined : alerts.at(-1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Top Banner: Incoming Emergency (Requirement #14) */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-xl)',
          border: '1.5px solid rgba(217, 83, 79, 0.3)',
          padding: '20px 24px',
          boxShadow: '0 4px 20px rgba(217, 83, 79, 0.08)',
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
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              backgroundColor: 'var(--color-critical-bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AlertCircle size={22} color="var(--color-critical)" />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <span className={`badge ${routineScenario ? 'badge-simulation' : 'badge-emergency'}`}>
                {routineScenario ? 'SIMULATED CASE' : 'INCOMING SIMULATED EMERGENCY'}
              </span>
              <span className="badge badge-pink">{patient.id}</span>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                AMBULANCE {ambulance.id}
              </span>
            </div>
            <h1 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-navy)' }}>
              {patient.name} - {routineScenario ? 'Routine simulated monitoring' : 'Simulated case review'}
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>
              ESTIMATED ARRIVAL
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '22px',
                fontWeight: 800,
                color: 'var(--color-sky-blue)',
              }}
            >
              ETA {ambulance.location.etaMinutes.toString().padStart(2, '0')}:{ambulance.location.etaSeconds.toString().padStart(2, '0')}
            </span>
          </div>

          <div
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: patient.triageCategory === 'GREEN' ? 'var(--color-success-bg)' : 'var(--color-warning-bg)',
              border: `1px solid ${patient.triageCategory === 'GREEN' ? 'var(--color-success)' : 'var(--color-warning)'}`,
              color: 'var(--color-navy)',
              fontSize: '12.5px',
              fontWeight: 800,
              letterSpacing: '0.4px',
            }}
          >
            SIMULATED PRIORITY: {patient.triageCategory === 'GREEN' ? 'ROUTINE' : 'ELEVATED'}
          </div>
        </div>
      </div>

      <div style={{
        background: state.hospitalIntake.doctorAccessGranted ? 'var(--color-success-bg)' : '#FFFFFF',
        border: `1px solid ${state.hospitalIntake.doctorAccessGranted ? 'rgba(66, 168, 121, 0.35)' : 'var(--color-border-subtle)'}`,
        borderRadius: 'var(--radius-lg)',
        padding: '14px 18px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '12px',
        flexWrap: 'wrap',
      }}>
        <div>
          <strong style={{ display: 'block', color: 'var(--color-navy)', fontSize: '13px' }}>
            {state.hospitalIntake.doctorAccessGranted ? 'Illustrative intake step complete' : 'Simulated pre-arrival view'}
          </strong>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            {state.hospitalIntake.doctorAccessGranted
              ? `Demo intake step completed${state.hospitalIntake.scannedAt ? ` at ${state.hospitalIntake.scannedAt}` : ''}. No identity was verified and no external record was shared.`
              : 'This demo changes the intake status at the simulated arrival stage. It does not scan an identity or share a patient record.'}
          </span>
        </div>
        <span className="badge badge-simulation">
          {state.hospitalIntake.doctorAccessGranted ? 'DEMO VIEW AVAILABLE' : 'AWAITING DEMO STEP'}
        </span>
      </div>

      <section
        aria-label="Incoming simulated ambulance report"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid var(--color-border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', minWidth: 0 }}>
          <FileText size={20} color="var(--color-sky-blue)" />
          <div>
            <strong style={{ display: 'block', color: 'var(--color-navy)', fontSize: '13px' }}>
              Incoming ambulance scan report · {reportState.status}
            </strong>
            <span style={{ display: 'block', marginTop: '3px', color: 'var(--color-text-secondary)', fontSize: '12px' }}>
              {reportState.status === 'READY' && doctorReview.status !== 'WAITING'
                ? `Report ${reportState.reportId} is available to the doctor within this demo. Review status: ${doctorReview.status.replaceAll('_', ' ').toLowerCase()}.`
                : reportState.status === 'READY'
                  ? `Report ${reportState.reportId} is ready for simulated doctor review.`
                  : reportState.reportSummary}
            </span>
            <span style={{ display: 'block', marginTop: '3px', color: 'var(--color-text-secondary)', fontSize: '11px' }}>
              In-ambulance scan: {bodyScan.statusLabel} · {bodyScan.progressPercent}%. Synthetic, illustrative data only; no external clinical service is connected.
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={reportState.status !== 'READY'}
          onClick={() => setActiveView('reports')}
        >
          <FileText size={14} /> Open simulated report
        </button>
      </section>

      {/* Doctor Compact Vital Metrics Row (Requirement #14) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px',
        }}
      >
        <VitalMetricCard
          label="Heart Rate"
          value={vitals.heartRate}
          unit="BPM"
          icon={Heart}
          status="normal"
          trend="DEMO PROFILE"
          subtext="Synthetic scenario value"
          accentColor="var(--color-sky-blue)"
        />

        <VitalMetricCard
          label="Oxygen SpO₂"
          value={vitals.spo2}
          unit="%"
          icon={Wind}
          status="normal"
          trend="DEMO PROFILE"
          subtext="Synthetic scenario value"
          accentColor="var(--color-baby-pink)"
        />

        <VitalMetricCard
          label="Blood Pressure"
          value={`${vitals.bloodPressureSystolic}/${vitals.bloodPressureDiastolic}`}
          unit="mmHg"
          icon={Droplet}
          status="normal"
          trend="DEMO PROFILE"
          subtext="Synthetic scenario value"
          accentColor="var(--color-deep-blue)"
        />

        <VitalMetricCard
          label="Core Temp"
          value={vitals.temperature}
          unit="°C"
          icon={Thermometer}
          status="normal"
          trend="DEMO PROFILE"
          subtext="Synthetic scenario value"
          accentColor="var(--color-warning)"
        />
        <VitalMetricCard
          label="Respiratory Rate"
          value={vitals.respiratoryRate}
          unit="breaths/min"
          icon={Activity}
          status="normal"
          trend="DEMO PROFILE"
          subtext="Synthetic scenario value"
          accentColor="var(--color-deep-blue)"
        />
      </div>

      {/* Large Professional ECG Oscilloscope (Requirement #14, #27) */}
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
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-navy)' }}>
              Simulated Telemetry Waveform
            </h3>
            <span style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
              Illustrative simulated waveform derived from shared synthetic telemetry
            </span>
          </div>

          <span className="badge badge-simulation">SIMULATED ECG</span>
        </div>

        <ECGMonitor height={180} showLeadSelector={true} />
      </div>

      <div className="doctor-scan-summary">
        <div>
          <strong>Virtual scan status · {state.bodyScan.statusLabel}</strong>
          <span>Illustrative scan only; no medical imaging is performed.</span>
        </div>
        <div className="thin-progress-track" role="progressbar" aria-label="Doctor view scan progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={state.bodyScan.progressPercent}>
          <span style={{ width: `${state.bodyScan.progressPercent}%` }} />
        </div>
        <strong>{state.bodyScan.progressPercent}%</strong>
      </div>
      <SimulationAnalysisPanel state={state} compact />

      {/* Clinical Decision Support & Pre-Arrival Orders Grid (Requirement #14, #29) */}
      <div
        className="doctor-workflow-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gap: '20px',
        }}
      >
        {/* Clinical Decision Support Card */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border-subtle)',
            padding: '20px 22px',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span className="badge badge-simulation">SIMULATED CLINICAL DECISION SUPPORT</span>
              <span className="badge badge-simulation">SIMULATED DATA</span>
            </div>

            <h3 style={{ fontSize: '17px', fontWeight: 800, color: activeAlert ? 'var(--color-critical)' : 'var(--color-navy)', marginBottom: '6px' }}>
              {activeAlert?.title ?? 'No active clinical decision-support alert'}
            </h3>

            <p style={{ fontSize: '13px', color: 'var(--color-text-primary)', lineHeight: 1.4, marginBottom: '8px' }}>
              {activeAlert?.message ?? 'No simulated alert is active. All displayed information is synthetic and for demonstration only.'}
            </p>

            <div
              style={{
                backgroundColor: activeAlert ? 'var(--color-critical-bg)' : 'var(--color-bg-app)',
                padding: '10px 14px',
                borderRadius: '8px',
                borderLeft: `4px solid ${activeAlert ? 'var(--color-critical)' : 'var(--color-border-hover)'}`,
                fontSize: '12.5px',
                fontWeight: 600,
                color: 'var(--color-text-secondary)',
              }}
            >
              {activeAlert?.recommendation ?? 'This demonstration does not provide diagnosis or treatment recommendations.'}
            </div>
          </div>

          {/* Action Buttons (Requirement #14) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '10px', borderTop: '1px solid var(--color-border-subtle)' }}>
            {activeAlert && !activeAlert.acknowledged ? (
              <button
                onClick={() => acknowledgeAlert(activeAlert.id)}
                className="btn btn-sm btn-danger"
                style={{ fontSize: '12px', padding: '6px 14px' }}
              >
                <CheckCircle2 size={13} />
                ACKNOWLEDGE ALERT
              </button>
            ) : activeAlert ? (
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--color-success)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <CheckCircle2 size={13} /> Reviewed by demo doctor
              </span>
            ) : null}

            <button
              onClick={() => {
                setActiveView('digitaltwin');
                setCameraPreset('PATIENT');
              }}
              className="btn btn-sm btn-secondary"
              style={{ fontSize: '12px', padding: '6px 14px' }}
            >
              VIEW DIGITAL TWIN
            </button>

            <button
              onClick={() => setActiveView('patient')}
              className="btn btn-sm btn-outline"
              style={{ fontSize: '12px', padding: '6px 14px' }}
            >
              VIEW PATIENT
            </button>

            <button
              onClick={() => setActiveView('hospital')}
              className="btn btn-sm btn-outline"
              style={{ fontSize: '12px', padding: '6px 14px' }}
            >
              VIEW HOSPITAL STATUS
            </button>
          </div>
        </div>
      </div>
      <ConsultationPanel role="DOCTOR" />
    </div>
  );
};
