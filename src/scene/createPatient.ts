import * as THREE from 'three';

export type PatientInternalPhase = 'hidden' | 'walking' | 'settling' | 'on_stretcher' | 'standing';
export type PatientDisplayPhase = 'BOARDING' | 'POSITIONING' | 'ON STRETCHER' | 'READY';

export interface SmartPatientController {
  root: THREE.Group;
  hide: () => void;
  resetToWalk: () => void;
  setStandingReady: () => void;
  setOnStretcher: () => void;
  getPhase: () => PatientInternalPhase;
  getStretcherCenter: () => THREE.Vector3;
  update: (dt: number, elapsed: number, stretcherOffsetZ?: number, stretcherOffsetY?: number) => void;
}

/**
 * 1:1 metric scale (~1.74 m adult) matched to the 1.94 m x 0.70 m smart ambulance stretcher.
 * Remains solid & clothed at all times (internal trauma problems are presented in the Report UI).
 */
export function createPatient({
  onPhaseChange,
}: {
  onPhaseChange?: (phase: PatientDisplayPhase) => void;
  onArrivedOnStretcher?: () => void;
} = {}): SmartPatientController {
  const root = new THREE.Group();
  root.name = 'Patient';
  root.userData = { id: 'PATIENT' };

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: '#e6b89c',
    roughness: 0.6,
    metalness: 0.02,
  });
  const gownMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.65,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#1e3a5f',
    roughness: 0.75,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.5,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.8,
  });

  // Pelvis & Torso
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), pantsMat);
  pelvis.position.set(0, 0.84, 0);
  pelvis.castShadow = true;
  bodyPivot.add(pelvis);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.92, 0);
  bodyPivot.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.21), gownMat);
  torso.position.set(0, 0.24, 0);
  torso.castShadow = true;
  torsoPivot.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.09, 12), skinMat);
  neck.position.set(0, 0.52, 0);
  torsoPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.66, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.112, 20, 20), skinMat);
  head.scale.set(0.92, 1.08, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hair.position.set(0, 0.015, -0.01);
  hair.rotation.x = -0.22;
  headGroup.add(hair);
  torsoPivot.add(headGroup);

  function createArm(side: number) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.225, 0.44, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.22, 6, 12), gownMat);
    upperArm.position.set(0, -0.14, 0);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.22, 6, 12), skinMat);
    forearm.position.set(0, -0.13, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), skinMat);
    hand.position.set(0, -0.26, 0);
    elbow.add(hand);

    return { shoulder, elbow };
  }

  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torsoPivot.add(leftArm.shoulder);
  torsoPivot.add(rightArm.shoulder);

  function createLeg(side: number) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.098, 0.8, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 12), pantsMat);
    thigh.position.set(0, -0.19, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.39, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 6, 12), pantsMat);
    shin.position.set(0, -0.18, 0);
    shin.castShadow = true;
    knee.add(shin);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.068, 0.19), shoeMat);
    foot.position.set(0, -0.37, 0.042);
    foot.castShadow = true;
    knee.add(foot);

    return { hip, knee };
  }

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);
  bodyPivot.add(leftLeg.hip);
  bodyPivot.add(rightLeg.hip);

  let phase: PatientInternalPhase = 'hidden';

  function resetLimbsNeutral() {
    leftLeg.hip.rotation.set(0, 0, 0);
    rightLeg.hip.rotation.set(0, 0, 0);
    leftLeg.knee.rotation.set(0, 0, 0);
    rightLeg.knee.rotation.set(0, 0, 0);
    leftArm.shoulder.rotation.set(0, 0, 0);
    rightArm.shoulder.rotation.set(0, 0, 0);
    leftArm.elbow.rotation.set(0, 0, 0);
    rightArm.elbow.rotation.set(0, 0, 0);
    torsoPivot.rotation.set(0, 0, 0);
  }

  function setOnStretcher() {
    phase = 'on_stretcher';
    root.visible = true;
    // Aligned with stretcher (X=-0.30, mattress top Y=1.24, head on pillow at Z=-0.50, feet at Z=+1.08)
    root.position.set(-0.3, 1.33, 1.08);
    root.rotation.set(0, 0, 0);
    bodyPivot.rotation.set(-Math.PI / 2, 0, 0);
    bodyPivot.position.set(0, 0.02, 0);
    resetLimbsNeutral();
    leftLeg.knee.rotation.x = 0.04;
    rightLeg.knee.rotation.x = 0.04;
    leftArm.shoulder.rotation.z = 0.14;
    rightArm.shoulder.rotation.z = -0.14;
    onPhaseChange?.('ON STRETCHER');
  }

  function resetToWalk() {
    setOnStretcher();
  }

  function setStandingReady() {
    setOnStretcher();
  }

  function hide() {
    phase = 'hidden';
    root.visible = false;
  }

  hide();

  function update(_dt: number, elapsed: number, stretcherOffsetZ = 0, stretcherOffsetY = 0) {
    root.position.set(-0.3, 1.33 + stretcherOffsetY, 1.08 + stretcherOffsetZ);

    // Subtle natural thoracic breathing movement
    const breath = Math.sin(elapsed * 2.1);
    torso.scale.set(1 + breath * 0.012, 1, 1 + breath * 0.025);
  }

  return {
    root,
    hide,
    resetToWalk,
    setStandingReady,
    setOnStretcher,
    getPhase: () => phase,
    getStretcherCenter: () => new THREE.Vector3(-0.3, 1.38, 0.25),
    update,
  };
}
