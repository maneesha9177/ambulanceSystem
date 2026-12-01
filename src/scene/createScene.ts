import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type SmartCameraPresetKey =
  | 'overview'
  | 'rear'
  | 'interior'
  | 'patient'
  | 'top'
  | 'cutaway'
  | 'equipment'
  | 'hospital'
  | 'cinematic';

export const CAMERA_PRESETS: Record<
  SmartCameraPresetKey,
  { pos: THREE.Vector3; target: THREE.Vector3 }
> = {
  overview: {
    pos: new THREE.Vector3(6.4, 3.9, 7.6),
    target: new THREE.Vector3(0, 1.35, 0.8),
  },
  rear: {
    pos: new THREE.Vector3(1.8, 2.35, 8.2),
    target: new THREE.Vector3(0, 1.35, 1.2),
  },
  interior: {
    pos: new THREE.Vector3(2.35, 2.55, 3.0),
    target: new THREE.Vector3(-0.2, 1.35, 0.15),
  },
  patient: {
    pos: new THREE.Vector3(1.55, 2.1, 1.65),
    target: new THREE.Vector3(-0.32, 1.35, 0.25),
  },
  top: {
    pos: new THREE.Vector3(0.05, 8.6, 1.2),
    target: new THREE.Vector3(0, 1.0, 0.4),
  },
  cutaway: {
    pos: new THREE.Vector3(5.2, 2.75, 1.6),
    target: new THREE.Vector3(0, 1.35, 0.0),
  },
  equipment: {
    pos: new THREE.Vector3(2.2, 2.2, 2.0),
    target: new THREE.Vector3(-0.25, 1.32, -0.05),
  },
  hospital: {
    pos: new THREE.Vector3(8.0, 4.6, 9.6),
    target: new THREE.Vector3(0, 1.45, 1.8),
  },
  cinematic: {
    pos: new THREE.Vector3(-4.8, 2.1, 6.2),
    target: new THREE.Vector3(0, 1.35, 0.2),
  },
};

