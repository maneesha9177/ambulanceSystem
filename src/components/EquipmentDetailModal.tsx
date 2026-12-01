import React from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import {
  Activity,
  Heart,
  Droplets,
  Thermometer,
  Zap,
  Gauge,
  Cpu,
  MapPin,
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';

interface EquipmentDetail {
  id: string;
  name: string;
  purpose: string;
  workingPrinciple: string;
  inputs: string;
  outputs: string;
  units: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  accentColor: string;
}

const EQUIPMENT_CATALOG: Record<string, EquipmentDetail> = {
  MONITOR: {
    id: 'MONITOR',
    name: 'Multiparameter ECG & Vital Monitor',
    purpose: 'Displays an illustrative synthetic ECG waveform and scenario-generated vital signs.',
    workingPrinciple: 'Real ECG equipment uses electrodes to detect cardiac electrical activity. This software demonstration renders a synthetic waveform and does not connect to a patient or medical device.',
    inputs: 'Simulated 12-lead thoracic electrical signals',
    outputs: 'Continuous ECG waveform, QRS detection markers, instantaneous heart rate',
    units: 'Beats per Minute (BPM)',
    icon: Activity,
    accentColor: '#62C4F2',
  },
  PULSE_OXIMETER: {
    id: 'PULSE_OXIMETER',
    name: 'Pulse Oximeter Sensor',
    purpose: 'Measures simulated peripheral capillary oxygen saturation and pulse plethysmogram.',
    workingPrinciple: 'In real clinical systems, dual-wavelength light-emitting diodes (red and infrared) shine light through a vascular bed (such as a finger) to measure differential absorption by oxygenated vs deoxygenated hemoglobin. In this demonstration, values are calculated from the active scenario profile.',
    inputs: 'Simulated optical transmission wavelength absorption',
    outputs: 'Oxygen saturation percentage and pulse waveform amplitude',
    units: 'Capillary Oxygen Saturation (% SpO₂)',
    icon: Droplets,
    accentColor: '#62C4F2',
  },
  BP_CUFF: {
    id: 'BP_CUFF',
    name: 'Non-Invasive Blood Pressure (NIBP) System',
    purpose: 'Measures simulated arterial blood pressure during transit.',
    workingPrinciple: 'In real equipment, an automated pneumatic cuff inflates around the brachial artery and records oscillometric pressure pulsations during gradual deflation to calculate systolic and diastolic pressure. Values shown are illustrative simulation readings.',
    inputs: 'Simulated oscillometric pressure cuff telemetry',
    outputs: 'Systolic pressure, Diastolic pressure, Mean Arterial Pressure (MAP)',
    units: 'Millimeters of Mercury (mmHg)',
    icon: Heart,
    accentColor: '#F47FAE',
  },
  TEMP_SENSOR: {
    id: 'TEMP_SENSOR',
    name: 'Continuous Body Temperature Probe',
    purpose: 'Monitors simulated core and surface thermal stability.',
    workingPrinciple: 'In real monitoring equipment, a thermistor probe changes electrical resistance proportionally to temperature. In this software demo, the temperature value reflects the selected scenario.',
    inputs: 'Simulated thermal sensor telemetry',
    outputs: 'Continuous temperature reading',
    units: 'Degrees Celsius (°C)',
    icon: Thermometer,
    accentColor: '#FFBF86',
  },
  DEFIBRILLATOR: {
    id: 'DEFIBRILLATOR',
    name: 'Emergency Defibrillator & External Pacemaker',
    purpose: 'Simulated emergency cardiac pacing and rhythm management.',
    workingPrinciple: 'In real medical practice, biphasic defibrillators are operated by certified paramedics to deliver controlled electrical therapeutic shocks for treatable arrhythmias. This software module is strictly an illustrative visualization and provides no medical diagnosis or shock therapy.',
    inputs: 'Simulated transthoracic impedance sensing',
    outputs: 'Advisory rhythm status and energy capacitor level',
    units: 'Joules (J) / Capacitor charge %',
    icon: Zap,
    accentColor: '#FFE27A',
  },
  OXYGEN: {
    id: 'OXYGEN',
    name: 'Ambulance Medical Oxygen Supply System',
    purpose: 'Monitors onboard compressed gas reserve capacity for emergency ventilation.',
    workingPrinciple: 'Real systems use a regulated compressed-gas cylinder. This demo shows a fixed synthetic tank percentage, separate from the synthetic patient SpO₂ value.',
    inputs: 'High-pressure cylinder transducer telemetry',
    outputs: 'Tank pressure level and regulated flow rate',
    units: 'Tank capacity (% volume) and Delivery Flow (L/min)',
    icon: Gauge,
    accentColor: '#36B879',
  },
  IV_STAND: {
    id: 'IV_STAND',
    name: 'IV Infusion Pump & Stand',
    purpose: 'Controls simulated intravenous fluid delivery.',
    workingPrinciple: 'In real transport ambulances, automated volumetric peristaltic pumps regulate intravenous solution delivery rates. This demo illustrates a maintenance saline infusion.',
    inputs: 'Simulated drip chamber drop detection',
    outputs: 'Flow rate and volume infused telemetry',
    units: 'Milliliters per Hour (mL/hr)',
    icon: Droplets,
    accentColor: '#8BE0B1',
  },
  VENTILATOR: {
    id: 'VENTILATOR',
    name: 'ICU Transport Ventilator',
    purpose: 'Provides volume/pressure-controlled positive airway support and PEEP.',
    workingPrinciple: 'Transport mechanical ventilators deliver controlled tidal volume and positive end-expiratory pressure with real-time airway pressure waveform monitoring.',
    inputs: 'Simulated airway flow & pressure transducers',
    outputs: 'Tidal volume, respiratory rate, PEEP, minute ventilation',
    units: 'mL / cmH2O / L/min',
    icon: Activity,
    accentColor: '#38BDF8',
  },
  SYRINGE_PUMP: {
    id: 'SYRINGE_PUMP',
    name: 'Smart Medication Infusion Pump',
    purpose: 'Controls precision vasoactive, TXA, and emergency resuscitation infusions.',
    workingPrinciple: 'Dual-channel motorized syringe/infusion pump maintains exact mL/hr rate and monitors occlusion pressure.',
    inputs: 'Configured infusion rate & medication profile',
    outputs: 'Delivered volume & line pressure telemetry',
    units: 'Milliliters per Hour (mL/hr)',
    icon: Droplets,
    accentColor: '#00E5FF',
  },
  MECHANICAL_CPR: {
    id: 'MECHANICAL_CPR',
    name: 'Mechanical CPR Device',
    purpose: 'Provides automated, continuous chest compressions to prevent death during cardiac arrest.',
    workingPrinciple: 'Motorized piston & rigid cot bridge deliver consistent compression rate (~102/min) and depth (~5.2 cm) without fatigue.',
    inputs: 'Compression rate & depth feedback sensor',
    outputs: 'Automated sternum compression stroke & duty cycle',
    units: 'Compressions/min & cm',
    icon: Heart,
    accentColor: '#F43F5E',
  },
  SUCTION_SYSTEM: {
    id: 'SUCTION_SYSTEM',
    name: 'Powered Suction System',
    purpose: 'Removes fluids, blood, and secretions from airways to keep breathing clear.',
    workingPrinciple: 'Regulated medical vacuum pump creates negative pressure into a sterile collection canister.',
    inputs: 'Vacuum pressure transducer',
    outputs: 'Regulated negative airway suction flow',
    units: 'mmHg',
    icon: Activity,
    accentColor: '#EC4899',
  },
  WARMING_SYSTEM: {
    id: 'WARMING_SYSTEM',
    name: 'Active Patient Warming System',
    purpose: 'Provides controlled warming under and over the patient to prevent shock hypothermia.',
    workingPrinciple: 'Under-cot forced-air thermal heater circulates warm air across a radiant mattress pad beneath the patient.',
    inputs: 'Skin/core thermistor & mattress thermal sensor',
    outputs: 'Controlled surface warming output',
    units: 'Degrees Celsius (°C)',
    icon: Thermometer,
    accentColor: '#FB923C',
  },
  AI_MONITOR: {
    id: 'AI_MONITOR',
    name: 'AI Patient Monitoring System',
    purpose: 'Monitors heart rate, ECG, vitals trends, and early deterioration risk.',
    workingPrinciple: 'Synthesizes continuous multiparameter streams on an upper DIN-rail display above the ventilator.',
    inputs: 'ECG, SpO2, NIBP, EtCO2 telemetry',
    outputs: 'Trend summary & clinical risk alert state',
    units: 'Risk score / BPM',
    icon: Cpu,
    accentColor: '#38BDF8',
  },
  CAPNOGRAPHY: {
    id: 'CAPNOGRAPHY',
    name: 'Capnography Monitor',
    purpose: 'Monitors exhaled end-tidal CO₂ (EtCO₂) waveform continuously.',
    workingPrinciple: 'Infrared spectroscopy measures partial pressure of CO₂ in exhaled breath to confirm airway & perfusion.',
    inputs: 'Airway sidestream/mainstream CO2 sensor',
    outputs: 'EtCO2 value and square alveolar capnogram',
    units: 'mmHg',
    icon: Activity,
    accentColor: '#FDE047',
  },
  ULTRASOUND_SCANNER: {
    id: 'ULTRASOUND_SCANNER',
    name: 'Portable Ultrasound Scanner',
    purpose: 'Assists in rapid cardiac, chest, and abdominal trauma assessment (POCUS/eFAST).',
    workingPrinciple: 'Phased-array/curvilinear transducer scans pericardial, pleural, and abdominal windows with findings logged to the Report.',
    inputs: 'Acoustic echo backscatter array',
    outputs: 'Sector scan imagery & simulated trauma markers in Report',
    units: 'MHz / Sector Depth',
    icon: Gauge,
    accentColor: '#38BDF8',
  },
  BLOOD_ANALYZER: {
    id: 'BLOOD_ANALYZER',
    name: 'Point-of-Care Blood Analyzer',
    purpose: 'Analyses selected point-of-care blood parameters (lactate, hemoglobin, pH, electrolytes).',
    workingPrinciple: 'Microfluidic disposable cartridge reads whole-blood bio-sensors within minutes inside the ambulance.',
    inputs: 'Cartridge electrochemical sample',
    outputs: 'Lactate, Hemoglobin, Blood pH, Potassium',
    units: 'mmol/L, g/dL, pH',
    icon: Droplets,
    accentColor: '#A855F7',
  },
  EDGE_COMPUTER: {
    id: 'EDGE_COMPUTER',
    name: 'SmartCare Onboard Edge IoT Gateway',
    purpose: 'Illustrates a future onboard gateway; this demo only synchronizes synthetic application state.',
    workingPrinciple: 'A future gateway could collect approved hardware telemetry and publish it to integrated services. No sensor gateway or hospital transport is implemented here.',
    inputs: 'Multi-channel serial, BLE, and CAN-bus telemetry',
    outputs: 'Encrypted Digital Twin snapshot broadcast over cellular / radio',
    units: 'Message frequency (Hz) / Round-trip latency (ms)',
    icon: Cpu,
    accentColor: '#62C4F2',
  },
  GPS_MODULE: {
    id: 'GPS_MODULE',
    name: 'Emergency Dispatch GPS & Corridor Module',
    purpose: 'Illustrates a future GPS and corridor module; this demo has no GPS or traffic-system connection.',
    workingPrinciple: 'A future deployment could integrate satellite navigation and traffic APIs. This demo uses a fixed synthetic route and does not contact those services.',
    inputs: 'GNSS positioning and speed telemetry',
    outputs: 'Estimated time of arrival (ETA) and corridor clearance status',
    units: 'Kilometers per Hour (km/h) / Minutes remaining',
    icon: MapPin,
    accentColor: '#36B879',
  },
};

export const EquipmentDetailModal: React.FC = () => {
  const { state, setSelected3dObject } = useDigitalTwin();
  const selectedId = state.selected3dObject;

  if (!selectedId) return null;

  // Map aliases or direct IDs
  const mappedKey = selectedId.toUpperCase();
  const detail = EQUIPMENT_CATALOG[mappedKey] || {
    id: selectedId,
    name: selectedId.replace(/_/g, ' '),
    purpose: 'Interactive 3D ambulance structural or medical component.',
    workingPrinciple: 'Component modeled in Three.js and synchronized with the shared Digital Twin state.',
    inputs: 'Simulation telemetry',
    outputs: 'Visual status in 3D scene',
    units: 'N/A',
    icon: Activity,
    accentColor: '#62C4F2',
  };

  const Icon = detail.icon;

  const deviceStates = {
    MONITOR: state.medicalDevices.ecgMonitor,
    PULSE_OXIMETER: state.medicalDevices.pulseOximeter,
    BP_CUFF: state.medicalDevices.bpMonitor,
    TEMP_SENSOR: state.medicalDevices.tempSensor,
    OXYGEN: state.medicalDevices.oxygenSupply,
    DEFIBRILLATOR: state.medicalDevices.defibrillator,
    IV_STAND: state.medicalDevices.ivEquipment,
    VENTILATOR: state.medicalDevices.oxygenSupply,
    SYRINGE_PUMP: state.medicalDevices.ivEquipment,
    EDGE_COMPUTER: state.medicalDevices.edgeComputer,
    GPS_MODULE: state.medicalDevices.gpsModule,
  } as const;
  const connectionStatus = deviceStates[detail.id as keyof typeof deviceStates] ?? 'STANDBY';
  const sensorConnected = {
    MONITOR: state.sensors.ecgConnected,
    PULSE_OXIMETER: state.sensors.spo2Connected,
    BP_CUFF: state.sensors.bpConnected,
    TEMP_SENSOR: state.sensors.tempConnected,
    IV_STAND: state.sensors.ivLineConnected,
  } as const;
  const measurementAvailable = sensorConnected[detail.id as keyof typeof sensorConnected];
  let currentReading = 'WAITING FOR SENSOR';

  if (detail.id === 'OXYGEN' && connectionStatus !== 'STANDBY') {
    currentReading = `Simulated ambulance supply: ${state.ambulance.oxygenLevelPercent}%`;
  } else if (detail.id === 'DEFIBRILLATOR') {
    currentReading = 'Standby; no shock is delivered in this demonstration.';
  } else if (detail.id === 'EDGE_COMPUTER' && connectionStatus !== 'STANDBY') {
    currentReading = 'Simulated data processing';
  } else if (detail.id === 'GPS_MODULE' && connectionStatus !== 'STANDBY') {
    currentReading = `Simulated location • ETA ${state.ambulance.location.etaMinutes}m ${state.ambulance.location.etaSeconds}s`;
  } else if (measurementAvailable) {
    if (detail.id === 'MONITOR') {
      currentReading = `${Math.round(state.vitals.heartRate)} BPM (simulated)`;
    } else if (detail.id === 'PULSE_OXIMETER') {
      currentReading = `${Math.round(state.vitals.spo2)}% SpO₂ (simulated)`;
    } else if (detail.id === 'BP_CUFF') {
      currentReading = `${Math.round(state.vitals.bloodPressureSystolic)}/${Math.round(state.vitals.bloodPressureDiastolic)} mmHg (simulated)`;
    } else if (detail.id === 'TEMP_SENSOR') {
      currentReading = `${state.vitals.temperature.toFixed(1)} °C (simulated)`;
    } else if (detail.id === 'IV_STAND') {
      currentReading = 'Illustrative IV equipment status only';
    }
  } else if (connectionStatus === 'INITIALIZING') {
    currentReading = 'Initializing simulated connection';
  }
  const hasSimulationValue = currentReading !== 'WAITING FOR SENSOR';
  const readingLabel = !hasSimulationValue
    ? 'WAITING FOR SENSOR'
    : ['DEFIBRILLATOR', 'EDGE_COMPUTER', 'GPS_MODULE', 'IV_STAND'].includes(detail.id)
      ? 'SIMULATED STATUS'
      : 'SIMULATED READING';

  return (
    <div
      style={{
        position: 'absolute',
        bottom: '24px',
        right: '24px',
        width: '380px',
        maxWidth: 'calc(100% - 48px)',
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        backdropFilter: 'blur(16px)',
        borderRadius: '16px',
        boxShadow: '0 12px 40px rgba(24, 50, 74, 0.16), 0 2px 8px rgba(24, 50, 74, 0.08)',
        border: '1px solid #E2E8F0',
        zIndex: 50,
        overflow: 'hidden',
        animation: 'slideUp 0.2s ease-out',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '14px 18px',
          borderBottom: '1px solid #E2E8F0',
          background: 'linear-gradient(135deg, #FFFFFF 0%, #F7FAFC 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              backgroundColor: `${detail.accentColor}25`,
              border: `1.5px solid ${detail.accentColor}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon size={18} color="#18324A" />
          </div>
          <div>
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#18324A', lineHeight: 1.2 }}>
              {detail.name}
            </h3>
            <span style={{ fontSize: '11px', color: '#526B82', fontWeight: 500 }}>
              Interactive simulated equipment model
            </span>
          </div>
        </div>

        <button
          onClick={() => setSelected3dObject(null)}
          style={{
            padding: '4px',
            borderRadius: '8px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            color: '#8AA0B4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title="Close Details"
        >
          <X size={18} />
        </button>
      </div>

      {/* Body Content */}
      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Status Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px',
            borderRadius: '8px',
            backgroundColor: connectionStatus === 'ACTIVE' ? '#EAF8F1' : '#F7FAFC',
            border: `1px solid ${connectionStatus === 'ACTIVE' ? '#8BE0B1' : '#E2E8F0'}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {connectionStatus === 'ACTIVE' ? (
              <CheckCircle2 size={14} color="#36B879" />
            ) : (
              <Clock size={14} color="#FFBF86" />
            )}
            <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#18324A' }}>
              Simulated lifecycle state:
            </span>
          </div>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: connectionStatus === 'ACTIVE' ? '#36B879' : '#526B82',
            }}
          >
            {connectionStatus}
          </span>
        </div>

        {/* Current Reading */}
        <div style={{ backgroundColor: '#F7FAFC', borderRadius: '10px', padding: '10px 12px', border: '1px solid #E2E8F0' }}>
          <span style={{ fontSize: '10.5px', fontWeight: 600, color: '#526B82', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            Current Simulation Reading:
          </span>
          <p style={{ fontSize: '14px', fontWeight: 800, color: hasSimulationValue ? '#18324A' : '#8AA0B4', marginTop: '2px' }}>
            {currentReading}
          </p>
          <span style={{ fontSize: '10.5px', color: '#8AA0B4', display: 'block', marginTop: '2px' }}>
            {readingLabel}
          </span>
        </div>

        {/* Purpose */}
        <div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#18324A' }}>Purpose:</span>
          <p style={{ fontSize: '12px', color: '#526B82', lineHeight: 1.4, marginTop: '2px' }}>
            {detail.purpose}
          </p>
        </div>

        {/* Working Principle */}
        <div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#18324A' }}>Working Principle:</span>
          <p style={{ fontSize: '11.5px', color: '#526B82', lineHeight: 1.4, marginTop: '2px' }}>
            {detail.workingPrinciple}
          </p>
        </div>

        {/* Technical IO */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11px' }}>
          <div style={{ padding: '6px 8px', borderRadius: '6px', backgroundColor: '#F7FAFC' }}>
            <span style={{ color: '#8AA0B4', display: 'block', fontSize: '10px' }}>INPUTS</span>
            <span style={{ color: '#18324A', fontWeight: 600 }}>{detail.inputs}</span>
          </div>
          <div style={{ padding: '6px 8px', borderRadius: '6px', backgroundColor: '#F7FAFC' }}>
            <span style={{ color: '#8AA0B4', display: 'block', fontSize: '10px' }}>MEASUREMENT UNIT</span>
            <span style={{ color: '#18324A', fontWeight: 600 }}>{detail.units}</span>
          </div>
        </div>

        {/* Disclaimer Warning */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 10px',
            borderRadius: '6px',
            backgroundColor: '#FFF8F0',
            border: '1px solid #FFBF86',
            fontSize: '10.5px',
            color: '#18324A',
          }}
        >
          <AlertTriangle size={13} color="#FFBF86" />
          <span>Demonstration data only. Not a diagnostic medical device.</span>
        </div>

        {/* Close Button */}
        <button
          onClick={() => setSelected3dObject(null)}
          style={{
            marginTop: '4px',
            padding: '8px 14px',
            borderRadius: '8px',
            backgroundColor: '#62C4F2',
            color: '#FFFFFF',
            border: 'none',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            textAlign: 'center',
            transition: 'background 0.15s ease',
          }}
        >
          CLOSE DETAILS
        </button>
      </div>

      <style>
        {`
          @keyframes slideUp {
            from { opacity: 0; transform: translateY(12px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}
      </style>
    </div>
  );
};
