import * as THREE from 'three';

function createStarOfLife(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.fillRect(-r * 0.2, -r, r * 0.4, r * 2);
    ctx.restore();
  }
  // Inner white staff silhouette
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-r * 0.055, -r * 0.62, r * 0.11, r * 1.24);
  ctx.beginPath();
  ctx.arc(0, -r * 0.45, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function createSideLiveryTexture(isRightSide = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // Transparent background so the sculpted 3D van shell & wheel arches show seamlessly
  ctx.clearRect(0, 0, 1024, 384);

  // Reflective red/amber checker band with a lower red safety stripe.
  const checkerY = 298;
  const checkerWidth = 48;
  for (let x = 0; x < canvas.width; x += checkerWidth) {
    ctx.fillStyle = Math.floor(x / checkerWidth) % 2 === 0 ? '#e63928' : '#f6bd35';
    ctx.fillRect(x, checkerY, checkerWidth, 24);
  }
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 15px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ADVANCED LIFE SUPPORT', 512, 291);
  ctx.fillStyle = '#e63928';
  ctx.fillRect(0, 324, 1024, 24);

  // Map x coordinate so front (-Z) is left on Left Side and right on Right Side
  const mapX = (x: number, w = 0) => (isRightSide ? 1024 - x - w : x);

  // Cab door window (sloped front edge matching A-pillar)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  if (isRightSide) {
    ctx.moveTo(1024 - 16, 178);
    ctx.lineTo(1024 - 92, 52);
    ctx.lineTo(1024 - 220, 52);
    ctx.lineTo(1024 - 220, 178);
  } else {
    ctx.moveTo(16, 178);
    ctx.lineTo(92, 52);
    ctx.lineTo(220, 52);
    ctx.lineTo(220, 178);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  if (isRightSide) {
    ctx.moveTo(1024 - 30, 170);
    ctx.lineTo(1024 - 98, 60);
    ctx.lineTo(1024 - 210, 60);
    ctx.lineTo(1024 - 210, 170);
  } else {
    ctx.moveTo(30, 170);
    ctx.lineTo(98, 60);
    ctx.lineTo(210, 60);
    ctx.lineTo(210, 170);
  }
  ctx.closePath();
  ctx.fill();

  // Cab door seam & handle
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(mapX(10, 224), 184, 224, 190);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(mapX(194, 26), 220, 26, 10);

  // Side medical bay window frame & tinted glass
  const winX = mapX(275, 420);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(winX, 46, 420, 146);
  const glassGrad = ctx.createLinearGradient(winX + 8, 54, winX + 412, 184);
  glassGrad.addColorStop(0, '#475569');
  glassGrad.addColorStop(0.5, '#1e293b');
  glassGrad.addColorStop(1, '#334155');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(winX + 8, 54, 404, 130);

  // White sticker plate over window center for "108"
  const plateX = mapX(375, 220);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
  ctx.fillRect(plateX, 62, 220, 114);

  // Blue "108" (always reads left-to-right!)
  ctx.fillStyle = '#1d4ed8';
  ctx.font = '900 72px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('108', plateX + 110, 142);

  // Blue Star of Life below 108
  createStarOfLife(ctx, plateX + 110, 254, 34, '#1d4ed8');

  // Bold Blue "AMBULANCE" beside Star of Life (always reads left-to-right)
  ctx.fillStyle = '#1d4ed8';
  ctx.font = '900 42px Inter, Arial, sans-serif';
  if (isRightSide) {
    ctx.textAlign = 'right';
    ctx.fillText('AMBULANCE', plateX + 54, 268);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText('AMBULANCE', plateX + 162, 268);
  }

  // Small red medical cross on rear upper panel
  const crossCenterX = isRightSide ? 1024 - 835 : 835;
  ctx.fillStyle = '#e63928';
  ctx.fillRect(crossCenterX - 8, 70, 16, 48);
  ctx.fillRect(crossCenterX - 24, 86, 48, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCrossTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#e63928';
    ctx.fillRect(102, 42, 52, 172);
    ctx.fillRect(42, 102, 172, 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRearMarkingTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(8, 8, 496, 176);
    ctx.strokeStyle = '#e63928';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 176);
    createStarOfLife(ctx, 86, 96, 54, '#1d4ed8');
    ctx.fillStyle = '#1d4ed8';
    ctx.font = label === '108' ? '900 76px Inter, Arial, sans-serif' : '900 39px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 318, 111);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWallScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#061729';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('SMART ICU-07 // INTERIOR TELEMETRY', 26, 46);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px monospace';
    ctx.fillText('AIRWAY: READY   O2 MANIFOLD: 2200 PSI', 26, 88);
    ctx.fillText('POWER BUS: 24V  CABIN TEMP: 21.5 C', 26, 118);

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 26; x <= 486; x += 6) {
      const y = 185 + Math.sin(x * 0.06) * 18 + (x % 48 === 0 ? -24 : 0);
      if (x === 26) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the sleek high-roof van side profile (Z from -3.45 front to +2.65 rear, Y from 0.44 to 2.74)
 * with curved front & rear wheel arch cutouts matching the 108 Ambulance silhouette.
 */
function createVanSideGeometry(thickness = 0.08): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();

  shape.moveTo(2.65, 0.46);
  shape.lineTo(2.02, 0.46);
  shape.absarc(1.55, 0.40, 0.47, 0.12, Math.PI - 0.12, false);
  shape.lineTo(-1.88, 0.46);
  shape.absarc(-2.35, 0.40, 0.47, 0.12, Math.PI - 0.12, false);
  shape.lineTo(-3.36, 0.46);
  shape.lineTo(-3.45, 0.62);
  shape.lineTo(-3.42, 1.06);
  shape.quadraticCurveTo(-3.28, 1.24, -2.84, 1.38);
  shape.lineTo(-2.14, 2.26);
  shape.quadraticCurveTo(-1.90, 2.66, -1.48, 2.72);
  shape.lineTo(2.58, 2.72);
  shape.quadraticCurveTo(2.65, 2.71, 2.65, 2.58);
  shape.lineTo(2.65, 0.46);

  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 20,
  });
}

