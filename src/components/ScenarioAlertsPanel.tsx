import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useDigitalTwin } from '../context/DigitalTwinContext';

export const ScenarioAlertsPanel: React.FC = () => {
  const { state } = useDigitalTwin();

  return (
    <section className="scenario-alerts-panel" aria-live="polite">
      <header>
        <div>
          <span className="panel-eyebrow">SHARED SCENARIO EVENTS</span>
          <h2>Simulated alerts</h2>
        </div>
        <span className="badge badge-simulation">{state.currentScenario} · SIMULATED</span>
      </header>
      {state.alerts.length === 0 ? (
        <p className="scenario-alert-empty">No simulated scenario alerts are active.</p>
      ) : (
        <ul>
          {state.alerts.map((alert) => (
            <li key={alert.id} className={`scenario-alert is-${alert.severity.toLowerCase()}`}>
              <AlertCircle size={17} aria-hidden="true" />
              <div>
                <strong>{alert.title}</strong>
                <p>{alert.message}</p>
                <small>{alert.timestamp} · {alert.acknowledged ? 'Reviewed in simulation' : 'Awaiting demo review'}</small>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="scenario-alert-disclaimer">
        Scenario flags are shared from the current simulation state; they are not clinical alerts or recommendations.
      </p>
    </section>
  );
};
