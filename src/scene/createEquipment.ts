import * as THREE from 'three';

export type EquipmentDeviceId =
  // A. 7 Life-Saving / Problem-Solving Equipments (Prevent Death)
  | 'defib'
  | 'mechanical_cpr'
  | 'ventilator'
  | 'suction_system'
  | 'infusion_pump'
  | 'oxygen'
  | 'warming_system'
  // B. 7 Observing Equipments (Monitoring & Assessment)
  | 'ai_monitor'
  | 'ecg_12lead'
  | 'pulse_oximeter'
  | 'bp_monitor'
  | 'capnography'
  | 'ultrasound_scanner'
  | 'blood_analyzer';

export interface SmartVitalsInput {
  hr: number;
  spo2: number;
  temp: number;
  sys: number;
  dia: number;
  respRate: number;
  isCritical: boolean;
}

export interface EquipmentCatalogEntry {
  id: EquipmentDeviceId;
  category: 'LIFE_SAVING' | 'OBSERVING';
  mountTier: 'BELOW' | 'ABOVE';
  mountSlot: string;
  inspectorId: string;
  name: string;
  shortTag: string;
  functionDesc: string;
  focusPos: THREE.Vector3;
  focusTarget: THREE.Vector3;
}

export interface EquipmentReading {
  label: string;
  value: string;
}

export interface SmartEquipmentDevice {
  group: THREE.Group;
  active: boolean;
  animScale: number;
  padMat: THREE.MeshBasicMaterial;
  update: (dt: number, elapsed: number, vitals: SmartVitalsInput) => void;
  getReadings: (vitals: SmartVitalsInput) => EquipmentReading[];
}

export interface SmartEquipmentManager {
  root: THREE.Group;
  devices: Record<EquipmentDeviceId, SmartEquipmentDevice>;
  activateDevice: (id: EquipmentDeviceId) => boolean;
  deactivateDevice: (id: EquipmentDeviceId) => boolean;
  toggleDevice: (id: EquipmentDeviceId) => boolean;
  getActiveIds: () => EquipmentDeviceId[];
  update: (dt: number, elapsed: number, vitals: SmartVitalsInput) => void;
}

function makeCable(points: [number, number, number][], color: string, radius = 0.007) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 14, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.4,
    metalness: 0.15,
  });
  return new THREE.Mesh(geo, mat);
}

function makeBasePad(color = '#00e5ff') {
  const ringGeo = new THREE.RingGeometry(0.12, 0.155, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.006;
  ring.visible = false;
  ring.userData.activationIndicator = true;
  return { ring, ringMat };
}

function makeWallMountBracket(steelMat: THREE.Material) {
  const bracket = new THREE.Group();
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.17), steelMat);
  arm.position.set(0, 0.1, -0.13);
  bracket.add(arm);
  return bracket;
}

/**
 * 1:1 metric scale equipment catalog (14 devices: 7 Life-Saving + 7 Observing)
 * organized in 7 clean BELOW + ABOVE stations for effortless hardware mounting.
 */