export interface SmartAmbulanceController {
  root: THREE.Group;
  setCutaway: (enabled: boolean) => void;
  setDoorsOpen: (open: boolean) => void;
  setStretcherExtended: (extended: boolean, immediate?: boolean) => void;
  startStretcherDeploy: (onDeployed: () => void) => void;
  setStretcherLocked: (locked: boolean) => void;
  startStretcherLoad: (onLoaded?: () => void) => void;
  isCutaway: () => boolean;
  isStretcherLoading: () => boolean;
  getStretcherOffsetZ: () => number;
  getStretcherOffsetY: () => number;
  update: (
    dt: number,
    elapsed: number,
    isCriticalAlert: boolean,
    strobeActive?: boolean,
    wheelSpinSpeed?: number,
  ) => void;
}

export function createAmbulance(): SmartAmbulanceController {
  const root = new THREE.Group();
  root.name = 'SmartAmbulance';

  // Materials (Automotive glossy finish & realistic hardware)
  const bodyWhiteMat = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
  });
  const bodyCutawayMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
  });
  const trimBlueMat = new THREE.MeshStandardMaterial({
    color: '#1d4ed8',
    roughness: 0.3,
    metalness: 0.18,
  });
  const stripeRedMat = new THREE.MeshStandardMaterial({
    color: '#e63928',
    roughness: 0.3,
    metalness: 0.12,
  });
  const cyanAccentMat = new THREE.MeshStandardMaterial({
    color: '#00d8ff',
    emissive: '#00a8cc',
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.5,
    metalness: 0.65,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.2,
    metalness: 0.88,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#93c5fd',
    roughness: 0.08,
    metalness: 0.22,
    transparent: true,
    opacity: 0.48,
  });
  const interiorFloorMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.55,
    metalness: 0.15,
  });
  const cabinetMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.35,
    metalness: 0.1,
  });

  // 1. Lower Chassis & Interior Medical Bay Floor (Top Y = 0.65)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 5.95), darkMetalMat);
  chassis.position.set(0, 0.44, -0.38);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  root.add(chassis);

  const bayFloor = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.08, 3.85), interiorFloorMat);
  bayFloor.position.set(0, 0.61, 0.72);
  bayFloor.receiveShadow = true;
  root.add(bayFloor);

  // Rear Boarding Ramp (Z = 2.65 -> 4.15)
  const rampLength = 1.62;
  const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, rampLength), chromeMat);
  rampMesh.position.set(0, 0.33, 3.4);
  rampMesh.rotation.x = Math.atan2(0.61, 1.5);
  rampMesh.castShadow = true;
  rampMesh.receiveShadow = true;
  root.add(rampMesh);

  const rampStripGeo = new THREE.BoxGeometry(0.06, 0.07, rampLength - 0.08);
  const rampStripL = new THREE.Mesh(rampStripGeo, cyanAccentMat);
  rampStripL.position.set(-0.68, 0.34, 3.4);
  rampStripL.rotation.x = rampMesh.rotation.x;
  root.add(rampStripL);
  const rampStripR = rampStripL.clone();
  rampStripR.position.x = 0.68;
  root.add(rampStripR);
  const rampParts = [rampMesh, rampStripL, rampStripR];

  // 2. Sleek Van Outer Body Shell (Left & Right Sculpted Side Panels + Livery)
  const vanSideGeo = createVanSideGeometry(0.08);

  // Left solid van side (X = -1.16 to -1.08)
  const leftSideShell = new THREE.Mesh(vanSideGeo, bodyWhiteMat);
  leftSideShell.rotation.y = -Math.PI / 2;
  leftSideShell.position.set(-1.08, 0, 0);
  leftSideShell.castShadow = true;
  leftSideShell.receiveShadow = true;
  root.add(leftSideShell);

  // Left 108 AMBULANCE Livery Decal Plane
  const leftLiveryTex = createSideLiveryTexture(false);
  const leftLiveryPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.65, 1.66),
    new THREE.MeshStandardMaterial({
      map: leftLiveryTex,
      roughness: 0.3,
      metalness: 0.05,
      transparent: true,
      alphaTest: 0.05,
    }),
  );
  leftLiveryPlane.rotation.y = -Math.PI / 2;
  leftLiveryPlane.position.set(-1.182, 1.75, 0.225);
  root.add(leftLiveryPlane);

  // Right cutaway van side (X = +1.08 to +1.16)
  const cutawayMeshes: THREE.Mesh[] = [];
  const rightSideShell = new THREE.Mesh(vanSideGeo, bodyCutawayMat);
  rightSideShell.rotation.y = -Math.PI / 2;
  rightSideShell.position.set(1.16, 0, 0);
  root.add(rightSideShell);
  cutawayMeshes.push(rightSideShell);

  // Right 108 AMBULANCE Livery (hidden in cutaway mode, visible when solid exterior is shown)
  const rightLiveryTex = createSideLiveryTexture(true);
  const rightLiveryMat = new THREE.MeshStandardMaterial({
    map: rightLiveryTex,
    roughness: 0.3,
    metalness: 0.05,
    transparent: true,
    alphaTest: 0.05,
    opacity: 0.0,
    depthWrite: false,
  });
  const rightLiveryPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.65, 1.66), rightLiveryMat);
  rightLiveryPlane.rotation.y = Math.PI / 2;
  rightLiveryPlane.position.set(1.182, 1.75, 0.225);
  root.add(rightLiveryPlane);

  // Sleek Red-Orange Lower Sill Frame Outline on Right Side
  const rightSillStripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 5.9), stripeRedMat);
  rightSillStripe.position.set(1.16, 1.04, -0.38);
  root.add(rightSillStripe);

  // Right & Left wheel arch fender flares
  function createFenderFlare(x: number, z: number, rotY = -Math.PI / 2) {
    const flare = new THREE.Mesh(
      new THREE.TorusGeometry(0.47, 0.035, 10, 24, Math.PI),
      darkMetalMat,
    );
    flare.rotation.y = rotY;
    flare.position.set(x, 0.4, z);
    return flare;
  }
  root.add(createFenderFlare(-1.17, -2.35));
  root.add(createFenderFlare(-1.17, 1.55));
  root.add(createFenderFlare(1.17, -2.35));
  root.add(createFenderFlare(1.17, 1.55));

  // 3. Van Front Nose, Hood, Sloped Windshield & Cab Interior
  const frontNoseGroup = new THREE.Group();

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.24, 0.24), darkMetalMat);
  frontBumper.position.set(0, 0.56, -3.44);
  frontBumper.castShadow = true;
  frontNoseGroup.add(frontBumper);

  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.48, 0.16), bodyWhiteMat);
  frontFascia.position.set(0, 0.92, -3.38);
  frontFascia.castShadow = true;
  frontNoseGroup.add(frontFascia);

  const frontRedStripe = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.11, 0.18), stripeRedMat);
  frontRedStripe.position.set(0, 1.04, -3.38);
  frontNoseGroup.add(frontRedStripe);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 0.05), darkMetalMat);
  grille.position.set(0, 0.84, -3.46);
  frontNoseGroup.add(grille);

  // Horizontal chrome grille slats & front license plate
  for (const gy of [0.76, 0.84, 0.92]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.022, 0.065), chromeMat);
    slat.position.set(0, gy, -3.465);
    frontNoseGroup.add(slat);
  }
  const plateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.11, 0.03),
    new THREE.MeshBasicMaterial({ color: '#f8fafc' }),
  );
  plateMesh.position.set(0, 0.56, -3.56);
  frontNoseGroup.add(plateMesh);

  // Lower bumper fog lamps
  const fogMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  for (const sx of [-0.88, 0.88]) {
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.04), fogMat);
    fog.position.set(sx, 0.56, -3.55);
    frontNoseGroup.add(fog);
  }

  // Headlights & amber corner indicators
  const headlightMat = new THREE.MeshBasicMaterial({ color: '#f0f9ff' });
  const amberMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.06), headlightMat);
    hl.position.set(sx * 0.84, 0.86, -3.45);
    frontNoseGroup.add(hl);

    const turnInd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), amberMat);
    turnInd.position.set(sx * 1.08, 0.86, -3.42);
    frontNoseGroup.add(turnInd);
  }

  // Sloped Hood & Medical Emblem
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.12, 0.72), bodyWhiteMat);
  hood.position.set(0, 1.24, -3.1);
  hood.rotation.x = 0.42;
  hood.castShadow = true;
  frontNoseGroup.add(hood);

  const hoodBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16), trimBlueMat);
  hoodBadge.position.set(0, 1.29, -3.14);
  hoodBadge.rotation.x = 0.42;
  frontNoseGroup.add(hoodBadge);

  const windshieldShape = new THREE.Shape();
  windshieldShape.moveTo(-1.04, -0.5);
  windshieldShape.lineTo(1.04, -0.5);
  windshieldShape.lineTo(0.9, 0.5);
  windshieldShape.lineTo(-0.9, 0.5);
  windshieldShape.closePath();

  const windshield = new THREE.Mesh(new THREE.ShapeGeometry(windshieldShape), glassMat);
  windshield.position.set(0, 1.82, -2.49);
  windshield.rotation.x = -0.66;
  frontNoseGroup.add(windshield);

  // Windshield wiper blades
  for (const wx of [-0.46, 0.36]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.022, 0.025), darkMetalMat);
    wiper.position.set(wx, 1.52, -2.78);
    wiper.rotation.z = 0.14;
    frontNoseGroup.add(wiper);
  }

  for (const sx of [-1.09, 1.09]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.08, 0.11), bodyWhiteMat);
    aPillar.position.set(sx * 0.91, 1.82, -2.49);
    aPillar.rotation.x = -0.66;
    frontNoseGroup.add(aPillar);
  }

  for (const y of [1.32, 2.32]) {
    const windshieldRail = new THREE.Mesh(
      new THREE.BoxGeometry(y > 2 ? 1.82 : 2.08, 0.08, 0.11),
      bodyWhiteMat,
    );
    windshieldRail.position.set(0, y, -2.49);
    windshieldRail.rotation.x = -0.66;
    frontNoseGroup.add(windshieldRail);
  }

  const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.08, 2.0), darkMetalMat);
  cabFloor.position.set(0, 0.62, -2.25);
  frontNoseGroup.add(cabFloor);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 0.48), darkMetalMat);
  dash.position.set(0, 1.18, -2.65);
  frontNoseGroup.add(dash);

  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 20), darkMetalMat);
  steeringWheel.position.set(-0.55, 1.38, -2.35);
  steeringWheel.rotation.x = 0.45;
  frontNoseGroup.add(steeringWheel);

  for (const sx of [-0.55, 0.55]) {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.12), cabinetMat);
    seatBack.position.set(sx, 1.22, -1.65);
    seatBack.rotation.x = -0.12;
    frontNoseGroup.add(seatBack);
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), cabinetMat);
    seatCushion.position.set(sx, 0.88, -1.84);
    frontNoseGroup.add(seatCushion);
  }

  for (const sx of [-1.24, 1.24]) {
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), darkMetalMat);
    mirrorArm.position.set(sx * 0.94, 1.62, -2.42);
    frontNoseGroup.add(mirrorArm);
    const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.14), darkMetalMat);
    mirrorHousing.position.set(sx, 1.66, -2.42);
    frontNoseGroup.add(mirrorHousing);
  }

  root.add(frontNoseGroup);

  // 4. High Roof Curve & Cutaway Roof Panel
  const roofFrontCurve = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 0.66), bodyWhiteMat);
  roofFrontCurve.position.set(0, 2.52, -1.82);
  roofFrontCurve.rotation.x = -0.52;
  roofFrontCurve.castShadow = true;
  root.add(roofFrontCurve);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.1, 4.18), bodyCutawayMat);
  roof.position.set(0, 2.71, 0.54);
  root.add(roof);
  cutawayMeshes.push(roof);

  // Roof Beacon & High-Roof Lightbar
  const blueBeaconMat = new THREE.MeshBasicMaterial({ color: '#0284c7' });
  const blueBeaconDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.15, 0.16, 16),
    blueBeaconMat,
  );
  blueBeaconDome.position.set(-0.45, 2.76, -1.65);
  blueBeaconDome.userData = { id: 'GPS_MODULE' };
  root.add(blueBeaconDome);

  const lightbarBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.22), darkMetalMat);
  lightbarBase.position.set(0.1, 2.76, -1.45);
  root.add(lightbarBase);

  const beaconRedMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  const beaconBlueMat = new THREE.MeshBasicMaterial({ color: '#00e5ff' });

  const beaconLeft = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.18), beaconRedMat);
  beaconLeft.position.set(-0.35, 2.81, -1.45);
  root.add(beaconLeft);

  const beaconCenter = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.1, 0.18),
    new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  );
  beaconCenter.position.set(0.1, 2.81, -1.45);
  root.add(beaconCenter);

  const beaconRight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.18), beaconBlueMat);
  beaconRight.position.set(0.55, 2.81, -1.45);
  root.add(beaconRight);

  const emergencySpotRed = new THREE.PointLight('#ef4444', 0.8, 7);
  emergencySpotRed.position.set(-0.4, 3.0, -1.45);
  root.add(emergencySpotRed);

  const emergencySpotCyan = new THREE.PointLight('#00e5ff', 1.1, 8);
  emergencySpotCyan.position.set(0.5, 3.0, -1.45);
  root.add(emergencySpotCyan);

  // Rear structural frame & tail lights
  const rearPillarGeo = new THREE.BoxGeometry(0.12, 2.08, 0.12);
  const rearPillarL = new THREE.Mesh(rearPillarGeo, bodyWhiteMat);
  rearPillarL.position.set(-1.12, 1.66, 2.61);
  rearPillarL.castShadow = true;
  root.add(rearPillarL);

  const rearPillarR = new THREE.Mesh(rearPillarGeo, bodyWhiteMat);
  rearPillarR.position.set(1.12, 1.66, 2.61);
  rearPillarR.castShadow = true;
  root.add(rearPillarR);

  const rearHeader = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.22, 0.14), bodyWhiteMat);
  rearHeader.position.set(0, 2.64, 2.61);
  rearHeader.castShadow = true;
  root.add(rearHeader);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.18, 0.22), darkMetalMat);
  rearBumper.position.set(0, 0.48, 2.71);
  root.add(rearBumper);

  for (const sx of [-1.07, 1.07]) {
    const tailRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.28, 0.08),
      new THREE.MeshBasicMaterial({ color: '#ef4444' }),
    );
    tailRed.position.set(sx, 0.86, 2.66);
    root.add(tailRed);
    const tailAmber = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), amberMat);
    tailAmber.position.set(sx, 1.07, 2.66);
    root.add(tailAmber);
  }

  // 5. Openable Rear Double Doors (pivoted at X = ±1.10, Z = 2.65)
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.1, 1.62, 2.65);

  const doorGeo = new THREE.BoxGeometry(1.05, 1.9, 0.08);
  const leftDoorMesh = new THREE.Mesh(doorGeo, bodyWhiteMat);
  leftDoorMesh.position.set(0.525, 0, 0);
  leftDoorMesh.castShadow = true;
  leftDoorPivot.add(leftDoorMesh);

  const doorWinGeo = new THREE.BoxGeometry(0.62, 0.62, 0.1);
  const leftDoorWin = new THREE.Mesh(doorWinGeo, glassMat);
  leftDoorWin.position.set(0.525, 0.36, 0);
  leftDoorPivot.add(leftDoorWin);

  const leftDoorStripe = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.095), stripeRedMat);
  leftDoorStripe.position.set(0.525, -0.35, 0);
  leftDoorPivot.add(leftDoorStripe);
  const leftDoorMarking = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.36),
    new THREE.MeshBasicMaterial({ map: createRearMarkingTexture('108'), transparent: true }),
  );
  leftDoorMarking.position.set(0.525, -0.69, 0.052);
  leftDoorPivot.add(leftDoorMarking);
  root.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.1, 1.62, 2.65);

  const rightDoorMesh = new THREE.Mesh(doorGeo, bodyWhiteMat);
  rightDoorMesh.position.set(-0.525, 0, 0);
  rightDoorMesh.castShadow = true;
  rightDoorPivot.add(rightDoorMesh);

  const rightDoorWin = new THREE.Mesh(doorWinGeo, glassMat);
  rightDoorWin.position.set(-0.525, 0.36, 0);
  rightDoorPivot.add(rightDoorWin);

  const rightDoorStripe = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.095), stripeRedMat);
  rightDoorStripe.position.set(-0.525, -0.35, 0);
  rightDoorPivot.add(rightDoorStripe);
  const rightDoorMarking = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.36),
    new THREE.MeshBasicMaterial({ map: createRearMarkingTexture('AMBULANCE'), transparent: true }),
  );
  rightDoorMarking.position.set(-0.525, -0.69, 0.052);
  rightDoorPivot.add(rightDoorMarking);
  root.add(rightDoorPivot);

  let targetDoorAngle = (122 * Math.PI) / 180;
  let currentDoorAngle = targetDoorAngle;
  leftDoorPivot.rotation.y = -currentDoorAngle;
  rightDoorPivot.rotation.y = currentDoorAngle;

  // 6. Wheels (shared geometries + 5-spoke alloy rim detail)
  const tireMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.78 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.88 });
  const tireGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.25, 24);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.265, 16);
  const hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.275, 12);
  const spokeGeo = new THREE.BoxGeometry(0.28, 0.04, 0.44);
  const wheelGroups: THREE.Group[] = [];

  function createWheel(x: number, z: number) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);

    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);

    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(spokeGeo, darkMetalMat);
      spoke.rotation.x = (i * Math.PI) / 3;
      wg.add(spoke);
    }

    const hub = new THREE.Mesh(hubGeo, darkMetalMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);

    wg.position.set(x, 0.4, z);
    wheelGroups.push(wg);
    return wg;
  }

  root.add(createWheel(-1.05, -2.35));
  root.add(createWheel(1.05, -2.35));
  root.add(createWheel(-1.05, 1.55));
  root.add(createWheel(1.05, 1.55));

  // 7. Interior Bulkhead, Cabinetry, Oxygen/Extinguisher Details & Stretcher
  const bulkhead = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 0.08), bodyWhiteMat);
  bulkhead.position.set(0, 1.65, -1.2);
  bulkhead.castShadow = true;
  bulkhead.receiveShadow = true;
  root.add(bulkhead);

  const interiorLight = new THREE.PointLight('#e0f7ff', 2.4, 7.5);
  interiorLight.position.set(0, 2.45, 0.65);
  root.add(interiorLight);

  // Fixed simulated scanner gantry; the animated scan arch travels inside this cabin-mounted frame.
  const scannerFrame = new THREE.Group();
  scannerFrame.name = 'SimulatedCabinScanner';
  scannerFrame.userData = { id: 'SIMULATED_SCANNER' };
  const scannerFrameMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.28,
    metalness: 0.55,
    roughness: 0.3,
  });
  const scannerArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.035, 10, 32),
    scannerFrameMat,
  );
  scannerArch.position.set(-0.3, 1.38, 0.08);
  scannerArch.scale.set(1.12, 1, 1);
  scannerFrame.add(scannerArch);
  for (const x of [-0.84, 0.24]) {
    const guideRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.045, 1.68),
      chromeMat,
    );
    guideRail.position.set(x, 1.38, 0.08);
    scannerFrame.add(guideRail);
    for (const z of [-0.76, 0.92]) {
      const support = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.62, 0.045),
        scannerFrameMat,
      );
      support.position.set(x, 1.03, z);
      scannerFrame.add(support);
    }
  }
  root.add(scannerFrame);

  const ledStripGeo = new THREE.BoxGeometry(0.08, 0.04, 3.2);
  const ledStripL = new THREE.Mesh(ledStripGeo, cyanAccentMat);
  ledStripL.position.set(-0.62, 2.58, 0.65);
  root.add(ledStripL);
  const ledStripR = ledStripL.clone();
  ledStripR.position.x = 0.62;
  root.add(ledStripR);

  // Matched 1:1 Ambulance Medical Bay Cabinetry & Hardware Mounting Channels
  // Lower Countertop Cabinet (X=-1.08..-0.72, top surface Y=1.24 flush with stretcher mattress, length Z=-1.12..+1.92)
  const lowerCab = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.59, 3.04), cabinetMat);
  lowerCab.position.set(-0.9, 0.945, 0.4);
  lowerCab.castShadow = true;
  lowerCab.receiveShadow = true;
  root.add(lowerCab);

  // Stainless medical counter lip at Y=1.24 for Below-tier instruments
  const counterTopMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.28, metalness: 0.35 });
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.025, 3.04), counterTopMat);
  counterTop.position.set(-0.895, 1.24, 0.4);
  root.add(counterTop);

  // Horizontal aluminum DIN equipment rail at Y=1.64 for Above-tier wall instruments (L1..L5)
  const wallDinRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 2.32), chromeMat);
  wallDinRail.position.set(-1.05, 1.64, 0.04);
  root.add(wallDinRail);

  // Under-stretcher center bay plate for Below-cot Active Warming Controller (X=-0.30)
  const underCotPlate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.015, 0.44), chromeMat);
  underCotPlate.position.set(-0.3, 0.658, 0.22);
  root.add(underCotPlate);

  // Right bulkhead equipment shelf at Y=1.60 (above oxygen cylinders)
  const bulkheadShelf = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.28), counterTopMat);
  bulkheadShelf.position.set(0.82, 1.6, -0.92);
  root.add(bulkheadShelf);

  const upperCab = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.44, 2.85), cabinetMat);
  upperCab.position.set(-0.93, 2.36, 0.32);
  root.add(upperCab);

  const upperCabFaceX = -0.76;
  const upperCabAccent = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 2.76), trimBlueMat);
  upperCabAccent.position.set(upperCabFaceX, 2.55, 0.32);
  root.add(upperCabAccent);
  for (const z of [-0.38, 0.34, 1.06]) {
    const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.36, 0.018), chromeMat);
    doorSeam.position.set(upperCabFaceX, 2.36, z);
    root.add(doorSeam);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, 0.12), chromeMat);
    handle.position.set(upperCabFaceX + 0.015, 2.23, z - 0.25);
    root.add(handle);
  }

  const crossTex = createCrossTexture();
  const innerCross = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.28),
    new THREE.MeshBasicMaterial({ map: crossTex }),
  );
  innerCross.rotation.y = Math.PI / 2;
  innerCross.position.set(-1.05, 2.1, 2.15);
  root.add(innerCross);

  const extinguisher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.42, 14),
    stripeRedMat,
  );
  extinguisher.position.set(-0.88, 0.86, 2.22);
  root.add(extinguisher);

  const wallScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.48),
    new THREE.MeshBasicMaterial({ map: createWallScreenTexture() }),
  );
  wallScreen.position.set(0, 1.95, -1.14);
  wallScreen.userData = { id: 'EDGE_COMPUTER' };
  root.add(wallScreen);

  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.7), trimBlueMat);
  seatBase.position.set(0.84, 0.86, -0.3);
  root.add(seatBase);

  // Stainless floor stretcher guide rails & overhead grab rail
  for (const rx of [-0.62, 0.02]) {
    const floorRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 3.2), chromeMat);
    floorRail.position.set(rx, 0.655, 0.85);
    root.add(floorRail);
  }
  const grabRail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.8, 10), chromeMat);
  grabRail.rotation.x = Math.PI / 2;
  grabRail.position.set(-0.28, 2.54, 0.65);
  root.add(grabRail);

  // Smart Stretcher / Gurney (1.92m x 0.68m ratio-matched cot at X = -0.30, Z = 0.25, mattress top Y = 1.24)
  const stretcher = new THREE.Group();
  stretcher.name = 'SmartStretcher';
  stretcher.userData = { id: 'STRETCHER' };

  const gurneyFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.075, 1.92), chromeMat);
  gurneyFrame.position.set(-0.3, 1.06, 0.25);
  gurneyFrame.castShadow = true;
  stretcher.add(gurneyFrame);

  for (const dx of [-0.3, 0.3]) {
    for (const dz of [-0.76, 0.76]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 10), chromeMat);
      leg.position.set(-0.3 + dx, 0.85, 0.25 + dz);
      stretcher.add(leg);

      const casterWheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.035, 16),
        darkMetalMat,
      );
      casterWheel.rotation.z = Math.PI / 2;
      casterWheel.position.set(-0.3 + dx, 0.64, 0.25 + dz);
      stretcher.add(casterWheel);
    }
  }

  const mattressMat = new THREE.MeshStandardMaterial({ color: '#f47c4b', roughness: 0.68 });
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 1.88), mattressMat);
  mattress.position.set(-0.3, 1.17, 0.25);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  stretcher.add(mattress);

  const mattressPipingMat = new THREE.MeshStandardMaterial({ color: '#d95635', roughness: 0.6 });
  for (const sx of [-0.63, 0.03]) {
    const piping = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.025, 1.72), mattressPipingMat);
    piping.position.set(sx, 1.18, 0.25);
    stretcher.add(piping);
  }

  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.075, 0.28),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 }),
  );
  pillow.position.set(-0.3, 1.27, -0.5);
  stretcher.add(pillow);

  const restraintMat = new THREE.MeshStandardMaterial({ color: '#eab54d', roughness: 0.58 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.32, metalness: 0.45 });
  for (const z of [-0.08, 0.46, 0.91]) {
    const restraint = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.035, 0.09), restraintMat);
    restraint.position.set(-0.3, 1.48, z);
    stretcher.add(restraint);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.075), buckleMat);
    buckle.position.set(-0.3, 1.505, z);
    stretcher.add(buckle);
  }

  const railMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.75, roughness: 0.25 });
  for (const sx of [-0.64, 0.04]) {
    const railTop = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.15, 10), railMat);
    railTop.rotation.x = Math.PI / 2;
    railTop.position.set(sx, 1.43, 0.18);
    stretcher.add(railTop);

    for (const z of [-0.38, 0.74]) {
      const railSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), railMat);
      railSupport.position.set(sx, 1.33, z);
      stretcher.add(railSupport);
    }
  }

  for (const sx of [-0.58, -0.02]) {
    const lowerFrameRail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.55, 10), chromeMat);
    lowerFrameRail.rotation.x = Math.PI / 2;
    lowerFrameRail.position.set(sx, 0.77, 0.25);
    stretcher.add(lowerFrameRail);
  }

  // Floor lock indicator near rear of gurney
  const lockMat = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.3 });
  const lockLatch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.12), lockMat);
  lockLatch.position.set(-0.3, 0.67, 1.18);
  root.add(lockLatch);

  root.add(stretcher);

  let cutawayEnabled = true;
  let targetStretcherZ = 0;
  let currentStretcherZ = 0;
  let stretcherLoading = false;
  let stretcherLoadElapsed = 0;
  const STRETCHER_LOAD_DURATION = 3.0;
  let onStretcherLoadedCb: (() => void) | undefined;
  let stretcherDeployElapsed = 0;
  let onStretcherDeployedCb: (() => void) | undefined;
  const STRETCHER_DEPLOY_DURATION = 2.6;

  function computeStretcherOffsetY(offsetZ: number) {
    // Outside bay floor is Y=0.03, cabin floor is Y=0.65; ramp slopes Z=4.15 -> 2.65
    if (offsetZ <= 1.55) return 0;
    const t = Math.min(1, (offsetZ - 1.55) / 1.85);
    return -t * 0.56;
  }

  function setCutaway(enabled: boolean) {
    cutawayEnabled = enabled;
    const targetMat = enabled ? bodyCutawayMat : bodyWhiteMat;
    cutawayMeshes.forEach((m) => {
      m.material = targetMat;
      m.castShadow = !enabled;
    });
    rightLiveryPlane.visible = !enabled;
    rightLiveryMat.opacity = enabled ? 0 : 1;
    rightLiveryMat.depthWrite = !enabled;
  }

  setCutaway(true);

  function setDoorsOpen(open: boolean) {
    targetDoorAngle = open ? (122 * Math.PI) / 180 : 0;
    rampParts.forEach((part) => {
      part.visible = open;
    });
  }

  function setStretcherExtended(extended: boolean, immediate = false) {
    stretcherLoading = false;
    onStretcherLoadedCb = undefined;
    onStretcherDeployedCb = undefined;
    targetStretcherZ = extended ? 3.4 : 0;
    if (immediate) {
      currentStretcherZ = targetStretcherZ;
      stretcher.position.z = currentStretcherZ;
      stretcher.position.y = computeStretcherOffsetY(currentStretcherZ);
    }
  }

  function setStretcherLocked(locked: boolean) {
    lockMat.color.setHex(locked ? 0x10b981 : 0xf59e0b);
  }

  function startStretcherLoad(onLoaded?: () => void) {
    onStretcherDeployedCb = undefined;
    onStretcherLoadedCb = onLoaded;
    stretcherLoading = true;
    stretcherLoadElapsed = 0;
    currentStretcherZ = 3.4;
    targetStretcherZ = 0;
    stretcher.position.z = currentStretcherZ;
    stretcher.position.y = computeStretcherOffsetY(currentStretcherZ);
    setStretcherLocked(false);
  }

  function startStretcherDeploy(onDeployed: () => void) {
    onStretcherLoadedCb = undefined;
    onStretcherDeployedCb = onDeployed;
    stretcherLoading = true;
    stretcherDeployElapsed = 0;
    currentStretcherZ = 0;
    targetStretcherZ = 3.4;
    stretcher.position.z = currentStretcherZ;
    stretcher.position.y = computeStretcherOffsetY(currentStretcherZ);
    setStretcherLocked(false);
  }

  function update(
    dt: number,
    elapsed: number,
    isCriticalAlert: boolean,
    strobeActive = true,
    wheelSpinSpeed = 0,
  ) {
    currentDoorAngle += (targetDoorAngle - currentDoorAngle) * Math.min(1, dt * 5);
    leftDoorPivot.rotation.y = -currentDoorAngle;
    rightDoorPivot.rotation.y = currentDoorAngle;

    if (stretcherLoading && onStretcherDeployedCb) {
      stretcherDeployElapsed += dt;
      const t = Math.min(stretcherDeployElapsed / STRETCHER_DEPLOY_DURATION, 1);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      currentStretcherZ = THREE.MathUtils.lerp(0, 3.4, ease);
      if (t >= 1) {
        stretcherLoading = false;
        currentStretcherZ = 3.4;
        const cb = onStretcherDeployedCb;
        onStretcherDeployedCb = undefined;
        cb?.();
      }
    } else if (stretcherLoading) {
      stretcherLoadElapsed += dt;
      const t = Math.min(stretcherLoadElapsed / STRETCHER_LOAD_DURATION, 1);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      currentStretcherZ = THREE.MathUtils.lerp(3.4, 0, ease);
      if (t >= 1) {
        stretcherLoading = false;
        currentStretcherZ = 0;
        setStretcherLocked(true);
        const cb = onStretcherLoadedCb;
        onStretcherLoadedCb = undefined;
        cb?.();
      }
    } else {
      currentStretcherZ += (targetStretcherZ - currentStretcherZ) * Math.min(1, dt * 4.2);
    }

    stretcher.position.z = currentStretcherZ;
    stretcher.position.y = computeStretcherOffsetY(currentStretcherZ);

    if (wheelSpinSpeed !== 0) {
      wheelGroups.forEach((w) => {
        w.rotation.x += wheelSpinSpeed * dt;
      });
    }

    if (strobeActive || isCriticalAlert) {
      const strobeSpeed = isCriticalAlert ? 12 : 4.5;
      const pulse = Math.sin(elapsed * strobeSpeed);
      beaconRedMat.color.setHex(pulse > 0 ? 0xff2a2a : 0x551111);
      beaconBlueMat.color.setHex(pulse <= 0 ? 0x00e5ff : 0x0a3d52);
      blueBeaconMat.color.setHex(pulse > 0 ? 0x00e5ff : 0x0284c7);
      emergencySpotRed.intensity = pulse > 0 ? (isCriticalAlert ? 2.8 : 1.0) : 0.15;
      emergencySpotCyan.intensity = pulse <= 0 ? (isCriticalAlert ? 2.8 : 1.1) : 0.15;
    } else {
      beaconRedMat.color.setHex(0x661a1a);
      beaconBlueMat.color.setHex(0x0c4a6e);
      blueBeaconMat.color.setHex(0x0284c7);
      emergencySpotRed.intensity = 0.05;
      emergencySpotCyan.intensity = 0.15;
    }
  }

  return {
    root,
    setCutaway,
    setDoorsOpen,
    setStretcherExtended,
    startStretcherDeploy,
    setStretcherLocked,
    startStretcherLoad,
    isCutaway: () => cutawayEnabled,
    isStretcherLoading: () => stretcherLoading,
    getStretcherOffsetZ: () => currentStretcherZ,
    getStretcherOffsetY: () => computeStretcherOffsetY(currentStretcherZ),
    update,
  };
}
