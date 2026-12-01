import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import {
  DigitalTwinCanvas,
  type SmartTwinBridge,
  type SmartTwinSnapshot,
} from '../components/DigitalTwinCanvas';
import { ECGMonitor } from '../components/ECGMonitor';
import {
  SMART_EQUIPMENT_CATALOG,
  type EquipmentDeviceId,
} from '../scene/createEquipment';
import {
  SIMULATED_TRAUMA_FINDINGS,
  SAFETY_SIMULATION_DISCLAIMER,
} from '../data/traumaFindings';
import {
  postNotificationToDb,
  saveClinicalReportToDb,
  triggerHospitalEntryToDb,
  useCoordination,
} from '../hooks/useSharedWorkflow';
import type { CameraPreset, ScenarioType } from '../types/digitalTwin';
import {
  Play,
  Pause,
  RotateCcw,
  Layers,
  Maximize2,
  Sliders,
  Sparkles,
  ScanLine,
  Activity,
  Zap,
  Wind,
  Droplets,
  Syringe,
  Heart,
  ShieldCheck,
  FileText,
  Navigation,
  BellRing,
  Cpu,
  AlertTriangle,
  Send,
  Thermometer,
  Gauge,
  FlaskConical,
  Waves,
} from 'lucide-react';

const LIFE_SAVING_UI_LIST: Array<{
  id: EquipmentDeviceId;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'defib', label: '1. Defibrillator', icon: Zap },
  { id: 'mechanical_cpr', label: '2. Mechanical CPR', icon: Heart },
  { id: 'ventilator', label: '3. Smart Ventilator', icon: Activity },
  { id: 'suction_system', label: '4. Powered Suction', icon: Waves },
  { id: 'infusion_pump', label: '5. Infusion Pump', icon: Syringe },
  { id: 'oxygen', label: '6. Oxygen Delivery', icon: Wind },
  { id: 'warming_system', label: '7. Active Warming', icon: Thermometer },
];

const OBSERVING_UI_LIST: Array<{
  id: EquipmentDeviceId;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'ai_monitor', label: '1. AI Patient Monitor', icon: Cpu },
  { id: 'ecg_12lead', label: '2. 12-Lead ECG', icon: Heart },
  { id: 'pulse_oximeter', label: '3. Pulse Oximeter', icon: Droplets },
  { id: 'bp_monitor', label: '4. Auto BP Monitor', icon: Gauge },
  { id: 'capnography', label: '5. Capnography CO₂', icon: Activity },
  { id: 'ultrasound_scanner', label: '6. Portable Ultrasound', icon: ScanLine },
  { id: 'blood_analyzer', label: '7. POC Blood Analyzer', icon: FlaskConical },
];

const CAMERA_PRESET_LIST: Array<{ id: CameraPreset; label: string }> = [
  { id: 'EXTERIOR', label: 'Bay Overview' },
  { id: 'REAR_ENTRY', label: 'Rear Doors' },
  { id: 'INTERIOR', label: 'Interior Bay' },
  { id: 'PATIENT', label: 'Patient / Anatomy' },
  { id: 'TOP_VIEW', label: 'Top-Down' },
  { id: 'CUTAWAY', label: 'Cutaway' },
  { id: 'EQUIPMENT', label: 'Equipment' },
];

