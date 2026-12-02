import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Maximize2,
  RefreshCw,
  Sliders,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import type { CameraPreset, SimulationStage } from '../types/digitalTwin';
import { createSceneEnvironment, type SmartCameraPresetKey } from '../scene/createScene';
import { createAmbulance } from '../scene/createAmbulance';
import {
  createPatient,
  type PatientDisplayPhase,
} from '../scene/createPatient';
import { createScanner } from '../scene/createScanner';
import {
  createEquipmentManager,
  SMART_EQUIPMENT_CATALOG,
  type EquipmentDeviceId,
  type EquipmentReading,
  type SmartVitalsInput,
} from '../scene/createEquipment';
import { EquipmentDetailModal } from './EquipmentDetailModal';

export interface SmartTwinSnapshot {
  patientPhase: PatientDisplayPhase;
  scanProgress: number;
  scanStatusText: string;
  scanComplete: boolean;
  activeDeviceIds: EquipmentDeviceId[];
  selectedDeviceId: EquipmentDeviceId | null;
  deviceReadings: Record<EquipmentDeviceId, EquipmentReading[]>;
}

export interface SmartTwinBridge {
  replayBoarding: () => void;
  startBodyScan: () => void;
  toggleDevice: (id: EquipmentDeviceId) => boolean;
  deployAllDevices: () => void;
  stowAllDevices: () => void;
  focusDevice: (id: EquipmentDeviceId) => void;
}

interface DigitalTwinCanvasProps {
  height?: string;
  showInspector?: boolean;
  initialPreset?: CameraPreset;
  skipRollIn?: boolean;
  onBridgeReady?: (bridge: SmartTwinBridge | null) => void;
  onSmartStateChange?: (snapshot: SmartTwinSnapshot) => void;
}

const STAGE_ORDER: SimulationStage[] = [
  'AMBULANCE_APPROACHING',
  'AMBULANCE_STOPPED',
  'REAR_DOORS_OPEN',
  'STRETCHER_DEPLOYS',
  'PATIENT_LOADING',
  'STRETCHER_ENTERS',
  'STRETCHER_LOCKS',
  'DOORS_CLOSE',
  'BODY_SCAN',
  'SENSORS_CONNECT',
  'MONITOR_POWERS_ON',
  'MONITORING_ACTIVE',
  'ABNORMAL_PATTERN',
  'DOCTOR_ALERTED',
  'HOSPITAL_PREPARING',
  'AMBULANCE_EN_ROUTE',
  'HOSPITAL_ARRIVAL',
  'PATIENT_HANDOVER',
  'COMPLETED',
];

const PRESET_TO_SMART_CAMERA: Record<CameraPreset, SmartCameraPresetKey> = {
  EXTERIOR: 'overview',
  REAR_ENTRY: 'rear',
  INTERIOR: 'interior',
  PATIENT: 'patient',
  TOP_VIEW: 'top',
  CUTAWAY: 'cutaway',
  EQUIPMENT: 'equipment',
  HOSPITAL: 'hospital',
  CINEMATIC: 'cinematic',
};

const ALL_DEVICE_IDS: EquipmentDeviceId[] = [
  'defib',
  'mechanical_cpr',
  'ventilator',
  'suction_system',
  'infusion_pump',
  'oxygen',
  'warming_system',
  'ai_monitor',
  'ecg_12lead',
  'pulse_oximeter',
  'bp_monitor',
  'capnography',
  'ultrasound_scanner',
  'blood_analyzer',
];
const ROUTINE_TRANSPORT_DEVICE_IDS = ALL_DEVICE_IDS.filter((id) => id !== 'mechanical_cpr');

