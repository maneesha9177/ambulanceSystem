import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import { DigitalTwinCanvas } from '../components/DigitalTwinCanvas';
import { ECGMonitor } from '../components/ECGMonitor';
import { RouteCorridorMap } from '../components/RouteCorridorMap';
import { ConsultationPanel } from '../components/ConsultationPanel';
import { ScenarioAlertsPanel } from '../components/ScenarioAlertsPanel';
import {
  Truck,
  Sliders,
  Maximize2,
  Sparkles,
  Layers,
} from 'lucide-react';

export const ParamedicPage: React.FC = () => {
  const {
    state,
    toggleRearDoors,
    toggleStretcher,
    toggleCutaway,
    toggleEmergencyLights,
    setCameraPreset,
  } = useDigitalTwin();

  const { ambulance, patient, vitals } = state;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: 'var(--color-sky-blue)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Truck size={20} color="#FFFFFF" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h1 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-navy)' }}>
                Paramedic Cabin Terminal — {ambulance.id}
              </h1>
              <span className="badge badge-simulation">SIMULATED STATE</span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
              Illustrative crew profile · not connected to a real ambulance
            </p>
          </div>
        </div>

        {/* Physical Ambulance Control Buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            onClick={toggleRearDoors}
            className={`btn btn-sm ${ambulance.rearDoorsOpen ? 'btn-secondary' : 'btn-outline'}`}
          >
            <Maximize2 size={13} /> {ambulance.rearDoorsOpen ? 'Doors: OPEN' : 'Open Doors'}
          </button>

          <button
            onClick={toggleStretcher}
            className={`btn btn-sm ${ambulance.stretcherExtended ? 'btn-secondary' : 'btn-outline'}`}
          >
            <Sliders size={13} /> {ambulance.stretcherExtended ? 'Stretcher: EXTENDED' : 'Deploy Stretcher'}
          </button>

          <button
            onClick={toggleCutaway}
            className={`btn btn-sm ${ambulance.cutawayActive ? 'btn-primary' : 'btn-outline'}`}
          >
            <Layers size={13} /> Cabin Cutaway
          </button>

          <button
            onClick={toggleEmergencyLights}
            className={`btn btn-sm ${ambulance.emergencyLightsOn ? 'btn-pink' : 'btn-outline'}`}
          >
            <Sparkles size={13} /> Strobes {ambulance.emergencyLightsOn ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Grid: 3D ambulance preview + Paramedic telemetry & equipment */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.4fr 1fr',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left Column: 3D Cabin View & ECG */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '14px',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-navy)' }}>
                AMBULANCE CABIN 3D TWIN
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => setCameraPreset('INTERIOR')}
                  className="btn btn-sm btn-outline"
                  style={{ fontSize: '11px', padding: '3px 8px' }}
                >
                  Interior
                </button>
                <button
                  onClick={() => setCameraPreset('PATIENT')}
                  className="btn btn-sm btn-outline"
                  style={{ fontSize: '11px', padding: '3px 8px' }}
                >
                  Patient Focus
                </button>
                <button
                  onClick={() => setCameraPreset('EQUIPMENT')}
                  className="btn btn-sm btn-outline"
                  style={{ fontSize: '11px', padding: '3px 8px' }}
                >
                  Equipment
                </button>
              </div>
            </div>

            <DigitalTwinCanvas height="380px" showInspector={false} />
          </div>

          <ECGMonitor height={120} />
        </div>

        {/* Right Column: Vitals, Equipment Checklist & Destination */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Vitals Summary */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '16px 18px',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-navy)' }}>
                Simulated Patient Vitals
              </h3>
              <span className="badge badge-pink">{patient.id}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              <div style={{ padding: '8px 10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>
                  Simulated Heart Rate
                </span>
                <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-navy)' }}>
                  {vitals.heartRate} <span style={{ fontSize: '11px' }}>BPM</span>
                </span>
              </div>

              <div style={{ padding: '8px 10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>
                  Simulated SpO₂
                </span>
                <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-navy)' }}>
                  {vitals.spo2} <span style={{ fontSize: '11px' }}>%</span>
                </span>
              </div>

              <div style={{ padding: '8px 10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>
                  Simulated Blood Pressure
                </span>
                <span style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-navy)' }}>
                  {vitals.bloodPressureSystolic}/{vitals.bloodPressureDiastolic}
                </span>
              </div>

              <div style={{ padding: '8px 10px', backgroundColor: 'var(--color-bg-app)', borderRadius: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>
                  Simulated Temperature
                </span>
                <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-navy)' }}>
                  {vitals.temperature} <span style={{ fontSize: '11px' }}>°C</span>
                </span>
              </div>
            </div>
          </div>

          {/* Equipment Status Checklist */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '16px 18px',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-navy)', marginBottom: '10px' }}>
              Simulated Equipment States
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Defibrillator</span>
                <strong>{state.medicalDevices.defibrillator}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Oxygen supply · simulated tank level</span>
                <strong>{ambulance.oxygenLevelPercent}%</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>ECG monitor</span>
                <strong>{state.medicalDevices.ecgMonitor}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Suction unit</span>
                <strong>{state.equipment.suctionUnit}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Stretcher Locking Mechanism</span>
                <strong style={{ color: ambulance.stretcherLocked ? 'var(--color-success)' : 'var(--color-warning)' }}>
                  {ambulance.stretcherLocked ? 'LOCKED ON GUIDE' : 'UNLOCKED / EXTENDED'}
                </strong>
              </div>
            </div>
          </div>

          {/* Map Preview */}
          <RouteCorridorMap />
        </div>
      </div>
      <ScenarioAlertsPanel />
      <ConsultationPanel role="PARAMEDIC" />
    </div>
  );
};