interface CameraTransition {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

export interface SceneEnvironment {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  focusCamera: (presetKey: SmartCameraPresetKey, duration?: number) => void;
  focusWorldPoint: (posVec: THREE.Vector3, targetVec: THREE.Vector3, duration?: number) => void;
  updateCamera: (dt: number) => void;
  dispose: () => void;
}

export function createSceneEnvironment(container: HTMLElement): SceneEnvironment {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#09192e');
  scene.fog = new THREE.FogExp2('#09192e', 0.028);

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 2.0;
  controls.maxDistance = 18;
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.update();

  // Modern hospital lighting: crisp white, medical blue, and cyan accents
  const hemiLight = new THREE.HemisphereLight('#e0f4ff', '#162c47', 1.15);
  scene.add(hemiLight);

  const mainKeyLight = new THREE.DirectionalLight('#ffffff', 2.0);
  mainKeyLight.position.set(7, 11, 8);
  mainKeyLight.castShadow = true;
  mainKeyLight.shadow.mapSize.set(1024, 1024);
  mainKeyLight.shadow.camera.near = 1;
  mainKeyLight.shadow.camera.far = 35;
  mainKeyLight.shadow.camera.left = -8;
  mainKeyLight.shadow.camera.right = 8;
  mainKeyLight.shadow.camera.top = 8;
  mainKeyLight.shadow.camera.bottom = -8;
  mainKeyLight.shadow.bias = -0.0005;
  scene.add(mainKeyLight);

  const blueFillLight = new THREE.DirectionalLight('#60a5fa', 0.95);
  blueFillLight.position.set(-8, 6, -5);
  scene.add(blueFillLight);

  const cyanRimLight = new THREE.PointLight('#00e5ff', 2.2, 16, 1.5);
  cyanRimLight.position.set(0, 4.2, 4.8);
  scene.add(cyanRimLight);

  // Hospital Bay Architectural Floor
  const floorGroup = new THREE.Group();

  const floorGeo = new THREE.CircleGeometry(28, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#10243d',
    roughness: 0.32,
    metalness: 0.25,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floorGroup.add(floor);

  // Clean medical bay pad beneath ambulance
  const bayPadGeo = new THREE.BoxGeometry(6.8, 0.03, 11.2);
  const bayPadMat = new THREE.MeshStandardMaterial({
    color: '#e8f3fc',
    roughness: 0.45,
    metalness: 0.08,
  });
  const bayPad = new THREE.Mesh(bayPadGeo, bayPadMat);
  bayPad.position.set(0, 0.015, 1.1);
  bayPad.receiveShadow = true;
  floorGroup.add(bayPad);

  // Glowing cyan perimeter frame around bay pad
  const padEdgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(6.84, 0.035, 11.24));
  const padEdgeMat = new THREE.LineBasicMaterial({
    color: '#00e5ff',
    transparent: true,
    opacity: 0.7,
  });
  const padEdge = new THREE.LineSegments(padEdgeGeo, padEdgeMat);
  padEdge.position.copy(bayPad.position);
  floorGroup.add(padEdge);

  // Subtle Digital Twin grid lines
  const gridHelper = new THREE.GridHelper(32, 32, '#1e6091', '#143354');
  gridHelper.position.y = 0.005;
  floorGroup.add(gridHelper);

  // Boarding walkway guide arrows on the rear bay floor
  const stripeMat = new THREE.MeshBasicMaterial({
    color: '#00d8ff',
    transparent: true,
    opacity: 0.55,
  });
  for (let i = 0; i < 4; i++) {
    const chevron = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.12), stripeMat);
    chevron.rotation.x = -Math.PI / 2;
    chevron.position.set(0.24, 0.034, 4.1 + i * 0.65);
    floorGroup.add(chevron);
  }

  // Hospital bay overhead light arch
  const archMat = new THREE.MeshStandardMaterial({
    color: '#dbeafe',
    roughness: 0.3,
    metalness: 0.5,
  });
  const archGlowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });

  const pillarLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.6, 0.22), archMat);
  pillarLeft.position.set(-3.3, 2.3, 4.8);
  pillarLeft.castShadow = true;
  floorGroup.add(pillarLeft);

  const pillarRight = pillarLeft.clone();
  pillarRight.position.x = 3.3;
  floorGroup.add(pillarRight);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(6.82, 0.22, 0.26), archMat);
  beam.position.set(0, 4.6, 4.8);
  beam.castShadow = true;
  floorGroup.add(beam);

  const beamLightBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 0.08), archGlowMat);
  beamLightBar.position.set(0, 4.48, 4.8);
  floorGroup.add(beamLightBar);

  scene.add(floorGroup);

  // Smooth Camera Transition State
  let camTransition: CameraTransition | null = null;

  function focusCamera(presetKey: SmartCameraPresetKey, duration = 0.95) {
    const preset = CAMERA_PRESETS[presetKey];
    if (!preset) return;
    if (duration <= 0.02) {
      camTransition = null;
      camera.position.copy(preset.pos);
      controls.target.copy(preset.target);
      controls.update();
      return;
    }
    camTransition = {
      startPos: camera.position.clone(),
      endPos: preset.pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: preset.target.clone(),
      elapsed: 0,
      duration,
    };
  }

  function focusWorldPoint(posVec: THREE.Vector3, targetVec: THREE.Vector3, duration = 0.85) {
    camTransition = {
      startPos: camera.position.clone(),
      endPos: posVec.clone(),
      startTarget: controls.target.clone(),
      endTarget: targetVec.clone(),
      elapsed: 0,
      duration,
    };
  }

  // Cancel scripted camera move if user drags manually
  controls.addEventListener('start', () => {
    camTransition = null;
  });

  function updateCamera(dt: number) {
    if (camTransition) {
      camTransition.elapsed += dt;
      const t = Math.min(camTransition.elapsed / camTransition.duration, 1);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, ease);
      controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, ease);
      if (t >= 1) camTransition = null;
    }
    controls.update();
  }

  function handleResize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(container);
  window.addEventListener('resize', handleResize);

  return {
    scene,
    camera,
    renderer,
    controls,
    focusCamera,
    focusWorldPoint,
    updateCamera,
    dispose: () => {
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => {
            if (!mat) return;
            if ('map' in mat && mat.map instanceof THREE.Texture) {
              mat.map.dispose();
            }
            mat.dispose();
          });
        }
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