export const SMART_EQUIPMENT_CATALOG: Record<EquipmentDeviceId, EquipmentCatalogEntry> = {
  // === A. 7 LIFE-SAVING / INTERVENTION EQUIPMENTS (SOLVE PROBLEMS & PREVENT DEATH) ===
  defib: {
    id: 'defib',
    category: 'LIFE_SAVING',
    mountTier: 'BELOW',
    mountSlot: 'Station L2 Lower Counter',
    inspectorId: 'DEFIBRILLATOR',
    name: '1. Defibrillator',
    shortTag: 'BIPHASIC 200J',
    functionDesc: 'Delivers defibrillation when clinically indicated (synchronized shock / emergency pacing).',
    focusPos: new THREE.Vector3(0.55, 1.82, 0.15),
    focusTarget: new THREE.Vector3(-0.86, 1.38, -0.44),
  },
  mechanical_cpr: {
    id: 'mechanical_cpr',
    category: 'LIFE_SAVING',
    mountTier: 'ABOVE',
    mountSlot: 'Cot Chest Bridge (Above Patient)',
    inspectorId: 'MECHANICAL_CPR',
    name: '2. Mechanical CPR Device',
    shortTag: 'AUTO CPR 102/m',
    functionDesc: 'Provides continuous automated chest compressions at guideline depth and rate.',
    focusPos: new THREE.Vector3(0.95, 1.95, 0.65),
    focusTarget: new THREE.Vector3(-0.3, 1.52, -0.16),
  },
  ventilator: {
    id: 'ventilator',
    category: 'LIFE_SAVING',
    mountTier: 'BELOW',
    mountSlot: 'Station L3 Lower Counter',
    inspectorId: 'VENTILATOR',
    name: '3. Smart Transport Ventilator',
    shortTag: 'ICU SIMV/AC',
    functionDesc: 'Supports controlled mechanical breathing with regulated tidal volume and PEEP.',
    focusPos: new THREE.Vector3(0.55, 1.82, 0.65),
    focusTarget: new THREE.Vector3(-0.86, 1.38, 0.04),
  },
  suction_system: {
    id: 'suction_system',
    category: 'LIFE_SAVING',
    mountTier: 'BELOW',
    mountSlot: 'Station L1 Lower Counter',
    inspectorId: 'SUCTION_SYSTEM',
    name: '4. Powered Suction System',
    shortTag: 'VACUUM -300mmHg',
    functionDesc: 'Removes blood, fluids, and secretions rapidly from airways to prevent asphyxiation.',
    focusPos: new THREE.Vector3(0.55, 1.82, -0.35),
    focusTarget: new THREE.Vector3(-0.86, 1.38, -0.92),
  },
  infusion_pump: {
    id: 'infusion_pump',
    category: 'LIFE_SAVING',
    mountTier: 'BELOW',
    mountSlot: 'Station L5 Lower Counter',
    inspectorId: 'SYRINGE_PUMP',
    name: '5. Smart Medication Infusion Pump',
    shortTag: 'DUAL-CH INFUSION',
    functionDesc: 'Controls precision vasoactive, TXA, and resuscitation medication infusion.',
    focusPos: new THREE.Vector3(0.55, 1.82, 1.55),
    focusTarget: new THREE.Vector3(-0.86, 1.36, 1.0),
  },
  oxygen: {
    id: 'oxygen',
    category: 'LIFE_SAVING',
    mountTier: 'BELOW',
    mountSlot: 'Bulkhead Floor Bay (Below Shelf)',
    inspectorId: 'OXYGEN',
    name: '6. Oxygen Delivery System',
    shortTag: 'O2 2200 PSI',
    functionDesc: 'Supplies high-flow supplemental oxygen via regulated dual D-cylinder manifold.',
    focusPos: new THREE.Vector3(-0.1, 1.6, 0.2),
    focusTarget: new THREE.Vector3(0.82, 1.05, -0.92),
  },
  warming_system: {
    id: 'warming_system',
    category: 'LIFE_SAVING',
    mountTier: 'BELOW',
    mountSlot: 'Under-Cot Heating Bay (Below Patient)',
    inspectorId: 'WARMING_SYSTEM',
    name: '7. Active Patient Warming System',
    shortTag: 'THERMAL 38.0°C',
    functionDesc: 'Provides controlled warming under and over the patient to prevent shock hypothermia.',
    focusPos: new THREE.Vector3(1.1, 1.25, 1.25),
    focusTarget: new THREE.Vector3(-0.3, 0.92, 0.22),
  },

  // === B. 7 OBSERVING EQUIPMENTS (MONITORING & ASSESSMENT) ===
  ai_monitor: {
    id: 'ai_monitor',
    category: 'OBSERVING',
    mountTier: 'ABOVE',
    mountSlot: 'Station L3 DIN Rail (Above Vent)',
    inspectorId: 'AI_MONITOR',
    name: '1. AI Patient Monitoring System',
    shortTag: 'AI TREND HUB',
    functionDesc: 'Monitors multi-parameter heart rate, ECG trends, and predictive deterioration alerts.',
    focusPos: new THREE.Vector3(0.55, 2.05, 0.65),
    focusTarget: new THREE.Vector3(-0.88, 1.78, 0.04),
  },
  ecg_12lead: {
    id: 'ecg_12lead',
    category: 'OBSERVING',
    mountTier: 'ABOVE',
    mountSlot: 'Station L2 DIN Rail (Above Defib)',
    inspectorId: 'MONITOR',
    name: '2. 12-Lead ECG System',
    shortTag: '12-LEAD ECG',
    functionDesc: 'Records diagnostic 12-lead electrical activity of the heart for STEMI screening.',
    focusPos: new THREE.Vector3(0.55, 2.05, 0.15),
    focusTarget: new THREE.Vector3(-0.88, 1.78, -0.44),
  },
  pulse_oximeter: {
    id: 'pulse_oximeter',
    category: 'OBSERVING',
    mountTier: 'ABOVE',
    mountSlot: 'Station L4 DIN Rail (Above BP)',
    inspectorId: 'PULSE_OXIMETER',
    name: '3. Pulse Oximeter',
    shortTag: 'SpO2 + PLETH',
    functionDesc: 'Measures continuous arterial oxygen saturation (SpO2) and peripheral pulse waveform.',
    focusPos: new THREE.Vector3(0.55, 2.05, 1.1),
    focusTarget: new THREE.Vector3(-0.88, 1.78, 0.52),
  },
  bp_monitor: {
    id: 'bp_monitor',
    category: 'OBSERVING',
    mountTier: 'BELOW',
    mountSlot: 'Station L4 Lower Counter',
    inspectorId: 'BP_CUFF',
    name: '4. Automated Blood Pressure Monitor',
    shortTag: 'NIBP / MAP',
    functionDesc: 'Measures automated systolic, diastolic, and mean arterial blood pressure.',
    focusPos: new THREE.Vector3(0.55, 1.82, 1.1),
    focusTarget: new THREE.Vector3(-0.86, 1.38, 0.52),
  },
  capnography: {
    id: 'capnography',
    category: 'OBSERVING',
    mountTier: 'ABOVE',
    mountSlot: 'Station L1 DIN Rail (Above Suction)',
    inspectorId: 'CAPNOGRAPHY',
    name: '5. Capnography Monitor',
    shortTag: 'EtCO2 WAVE',
    functionDesc: 'Monitors exhaled CO2 waveform and alveolar ventilation status.',
    focusPos: new THREE.Vector3(0.55, 2.05, -0.35),
    focusTarget: new THREE.Vector3(-0.88, 1.78, -0.92),
  },
  ultrasound_scanner: {
    id: 'ultrasound_scanner',
    category: 'OBSERVING',
    mountTier: 'ABOVE',
    mountSlot: 'Bulkhead Shelf (Above O2)',
    inspectorId: 'ULTRASOUND_SCANNER',
    name: '6. Portable Ultrasound Scanner',
    shortTag: 'POCUS / eFAST',
    functionDesc: 'Assists in rapid cardiac, chest, and abdominal internal fluid & organ assessment.',
    focusPos: new THREE.Vector3(-0.1, 2.02, 0.35),
    focusTarget: new THREE.Vector3(0.82, 1.75, -0.92),
  },
  blood_analyzer: {
    id: 'blood_analyzer',
    category: 'OBSERVING',
    mountTier: 'ABOVE',
    mountSlot: 'Station L5 DIN Rail (Above Pump)',
    inspectorId: 'BLOOD_ANALYZER',
    name: '7. Point-of-Care Blood Analyzer',
    shortTag: 'POC BLOOD LAB',
    functionDesc: 'Analyses selected point-of-care blood gases, lactate, electrolytes, and hemoglobin.',
    focusPos: new THREE.Vector3(0.55, 2.05, 1.55),
    focusTarget: new THREE.Vector3(-0.88, 1.78, 1.0),
  },
};

