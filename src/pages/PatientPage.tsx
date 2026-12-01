import React, { useState } from 'react';
import { AlertTriangle, Save, UserRound } from 'lucide-react';
import { ScenarioAlertsPanel } from '../components/ScenarioAlertsPanel';
import { useDigitalTwin } from '../context/DigitalTwinContext';

export const PatientPage: React.FC = () => {
  const { state, updateDemoPatient } = useDigitalTwin();
  const { patient } = state;
  const currentDraft = {
    name: patient.name,
    age: String(patient.age),
    gender: patient.gender,
    chiefComplaint: patient.chiefComplaint,
  };
  const profileKey = JSON.stringify(currentDraft);
  const [draftState, setDraftState] = useState({ profileKey, value: currentDraft });
  const draft = draftState.profileKey === profileKey ? draftState.value : currentDraft;
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  const updateDraft = (values: Partial<typeof currentDraft>) => {
    setDraftState({ profileKey, value: { ...draft, ...values } });
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const saveMode = await updateDemoPatient({
        ...draft,
        age: Number(draft.age),
      });
      setFeedback({
        tone: 'success',
        message:
          saveMode === 'shared'
            ? 'Case profile saved to shared backend.'
            : 'Profile updated for this session.',
      });
    } catch (error) {
      setFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Unable to save case profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="patient-registration-page" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <header className="patient-registration-header">
        <div className="patient-registration-icon">
          <UserRound size={20} />
        </div>
        <div>
          <span className="patient-registration-kicker">CASE DETAILS · SIMULATION</span>
          <h2>Patient Profile &amp; Clinical Alerts</h2>
          <p>Update the active case demographics or review automated clinical alerts.</p>
        </div>
      </header>

      <section className="patient-intake-layout">
        <form className="patient-intake-form" onSubmit={handleSave}>
          <div className="patient-intake-heading">
            <div>
              <span className="panel-eyebrow">PATIENT CASE</span>
              <h3>Case {patient.id}</h3>
            </div>
            <span className="data-tag">{state.currentScenario}</span>
          </div>
          <div className="patient-intake-fields">
            <label>
              <span>Patient display name</span>
              <input
                required
                maxLength={80}
                value={draft.name}
                onChange={(event) => updateDraft({ name: event.target.value })}
              />
            </label>
            <label>
              <span>Age</span>
              <input
                required
                type="number"
                min={1}
                max={120}
                value={draft.age}
                onChange={(event) => updateDraft({ age: event.target.value })}
              />
            </label>
            <label>
              <span>Gender</span>
              <input
                required
                maxLength={30}
                value={draft.gender}
                onChange={(event) => updateDraft({ gender: event.target.value })}
              />
            </label>
            <label className="patient-intake-symptoms">
              <span>Chief complaint / Scenario</span>
              <textarea
                required
                maxLength={300}
                rows={3}
                value={draft.chiefComplaint}
                onChange={(event) => updateDraft({ chiefComplaint: event.target.value })}
              />
            </label>
          </div>
          <div className="patient-intake-actions">
            <p>
              <AlertTriangle size={14} /> Simulation profile only; do not enter real patient records.
            </p>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              <Save size={14} /> {saving ? 'Saving…' : 'Save case profile'}
            </button>
          </div>
          {feedback && (
            <p
              className={`patient-intake-feedback is-${feedback.tone}`}
              role={feedback.tone === 'error' ? 'alert' : 'status'}
            >
              {feedback.message}
            </p>
          )}
        </form>

        <aside className="patient-intake-status">
          <span className="panel-eyebrow">ACTIVE CASE SUMMARY</span>
          <strong>{patient.name}</strong>
          <span>
            {patient.age} years · {patient.gender} · Blood {patient.bloodType}
          </span>
          <p>{patient.chiefComplaint}</p>
          <p style={{ margin: '0 0 12px', fontSize: '11.5px', color: '#526575' }}>
            Status: {patient.statusText}
          </p>
        </aside>
      </section>

      <ScenarioAlertsPanel />
    </div>
  );
};
