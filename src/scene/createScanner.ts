import * as THREE from 'three';

export interface SmartScannerController {
  root: THREE.Group;
  startScan: () => void;
  stopScan: () => void;
  setExternalProgress: (pct: number | null) => void;
  isScanning: () => boolean;
  getCurrentRegionLabel: () => string;
  update: (dt: number, elapsed: number) => void;
}

export function createScanner({
  onProgress,
  onComplete,
}: {
  onProgress?: (pct: number, stageLabel: string) => void;
  onComplete?: () => void;
} = {}): SmartScannerController {
  const root = new THREE.Group();
  root.name = 'BiometricScanner';
  root.visible = false;

  // Center aligned with patient on 0.70 m wide stretcher (X = -0.30, Y = 1.35, head Z = -0.58 -> chest Z = -0.16 -> abdomen Z = 0.34 -> feet Z = 1.08)
  const centerX = -0.3;
  const centerY = 1.35;
  const zHead = -0.58;
  const zChest = -0.16;
  const zAbdomen = 0.34;

  // Blue Volumetric Scanning Arch Ring sweeping head -> chest -> abdomen
  const ringGroup = new THREE.Group();
  ringGroup.position.set(centerX, centerY, zChest);

  const archGeo = new THREE.TorusGeometry(0.42, 0.016, 12, 36, Math.PI * 1.15);
  const archMat = new THREE.MeshBasicMaterial({
    color: '#0ea5e9',
    transparent: true,
    opacity: 0.92,
  });
  const arch = new THREE.Mesh(archGeo, archMat);
  arch.rotation.z = -Math.PI * 0.075;
  ringGroup.add(arch);

  // Secondary electric-blue laser scan strip
  const beamBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.014, 0.02),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  beamBar.position.set(0, 0.38, 0);
  ringGroup.add(beamBar);

  // Blue translucent volumetric curtain
  const planeGeo = new THREE.CircleGeometry(0.41, 28, 0, Math.PI);
  const planeMat = new THREE.MeshBasicMaterial({
    color: '#0284c7',
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanCurtain = new THREE.Mesh(planeGeo, planeMat);
  ringGroup.add(scanCurtain);

  // Blue scanning point light illuminating patient
  const scanLight = new THREE.PointLight('#0ea5e9', 2.8, 2.4);
  scanLight.position.set(0, 0.32, 0);
  ringGroup.add(scanLight);

  root.add(ringGroup);

  // Wireframe bounding grid aura sized to match 0.68 m x 1.84 m stretcher top
  const auraGeo = new THREE.BoxGeometry(0.66, 0.34, 1.82, 6, 3, 14);
  const auraWire = new THREE.WireframeGeometry(auraGeo);
  const auraMat = new THREE.LineBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.2,
  });
  const auraMesh = new THREE.LineSegments(auraWire, auraMat);
  auraMesh.position.set(centerX, centerY + 0.06, 0.25);
  root.add(auraMesh);

  // Floating holographic corner markers
  const markerMat = new THREE.MeshBasicMaterial({
    color: '#00e5ff',
    transparent: true,
    opacity: 0.85,
  });
  const markers: THREE.Mesh[] = [];
  for (const dx of [-0.33, 0.33]) {
    for (const dz of [zHead, 1.08]) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), markerMat);
      m.position.set(centerX + dx, centerY + 0.26, dz);
      root.add(m);
      markers.push(m);
    }
  }

  let scanning = false;
  let progress = 0;
  let completed = false;
  let externalProgress: number | null = null;
  let currentRegionLabel = 'Chest & Cardiac Scan';
  const SCAN_DURATION = 5.4;

  function computeSweepZAndLabel(p: number): { z: number; label: string } {
    if (p < 0.25) {
      // Head / Brain check
      const t = p / 0.25;
      return {
        z: THREE.MathUtils.lerp(zHead, zChest, t),
        label: 'Head Injury Assessment – Cranial Visualization',
      };
    }
    if (p < 0.6) {
      // Chest: Heart, Lungs, Rib Cage
      const t = (p - 0.25) / 0.35;
      return {
        z: THREE.MathUtils.lerp(zChest, 0.08, t),
        label: 'Chest & Cardiac Assessment – Heart, Lungs & Rib Cage',
      };
    }
    if (p < 0.9) {
      // Abdomen: Liver, Spleen, Kidneys, Free Fluid
      const t = (p - 0.6) / 0.3;
      return {
        z: THREE.MathUtils.lerp(0.08, zAbdomen, t),
        label: 'Abdominal Internal Scan – Liver, Spleen, Kidneys & Free Fluid',
      };
    }
    // Final full-body sweep back to chest
    const t = (p - 0.9) / 0.1;
    return {
      z: THREE.MathUtils.lerp(zAbdomen, zChest, t),
      label: 'AI Trauma Reconstruction – Synthesizing Internal Findings',
    };
  }

  function startScan() {
    externalProgress = null;
    scanning = true;
    completed = false;
    progress = 0;
    root.visible = true;
    currentRegionLabel = 'Head Injury Assessment – Cranial Visualization';
    onProgress?.(0, currentRegionLabel);
  }

  function stopScan() {
    externalProgress = null;
    scanning = false;
    root.visible = false;
  }

  function setExternalProgress(pct: number | null) {
    externalProgress = pct;
    if (pct !== null && pct >= 0 && pct < 100) {
      root.visible = true;
    } else if (pct === null && !scanning) {
      root.visible = false;
    }
  }

  function update(dt: number, elapsed: number) {
    const useExternal = externalProgress !== null;
    if (!scanning && !useExternal) {
      root.visible = false;
      return;
    }

    if (useExternal) {
      const p = THREE.MathUtils.clamp((externalProgress ?? 0) / 100, 0, 1);
      if (p >= 1) {
        root.visible = false;
        return;
      }
      root.visible = true;
      const { z, label } = computeSweepZAndLabel(p);
      ringGroup.position.z = z;
      currentRegionLabel = label;
    } else {
      progress = Math.min(progress + dt / SCAN_DURATION, 1);
      const { z, label } = computeSweepZAndLabel(progress);
      ringGroup.position.z = z;
      currentRegionLabel = label;

      const pct = Math.round(progress * 100);
      onProgress?.(pct, label);

      if (progress >= 1 && !completed) {
        completed = true;
        scanning = false;
        root.visible = false;
        onComplete?.();
      }
    }

    auraMat.opacity = 0.16 + Math.sin(elapsed * 8) * 0.09;
    archMat.opacity = 0.78 + Math.sin(elapsed * 10) * 0.22;
    markers.forEach((m, idx) => {
      m.rotation.y = elapsed * 2.5 + idx;
      m.position.y = centerY + 0.26 + Math.sin(elapsed * 4 + idx) * 0.03;
    });
  }

  return {
    root,
    startScan,
    stopScan,
    setExternalProgress,
    isScanning: () => scanning || externalProgress !== null,
    getCurrentRegionLabel: () => currentRegionLabel,
    update,
  };
}