export function createEquipmentManager(): SmartEquipmentManager {
  const root = new THREE.Group();
  root.name = 'MedicalEquipmentBay';

  const devices = {} as Record<EquipmentDeviceId, SmartEquipmentDevice>;

  const setActivationIndicators = (group: THREE.Group, visible: boolean) => {
    group.traverse((object) => {
      if (object.userData.activationIndicator) object.visible = visible;
    });
  };

  const darkChassisMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.45 });
  const whiteBodyMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.1 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.2, metalness: 0.88 });
  const blueTrimMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 });
  const pinkAccentMat = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.35 });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: '#0ea5e9',
    emissive: '#0284c7',
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  // =========================================================================
  // STATION L1 (Z=-0.92): suction_system [BELOW] + capnography [ABOVE]
  // =========================================================================

  // A4. POWERED SUCTION SYSTEM — BELOW (X=-0.86, Y=1.25, Z=-0.92)
  {
    const group = new THREE.Group();
    group.position.set(-0.86, 1.25, -0.92);
    group.rotation.y = Math.PI * 0.44;
    group.userData = { id: 'SUCTION_SYSTEM', deviceKey: 'suction_system' };

    const baseUnit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.18), whiteBodyMat);
    baseUnit.position.y = 0.075;
    baseUnit.castShadow = true;
    group.add(baseUnit);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.025, 0.19), blueTrimMat);
    topCap.position.y = 0.155;
    group.add(topCap);

    // Translucent vacuum collection canister + fluid level
    const canister = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.045, 0.16, 14),
      new THREE.MeshStandardMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.5, roughness: 0.15 }),
    );
    canister.position.set(0.06, 0.24, 0.02);
    group.add(canister);

    const fluid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.038, 0.055, 12),
      new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.65 }),
    );
    fluid.position.set(0.06, 0.19, 0.02);
    group.add(fluid);

    // Vacuum gauge dial
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 14), darkChassisMat);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(-0.05, 0.1, 0.095);
    group.add(gauge);

    const suctionTube = makeCable([[0.06, 0.32, 0.02], [0.24, 0.28, 0.22], [0.44, 0.15, 0.36]], '#bae6fd', 0.007);
    group.add(suctionTube);

    const pad = makeBasePad('#ec4899');
    group.add(pad.ring);

    devices.suction_system = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (_dt, elapsed) => {
        fluid.scale.y = 0.8 + Math.sin(elapsed * 2.5) * 0.12;
      },
      getReadings: () => [
        { label: 'Mount Slot', value: 'L1 BELOW' },
        { label: 'Vacuum Level', value: '-300 mmHg' },
        { label: 'Canister', value: '1200 mL Clean' },
        { label: 'Airway Status', value: 'Cleared' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // B5. CAPNOGRAPHY MONITOR — ABOVE (X=-0.88, Y=1.66, Z=-0.92)
  {
    const group = new THREE.Group();
    group.position.set(-0.88, 1.66, -0.92);
    group.rotation.y = Math.PI * 0.44;
    group.userData = { id: 'CAPNOGRAPHY', deviceKey: 'capnography' };

    group.add(makeWallMountBracket(steelMat));

    const capCanvas = document.createElement('canvas');
    capCanvas.width = 256;
    capCanvas.height = 150;
    const capCtx = capCanvas.getContext('2d');
    const capTex = new THREE.CanvasTexture(capCanvas);
    capTex.colorSpace = THREE.SRGBColorSpace;

    const unit = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.19, 0.11), whiteBodyMat);
    unit.position.set(0, 0.1, 0);
    unit.castShadow = true;
    group.add(unit);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.13),
      new THREE.MeshBasicMaterial({ map: capTex }),
    );
    screen.position.set(0, 0.105, 0.057);
    group.add(screen);

    const pad = makeBasePad('#38bdf8');
    pad.ring.position.y = -0.02;
    group.add(pad.ring);

    let capTimer = 0;
    devices.capnography = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, elapsed, vitals) => {
        if (!capCtx) return;
        capTimer += dt;
        if (capTimer < 0.1) return;
        capTimer = 0;

        const etco2 = vitals.isCritical ? 29 : 38;
        capCtx.fillStyle = '#041220';
        capCtx.fillRect(0, 0, 256, 150);
        capCtx.fillStyle = '#38bdf8';
        capCtx.font = 'bold 16px monospace';
        capCtx.fillText(`EtCO2: ${etco2} mmHg`, 12, 26);
        capCtx.fillStyle = '#e2e8f0';
        capCtx.font = '12px monospace';
        capCtx.fillText(`RR: ${Math.round(vitals.respRate)}/min`, 12, 48);

        capCtx.strokeStyle = '#fde047';
        capCtx.lineWidth = 2.4;
        capCtx.beginPath();
        for (let x = 10; x < 246; x += 4) {
          const phase = ((x + elapsed * 70) % 72) / 72;
          const plateau = phase > 0.2 && phase < 0.72 ? 42 : 0;
          const y = 126 - plateau;
          if (x === 10) capCtx.moveTo(x, y);
          else capCtx.lineTo(x, y);
        }
        capCtx.stroke();
        capTex.needsUpdate = true;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'L1 ABOVE' },
        { label: 'EtCO2 Level', value: v.isCritical ? '29 mmHg' : '38 mmHg' },
        { label: 'Resp. Rate', value: `${Math.round(v.respRate)} /min` },
        { label: 'Waveform', value: 'Square Alveolar' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // =========================================================================
  // STATION L2 (Z=-0.44): defib [BELOW] + ecg_12lead [ABOVE]
  // =========================================================================

  // A1. DEFIBRILLATOR — BELOW (X=-0.86, Y=1.25, Z=-0.44)
  {
    const group = new THREE.Group();
    group.position.set(-0.86, 1.25, -0.44);
    group.rotation.y = Math.PI * 0.46;
    group.userData = { id: 'DEFIBRILLATOR', deviceKey: 'defib' };

    const defibCanvas = document.createElement('canvas');
    defibCanvas.width = 256;
    defibCanvas.height = 140;
    const defibCtx = defibCanvas.getContext('2d');
    const defibTex = new THREE.CanvasTexture(defibCanvas);
    defibTex.colorSpace = THREE.SRGBColorSpace;

    const unitBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.18), whiteBodyMat);
    unitBody.position.y = 0.1;
    unitBody.castShadow = true;
    group.add(unitBody);

    const topHandle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.042), blueTrimMat);
    topHandle.position.set(0, 0.215, 0);
    group.add(topHandle);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.115),
      new THREE.MeshBasicMaterial({ map: defibTex }),
    );
    screen.position.set(0, 0.115, 0.092);
    group.add(screen);

    const paddleMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35 });
    const electrodeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.9, roughness: 0.15 });
    const makePaddle = () => {
      const p = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.016, 0.09), electrodeMat);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.044, 0.065), paddleMat);
      grip.position.y = 0.03;
      p.add(plate, grip);
      return p;
    };

    const paddle1 = makePaddle();
    const paddle2 = makePaddle();
    paddle1.position.set(0.08, 0.04, 0.14);
    paddle2.position.set(-0.08, 0.04, 0.14);
    group.add(paddle1, paddle2);

    const pad = makeBasePad('#f59e0b');
    group.add(pad.ring);

    let defibTimer = 0;
    devices.defib = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, elapsed, vitals) => {
        if (!defibCtx) return;
        const hover = Math.sin(elapsed * 3) * 0.01;
        paddle1.position.y = 0.04 + hover;
        paddle2.position.y = 0.04 - hover;

        defibTimer += dt;
        if (defibTimer < 0.12) return;
        defibTimer = 0;

        defibCtx.fillStyle = '#0b192c';
        defibCtx.fillRect(0, 0, 256, 140);
        defibCtx.fillStyle = '#f59e0b';
        defibCtx.font = 'bold 17px monospace';
        defibCtx.fillText('DEFIB // BIPHASIC', 12, 28);
        defibCtx.fillStyle = '#22d3ee';
        defibCtx.font = 'bold 24px monospace';
        defibCtx.fillText('ENERGY: 200 J', 12, 70);
        defibCtx.fillStyle = vitals.isCritical ? '#ef4444' : '#10b981';
        defibCtx.font = 'bold 16px monospace';
        defibCtx.fillText(vitals.isCritical ? 'SHOCK INDICATED' : 'SYNC READY', 12, 112);
        defibTex.needsUpdate = true;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'L2 BELOW' },
        { label: 'Energy Set', value: '200 Joules' },
        { label: 'Capacitor', value: '100% Charged' },
        { label: 'Mode', value: v.isCritical ? 'Shock Ready' : 'AED Standby' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // B2. 12-LEAD ECG SYSTEM — ABOVE (X=-0.88, Y=1.66, Z=-0.44)
  {
    const group = new THREE.Group();
    group.position.set(-0.88, 1.66, -0.44);
    group.rotation.y = Math.PI * 0.46;
    group.userData = { id: 'MONITOR', deviceKey: 'ecg_12lead' };

    group.add(makeWallMountBracket(steelMat));

    const ecgCanvas = document.createElement('canvas');
    ecgCanvas.width = 256;
    ecgCanvas.height = 160;
    const ecgCtx = ecgCanvas.getContext('2d');
    const ecgTex = new THREE.CanvasTexture(ecgCanvas);
    ecgTex.colorSpace = THREE.SRGBColorSpace;

    const unit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.21, 0.11), whiteBodyMat);
    unit.position.set(0, 0.11, 0);
    unit.castShadow = true;
    group.add(unit);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.155),
      new THREE.MeshBasicMaterial({ map: ecgTex }),
    );
    screen.position.set(0, 0.115, 0.057);
    group.add(screen);

    const cable = makeCable([[0.12, 0.04, 0.04], [0.28, -0.18, 0.22], [0.46, -0.26, 0.34]], '#22c55e', 0.0055);
    group.add(cable);

    const pad = makeBasePad('#22c55e');
    pad.ring.position.y = -0.02;
    group.add(pad.ring);

    let ecgTimer = 0;
    devices.ecg_12lead = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, elapsed, vitals) => {
        if (!ecgCtx) return;
        ecgTimer += dt;
        if (ecgTimer < 0.095) return;
        ecgTimer = 0;

        ecgCtx.fillStyle = '#041220';
        ecgCtx.fillRect(0, 0, 256, 160);
        ecgCtx.fillStyle = '#22c55e';
        ecgCtx.font = 'bold 15px monospace';
        ecgCtx.fillText(`12-LEAD // ${Math.round(vitals.hr)} BPM`, 12, 24);

        for (let ch = 0; ch < 3; ch++) {
          const baseY = 56 + ch * 38;
          ecgCtx.strokeStyle = ch === 0 ? '#22c55e' : '#38bdf8';
          ecgCtx.lineWidth = 1.9;
          ecgCtx.beginPath();
          for (let x = 8; x < 248; x += 3) {
            const phase = ((x + elapsed * 130 + ch * 18) % 64) / 64;
            let yOff = 0;
            if (phase >= 0.32 && phase < 0.36) yOff = -20;
            else if (phase >= 0.36 && phase < 0.41) yOff = 8;
            const y = baseY + yOff;
            if (x === 8) ecgCtx.moveTo(x, y);
            else ecgCtx.lineTo(x, y);
          }
          ecgCtx.stroke();
        }
        ecgTex.needsUpdate = true;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'L2 ABOVE' },
        { label: 'Channels', value: '12 Simultaneous' },
        { label: 'ST Segment', value: v.isCritical ? '-1.4 mV' : '+0.1 mV' },
        { label: 'Rhythm', value: v.hr > 110 ? 'Sinus Tachy' : 'Normal Sinus' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // =========================================================================
  // STATION L3 (Z=+0.04): ventilator [BELOW] + ai_monitor [ABOVE]
  // =========================================================================

  // A3. SMART TRANSPORT VENTILATOR — BELOW (X=-0.86, Y=1.25, Z=+0.04)
  {
    const group = new THREE.Group();
    group.position.set(-0.86, 1.25, 0.04);
    group.rotation.y = Math.PI * 0.48;
    group.userData = { id: 'VENTILATOR', deviceKey: 'ventilator' };

    const ventCanvas = document.createElement('canvas');
    ventCanvas.width = 256;
    ventCanvas.height = 160;
    const ventCtx = ventCanvas.getContext('2d');
    const ventTex = new THREE.CanvasTexture(ventCanvas);
    ventTex.colorSpace = THREE.SRGBColorSpace;

    const headUnit = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.21, 0.19), whiteBodyMat);
    headUnit.position.set(0, 0.105, 0);
    headUnit.castShadow = true;
    group.add(headUnit);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.21, 0.13),
      new THREE.MeshBasicMaterial({ map: ventTex }),
    );
    screen.position.set(0, 0.11, 0.097);
    group.add(screen);

    const bellowsJar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.13, 14),
      new THREE.MeshStandardMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.45 }),
    );
    bellowsJar.position.set(-0.075, 0.275, 0);
    group.add(bellowsJar);

    const bellowsCore = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.085, 14), blueTrimMat);
    bellowsCore.position.set(-0.075, 0.26, 0);
    group.add(bellowsCore);

    const circuitTube = makeCable([[0.11, 0.11, 0.08], [0.28, 0.16, 0.2], [0.46, 0.12, 0.25]], '#0284c7', 0.011);
    group.add(circuitTube);

    const pad = makeBasePad('#38bdf8');
    group.add(pad.ring);

    let ventTimer = 0;
    devices.ventilator = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, elapsed, vitals) => {
        if (!ventCtx) return;
        const breathPhase = (Math.sin(elapsed * 2.2) + 1) * 0.5;
        bellowsCore.scale.y = 0.55 + breathPhase * 0.65;
        bellowsCore.position.y = 0.245 + breathPhase * 0.025;

        ventTimer += dt;
        if (ventTimer < 0.095) return;
        ventTimer = 0;

        ventCtx.fillStyle = '#071728';
        ventCtx.fillRect(0, 0, 256, 160);
        ventCtx.fillStyle = '#38bdf8';
        ventCtx.font = 'bold 16px monospace';
        ventCtx.fillText('SMART VENT // SIMV', 12, 24);
        ventCtx.fillStyle = '#e2e8f0';
        ventCtx.font = '14px monospace';
        ventCtx.fillText('VT: 480 mL   PEEP: 5', 12, 48);
        ventCtx.fillText(`RR: ${Math.round(vitals.respRate)}/m   FiO2: 65%`, 12, 68);

        ventCtx.strokeStyle = '#00e5ff';
        ventCtx.lineWidth = 2.4;
        ventCtx.beginPath();
        for (let x = 10; x < 246; x += 4) {
          const p = ((x + elapsed * 75) % 80) / 80;
          const val = p < 0.35 ? Math.sin((p / 0.35) * Math.PI) * 34 : 0;
          const y = 134 - val;
          if (x === 10) ventCtx.moveTo(x, y);
          else ventCtx.lineTo(x, y);
        }
        ventCtx.stroke();
        ventTex.needsUpdate = true;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'L3 BELOW' },
        { label: 'Tidal Volume', value: '480 mL' },
        { label: 'Resp. Rate', value: `${Math.round(v.respRate)} /min` },
        { label: 'Minute Vent', value: `${((480 * v.respRate) / 1000).toFixed(1)} L/m` },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // B1. AI PATIENT MONITORING SYSTEM — ABOVE (X=-0.88, Y=1.66, Z=+0.04)
  {
    const group = new THREE.Group();
    group.position.set(-0.88, 1.66, 0.04);
    group.rotation.y = Math.PI * 0.48;
    group.userData = { id: 'AI_MONITOR', deviceKey: 'ai_monitor' };

    group.add(makeWallMountBracket(steelMat));

    const aiCanvas = document.createElement('canvas');
    aiCanvas.width = 256;
    aiCanvas.height = 160;
    const aiCtx = aiCanvas.getContext('2d');
    const aiTex = new THREE.CanvasTexture(aiCanvas);
    aiTex.colorSpace = THREE.SRGBColorSpace;

    const unit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.11), darkChassisMat);
    unit.position.set(0, 0.115, 0);
    unit.castShadow = true;
    group.add(unit);

    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.304, 0.02, 0.114), cyanMat);
    accent.position.set(0, 0.22, 0);
    group.add(accent);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.165),
      new THREE.MeshBasicMaterial({ map: aiTex }),
    );
    screen.position.set(0, 0.115, 0.057);
    group.add(screen);

    const pad = makeBasePad('#00e5ff');
    pad.ring.position.y = -0.02;
    group.add(pad.ring);

    let aiTimer = 0;
    devices.ai_monitor = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, elapsed, vitals) => {
        if (!aiCtx) return;
        aiTimer += dt;
        if (aiTimer < 0.1) return;
        aiTimer = 0;

        aiCtx.fillStyle = '#041326';
        aiCtx.fillRect(0, 0, 256, 160);
        aiCtx.fillStyle = '#00e5ff';
        aiCtx.font = 'bold 14px monospace';
        aiCtx.fillText('AI PATIENT MONITOR', 10, 22);
        aiCtx.fillStyle = '#22c55e';
        aiCtx.font = 'bold 15px monospace';
        aiCtx.fillText(`HR ${Math.round(vitals.hr)}  BP ${Math.round(vitals.sys)}/${Math.round(vitals.dia)}`, 10, 48);
        aiCtx.fillStyle = vitals.isCritical ? '#f87171' : '#f472b6';
        aiCtx.font = 'bold 12px monospace';
        aiCtx.fillText(vitals.isCritical ? 'AI ALERT: HIGH RISK' : 'TREND: STABILIZING', 10, 72);

        aiCtx.strokeStyle = '#38bdf8';
        aiCtx.lineWidth = 2;
        aiCtx.beginPath();
        for (let x = 10; x < 244; x += 6) {
          const y = 122 + Math.sin(x * 0.08 + elapsed * 3) * 18;
          if (x === 10) aiCtx.moveTo(x, y);
          else aiCtx.lineTo(x, y);
        }
        aiCtx.stroke();
        aiTex.needsUpdate = true;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'L3 ABOVE' },
        { label: 'AI Risk Score', value: v.isCritical ? 'HIGH (Sim)' : 'LOW (Sim)' },
        { label: 'Trends Sync', value: 'ECG + SpO2 + BP' },
        { label: 'Report Link', value: 'Active SQLite' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // =========================================================================
  // STATION L4 (Z=+0.52): bp_monitor [BELOW] + pulse_oximeter [ABOVE]
  // =========================================================================

  // B4. AUTOMATED BLOOD PRESSURE MONITOR — BELOW (X=-0.86, Y=1.25, Z=+0.52)
  {
    const group = new THREE.Group();
    group.position.set(-0.86, 1.25, 0.52);
    group.rotation.y = Math.PI * 0.46;
    group.userData = { id: 'BP_CUFF', deviceKey: 'bp_monitor' };

    const bpCanvas = document.createElement('canvas');
    bpCanvas.width = 256;
    bpCanvas.height = 140;
    const bpCtx = bpCanvas.getContext('2d');
    const bpTex = new THREE.CanvasTexture(bpCanvas);
    bpTex.colorSpace = THREE.SRGBColorSpace;

    const unit = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.17), whiteBodyMat);
    unit.position.y = 0.09;
    unit.castShadow = true;
    group.add(unit);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.11),
      new THREE.MeshBasicMaterial({ map: bpTex }),
    );
    screen.position.set(0, 0.095, 0.087);
    group.add(screen);

    const cuffHose = makeCable([[0.1, 0.06, 0.04], [0.24, 0.05, 0.22], [0.42, 0.08, 0.22]], '#38bdf8', 0.0065);
    group.add(cuffHose);

    const pad = makeBasePad('#ec4899');
    group.add(pad.ring);

    let bpTimer = 0;
    devices.bp_monitor = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, _elapsed, vitals) => {
        if (!bpCtx) return;
        bpTimer += dt;
        if (bpTimer < 0.14) return;
        bpTimer = 0;

        const mapVal = Math.round((vitals.sys + 2 * vitals.dia) / 3);
        bpCtx.fillStyle = '#081529';
        bpCtx.fillRect(0, 0, 256, 140);
        bpCtx.fillStyle = '#f472b6';
        bpCtx.font = 'bold 16px monospace';
        bpCtx.fillText('AUTO NIBP // CUFF', 12, 26);
        bpCtx.fillStyle = '#ffffff';
        bpCtx.font = 'bold 28px monospace';
        bpCtx.fillText(`${Math.round(vitals.sys)}/${Math.round(vitals.dia)}`, 12, 74);
        bpCtx.fillStyle = '#38bdf8';
        bpCtx.font = '15px monospace';
        bpCtx.fillText(`MAP ${mapVal} mmHg`, 12, 114);
        bpTex.needsUpdate = true;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'L4 BELOW' },
        { label: 'Systolic/Dia', value: `${Math.round(v.sys)}/${Math.round(v.dia)} mmHg` },
        { label: 'MAP', value: `${Math.round((v.sys + 2 * v.dia) / 3)} mmHg` },
        { label: 'Interval', value: 'Auto 3 min' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // B3. PULSE OXIMETER — ABOVE (X=-0.88, Y=1.66, Z=+0.52)
  {
    const group = new THREE.Group();
    group.position.set(-0.88, 1.66, 0.52);
    group.rotation.y = Math.PI * 0.46;
    group.userData = { id: 'PULSE_OXIMETER', deviceKey: 'pulse_oximeter' };

    group.add(makeWallMountBracket(steelMat));

    const oxCanvas = document.createElement('canvas');
    oxCanvas.width = 256;
    oxCanvas.height = 140;
    const oxCtx = oxCanvas.getContext('2d');
    const oxTex = new THREE.CanvasTexture(oxCanvas);
    oxTex.colorSpace = THREE.SRGBColorSpace;

    const unit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.11), whiteBodyMat);
    unit.position.set(0, 0.095, 0);
    unit.castShadow = true;
    group.add(unit);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.12),
      new THREE.MeshBasicMaterial({ map: oxTex }),
    );
    screen.position.set(0, 0.095, 0.057);
    group.add(screen);

    const pad = makeBasePad('#0ea5e9');
    pad.ring.position.y = -0.02;
    group.add(pad.ring);

    let oxTimer = 0;
    devices.pulse_oximeter = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, elapsed, vitals) => {
        if (!oxCtx) return;
        oxTimer += dt;
        if (oxTimer < 0.095) return;
        oxTimer = 0;

        oxCtx.fillStyle = '#041220';
        oxCtx.fillRect(0, 0, 256, 140);
        oxCtx.fillStyle = '#38bdf8';
        oxCtx.font = 'bold 26px monospace';
        oxCtx.fillText(`SpO2 ${Math.round(vitals.spo2)}%`, 12, 34);
        oxCtx.fillStyle = '#f472b6';
        oxCtx.font = 'bold 14px monospace';
        oxCtx.fillText(`PR ${Math.round(vitals.hr)} BPM  PI 3.2%`, 12, 58);

        oxCtx.strokeStyle = '#38bdf8';
        oxCtx.lineWidth = 2.4;
        oxCtx.beginPath();
        for (let x = 10; x < 246; x += 4) {
          const p = ((x + elapsed * 100) % 58) / 58;
          const y = 114 - (p < 0.5 ? Math.sin((p / 0.5) * Math.PI) * 32 : 0);
          if (x === 10) oxCtx.moveTo(x, y);
          else oxCtx.lineTo(x, y);
        }
        oxCtx.stroke();
        oxTex.needsUpdate = true;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'L4 ABOVE' },
        { label: 'SpO2', value: `${Math.round(v.spo2)}%` },
        { label: 'Pulse Rate', value: `${Math.round(v.hr)} BPM` },
        { label: 'Perfusion Index', value: '3.2%' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // =========================================================================
  // STATION L5 (Z=+1.00): infusion_pump [BELOW] + blood_analyzer [ABOVE]
  // =========================================================================

  // A5. SMART MEDICATION INFUSION PUMP — BELOW (X=-0.86, Y=1.25, Z=+1.00)
  {
    const group = new THREE.Group();
    group.position.set(-0.86, 1.25, 1.0);
    group.rotation.y = Math.PI * 0.45;
    group.userData = { id: 'SYRINGE_PUMP', deviceKey: 'infusion_pump' };

    const pumpBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.15), whiteBodyMat);
    pumpBody.position.set(0, 0.07, 0);
    pumpBody.castShadow = true;
    group.add(pumpBody);

    const pumpCanvas = document.createElement('canvas');
    pumpCanvas.width = 256;
    pumpCanvas.height = 96;
    const pumpCtx = pumpCanvas.getContext('2d');
    const pumpTex = new THREE.CanvasTexture(pumpCanvas);
    pumpTex.colorSpace = THREE.SRGBColorSpace;

    const oledScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.06),
      new THREE.MeshBasicMaterial({ map: pumpTex }),
    );
    oledScreen.position.set(-0.04, 0.075, 0.077);
    group.add(oledScreen);

    const syringeBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.65 }),
    );
    syringeBarrel.rotation.z = Math.PI / 2;
    syringeBarrel.position.set(0.03, 0.155, 0.02);
    group.add(syringeBarrel);

    const plunger = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.044, 0.038), blueTrimMat);
    plunger.position.set(0.12, 0.155, 0.02);
    group.add(plunger);

    const microLine = makeCable(
      [[0.02, 0.15, 0.04], [0.16, 0.08, 0.18], [0.42, 0.08, 0.12]],
      '#38bdf8',
      0.005,
    );
    group.add(microLine);

    const pad = makeBasePad('#00e5ff');
    group.add(pad.ring);

    let pumpTimer = 0;
    devices.infusion_pump = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, elapsed) => {
        if (!pumpCtx) return;
        const cycle = (elapsed * 0.08) % 1;
        plunger.position.x = 0.125 - cycle * 0.075;

        pumpTimer += dt;
        if (pumpTimer < 0.14) return;
        pumpTimer = 0;

        pumpCtx.fillStyle = '#071728';
        pumpCtx.fillRect(0, 0, 256, 96);
        pumpCtx.fillStyle = '#00e5ff';
        pumpCtx.font = 'bold 18px monospace';
        pumpCtx.fillText('INFUSION: 12.5mL/h', 10, 36);
        pumpCtx.fillStyle = '#22c55e';
        pumpCtx.font = 'bold 15px monospace';
        pumpCtx.fillText('TXA / VASO ACTIVE', 10, 72);
        pumpTex.needsUpdate = true;
      },
      getReadings: () => [
        { label: 'Mount Slot', value: 'L5 BELOW' },
        { label: 'Infusion Rate', value: '12.5 mL/hr' },
        { label: 'Medication', value: 'TXA + Vasopressor' },
        { label: 'Occlusion', value: 'Clear (14 mmHg)' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // B7. POINT-OF-CARE BLOOD ANALYZER — ABOVE (X=-0.88, Y=1.66, Z=+1.00)
  {
    const group = new THREE.Group();
    group.position.set(-0.88, 1.66, 1.0);
    group.rotation.y = Math.PI * 0.45;
    group.userData = { id: 'BLOOD_ANALYZER', deviceKey: 'blood_analyzer' };

    group.add(makeWallMountBracket(steelMat));

    const labCanvas = document.createElement('canvas');
    labCanvas.width = 256;
    labCanvas.height = 150;
    const labCtx = labCanvas.getContext('2d');
    const labTex = new THREE.CanvasTexture(labCanvas);
    labTex.colorSpace = THREE.SRGBColorSpace;

    const unit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 0.12), whiteBodyMat);
    unit.position.set(0, 0.1, 0);
    unit.castShadow = true;
    group.add(unit);

    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.04), blueTrimMat);
    slot.position.set(0, 0.03, 0.055);
    group.add(slot);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.12),
      new THREE.MeshBasicMaterial({ map: labTex }),
    );
    screen.position.set(0, 0.12, 0.062);
    group.add(screen);

    const pad = makeBasePad('#a855f7');
    pad.ring.position.y = -0.02;
    group.add(pad.ring);

    let labTimer = 0;
    devices.blood_analyzer = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, _elapsed, vitals) => {
        if (!labCtx) return;
        labTimer += dt;
        if (labTimer < 0.15) return;
        labTimer = 0;

        labCtx.fillStyle = '#071426';
        labCtx.fillRect(0, 0, 256, 150);
        labCtx.fillStyle = '#38bdf8';
        labCtx.font = 'bold 14px monospace';
        labCtx.fillText('POC BLOOD ANALYZER', 10, 24);
        labCtx.fillStyle = vitals.isCritical ? '#f87171' : '#34d399';
        labCtx.font = '13px monospace';
        labCtx.fillText(`Lac: ${vitals.isCritical ? '4.1' : '1.2'} mmol/L`, 10, 56);
        labCtx.fillStyle = '#e2e8f0';
        labCtx.fillText(`Hgb: ${vitals.isCritical ? '9.8' : '13.4'} g/dL`, 10, 82);
        labCtx.fillText('pH: 7.36  K+: 4.2', 10, 108);
        labCtx.fillStyle = '#f472b6';
        labCtx.fillText('CARTRIDGE READY', 10, 136);
        labTex.needsUpdate = true;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'L5 ABOVE' },
        { label: 'Lactate', value: v.isCritical ? '4.1 mmol/L' : '1.2 mmol/L' },
        { label: 'Hemoglobin', value: v.isCritical ? '9.8 g/dL' : '13.4 g/dL' },
        { label: 'Blood Gas', value: 'pH 7.36' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // =========================================================================
  // BULKHEAD CORNER (X=+0.82, Z=-0.92): oxygen [BELOW] + ultrasound_scanner [ABOVE]
  // =========================================================================

  // A6. OXYGEN DELIVERY SYSTEM — BELOW (X=+0.82, Y=0.65, Z=-0.92)
  {
    const group = new THREE.Group();
    group.position.set(0.82, 0.65, -0.92);
    group.rotation.y = -Math.PI * 0.18;
    group.userData = { id: 'OXYGEN', deviceKey: 'oxygen' };

    const o2TankMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.28, metalness: 0.45 });
    const tankShoulderMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.3 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.3, metalness: 0.85 });

    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.22), darkChassisMat);
    rack.position.y = 0.025;
    group.add(rack);

    for (const dx of [-0.085, 0.085]) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.64, 18), o2TankMat);
      cyl.position.set(dx, 0.34, 0);
      cyl.castShadow = true;
      group.add(cyl);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.064, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        tankShoulderMat,
      );
      dome.position.set(dx, 0.66, 0);
      group.add(dome);

      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.075, 10), brassMat);
      valve.position.set(dx, 0.74, 0);
      group.add(valve);
    }

    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.13, 14),
      new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.55, roughness: 0.1 }),
    );
    jar.position.set(0, 0.74, 0.095);
    group.add(jar);

    const bubbles: THREE.Mesh[] = [];
    const bubbleMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), bubbleMat);
      b.position.set(i % 2 === 0 ? -0.01 : 0.01, 0.7 + i * 0.03, 0.095);
      group.add(b);
      bubbles.push(b);
    }

    const o2Tube = makeCable([[0, 0.72, 0.12], [-0.4, 0.68, 0.25], [-0.95, 0.68, 0.45]], '#38bdf8', 0.007);
    group.add(o2Tube);

    const pad = makeBasePad('#00e5ff');
    group.add(pad.ring);

    devices.oxygen = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (_dt, elapsed) => {
        bubbles.forEach((b, idx) => {
          const cycle = (elapsed * 0.9 + idx * 0.33) % 1;
          b.position.y = 0.69 + cycle * 0.1;
        });
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'Bulkhead BELOW' },
        { label: 'Flow Rate', value: v.isCritical ? '15.0 L/min' : '6.0 L/min' },
        { label: 'Tank Pressure', value: '2,180 PSI' },
        { label: 'FiO2 Delivery', value: v.isCritical ? '95%' : '44%' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // B6. PORTABLE ULTRASOUND SCANNER — ABOVE (X=+0.82, Y=1.615, Z=-0.92)
  {
    const group = new THREE.Group();
    group.position.set(0.82, 1.615, -0.92);
    group.rotation.y = -Math.PI * 0.28;
    group.userData = { id: 'ULTRASOUND_SCANNER', deviceKey: 'ultrasound_scanner' };

    const usCanvas = document.createElement('canvas');
    usCanvas.width = 256;
    usCanvas.height = 160;
    const usCtx = usCanvas.getContext('2d');
    const usTex = new THREE.CanvasTexture(usCanvas);
    usTex.colorSpace = THREE.SRGBColorSpace;

    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.18), darkChassisMat);
    stand.position.y = 0.015;
    group.add(stand);

    const consoleUnit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.14), whiteBodyMat);
    consoleUnit.position.set(0, 0.14, 0);
    consoleUnit.castShadow = true;
    group.add(consoleUnit);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.23, 0.15),
      new THREE.MeshBasicMaterial({ map: usTex }),
    );
    screen.position.set(0, 0.145, 0.072);
    group.add(screen);

    const pad = makeBasePad('#38bdf8');
    group.add(pad.ring);

    let usTimer = 0;
    devices.ultrasound_scanner = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, elapsed) => {
        if (!usCtx) return;
        usTimer += dt;
        if (usTimer < 0.095) return;
        usTimer = 0;

        usCtx.fillStyle = '#041224';
        usCtx.fillRect(0, 0, 256, 160);
        usCtx.save();
        usCtx.beginPath();
        usCtx.moveTo(128, 28);
        usCtx.arc(128, 28, 108, Math.PI * 0.28, Math.PI * 0.72);
        usCtx.closePath();
        usCtx.fillStyle = 'rgba(14, 165, 233, 0.22)';
        usCtx.fill();
        usCtx.strokeStyle = '#38bdf8';
        usCtx.lineWidth = 2;
        usCtx.stroke();

        const pulse = 0.55 + Math.sin(elapsed * 4) * 0.3;
        usCtx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
        usCtx.beginPath();
        usCtx.ellipse(142, 96, 22, 11, 0.2, 0, Math.PI * 2);
        usCtx.fill();
        usCtx.restore();

        usCtx.fillStyle = '#38bdf8';
        usCtx.font = 'bold 14px monospace';
        usCtx.fillText('POCUS // ULTRASOUND', 10, 20);
        usCtx.fillStyle = '#f87171';
        usCtx.font = 'bold 12px monospace';
        usCtx.fillText('FINDINGS -> REPORT', 10, 150);
        usTex.needsUpdate = true;
      },
      getReadings: () => [
        { label: 'Mount Slot', value: 'Bulkhead ABOVE' },
        { label: 'Windows', value: 'Cardiac / Chest / Abd' },
        { label: 'Output', value: 'Logged to Report' },
        { label: 'Mode', value: 'eFAST Probe Active' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // =========================================================================
  // COT CENTERLINE (X=-0.30): warming_system [BELOW] + mechanical_cpr [ABOVE]
  // =========================================================================

  // A7. ACTIVE PATIENT WARMING SYSTEM — BELOW COT (X=-0.30, Y=0.65, Z=+0.22)
  {
    const group = new THREE.Group();
    group.position.set(-0.3, 0.65, 0.22);
    group.userData = { id: 'WARMING_SYSTEM', deviceKey: 'warming_system' };

    const warmCanvas = document.createElement('canvas');
    warmCanvas.width = 256;
    warmCanvas.height = 128;
    const warmCtx = warmCanvas.getContext('2d');
    const warmTex = new THREE.CanvasTexture(warmCanvas);
    warmTex.colorSpace = THREE.SRGBColorSpace;

    // Under-bed forced-air warming unit mounted cleanly below stretcher deck
    const heaterBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.3), darkChassisMat);
    heaterBox.position.set(0, 0.11, 0);
    heaterBox.castShadow = true;
    group.add(heaterBox);

    const warmTrim = new THREE.Mesh(new THREE.BoxGeometry(0.365, 0.022, 0.305), pinkAccentMat);
    warmTrim.position.set(0, 0.2, 0);
    group.add(warmTrim);

    // Thermal pad resting on top of the mattress beneath the patient (Y = 1.245 world -> 0.595 local)
    const thermalPadMat = new THREE.MeshBasicMaterial({
      color: '#fb923c',
      transparent: true,
      opacity: 0.45,
    });
    const thermalPad = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.014, 1.38), thermalPadMat);
    thermalPad.position.set(0, 0.595, 0.06);
    group.add(thermalPad);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.11),
      new THREE.MeshBasicMaterial({ map: warmTex }),
    );
    screen.rotation.y = Math.PI / 2;
    screen.position.set(0.182, 0.11, 0);
    group.add(screen);

    const hose = makeCable([[0, 0.2, 0.14], [0.22, 0.38, 0.2], [0.16, 0.58, 0.2]], '#fb923c', 0.015);
    group.add(hose);

    const pad = makeBasePad('#fb923c');
    group.add(pad.ring);

    let warmTimer = 0;
    devices.warming_system = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (dt, elapsed, vitals) => {
        thermalPadMat.opacity = 0.3 + Math.sin(elapsed * 2.4) * 0.14;
        if (!warmCtx) return;
        warmTimer += dt;
        if (warmTimer < 0.16) return;
        warmTimer = 0;

        warmCtx.fillStyle = '#1b0f16';
        warmCtx.fillRect(0, 0, 256, 128);
        warmCtx.fillStyle = '#fb923c';
        warmCtx.font = 'bold 16px monospace';
        warmCtx.fillText('ACTIVE WARMING', 12, 28);
        warmCtx.fillStyle = '#fde68a';
        warmCtx.font = 'bold 20px monospace';
        warmCtx.fillText(`PATIENT: ${vitals.temp.toFixed(1)} C`, 12, 68);
        warmCtx.fillStyle = '#f472b6';
        warmCtx.font = '13px monospace';
        warmCtx.fillText('SET TEMP: 38.5 C (BELOW)', 12, 106);
        warmTex.needsUpdate = true;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'Under-Cot BELOW' },
        { label: 'Core Temp', value: `${v.temp.toFixed(1)} °C` },
        { label: 'Blanket Set', value: '38.5 °C Warm' },
        { label: 'Status', value: 'Hypothermia Guard' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  // A2. MECHANICAL CPR DEVICE — ABOVE CHEST (X=-0.30, Y=0.65, Z=-0.16)
  {
    const group = new THREE.Group();
    group.position.set(-0.3, 0.65, -0.16);
    group.userData = { id: 'MECHANICAL_CPR', deviceKey: 'mechanical_cpr', deployOnActivation: true };

    // Rigid C-arch straddling the 0.68m cot at chest level
    const sideLegL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.56, 0.08), darkChassisMat);
    sideLegL.position.set(-0.34, 0.78, 0);
    const sideLegR = sideLegL.clone();
    sideLegR.position.x = 0.34;
    group.add(sideLegL, sideLegR);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.14), whiteBodyMat);
    bridge.position.set(0, 1.08, 0);
    bridge.castShadow = true;
    group.add(bridge);

    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.145), cyanMat);
    accent.position.set(0, 1.125, 0);
    group.add(accent);

    // Automated chest compression piston assembly above patient sternum (world Y ~ 1.46)
    const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 12), steelMat);
    pistonRod.position.set(0, 0.94, 0);
    group.add(pistonRod);

    const suctionCup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.035, 16), blueTrimMat);
    suctionCup.position.set(0, 0.83, 0);
    group.add(suctionCup);

    const pad = makeBasePad('#f43f5e');
    pad.ring.position.set(0, 0.01, 0);
    group.add(pad.ring);

    devices.mechanical_cpr = {
      group,
      active: false,
      animScale: 0,
      padMat: pad.ringMat,
      update: (_dt, elapsed, vitals) => {
        // Compress at ~102/min (~1.7 Hz) smoothly
        const amp = vitals.isCritical ? 0.045 : 0.015;
        const stroke = ((Math.sin(elapsed * 10.7) + 1) * 0.5) * amp;
        pistonRod.position.y = 0.94 - stroke;
        suctionCup.position.y = 0.83 - stroke;
      },
      getReadings: (v) => [
        { label: 'Mount Slot', value: 'Cot Chest ABOVE' },
        { label: 'Rate', value: '102 compressions/m' },
        { label: 'Depth', value: '5.2 cm Automated' },
        { label: 'Mode', value: v.isCritical ? 'Active CPR 30:2' : 'Standby Ready' },
      ],
    };
    group.visible = false;
    root.add(group);
  }

  function activateDevice(id: EquipmentDeviceId) {
    const dev = devices[id];
    if (!dev) return false;
    if (!dev.active) {
      dev.active = true;
      dev.group.visible = true;
      dev.animScale = 1;
      dev.group.scale.setScalar(1);
      setActivationIndicators(dev.group, true);
    }
    return true;
  }

  function deactivateDevice(id: EquipmentDeviceId) {
    const dev = devices[id];
    if (!dev) return false;
    dev.active = false;
    dev.group.visible = dev.group.userData.deployOnActivation !== true;
    dev.animScale = 1;
    dev.group.scale.setScalar(1);
    setActivationIndicators(dev.group, false);
    return true;
  }

  function toggleDevice(id: EquipmentDeviceId) {
    const dev = devices[id];
    if (!dev) return false;
    if (dev.active) {
      deactivateDevice(id);
      return false;
    }
    activateDevice(id);
    return true;
  }

  function getActiveIds(): EquipmentDeviceId[] {
    return (Object.keys(devices) as EquipmentDeviceId[]).filter((k) => devices[k].active);
  }

  for (const dev of Object.values(devices)) {
    dev.group.visible = dev.group.userData.deployOnActivation !== true;
    dev.animScale = 1;
    dev.group.scale.setScalar(1);
  }

  function update(dt: number, elapsed: number, vitals: SmartVitalsInput) {
    for (const id of Object.keys(devices) as EquipmentDeviceId[]) {
      const dev = devices[id];
      if (!dev.active) continue;

      if (dev.animScale < 1) {
        dev.animScale = Math.min(1, dev.animScale + dt * 4.5);
        const s = 1 - Math.pow(1 - dev.animScale, 3);
        dev.group.scale.setScalar(s);
      }

      if (dev.padMat) {
        dev.padMat.opacity = 0.45 + Math.sin(elapsed * 4) * 0.25;
      }

      dev.update(dt, elapsed, vitals);
    }
  }

  return {
    root,
    devices,
    activateDevice,
    deactivateDevice,
    toggleDevice,
    getActiveIds,
    update,
  };
}