export const DigitalTwinPage: React.FC = () => {
  const {
    state,
    runCompleteSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    setScenario,
    setCameraPreset,
    setPlaybackSpeed,
    toggleRearDoors,
    toggleStretcher,
    toggleCutaway,
    toggleEmergencyLights,
    acknowledgeDoctorReport,
    setActiveView,
  } = useDigitalTwin();

  const { vitals, patient, ambulance, doctorReview } = state;
  const bridgeRef = useRef<SmartTwinBridge | null>(null);
  const [doctorActionDone, setDoctorActionDone] = useState(false);
  const [hospitalNotified, setHospitalNotified] = useState(false);
  const [scanTimestamp, setScanTimestamp] = useState<string | null>(null);
  const [quickMessage, setQuickMessage] = useState('');
  const [quickMsgStatus, setQuickMsgStatus] = useState<string | null>(null);
  const { sendDoctorAdvice, isSubmitting: sendingOrder } = useCoordination();
  const entryNotifSentRef = useRef(false);
  const savedScanReportRef = useRef(false);

  const [smartState, setSmartState] = useState<SmartTwinSnapshot>({
    patientPhase: 'BOARDING',
    scanProgress: 0,
    scanStatusText: 'Patient on wheeled stretcher rolling into ambulance bay…',
    scanComplete: false,
    activeDeviceIds: [],
    selectedDeviceId: null,
    deviceReadings: {
      defib: [],
      mechanical_cpr: [],
      ventilator: [],
      suction_system: [],
      infusion_pump: [],
      oxygen: [],
      warming_system: [],
      ai_monitor: [],
      ecg_12lead: [],
      pulse_oximeter: [],
      bp_monitor: [],
      capnography: [],
      ultrasound_scanner: [],
      blood_analyzer: [],
    },
  });

  const handleBridgeReady = useCallback((bridge: SmartTwinBridge | null) => {
    bridgeRef.current = bridge;
  }, []);

  const handleSmartStateChange = useCallback((snapshot: SmartTwinSnapshot) => {
    setSmartState(snapshot);
    if (snapshot.patientPhase === 'BOARDING') {
      setScanTimestamp(null);
    } else if (snapshot.scanComplete) {
      setScanTimestamp((prev) => prev ?? new Date().toLocaleTimeString([], { hour12: false }));
    }
  }, []);

  useEffect(() => {
    if (smartState.patientPhase === 'ON STRETCHER' && !entryNotifSentRef.current) {
      entryNotifSentRef.current = true;
      void postNotificationToDb({
        category: 'AMBULANCE_ENTRY',
        title: 'Patient Entered Ambulance Bay',
        message: `${patient.name} loaded onto stretcher inside ${ambulance.id}. Internal trauma scan initiated.`,
        severity: 'INFO',
        eventKey: `amb_entry_${patient.id}`,
      }).catch(() => undefined);
    } else if (smartState.patientPhase === 'BOARDING') {
      entryNotifSentRef.current = false;
      savedScanReportRef.current = false;
    }
  }, [smartState.patientPhase, patient.id, patient.name, ambulance.id]);

  useEffect(() => {
    if (!smartState.scanComplete || savedScanReportRef.current) return;
    savedScanReportRef.current = true;

    const findingsList = SIMULATED_TRAUMA_FINDINGS.map((f) => `${f.code}. ${f.label}`);
    void saveClinicalReportToDb({
      patientId: 'SIMULATED PATIENT',
      patientName: patient.name,
      scenario: state.currentScenario,
      triageStatus: 'PRIORITY I · SIMULATED TRAUMA SCAN',
      scanCoverage: 'Chest, abdomen and anatomical visualization',
      aiAssessment: 'SIMULATED',
      findings: findingsList,
      heartRate: Math.round(vitals.heartRate),
      spo2: Math.round(vitals.spo2),
      bp: `${vitals.bloodPressureSystolic}/${vitals.bloodPressureDiastolic}`,
      temperature: vitals.temperature,
      respiratoryRate: vitals.respiratoryRate,
      recommendation:
        'Simulated trauma markers flagged (abdominal free fluid, liver, spleen, kidney, chest, cardiac, head). Clinician review and hospital imaging required.',
      doctorAcknowledged: doctorReview.status === 'ACKNOWLEDGED',
      hospitalTransmitted: true,
    }).catch(() => undefined);
  }, [
    smartState.scanComplete,
    state.currentScenario,
    patient.name,
    vitals.heartRate,
    vitals.spo2,
    vitals.bloodPressureSystolic,
    vitals.bloodPressureDiastolic,
    vitals.temperature,
    vitals.respiratoryRate,
    doctorReview.status,
  ]);

  const activeDeviceMeta = smartState.selectedDeviceId
    ? SMART_EQUIPMENT_CATALOG[smartState.selectedDeviceId]
    : null;
  const activeDeviceReadings = smartState.selectedDeviceId
    ? smartState.deviceReadings[smartState.selectedDeviceId] ?? []
    : [];

  const isCritical =
    state.currentScenario === 'CARDIAC' ||
    state.currentScenario === 'RESPIRATORY' ||
    state.currentScenario === 'TRAUMA' ||
    vitals.heartRate > 120 ||
    vitals.spo2 < 91;

  const handleDoctorAcknowledge = () => {
    setDoctorActionDone(true);
    if (state.reportState.status === 'READY') {
      acknowledgeDoctorReport('Clinician reviewed simulated AI internal trauma findings.');
    }
  };

  const handleNotifyHospitalEntry = async () => {
    try {
      await triggerHospitalEntryToDb();
      setHospitalNotified(true);
    } catch {
      setQuickMsgStatus('Could not reach database API.');
    }
  };

  const handleQuickMessageSend = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = quickMessage.trim();
    if (!trimmed) return;
    setQuickMsgStatus(null);
    try {
      await sendDoctorAdvice({
        clinicalObservations: `Live telemetry HR ${Math.round(vitals.heartRate)} BPM, SpO2 ${Math.round(vitals.spo2)}%`,
        conditionAssessment: `${state.currentScenario} trauma assessment`,
        simulatedAdvice: trimmed,
        immediateCareInstructions: trimmed,
        consultationNotes: 'Sent from Doctor 3D Console',
      });
      setQuickMessage('');
      setQuickMsgStatus('Order sent to ambulance & saved in DB.');
    } catch {
      setQuickMsgStatus('Backend offline — verify API server on port 8000.');
    }
  };

  const renderDeviceButton = (item: (typeof LIFE_SAVING_UI_LIST)[number]) => {
    const Icon = item.icon;
    const meta = SMART_EQUIPMENT_CATALOG[item.id];
    const isActive = smartState.activeDeviceIds.includes(item.id);
    const isSelected = smartState.selectedDeviceId === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => bridgeRef.current?.toggleDevice(item.id)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: '3px',
          padding: '8px 9px',
          borderRadius: '10px',
          border: isSelected
            ? '1.5px solid var(--color-sky-blue)'
            : isActive
              ? '1px solid #93c5fd'
              : '1px solid var(--color-border-subtle)',
          backgroundColor: isActive ? '#eff8ff' : 'var(--color-bg-app)',
          textAlign: 'left',
          cursor: 'pointer',
        }}
      >
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: isActive ? '#0284c7' : 'var(--color-text-secondary)' }}>
          <Icon size={14} />
          <span
            style={{
              fontSize: '8.5px',
              fontWeight: 800,
              padding: '1px 5px',
              borderRadius: '999px',
              backgroundColor: meta.mountTier === 'ABOVE' ? '#DBEAFE' : '#FCE7F3',
              color: meta.mountTier === 'ABOVE' ? '#0369A1' : '#BE185D',
            }}
          >
            {meta.mountTier}
          </span>
        </div>
        <strong style={{ fontSize: '11px', color: 'var(--color-navy)' }}>{item.label}</strong>
        <span style={{ fontSize: '9.5px', fontWeight: 700, color: isActive ? '#0284c7' : 'var(--color-text-muted)' }}>
          {isActive ? 'ACTIVE' : 'STANDBY'}
        </span>
      </button>
    );
  };

  return (
    <div className="digital-twin-page" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Clean Top Control Strip */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          background: 'linear-gradient(90deg, #FFFFFF 0%, #F0F9FF 55%, #FDF2F8 100%)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid #BAE6FD',
          padding: '10px 16px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <span className="badge badge-pink">{patient.id}</span>
          <strong style={{ fontSize: '14px', color: 'var(--color-navy)' }}>{patient.name}</strong>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            {patient.age}y · {patient.gender} · {patient.bloodType}
          </span>
          <span className="badge badge-simulation">STRETCHER: {smartState.patientPhase}</span>
        </div>

        <div className="twin-scenario-switcher" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-secondary)' }}>Case Mode:</span>
          {(['NORMAL', 'CARDIAC', 'RESPIRATORY', 'TRAUMA', 'RECOVERY'] as ScenarioType[]).map((sc) => {
            const isSelected = state.currentScenario === sc;
            return (
              <button
                key={sc}
                type="button"
                onClick={() => setScenario(sc)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: isSelected ? '#FFFFFF' : 'var(--color-text-secondary)',
                  backgroundColor: isSelected
                    ? sc === 'TRAUMA' || sc === 'CARDIAC' || sc === 'RESPIRATORY'
                      ? 'var(--color-critical)'
                      : 'var(--color-sky-blue)'
                    : 'var(--color-bg-app)',
                  border: 'none',
                }}
              >
                {sc}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 65/35 Grid */}
      <div
        className="digital-twin-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.9fr) minmax(340px, 1.1fr)',
          gap: '16px',
          alignItems: 'start',
        }}
      >
        {/* Left Column: 3D Ambulance + Controls + Both Equipment Sets */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            className="twin-canvas-frame"
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-xl)',
              border: '1px solid var(--color-border-subtle)',
              padding: '12px',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <div className="twin-view-toolbar">
              <div className="twin-view-label">
                <span>CAMERA</span>
                <strong>
                  {CAMERA_PRESET_LIST.find((p) => p.id === state.cameraPreset)?.label ?? 'Bay Overview'}
                </strong>
              </div>
              <div className="twin-view-options" aria-label="3D camera views">
                {CAMERA_PRESET_LIST.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="twin-view-button"
                    aria-pressed={state.cameraPreset === preset.id}
                    onClick={() => {
                      setCameraPreset(preset.id);
                      const interiorViews: CameraPreset[] = [
                        'INTERIOR',
                        'CUTAWAY',
                        'PATIENT',
                        'EQUIPMENT',
                        'TOP_VIEW',
                      ];
                      if (interiorViews.includes(preset.id) && !ambulance.cutawayActive) toggleCutaway();
                      if (preset.id === 'REAR_ENTRY' && !ambulance.rearDoorsOpen) toggleRearDoors();
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  className="twin-view-reset"
                  aria-label="Reset camera"
                  title="Reset camera"
                  onClick={() => setCameraPreset('EXTERIOR')}
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>

            <DigitalTwinCanvas
              height="500px"
              showInspector={false}
              onBridgeReady={handleBridgeReady}
              onSmartStateChange={handleSmartStateChange}
            />
          </div>

          {/* 3D Bed, Scan & Vehicle Controls */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '10px 14px',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => bridgeRef.current?.replayBoarding()}
                className="btn btn-sm btn-primary"
              >
                <RotateCcw size={13} /> Replay Bed Scroll-In
              </button>
              <button
                type="button"
                onClick={() => bridgeRef.current?.startBodyScan()}
                className="btn btn-sm btn-secondary"
              >
                <ScanLine size={13} /> Run Trauma Scan
              </button>

              {state.playbackState === 'PLAYING' ? (
                <button type="button" onClick={pauseSimulation} className="btn btn-sm btn-outline">
                  <Pause size={13} /> Pause
                </button>
              ) : (
                <button
                  type="button"
                  onClick={state.playbackState === 'PAUSED' ? resumeSimulation : runCompleteSimulation}
                  className="btn btn-sm btn-outline"
                >
                  <Play size={13} /> {state.playbackState === 'PAUSED' ? 'Resume' : 'Run Full Journey'}
                </button>
              )}
              <button type="button" onClick={resetSimulation} className="btn btn-sm btn-outline">
                Reset
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {[0.5, 1, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setPlaybackSpeed(spd)}
                    style={{
                      padding: '3px 7px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      color: state.playbackSpeed === spd ? '#FFFFFF' : 'var(--color-text-secondary)',
                      backgroundColor: state.playbackSpeed === spd ? 'var(--color-sky-blue)' : 'var(--color-bg-app)',
                      border: 'none',
                    }}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={toggleCutaway}
                className={`btn btn-sm ${ambulance.cutawayActive ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: '11px', padding: '4px 9px' }}
              >
                <Layers size={12} /> Cutaway
              </button>
              <button
                type="button"
                onClick={toggleRearDoors}
                className={`btn btn-sm ${ambulance.rearDoorsOpen ? 'btn-secondary' : 'btn-outline'}`}
                style={{ fontSize: '11px', padding: '4px 9px' }}
              >
                <Maximize2 size={12} /> Doors
              </button>
              <button
                type="button"
                onClick={toggleStretcher}
                className={`btn btn-sm ${ambulance.stretcherExtended ? 'btn-secondary' : 'btn-outline'}`}
                style={{ fontSize: '11px', padding: '4px 9px' }}
              >
                <Sliders size={12} /> Stretcher
              </button>
              <button
                type="button"
                onClick={toggleEmergencyLights}
                className={`btn btn-sm ${ambulance.emergencyLightsOn ? 'btn-pink' : 'btn-outline'}`}
                style={{ fontSize: '11px', padding: '4px 9px' }}
              >
                <Sparkles size={12} /> Strobes
              </button>
            </div>
          </div>

          {/* 12 Interactive Equipments: Original 6 Life Support + Extra 6 Internal Trauma Scanners */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '14px 16px',
              boxShadow: 'var(--shadow-sm)',
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.45fr) minmax(230px, 1fr)',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '12px', color: 'var(--color-navy)' }}>
                  SMART AMBULANCE EQUIPMENTS (7 INTERVENTION + 7 OBSERVING)
                </strong>
                <span className="badge badge-simulation">{smartState.activeDeviceIds.length} / 14 ACTIVE</span>
              </div>

              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, color: '#db2777', display: 'block', marginBottom: '5px' }}>
                  A. 7 LIFE-SAVING EQUIPMENTS (TREAT &amp; PREVENT DEATH)
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
                  {LIFE_SAVING_UI_LIST.map(renderDeviceButton)}
                </div>
              </div>

              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, color: '#0284c7', display: 'block', marginBottom: '5px' }}>
                  B. 7 OBSERVING EQUIPMENTS (MONITORING &amp; ASSESSMENT)
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
                  {OBSERVING_UI_LIST.map(renderDeviceButton)}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={() => bridgeRef.current?.deployAllDevices()} className="btn btn-sm btn-primary">
                  Deploy All 14
                </button>
                <button type="button" onClick={() => bridgeRef.current?.stowAllDevices()} className="btn btn-sm btn-outline">
                  Stow All
                </button>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#09192e',
                borderRadius: '12px',
                padding: '12px 14px',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#38bdf8' }}>DEVICE INSPECTOR</span>
                <span style={{ fontSize: '10px', fontWeight: 700, color: '#f9a8d4' }}>
                  {activeDeviceMeta ? activeDeviceMeta.shortTag : 'NONE'}
                </span>
              </div>

              {activeDeviceMeta ? (
                <>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                      <strong style={{ fontSize: '13px', color: '#ffffff' }}>
                        {activeDeviceMeta.name}
                      </strong>
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: 800,
                          padding: '1px 6px',
                          borderRadius: '999px',
                          backgroundColor: activeDeviceMeta.mountTier === 'ABOVE' ? 'rgba(14,165,233,0.28)' : 'rgba(236,72,153,0.28)',
                          color: activeDeviceMeta.mountTier === 'ABOVE' ? '#7dd3fc' : '#f9a8d4',
                        }}
                      >
                        {activeDeviceMeta.mountTier}
                      </span>
                    </div>
                    <span style={{ fontSize: '10px', color: '#7dd3fc', display: 'block' }}>
                      {activeDeviceMeta.mountSlot}
                    </span>
                    <p style={{ fontSize: '11px', color: '#cbd5e1', lineHeight: 1.4, marginTop: '3px' }}>
                      {activeDeviceMeta.functionDesc}
                    </p>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    {activeDeviceReadings.map((r) => (
                      <div
                        key={r.label}
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.06)',
                          borderRadius: '8px',
                          padding: '6px 8px',
                          border: '1px solid rgba(56,189,248,0.25)',
                        }}
                      >
                        <span style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block' }}>{r.label}</span>
                        <strong style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                          {r.value}
                        </strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p style={{ fontSize: '11.5px', color: '#cbd5e1', lineHeight: 1.45, margin: 'auto 0' }}>
                  Click any life-support device or internal trauma scanner to deploy and inspect it in 3D.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Scan Progress + AI Scan Analysis (after scan) + Vitals + Tracking */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* 1. AI Internal Scan & Analysis Panel */}
          <div
            style={{
              background: 'linear-gradient(160deg, #07162b 0%, #0d2544 100%)',
              borderRadius: 'var(--radius-xl)',
              border: '1.5px solid rgba(56, 189, 248, 0.45)',
              padding: '16px',
              color: '#ffffff',
              boxShadow: '0 10px 26px rgba(7, 19, 36, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.08em' }}>
                  AI INTERNAL TRAUMA SCAN
                </span>
                <h3 style={{ fontSize: '14.5px', fontWeight: 800, color: '#ffffff' }}>
                  Patient ID: SIMULATED PATIENT
                </h3>
              </div>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '999px',
                  fontSize: '10px',
                  fontWeight: 800,
                  backgroundColor: smartState.scanComplete ? 'rgba(16, 185, 129, 0.2)' : 'rgba(14, 165, 233, 0.25)',
                  border: smartState.scanComplete ? '1px solid #34d399' : '1px solid #38bdf8',
                  color: smartState.scanComplete ? '#6ee7b7' : '#7dd3fc',
                }}
              >
                {smartState.scanComplete ? 'COMPLETED' : `${smartState.scanProgress}%`}
              </span>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
                <span style={{ color: '#bae6fd' }}>{smartState.scanStatusText}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: '#38bdf8', fontWeight: 700 }}>
                  {smartState.scanProgress}%
                </span>
              </div>
              <div style={{ width: '100%', height: '7px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '999px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${smartState.scanProgress}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #0ea5e9, #38bdf8, #f472b6)',
                    transition: 'width 0.15s ease',
                  }}
                />
              </div>
            </div>

            {/* Summary of Detected Problems Sent to Report (No Organs Shown on 3D Patient) */}
            {smartState.scanComplete ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '10.5px' }}>
                  <div style={{ padding: '6px 8px', borderRadius: '7px', backgroundColor: 'rgba(255,255,255,0.06)' }}>
                    <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>SCAN COVERAGE</span>
                    <strong style={{ color: '#e0f2fe' }}>Head, Chest &amp; Abdomen</strong>
                  </div>
                  <div style={{ padding: '6px 8px', borderRadius: '7px', backgroundColor: 'rgba(255,255,255,0.06)' }}>
                    <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>AI ASSESSMENT</span>
                    <strong style={{ color: '#f9a8d4' }}>SIMULATED · {scanTimestamp ?? 'NOW'}</strong>
                  </div>
                </div>

                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(127, 29, 29, 0.34)',
                    border: '1px solid rgba(248, 113, 113, 0.55)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '11px', color: '#fecaca' }}>
                      {SIMULATED_TRAUMA_FINDINGS.length} PROBLEMS LOGGED TO REPORT
                    </strong>
                    <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#fde68a' }}>
                      REPORT VIEW
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {SIMULATED_TRAUMA_FINDINGS.map((item) => (
                      <span
                        key={item.code}
                        style={{
                          padding: '2px 7px',
                          borderRadius: '999px',
                          fontSize: '9.5px',
                          fontWeight: 600,
                          backgroundColor: item.severity === 'CRITICAL' ? 'rgba(239,68,68,0.32)' : 'rgba(245,158,11,0.28)',
                          border: '1px solid rgba(248, 113, 113, 0.45)',
                          color: '#fef2f2',
                        }}
                      >
                        {item.code}. {item.organName}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setActiveView('reports')}
                    className="btn btn-sm btn-pink"
                    style={{ fontSize: '11px', padding: '6px 11px' }}
                  >
                    <FileText size={13} /> View Problems in Report
                  </button>
                  <button
                    type="button"
                    onClick={handleDoctorAcknowledge}
                    className="btn btn-sm btn-primary"
                    style={{ fontSize: '10.5px', padding: '5px 9px' }}
                  >
                    <ShieldCheck size={12} />
                    {doctorActionDone || doctorReview.status === 'ACKNOWLEDGED' ? 'Reviewed ✓' : 'Clinician Review'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('monitor')}
                    className="btn btn-sm btn-outline"
                    style={{ fontSize: '10.5px', padding: '5px 9px', backgroundColor: '#ffffff' }}
                  >
                    <Activity size={12} /> Monitor Page
                  </button>
                </div>

                <div style={{ fontSize: '9.5px', color: '#94a3b8', display: 'flex', gap: '5px', alignItems: 'flex-start' }}>
                  <AlertTriangle size={12} color="#fbbf24" style={{ flexShrink: 0, marginTop: '1px' }} />
                  <span>{SAFETY_SIMULATION_DISCLAIMER}</span>
                </div>
              </>
            ) : (
              <p style={{ fontSize: '11px', color: '#94a3b8' }}>
                Patient stays solid on the bed during scan; detected problems appear automatically in the Report once scanning reaches 100%.
              </p>
            )}
          </div>

          {/* 2. Live Patient Telemetry & ECG (starts after patient enters ambulance) */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '14px 16px',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-navy)' }}>
                LIVE PATIENT TELEMETRY
              </span>
              <span className="badge badge-simulation" style={{ fontSize: '10px' }}>
                {patient.triageCategory} TRIAGE
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
              <div style={{ padding: '7px 9px', background: 'linear-gradient(135deg, #FFF1F2 0%, #FCE7F3 100%)', border: '1px solid #FBCFE8', borderRadius: '10px' }}>
                <span style={{ fontSize: '10px', fontWeight: 600, color: '#9D174D', display: 'block' }}>Heart Rate</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '17px', fontWeight: 700, color: isCritical ? '#E11D48' : '#831843' }}>
                  {Math.round(vitals.heartRate)} <small style={{ fontSize: '10px' }}>BPM</small>
                </span>
              </div>
              <div style={{ padding: '7px 9px', background: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)', border: '1px solid #BAE6FD', borderRadius: '10px' }}>
                <span style={{ fontSize: '10px', fontWeight: 600, color: '#0369A1', display: 'block' }}>SpO₂</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '17px', fontWeight: 700, color: vitals.spo2 < 92 ? '#E11D48' : '#0C4A6E' }}>
                  {Math.round(vitals.spo2)} <small style={{ fontSize: '10px' }}>%</small>
                </span>
              </div>
              <div style={{ padding: '7px 9px', background: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)', border: '1px solid #BAE6FD', borderRadius: '10px' }}>
                <span style={{ fontSize: '10px', fontWeight: 600, color: '#0369A1', display: 'block' }}>Blood Pressure</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: 700, color: '#0C4A6E' }}>
                  {vitals.bloodPressureSystolic}/{vitals.bloodPressureDiastolic}
                </span>
              </div>
              <div style={{ padding: '7px 9px', background: 'linear-gradient(135deg, #FFF1F2 0%, #FCE7F3 100%)', border: '1px solid #FBCFE8', borderRadius: '10px' }}>
                <span style={{ fontSize: '10px', fontWeight: 600, color: '#9D174D', display: 'block' }}>Resp. Rate</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '16px', fontWeight: 700, color: '#831843' }}>
                  {vitals.respiratoryRate} <small style={{ fontSize: '10px' }}>/min</small>
                </span>
              </div>
            </div>

            <ECGMonitor
              height={92}
              showLeadSelector={false}
              active={
                smartState.patientPhase === 'ON STRETCHER' ||
                smartState.activeDeviceIds.includes('ecg_12lead') ||
                smartState.activeDeviceIds.includes('ai_monitor') ||
                state.sensors.ecgConnected
              }
            />
          </div>

          {/* 3. Live Ambulance Tracking + Hospital Entry Notification + Quick Order */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border-subtle)',
              padding: '14px 16px',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-navy)' }}>
                HOSPITAL TRACKING &amp; DISPATCH
              </span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-sky-blue)', fontFamily: 'var(--font-mono)' }}>
                ETA {ambulance.location.etaMinutes.toString().padStart(2, '0')}:
                {ambulance.location.etaSeconds.toString().padStart(2, '0')}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => void handleNotifyHospitalEntry()}
                className={`btn btn-sm ${hospitalNotified ? 'btn-secondary' : 'btn-pink'}`}
                style={{ fontSize: '11px', padding: '5px 10px' }}
              >
                <BellRing size={12} />
                {hospitalNotified ? 'Hospital Notified ✓' : 'Patient Entered Hospital'}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('tracking')}
                className="btn btn-sm btn-outline"
                style={{ fontSize: '11px', padding: '4px 10px' }}
              >
                <Navigation size={12} /> Track Route
              </button>
            </div>

            <form
              onSubmit={(e) => void handleQuickMessageSend(e)}
              style={{
                marginTop: '4px',
                paddingTop: '8px',
                borderTop: '1px solid var(--color-border-subtle)',
                display: 'flex',
                gap: '6px',
              }}
            >
              <input
                type="text"
                value={quickMessage}
                onChange={(e) => setQuickMessage(e.target.value)}
                placeholder="Send quick order to ambulance…"
                style={{ flex: 1, fontSize: '11.5px', padding: '6px 9px' }}
              />
              <button
                type="submit"
                disabled={sendingOrder || !quickMessage.trim()}
                className="btn btn-sm btn-primary"
                style={{ fontSize: '11px', padding: '6px 10px' }}
              >
                <Send size={12} /> Send
              </button>
            </form>
            {quickMsgStatus && (
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#0284C7' }}>{quickMsgStatus}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