export const DigitalTwinCanvas: React.FC<DigitalTwinCanvasProps> = ({
  height = '100%',
  showInspector = true,
  initialPreset,
  skipRollIn = false,
  onBridgeReady,
  onSmartStateChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    state,
    setCameraPreset,
    setSelected3dObject,
    toggleRearDoors,
    toggleStretcher,
    toggleCutaway,
    toggleEmergencyLights,
  } = useDigitalTwin();

  const [hoveredObject, setHoveredObject] = useState<string | null>(null);

  const stateRef = useRef(state);
  const onSmartStateChangeRef = useRef(onSmartStateChange);
  const onBridgeReadyRef = useRef(onBridgeReady);
  const setCameraPresetRef = useRef(setCameraPreset);
  const setSelected3dObjectRef = useRef(setSelected3dObject);

  useEffect(() => {
    stateRef.current = state;
    onSmartStateChangeRef.current = onSmartStateChange;
    onBridgeReadyRef.current = onBridgeReady;
    setCameraPresetRef.current = setCameraPreset;
    setSelected3dObjectRef.current = setSelected3dObject;
  }, [state, onSmartStateChange, onBridgeReady, setCameraPreset, setSelected3dObject]);

  const focusCameraFnRef = useRef<((preset: SmartCameraPresetKey, duration?: number) => void) | null>(null);
  const lastPresetRef = useRef<CameraPreset>(initialPreset ?? state.cameraPreset);

  useEffect(() => {
    if (lastPresetRef.current === state.cameraPreset) return;
    lastPresetRef.current = state.cameraPreset;
    const mapped = PRESET_TO_SMART_CAMERA[state.cameraPreset] ?? 'overview';
    focusCameraFnRef.current?.(mapped, 0.85);
  }, [state.cameraPreset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const env = createSceneEnvironment(container);
    focusCameraFnRef.current = env.focusCamera;

    const ambulance = createAmbulance();
    env.scene.add(ambulance.root);

    const equipment = createEquipmentManager();
    env.scene.add(equipment.root);

    let patientDisplayPhase: PatientDisplayPhase = skipRollIn ? 'ON STRETCHER' : 'BOARDING';
    let localScanProgress = skipRollIn ? 100 : 0;
    let localScanStatusText = skipRollIn
      ? 'Trauma scan complete — View detected problems in Report.'
      : 'Patient on smart bed rolling into ambulance bay…';
    let localScanComplete = skipRollIn;
    let selectedDeviceId: EquipmentDeviceId | null = null;
    let lastStageSeen: SimulationStage = stateRef.current.currentStage;
    let lastManualStretcherExtended = stateRef.current.ambulance.stretcherExtended;
    let manualEquipmentOverride = false;
    let autoSimDevicesDeployed = false;
    let boardingDoorOverride: boolean | null = null;
    let closingDoorOverrideElapsed = 0;

    const buildVitalsInput = (): SmartVitalsInput => {
      const s = stateRef.current;
      const isCrit =
        s.currentScenario === 'CARDIAC' ||
        s.currentScenario === 'RESPIRATORY' ||
        s.currentScenario === 'TRAUMA' ||
        s.vitals.heartRate > 120 ||
        s.vitals.spo2 < 91 ||
        s.vitals.bloodPressureSystolic < 95;
      return {
        hr: s.vitals.heartRate,
        spo2: s.vitals.spo2,
        temp: s.vitals.temperature,
        sys: s.vitals.bloodPressureSystolic,
        dia: s.vitals.bloodPressureDiastolic,
        respRate: s.vitals.respiratoryRate,
        isCritical: isCrit,
      };
    };

    const patient = createPatient();
    if (skipRollIn) patient.setOnStretcher();
    else patient.hide();
    env.scene.add(patient.root);

    const emitSmartState = () => {
      const cb = onSmartStateChangeRef.current;
      if (!cb) return;
      const v = buildVitalsInput();
      const readings = {} as Record<EquipmentDeviceId, EquipmentReading[]>;
      ALL_DEVICE_IDS.forEach((id) => {
        readings[id] = equipment.devices[id].getReadings(v);
      });
      cb({
        patientPhase: patientDisplayPhase,
        scanProgress: localScanProgress,
        scanStatusText: localScanStatusText,
        scanComplete: localScanComplete,
        activeDeviceIds: equipment.getActiveIds(),
        selectedDeviceId,
        deviceReadings: readings,
      });
    };

    let lastProgressEmitted = -1;
    const scanner = createScanner({
      onProgress: (pct, stageLabel) => {
        localScanProgress = pct;
        localScanComplete = false;
        localScanStatusText = `${stageLabel} (${pct}%)`;
        if (Math.abs(pct - lastProgressEmitted) >= 2 || pct === 0) {
          lastProgressEmitted = pct;
          emitSmartState();
        }
      },
      onComplete: () => {
        lastProgressEmitted = 100;
        localScanProgress = 100;
        localScanComplete = true;
        localScanStatusText = 'Scan Complete — Problem findings logged to Report.';
        emitSmartState();
      },
    });
    env.scene.add(scanner.root);

    const beginBedRollIn = (focusPatientAfter = true) => {
      scanner.stopScan();
      lastProgressEmitted = -1;
      localScanProgress = 0;
      localScanComplete = false;
      patientDisplayPhase = 'BOARDING';
      localScanStatusText = 'Deploying an empty stretcher for patient boarding…';
      boardingDoorOverride = true;
      closingDoorOverrideElapsed = 0;
      ambulance.setDoorsOpen(true);
      ambulance.setCutaway(true);
      patient.hide();
      emitSmartState();

      ambulance.startStretcherDeploy(() => {
        patient.setOnStretcher();
        localScanStatusText = 'Patient secured on the empty stretcher; returning to ambulance…';
        emitSmartState();
        ambulance.startStretcherLoad(() => {
          patientDisplayPhase = 'ON STRETCHER';
          localScanStatusText = 'Stretcher secured inside. Closing rear doors…';
          ambulance.setDoorsOpen(false);
          boardingDoorOverride = false;
          closingDoorOverrideElapsed = 0;
          if (!manualEquipmentOverride) {
            ROUTINE_TRANSPORT_DEVICE_IDS.forEach((id) => equipment.activateDevice(id));
            selectedDeviceId = 'defib';
          }
          if (focusPatientAfter && stateRef.current.currentStage === 'IDLE') {
            env.focusCamera('interior', 0.95);
            setCameraPresetRef.current('INTERIOR');
          }
          if (stateRef.current.currentStage === 'IDLE') {
            scanner.startScan();
            localScanStatusText = 'Doors closed. Running simulated trauma scan…';
          }
          emitSmartState();
        });
      });
    };

    const bridge: SmartTwinBridge = {
      replayBoarding: () => {
        manualEquipmentOverride = false;
        env.focusCamera('rear', 0.75);
        setCameraPresetRef.current('REAR_ENTRY');
        beginBedRollIn(true);
      },
      startBodyScan: () => {
        if (ambulance.isStretcherLoading() || ambulance.getStretcherOffsetZ() > 0.25) {
          ambulance.setStretcherExtended(false, true);
        }
        lastProgressEmitted = -1;
        patientDisplayPhase = 'ON STRETCHER';
        localScanProgress = 0;
        localScanComplete = false;
        ambulance.setCutaway(true);
        ROUTINE_TRANSPORT_DEVICE_IDS.forEach((id) => equipment.activateDevice(id));
        env.focusCamera('interior', 0.85);
        setCameraPresetRef.current('INTERIOR');
        scanner.startScan();
        emitSmartState();
      },
      toggleDevice: (id) => {
        manualEquipmentOverride = true;
        const isNowActive = equipment.toggleDevice(id);
        const activeIds = equipment.getActiveIds();
        selectedDeviceId = isNowActive ? id : activeIds[activeIds.length - 1] ?? null;
        if (isNowActive) {
          ambulance.setCutaway(true);
          const meta = SMART_EQUIPMENT_CATALOG[id];
          env.focusWorldPoint(meta.focusPos, meta.focusTarget, 0.8);
        }
        emitSmartState();
        return isNowActive;
      },
      deployAllDevices: () => {
        manualEquipmentOverride = true;
        ALL_DEVICE_IDS.forEach((id) => equipment.activateDevice(id));
        selectedDeviceId = 'mechanical_cpr';
        ambulance.setCutaway(true);
        env.focusCamera('interior', 0.9);
        setCameraPresetRef.current('INTERIOR');
        emitSmartState();
      },
      stowAllDevices: () => {
        manualEquipmentOverride = true;
        ALL_DEVICE_IDS.forEach((id) => {
          equipment.deactivateDevice(id);
          equipment.devices[id].group.visible = false;
        });
        selectedDeviceId = null;
        emitSmartState();
      },
      focusDevice: (id) => {
        const meta = SMART_EQUIPMENT_CATALOG[id];
        if (!meta) return;
        selectedDeviceId = id;
        ambulance.setCutaway(true);
        env.focusWorldPoint(meta.focusPos, meta.focusTarget, 0.8);
        emitSmartState();
      },
    };
    onBridgeReadyRef.current?.(bridge);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const findInteractiveHit = (clientX: number, clientY: number) => {
      const rect = env.renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, env.camera);
      const intersects = raycaster.intersectObjects(env.scene.children, true);
      for (const hit of intersects) {
        if (!hit.object.visible) continue;
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (obj.userData && obj.userData.id) {
            return {
              id: obj.userData.id as string,
              deviceKey: obj.userData.deviceKey as EquipmentDeviceId | undefined,
            };
          }
          obj = obj.parent;
        }
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    let lastHoverSent: string | null = null;
    const handlePointerMove = (e: PointerEvent) => {
      const hit = findInteractiveHit(e.clientX, e.clientY);
      const nextHover = hit?.id ?? null;
      if (nextHover !== lastHoverSent) {
        lastHoverSent = nextHover;
        setHoveredObject(nextHover);
      }
    };

    const handleClick = (e: MouseEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 5) return;
      const hit = findInteractiveHit(e.clientX, e.clientY);
      if (hit) {
        if (hit.deviceKey) {
          selectedDeviceId = hit.deviceKey;
          const meta = SMART_EQUIPMENT_CATALOG[hit.deviceKey];
          env.focusWorldPoint(meta.focusPos, meta.focusTarget, 0.8);
          emitSmartState();
        }
        setSelected3dObjectRef.current(hit.id);
      } else {
        setSelected3dObjectRef.current(null);
      }
    };

    const domEl = env.renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('click', handleClick);

    let previousFrameTime = performance.now();
    let elapsedAnimationTime = 0;
    let animFrameId = 0;
    let uiEmitAccum = 0;

    const syncStageTransition = (stage: SimulationStage) => {
      const idx = STAGE_ORDER.indexOf(stage);
      const scanIdx = STAGE_ORDER.indexOf('BODY_SCAN');
      const sensorsIdx = STAGE_ORDER.indexOf('SENSORS_CONNECT');

      if (stage === 'IDLE') {
        manualEquipmentOverride = false;
        autoSimDevicesDeployed = false;
        ALL_DEVICE_IDS.forEach((id) => equipment.deactivateDevice(id));
        selectedDeviceId = null;
        ambulance.root.position.set(0, 0, 0);
        beginBedRollIn(false);
        return;
      }

      if (stage === 'AMBULANCE_APPROACHING') {
        manualEquipmentOverride = false;
        autoSimDevicesDeployed = false;
        ALL_DEVICE_IDS.forEach((id) => equipment.deactivateDevice(id));
        scanner.stopScan();
        scanner.setExternalProgress(null);
        ambulance.setStretcherExtended(false, true);
        patient.hide();
        ambulance.root.position.set(0, 0, -9);
        return;
      }

      if (stage === 'AMBULANCE_STOPPED' || stage === 'REAR_DOORS_OPEN') {
        ambulance.root.position.set(0, 0, 0);
        ambulance.setStretcherExtended(false, true);
        patient.hide();
        scanner.setExternalProgress(null);
        return;
      }

      if (stage === 'STRETCHER_DEPLOYS' || stage === 'PATIENT_LOADING') {
        ambulance.root.position.set(0, 0, 0);
        ambulance.setStretcherExtended(true);
        if (stage === 'STRETCHER_DEPLOYS') patient.hide();
        else patient.setOnStretcher();
        patientDisplayPhase = 'BOARDING';
        localScanStatusText = stage === 'STRETCHER_DEPLOYS'
          ? 'Empty stretcher deploying outside the ambulance…'
          : 'Patient secured on the deployed stretcher…';
        scanner.setExternalProgress(null);
        emitSmartState();
        return;
      }

      if (stage === 'STRETCHER_ENTERS') {
        ambulance.root.position.set(0, 0, 0);
        patient.setOnStretcher();
        patientDisplayPhase = 'POSITIONING';
        localScanStatusText = 'Rolling scanning bed into ambulance bay…';
        ambulance.setStretcherExtended(false);
        scanner.setExternalProgress(null);
        emitSmartState();
        return;
      }

      if (stage === 'BODY_SCAN') {
        ambulance.setStretcherExtended(false, true);
        patient.setOnStretcher();
        patientDisplayPhase = 'ON STRETCHER';
        scanner.setExternalProgress(stateRef.current.bodyScan.progressPercent);
        localScanProgress = stateRef.current.bodyScan.progressPercent;
        localScanComplete = false;
        localScanStatusText = stateRef.current.bodyScan.statusLabel;
        emitSmartState();
      } else {
        scanner.setExternalProgress(null);
        if (idx > scanIdx) {
          localScanProgress = 100;
          localScanComplete = true;
          localScanStatusText = 'Scan Complete — Problem findings logged to Report.';
          patientDisplayPhase = 'ON STRETCHER';
        }
      }

      if (idx >= sensorsIdx && !manualEquipmentOverride && !autoSimDevicesDeployed) {
        ROUTINE_TRANSPORT_DEVICE_IDS.forEach((id) => equipment.activateDevice(id));
        autoSimDevicesDeployed = true;
        selectedDeviceId = 'mechanical_cpr';
        emitSmartState();
      }
    };

    const startPreset = PRESET_TO_SMART_CAMERA[initialPreset ?? stateRef.current.cameraPreset] ?? 'overview';
    env.focusCamera(startPreset, 0.01);

    if (skipRollIn) {
      ambulance.setStretcherExtended(false, true);
      ambulance.setCutaway(true);
      ambulance.setDoorsOpen(true);
      patient.setOnStretcher();
      ROUTINE_TRANSPORT_DEVICE_IDS.forEach((id) => equipment.activateDevice(id));
      emitSmartState();
    } else if (stateRef.current.currentStage !== 'IDLE') {
      syncStageTransition(stateRef.current.currentStage);
    } else {
      beginBedRollIn(false);
    }

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const frameTime = performance.now();
      const rawDt = Math.min((frameTime - previousFrameTime) / 1000, 0.05);
      previousFrameTime = frameTime;
      elapsedAnimationTime += rawDt;
      const s = stateRef.current;
      const isPausedSim = s.currentStage !== 'IDLE' && s.playbackState === 'PAUSED';
      const dt = isPausedSim ? 0 : rawDt * (s.currentStage === 'IDLE' ? 1 : s.playbackSpeed);
      const elapsed = elapsedAnimationTime;

      if (!skipRollIn && s.currentStage !== lastStageSeen) {
        lastStageSeen = s.currentStage;
        syncStageTransition(s.currentStage);
      }

      if (!skipRollIn && s.ambulance.stretcherExtended !== lastManualStretcherExtended) {
        lastManualStretcherExtended = s.ambulance.stretcherExtended;
        ambulance.setStretcherExtended(s.ambulance.stretcherExtended);
      }

      ambulance.setCutaway(skipRollIn ? true : s.ambulance.cutawayActive);
      const doorsOpen = boardingDoorOverride ?? s.ambulance.rearDoorsOpen;
      ambulance.setDoorsOpen(skipRollIn ? true : doorsOpen);
      if (boardingDoorOverride === false) {
        closingDoorOverrideElapsed += rawDt;
        if (closingDoorOverrideElapsed >= 0.9 && !s.ambulance.rearDoorsOpen) {
          boardingDoorOverride = null;
        }
      }
      ambulance.setStretcherLocked(s.ambulance.stretcherLocked);

      let wheelSpin = 0;
      if (!skipRollIn) {
        if (s.currentStage === 'AMBULANCE_APPROACHING') {
          const t = THREE.MathUtils.clamp(s.stageElapsedSeconds / 4, 0, 1);
          const ease = 1 - Math.pow(1 - t, 3);
          const targetZ = THREE.MathUtils.lerp(-9, 0, ease);
          const dz = targetZ - ambulance.root.position.z;
          ambulance.root.position.z = targetZ;
          wheelSpin = Math.abs(dz) > 0.001 ? 6.5 : 0;
        } else if (s.currentStage === 'AMBULANCE_EN_ROUTE') {
          const t = THREE.MathUtils.clamp(s.stageElapsedSeconds / 10, 0, 1);
          const targetZ = THREE.MathUtils.lerp(0, -14, t * t);
          ambulance.root.position.z = targetZ;
          wheelSpin = 9.0;
        } else {
          ambulance.root.position.z += (0 - ambulance.root.position.z) * Math.min(1, rawDt * 4);
        }
      }

      equipment.root.position.copy(ambulance.root.position);
      scanner.root.position.copy(ambulance.root.position);

      const vitalsInput = buildVitalsInput();
      ambulance.update(
        dt,
        elapsed,
        vitalsInput.isCritical,
        s.ambulance.emergencyLightsOn || s.currentStage === 'IDLE',
        wheelSpin,
      );

      if (!skipRollIn && s.currentStage === 'BODY_SCAN') {
        scanner.setExternalProgress(s.bodyScan.progressPercent);
        if (localScanProgress !== s.bodyScan.progressPercent) {
          localScanProgress = s.bodyScan.progressPercent;
          localScanStatusText = `${scanner.getCurrentRegionLabel()} (${s.bodyScan.progressPercent}%)`;
        }
      }

      const stretcherOffsetZ = ambulance.getStretcherOffsetZ();
      const stretcherOffsetY = ambulance.getStretcherOffsetY();
      patient.update(dt, elapsed, ambulance.root.position.z + stretcherOffsetZ, stretcherOffsetY);
      scanner.update(dt, elapsed);
      equipment.update(dt, elapsed, vitalsInput);
      env.updateCamera(rawDt);

      // Gentle 2 Hz telemetry UI sync (only when inspecting a device) so 3D FPS stays silky smooth
      uiEmitAccum += rawDt;
      if (uiEmitAccum >= 0.5) {
        uiEmitAccum = 0;
        if (selectedDeviceId || s.currentStage === 'BODY_SCAN') {
          emitSmartState();
        }
      }

      env.renderer.render(env.scene, env.camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animFrameId);
      focusCameraFnRef.current = null;
      onBridgeReadyRef.current?.(null);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('click', handleClick);
      env.dispose();
    };
  }, [initialPreset, skipRollIn]);

  const handleResetCamera = () => {
    setCameraPreset('EXTERIOR');
    focusCameraFnRef.current?.('overview', 0.9);
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        minHeight: '380px',
        backgroundColor: '#09192e',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '1px solid rgba(56, 189, 248, 0.3)',
        boxShadow: '0 8px 30px rgba(7, 19, 36, 0.2)',
      }}
    >
      <div
        ref={containerRef}
        aria-label="3D Smart Ambulance Digital Twin Scene"
        style={{
          width: '100%',
          height: '100%',
          cursor: hoveredObject ? 'pointer' : 'grab',
        }}
      />

      <div
        style={{
          position: 'absolute',
          bottom: 14,
          left: 16,
          zIndex: 10,
          pointerEvents: 'none',
          padding: '5px 11px',
          borderRadius: '9999px',
          backgroundColor: 'rgba(9, 25, 46, 0.78)',
          border: '1px solid rgba(56, 189, 248, 0.28)',
          color: '#cbd5e1',
          fontSize: '11px',
          backdropFilter: 'blur(8px)',
        }}
      >
        Drag: Orbit &bull; Scroll: Zoom &bull; Right-Drag: Pan
      </div>

      {showInspector && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 14,
              right: 16,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 6,
              zIndex: 10,
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(10px)',
              padding: '5px 8px',
              borderRadius: '9999px',
              border: '1px solid rgba(226, 232, 240, 0.85)',
              boxShadow: '0 2px 10px rgba(7, 19, 36, 0.15)',
            }}
          >
            {(['EXTERIOR', 'REAR_ENTRY', 'INTERIOR', 'PATIENT', 'TOP_VIEW'] as CameraPreset[]).map(
              (preset) => {
                const isActive = state.cameraPreset === preset;
                return (
                  <button
                    key={preset}
                    onClick={() => setCameraPreset(preset)}
                    style={{
                      padding: '4px 11px',
                      borderRadius: '9999px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: isActive ? '#FFFFFF' : '#1e293b',
                      backgroundColor: isActive ? '#0284c7' : 'transparent',
                      transition: 'all 0.15s ease',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {preset.replace('_', ' ')}
                  </button>
                );
              },
            )}
            <button
              onClick={handleResetCamera}
              title="Reset Camera"
              style={{
                padding: '4px 8px',
                borderRadius: '9999px',
                fontSize: '11px',
                color: '#475569',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={13} />
            </button>
          </div>

          <div
            style={{
              position: 'absolute',
              bottom: 14,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              zIndex: 10,
              backgroundColor: 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(12px)',
              padding: '7px 14px',
              borderRadius: '9999px',
              border: '1px solid rgba(226, 232, 240, 0.9)',
              boxShadow: '0 4px 16px rgba(7, 19, 36, 0.16)',
            }}
          >
            <button
              onClick={toggleCutaway}
              className={`btn btn-sm ${state.ambulance.cutawayActive ? 'btn-primary' : 'btn-outline'}`}
              style={{ fontSize: '11.5px', padding: '4px 12px' }}
            >
              <Layers size={13} />
              {state.ambulance.cutawayActive ? 'Cutaway: ON' : 'Cutaway: OFF'}
            </button>

            <button
              onClick={toggleRearDoors}
              className={`btn btn-sm ${state.ambulance.rearDoorsOpen ? 'btn-secondary' : 'btn-outline'}`}
              style={{ fontSize: '11.5px', padding: '4px 12px' }}
            >
              <Maximize2 size={13} />
              {state.ambulance.rearDoorsOpen ? 'Doors: OPEN' : 'Doors: CLOSED'}
            </button>

            <button
              onClick={toggleStretcher}
              className={`btn btn-sm ${state.ambulance.stretcherExtended ? 'btn-secondary' : 'btn-outline'}`}
              style={{ fontSize: '11.5px', padding: '4px 12px' }}
            >
              <Sliders size={13} />
              {state.ambulance.stretcherExtended ? 'Stretcher: OUT' : 'Stretcher: IN'}
            </button>

            <button
              onClick={toggleEmergencyLights}
              className={`btn btn-sm ${state.ambulance.emergencyLightsOn ? 'btn-pink' : 'btn-outline'}`}
              style={{ fontSize: '11.5px', padding: '4px 12px' }}
            >
              <Sparkles size={13} />
              {state.ambulance.emergencyLightsOn ? 'Strobes: ON' : 'Strobes: AUTO'}
            </button>
          </div>
        </>
      )}

      {hoveredObject && !state.selected3dObject && (
        <div
          style={{
            position: 'absolute',
            bottom: 14,
            right: 16,
            backgroundColor: 'rgba(9, 25, 46, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            color: '#e2f1ff',
            fontSize: '11.5px',
            padding: '5px 12px',
            borderRadius: '9999px',
            backdropFilter: 'blur(8px)',
            pointerEvents: 'none',
            zIndex: 15,
          }}
        >
          Click to inspect: {hoveredObject.replace(/_/g, ' ')}
        </div>
      )}

      {showInspector && <EquipmentDetailModal />}
    </div>
  );
};
