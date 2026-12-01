import React from 'react';
import type { DigitalTwinState } from '../types/digitalTwin';
import { getSimulationAnalysis } from '../utils/simulationAnalysis';

interface SimulationAnalysisPanelProps {
  state: DigitalTwinState;
  compact?: boolean;
}

export const SimulationAnalysisPanel: React.FC<SimulationAnalysisPanelProps> = ({ state, compact = false }) => {
  const analysis = getSimulationAnalysis(state);

  return (
    <section className={`simulation-analysis${compact ? ' is-compact' : ''}`} aria-label="Rule-based simulation analysis">
      <header className="simulation-analysis-header">
        <div>
          <span className="simulation-analysis-kicker">DETERMINISTIC RULES · SIMULATED</span>
          <h2>Educational analysis</h2>
        </div>
        <span className={`simulation-analysis-state state-${analysis.status.toLowerCase()}`}>
          {analysis.status}
        </span>
      </header>
      <p className="simulation-analysis-summary">{analysis.summary}</p>
      <div className="simulation-analysis-risk">
        <span>Scenario classification</span>
        <strong>{analysis.riskLabel}</strong>
      </div>
      <ul className="simulation-analysis-systems">
        {analysis.systems.map((system) => (
          <li key={system.label}>
            <span>{system.label}</span>
            <strong>{system.status}</strong>
          </li>
        ))}
      </ul>
      {!compact && (
        <p className="simulation-analysis-disclaimer">
          No trained AI/ML model or clinical decision support is used. Values and classifications are illustrative and are not a diagnosis or treatment advice.
        </p>
      )}
    </section>
  );
};
