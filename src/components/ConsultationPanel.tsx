import React, { useState } from 'react';
import { Check, Send, Zap } from 'lucide-react';
import {
  useCoordination,
  type DoctorAdviceDraft,
  type WorkflowRole,
} from '../hooks/useSharedWorkflow';

interface ConsultationPanelProps {
  role: WorkflowRole;
  compact?: boolean;
}

const EMPTY_ADVICE: DoctorAdviceDraft = {
  clinicalObservations: '',
  conditionAssessment: '',
  simulatedAdvice: '',
  immediateCareInstructions: '',
  consultationNotes: '',
};

const QUICK_DOCTOR_ORDERS: Array<{ label: string; draft: DoctorAdviceDraft }> = [
  {
    label: 'High-Flow O2 & 12-Lead ECG',
    draft: {
      clinicalObservations: 'Elevated heart rate & borderline SpO2 on live telemetry.',
      conditionAssessment: 'Acute cardiopulmonary monitoring priority.',
      simulatedAdvice: 'Maintain continuous 12-lead ECG and titrate supplemental oxygen.',
      immediateCareInstructions: 'Apply high-flow O2 (6–15 L/min) and keep IV access patent.',
      consultationNotes: 'Receiving ER team standing by at Bay 03.',
    },
  },
  {
    label: 'Activate Cath Lab Protocol',
    draft: {
      clinicalObservations: 'ST-segment elevation / acute cardiac profile flagged.',
      conditionAssessment: 'Suspected acute coronary syndrome — Priority I.',
      simulatedAdvice: 'Prepare immediate cath lab transfer upon ambulance bay arrival.',
      immediateCareInstructions: 'Keep defibrillator on standby, monitor rhythm, continue IV infusion.',
      consultationNotes: 'Cardiology team mobilized in Bay 03.',
    },
  },
  {
    label: 'IV Fluids & Trauma Stabilization',
    draft: {
      clinicalObservations: 'Low blood pressure trend during transport.',
      conditionAssessment: 'Hemodynamic stabilization required.',
      simulatedAdvice: 'Continue isotonic IV saline resuscitation and vitals tracking.',
      immediateCareInstructions: 'Infuse 0.9% NaCl via IV drip and monitor BP every 2 minutes.',
      consultationNotes: 'Trauma bay cleared for direct stretcher entry.',
    },
  },
];

const roleLabel: Record<WorkflowRole, string> = {
  DOCTOR: 'Hospital doctor',
  PARAMEDIC: 'Ambulance crew',
};

const formatTime = (timestamp: string) =>
  new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

export const ConsultationPanel: React.FC<ConsultationPanelProps> = ({ role, compact = false }) => {
  const {
    messages,
    status,
    error,
    isSubmitting,
    sendDoctorAdvice,
    sendNurseObservation,
    acknowledgeMessage,
  } = useCoordination();
  const [advice, setAdvice] = useState(EMPTY_ADVICE);
  const [observation, setObservation] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [sentFeedback, setSentFeedback] = useState<string | null>(null);

  const latestMessage = messages[0];
  const pendingCount = messages.filter(
    (message) => message.recipientRole === role && message.status === 'SENT',
  ).length;
  const canSend = status !== 'LOADING' && !isSubmitting;
  const localOnly = status === 'LOCAL';

  const handleDoctorSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    setSentFeedback(null);
    try {
      await sendDoctorAdvice(advice);
      setAdvice(EMPTY_ADVICE);
      setSentFeedback(localOnly
        ? 'Added to this browser demo only; not delivered to an ambulance.'
        : 'Doctor order sent and saved to the shared workflow.');
    } catch (submitError) {
      setActionError(submitError instanceof Error ? submitError.message : 'Message could not be sent.');
    }
  };

  const handleQuickOrder = async (preset: (typeof QUICK_DOCTOR_ORDERS)[number]) => {
    setActionError(null);
    setSentFeedback(null);
    try {
      await sendDoctorAdvice(preset.draft);
      setSentFeedback(localOnly
        ? `"${preset.label}" added to this browser demo only; not delivered to an ambulance.`
        : `"${preset.label}" sent to the shared workflow.`);
    } catch (submitError) {
      setActionError(submitError instanceof Error ? submitError.message : 'Quick order failed.');
    }
  };

  const handleObservationSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    setSentFeedback(null);
    try {
      await sendNurseObservation(observation);
      setObservation('');
      setSentFeedback(localOnly
        ? 'Added to this browser demo only; not delivered to a doctor.'
        : 'Crew update sent and saved to the shared workflow.');
    } catch (submitError) {
      setActionError(submitError instanceof Error ? submitError.message : 'Observation could not be sent.');
    }
  };

  const handleAcknowledge = async (messageId: string) => {
    setActionError(null);
    setSentFeedback(null);
    try {
      await acknowledgeMessage(messageId, role);
      setSentFeedback(localOnly
        ? 'Acknowledged in this browser demo only.'
        : 'Message acknowledged in the shared workflow.');
    } catch (acknowledgementError) {
      setActionError(
        acknowledgementError instanceof Error ? acknowledgementError.message : 'Message could not be acknowledged.',
      );
    }
  };

  if (compact) {
    return (
      <div className="consultation-summary" aria-live="polite">
        <div className="coordination-row">
          <span>Message workflow</span>
          <strong>{status === 'CONNECTED' ? 'CONNECTED' : status === 'LOADING' ? 'CONNECTING' : 'LOCAL DEMO'}</strong>
        </div>
        <div className="coordination-row">
          <span>{role === 'DOCTOR' ? 'Latest crew update' : 'Latest doctor order'}</span>
          <strong>{latestMessage?.status ?? 'NO MESSAGES'}</strong>
        </div>
        {pendingCount > 0 && (
          <div className="consultation-pending-count">
            {pendingCount} message{pendingCount === 1 ? '' : 's'} awaiting acknowledgement
          </div>
        )}
        {error && (
          <p className={localOnly ? 'consultation-local-notice' : 'consultation-error'} role="status">
            {localOnly ? 'Browser-only workflow; messages are not delivered to an ambulance.' : error}
          </p>
        )}
      </div>
    );
  }

  return (
    <section className="consultation-panel" aria-label="Doctor and ambulance consultation">
      <header className="consultation-panel-header">
        <div>
          <span className="panel-eyebrow">{localOnly ? 'BROWSER-ONLY DEMO DISPATCH' : 'DOCTOR ↔ AMBULANCE DISPATCH'}</span>
          <h2>Doctor ↔ Ambulance Messages</h2>
        </div>
        <span className={`consultation-connection is-${status.toLowerCase()}`}>
          {status === 'CONNECTED' ? 'SHARED WORKFLOW' : status === 'LOADING' ? 'CONNECTING' : 'LOCAL DEMO'}
        </span>
      </header>

      {localOnly && (
        <p className="consultation-local-notice" role="status">
          Browser-only mode: messages work in this demo session, but are not saved to the shared database or sent to a real ambulance.
          {error ? ` Backend status: ${error}` : ''}
        </p>
      )}

      {role === 'DOCTOR' ? (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
            {QUICK_DOCTOR_ORDERS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={!canSend}
                onClick={() => void handleQuickOrder(preset)}
                className="btn btn-sm btn-secondary"
                style={{ fontSize: '11px', padding: '5px 10px' }}
              >
                <Zap size={12} /> {preset.label}
              </button>
            ))}
          </div>

          <form className="consultation-compose" onSubmit={handleDoctorSubmit}>
            <label>
              <span>Condition assessment</span>
              <textarea
                required
                maxLength={500}
                rows={2}
                placeholder="e.g. Acute cardiac stress / stabilizing"
                value={advice.conditionAssessment}
                onChange={(event) => setAdvice((c) => ({ ...c, conditionAssessment: event.target.value }))}
              />
            </label>
            <label>
              <span>Doctor care plan / orders</span>
              <textarea
                required
                maxLength={500}
                rows={2}
                placeholder="e.g. Maintain high-flow O2 and continuous ECG"
                value={advice.simulatedAdvice}
                onChange={(event) => setAdvice((c) => ({ ...c, simulatedAdvice: event.target.value }))}
              />
            </label>
            <label>
              <span>Immediate ambulance crew instructions</span>
              <textarea
                required
                maxLength={500}
                rows={2}
                placeholder="e.g. Prepare transfer to Bay 03"
                value={advice.immediateCareInstructions}
                onChange={(event) => setAdvice((c) => ({ ...c, immediateCareInstructions: event.target.value }))}
              />
            </label>
            <label>
              <span>Observations / Notes (optional)</span>
              <textarea
                maxLength={500}
                rows={2}
                value={advice.consultationNotes}
                onChange={(event) => setAdvice((c) => ({ ...c, consultationNotes: event.target.value }))}
              />
            </label>
            <button type="submit" className="btn btn-primary btn-sm" disabled={!canSend}>
              <Send size={14} /> {isSubmitting ? 'Sending…' : 'Send Order to Ambulance'}
            </button>
          </form>
        </>
      ) : (
        <form className="consultation-compose nurse-observation-form" onSubmit={handleObservationSubmit}>
          <label>
            <span>Ambulance crew observation</span>
            <textarea
              required
              maxLength={500}
              rows={2}
              value={observation}
              onChange={(event) => setObservation(event.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary btn-sm" disabled={!canSend}>
            <Send size={14} /> {isSubmitting ? 'Sending…' : 'Send Update to Doctor'}
          </button>
        </form>
      )}

      {sentFeedback && (
        <p style={{ marginTop: '8px', fontSize: '12px', fontWeight: 600, color: '#059669' }} role="status">
          ✓ {sentFeedback}
        </p>
      )}

      {actionError && (
        <p className="consultation-error" role="alert">
          {actionError}
        </p>
      )}

      <div className="consultation-history">
        <div className="consultation-history-heading">
          <h3>{localOnly ? 'Browser Session Message History' : 'Saved Message History'}</h3>
          <span>{messages.length} message{messages.length === 1 ? '' : 's'}</span>
        </div>
        {status === 'LOADING' && <p className="consultation-empty">Loading messages from database…</p>}
        {status === 'CONNECTED' && messages.length === 0 && (
          <p className="consultation-empty">No messages saved yet. Use a quick order or send a message above.</p>
        )}
        {localOnly && messages.length === 0 && (
          <p className="consultation-empty">No demo messages yet. Choose a quick order or send a message above.</p>
        )}
        {messages.map((message) => (
          <article className="consultation-message" key={message.id}>
            <header>
              <strong>{roleLabel[message.senderRole]}</strong>
              <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
              <span className={`consultation-message-status is-${message.status.toLowerCase()}`}>
                {message.status}
              </span>
            </header>
            {message.kind === 'DOCTOR_ADVICE' ? (
              <dl className="consultation-message-details">
                {message.clinicalObservations && (
                  <div>
                    <dt>Observations</dt>
                    <dd>{message.clinicalObservations}</dd>
                  </div>
                )}
                <div>
                  <dt>Assessment</dt>
                  <dd>{message.conditionAssessment}</dd>
                </div>
                <div>
                  <dt>Care Plan</dt>
                  <dd>{message.simulatedAdvice}</dd>
                </div>
                <div>
                  <dt>Instructions</dt>
                  <dd>{message.immediateCareInstructions}</dd>
                </div>
                {message.consultationNotes && (
                  <div>
                    <dt>Notes</dt>
                    <dd>{message.consultationNotes}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p>{message.content}</p>
            )}
            {message.acknowledgedAt && (
              <small>
                Acknowledged by {roleLabel[message.acknowledgedBy ?? message.recipientRole]} at {formatTime(message.acknowledgedAt)}.
              </small>
            )}
            {message.recipientRole === role && message.status === 'SENT' && (
              <button
                type="button"
                className="consultation-acknowledge"
                onClick={() => void handleAcknowledge(message.id)}
                disabled={!canSend}
              >
                <Check size={14} /> Acknowledge
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};
