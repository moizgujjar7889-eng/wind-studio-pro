import * as THREE from 'three';
import {
  DressStyle,
  ExpressionMode,
  ModelProfile,
  WindDirection,
} from '../data/studioCatalog';
import { getDressTexture } from './textures';

const RADIAL_SEGS = 48;
const HEIGHT_SEGS = 16;

interface SkirtColState {
  lift: number;
  velLift: number;
  flare: number;
  velFlare: number;
}

export interface Character3DHandle {
  group: THREE.Group;
  applyTheme: (model: ModelProfile, dress: DressStyle, maxAnisotropy: number) => void;
  triggerTapReaction: () => void;
  setGazeTarget: (nx: number, ny: number) => void;
  update: (
    time: number,
    dt: number,
    wind: number,
    windDir: WindDirection,
    exprMode: ExpressionMode,
    dress: DressStyle
  ) => void;
  dispose: () => void;
}

function createTaperedLimb(
  rBottom: number,
  rMid: number,
  rTop: number,
  length: number,
  segs = 18
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r =
      t < 0.5
        ? THREE.MathUtils.lerp(rBottom, rMid, Math.sin((t / 0.5) * Math.PI * 0.5))
        : THREE.MathUtils.lerp(rMid, rTop, (t - 0.5) / 0.5);
    pts.push(new THREE.Vector2(r, t * length));
  }
  return new THREE.LatheGeometry(pts, segs);
}

function createSculptedLeg(length: number): THREE.LatheGeometry {
  // Bottom = ankle (y=0), Top = upper thigh (y=length)
  const profile: [number, number][] = [
    [0.026, 0.0],
    [0.029, 0.08],
    [0.044, 0.25], // calf fullness
    [0.036, 0.42], // below knee
    [0.039, 0.49], // knee
    [0.048, 0.65], // mid thigh
    [0.062, 0.88], // upper thigh
    [0.066, 1.0],
  ];
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y * length));
  return new THREE.LatheGeometry(pts, 22);
}

function createSculptedTorso(): THREE.LatheGeometry {
  // y=0 is pelvis/hip, y=0.52 is base of neck
  const profile: [number, number][] = [
    [0.105, 0.0],
    [0.122, 0.06], // hip curve
    [0.092, 0.16], // narrow waist
    [0.104, 0.27], // ribcage
    [0.124, 0.37], // bust
    [0.114, 0.45], // upper chest
    [0.052, 0.51], // neck base
  ];
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  // Subtle anatomical Z flattening (wider X, trimmer front-back Z)
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const zScale = y > 0.31 && y < 0.42 ? 0.86 : 0.72;
    const xScale = y > 0.42 ? 1.15 : 1.08;
    pos.setX(i, pos.getX(i) * xScale);
    pos.setZ(i, pos.getZ(i) * zScale);
  }
  geo.computeVertexNormals();
  void pts;
  return geo;
}

export function createCharacter3D(
  initialModel: ModelProfile,
  initialDress: DressStyle,
  maxAnisotropy: number
): Character3DHandle {
  const group = new THREE.Group();

  // Materials (mutated cleanly on model/dress switch)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: initialModel.skinBase,
    roughness: 0.54,
    metalness: 0.0,
    sheen: 0.25,
    sheenColor: new THREE.Color(initialModel.skinHighlight),
  });
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: initialModel.lipColor,
    roughness: 0.32,
    clearcoat: 0.4,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: '#e86f7c',
    roughness: 0.8,
    transparent: true,
    opacity: 0.28,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: initialModel.hairPrimary,
    roughness: 0.42,
    metalness: 0.08,
    sheen: 0.6,
    sheenColor: new THREE.Color(initialModel.hairHighlight),
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: initialModel.eyeColor,
    roughness: 0.25,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xfdfdfd,
    roughness: 0.2,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x110e10 });
  const browMat = new THREE.MeshStandardMaterial({
    color: initialModel.hairShadow,
    roughness: 0.65,
  });

  const dressMat = new THREE.MeshPhysicalMaterial({
    map: getDressTexture(initialDress, maxAnisotropy),
    roughness: 0.48,
    metalness: 0.02,
    sheen: 0.85,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(initialDress.highlightColor),
    side: THREE.DoubleSide,
  });
  const bodiceMat = new THREE.MeshPhysicalMaterial({
    map: getDressTexture(initialDress, maxAnisotropy),
    roughness: 0.5,
    sheen: 0.7,
    sheenColor: new THREE.Color(initialDress.highlightColor),
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: initialDress.accentColor,
    roughness: 0.4,
    metalness: 0.05,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: initialDress.shortsColor,
    roughness: 0.72,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: initialDress.shoeColor,
    roughness: 0.35,
    metalness: 0.1,
  });

  // 1. HIERARCHICAL SKELETON RIG (Root at y=0)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.86, 0);
  group.add(pelvis);

  // Legs (grounded from hip y=0.86 down to floor y=0)
  const legGeo = createSculptedLeg(0.8);
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.072, 0.02, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, skinMat);
  leftLegMesh.position.y = -0.8;
  leftLegMesh.castShadow = true;
  leftLegMesh.receiveShadow = true;
  leftLegPivot.add(leftLegMesh);
  pelvis.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.072, 0.02, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, skinMat);
  rightLegMesh.position.y = -0.8;
  rightLegMesh.castShadow = true;
  rightLegMesh.receiveShadow = true;
  rightLegPivot.add(rightLegMesh);
  pelvis.add(rightLegPivot);

  // Sculpted 3D Heeled Sandals grounded flush at y = 0
  const buildShoe = (xOffset: number) => {
    const shoe = new THREE.Group();
    shoe.position.set(xOffset, 0, 0.015);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.016, 0.175), shoeMat);
    sole.position.set(0, 0.008, 0.025);
    sole.rotation.x = 0.14;
    sole.castShadow = true;
    shoe.add(sole);

    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.068, 10), shoeMat);
    heel.position.set(0, 0.034, -0.045);
    heel.castShadow = true;
    shoe.add(heel);

    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 16, Math.PI), shoeMat);
    strap.position.set(0, 0.028, 0.055);
    shoe.add(strap);

    const ankleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.006, 8, 18), shoeMat);
    ankleStrap.rotation.x = Math.PI / 2;
    ankleStrap.position.set(0, 0.088, -0.015);
    shoe.add(ankleStrap);

    group.add(shoe);
    return shoe;
  };
  buildShoe(-0.074);
  buildShoe(0.074);

  // Modest Safety Shorts beneath skirt
  const shortsGroup = new THREE.Group();
  const shortPelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.125, 0.11, 22),
    shortsMat
  );
  shortPelvis.scale.set(1.06, 1, 0.78);
  shortPelvis.position.y = -0.02;
  shortsGroup.add(shortPelvis);
  for (const sx of [-0.07, 0.07]) {
    const legShort = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.061, 0.11, 18), shortsMat);
    legShort.position.set(sx, -0.09, 0);
    shortsGroup.add(legShort);
  }
  pelvis.add(shortsGroup);

  // Spine & Upper Body
  const spine = new THREE.Group();
  spine.position.set(0, 0.02, 0);
  pelvis.add(spine);

  const torsoGeo = createSculptedTorso();
  const torsoSkin = new THREE.Mesh(torsoGeo, skinMat);
  torsoSkin.castShadow = true;
  torsoSkin.receiveShadow = true;
  spine.add(torsoSkin);

  // Fitted 3D Dress Bodice & Waistband
  const bodiceGeo = createSculptedTorso();
  const bPos = bodiceGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    const y = bPos.getY(i);
    if (y > 0.39) {
      // Trim neckline neatly above bust
      bPos.setY(i, 0.39);
      bPos.setX(i, bPos.getX(i) * 0.85);
      bPos.setZ(i, bPos.getZ(i) * 0.85);
    } else if (y < 0.12) {
      bPos.setY(i, 0.12);
    }
    // Offset slightly outside skin
    bPos.setX(i, bPos.getX(i) * 1.045);
    bPos.setZ(i, bPos.getZ(i) * 1.045);
  }
  bodiceGeo.computeVertexNormals();
  const bodiceMesh = new THREE.Mesh(bodiceGeo, bodiceMat);
  bodiceMesh.castShadow = true;
  spine.add(bodiceMesh);

  // Dress Straps (halter/shoulder)
  const strapGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.18, 8);
  for (const sx of [-0.072, 0.072]) {
    const strap = new THREE.Mesh(strapGeo, accentMat);
    strap.position.set(sx, 0.44, 0.02);
    strap.rotation.z = sx < 0 ? -0.35 : 0.35;
    strap.rotation.x = -0.25;
    spine.add(strap);
  }

  // Waistband Sash + Fluttering 3D Ribbon Tails
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.014, 10, 28), accentMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.04, 0.76, 1);
  belt.position.y = 0.145;
  spine.add(belt);

  const ribbonPivot = new THREE.Group();
  ribbonPivot.position.set(0.088, 0.14, 0.055);
  const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.17, 0.004), accentMat);
  ribbon1.position.y = -0.085;
  const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.004), accentMat);
  ribbon2.position.set(0.012, -0.07, 0.005);
  ribbon2.rotation.z = 0.18;
  ribbonPivot.add(ribbon1, ribbon2);
  spine.add(ribbonPivot);

  // 2. REAL-TIME 3D VERTEX-SIMULATED CLOTH FROCK SKIRT (48 radial x 16 height rings)
  const skirtPivot = new THREE.Group();
  skirtPivot.position.set(0, 0.14, 0);
  spine.add(skirtPivot);

  const cols = RADIAL_SEGS + 1;
  const rows = HEIGHT_SEGS + 1;
  const skirtGeo = new THREE.BufferGeometry();
  const vertCount = cols * rows;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const v = r / HEIGHT_SEGS; // 0 = waist, 1 = hem
    for (let c = 0; c < cols; c++) {
      const u = c / RADIAL_SEGS;
      const idx = r * cols + c;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = 1 - v;
    }
  }
  for (let r = 0; r < HEIGHT_SEGS; r++) {
    for (let c = 0; c < RADIAL_SEGS; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }
  skirtGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  skirtGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  skirtGeo.setIndex(indices);

  const skirtMesh = new THREE.Mesh(skirtGeo, dressMat);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  skirtPivot.add(skirtMesh);

  const skirtCols: SkirtColState[] = Array.from({ length: RADIAL_SEGS }, () => ({
    lift: 0,
    velLift: 0,
    flare: 0,
    velFlare: 0,
  }));

  // 3. NECK, SCULPTED 3D HEAD, BLINKING EYES, EXPRESSIVE LIPS & FLOWING 3D HAIR
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.11, 18), skinMat);
  neck.position.set(0, 0.54, 0);
  neck.castShadow = true;
  spine.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.65, 0.008);
  spine.add(headPivot);

  // Sculpted head sphere -> oval jawline/chin
  const headGeo = new THREE.SphereGeometry(0.102, 28, 24);
  const hPos = headGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    const x = hPos.getX(i);
    const y = hPos.getY(i);
    const z = hPos.getZ(i);
    const jawTaper = y < 0 ? 1 + y * 2.2 : 1;
    hPos.setXYZ(i, x * 0.88 * Math.max(0.65, jawTaper), y * 1.08, z * 0.94);
  }
  headGeo.computeVertexNormals();
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  // Subtle sculpted nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.032, 10), skinMat);
  nose.position.set(0, -0.008, 0.098);
  nose.rotation.x = Math.PI * 0.36;
  headPivot.add(nose);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), skinMat);
    ear.scale.set(0.45, 1.1, 0.7);
    ear.position.set(side * 0.088, -0.006, -0.005);
    headPivot.add(ear);
  }

  // Cheeks blush
  const cheekBlushes: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), blushMat);
    blush.scale.set(1.1, 0.65, 0.35);
    blush.position.set(side * 0.046, -0.024, 0.082);
    headPivot.add(blush);
    cheekBlushes.push(blush);
  }

  // Eyes (3D sclera + iris + pupil + blinking upper eyelid + eyebrows)
  const eyelids: THREE.Mesh[] = [];
  const pupils: THREE.Mesh[] = [];
  const brows: THREE.Mesh[] = [];

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.034, 0.014, 0.082);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 16, 14), scleraMat);
    sclera.scale.set(1.1, 0.85, 0.65);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 14, 12), irisMat);
    iris.scale.set(1, 1, 0.5);
    iris.position.z = 0.0078;
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 12, 10), pupilMat);
    pupil.scale.set(1, 1, 0.45);
    pupil.position.z = 0.011;
    eyeGroup.add(pupil);
    pupils.push(pupil);

    // Blinking upper eyelid cap
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0168, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      skinMat
    );
    lid.scale.set(1.12, 0.88, 0.72);
    lid.rotation.x = -Math.PI * 0.36;
    eyeGroup.add(lid);
    eyelids.push(lid);

    // Eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.0045, 0.006), browMat);
    brow.position.set(0, 0.024, 0.008);
    brow.rotation.z = side * -0.08;
    eyeGroup.add(brow);
    brows.push(brow);

    headPivot.add(eyeGroup);
  }

  // Expressive 3D Lips (Upper + Lower lip curve + open mouth dark cavity for laughing/surprise)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.048, 0.085);
  const mouthCurve = new THREE.Mesh(
    new THREE.TorusGeometry(0.016, 0.0038, 8, 16, Math.PI),
    lipMat
  );
  mouthCurve.rotation.z = Math.PI;
  mouthGroup.add(mouthCurve);

  const mouthOpenCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x731d2b })
  );
  mouthOpenCavity.scale.set(1.1, 0.01, 0.45);
  mouthOpenCavity.position.set(0, -0.004, -0.001);
  mouthGroup.add(mouthOpenCavity);
  headPivot.add(mouthGroup);

  // Sculpted 3D Hair Crown + Multi-Lock Flowing Strands
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.107, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCrown.scale.set(0.92, 1.06, 0.98);
  hairCrown.rotation.x = -0.22;
  hairCrown.castShadow = true;
  headPivot.add(hairCrown);

  const hairStrandsGroup = new THREE.Group();
  headPivot.add(hairStrandsGroup);
  const hairStrands: { mesh: THREE.Mesh; baseRotX: number; baseRotZ: number; side: number }[] = [];

  const rebuildHair = (style: ModelProfile['hairStyle']) => {
    while (hairStrandsGroup.children.length > 0) {
      const child = hairStrandsGroup.children[0] as THREE.Mesh;
      child.geometry.dispose();
      hairStrandsGroup.remove(child);
    }
    hairStrands.length = 0;

    const count = style === 'high-ponytail' ? 7 : 12;
    const strandLen =
      style === 'long-waves'
        ? 0.44
        : style === 'layered-auburn'
          ? 0.31
          : style === 'high-ponytail'
            ? 0.36
            : 0.23;

    for (let i = 0; i < count; i++) {
      const angle =
        style === 'high-ponytail'
          ? Math.PI + (i / (count - 1) - 0.5) * 0.9
          : Math.PI * 0.52 + (i / (count - 1)) * Math.PI * 0.96;

      const geo = new THREE.ConeGeometry(0.032, strandLen, 10);
      geo.translate(0, -strandLen * 0.5, 0);
      geo.rotateX(Math.PI); // tip pointing downward
      // Re-orient so tip points down cleanly
      const strandGeo = new THREE.CylinderGeometry(0.028, 0.009, strandLen, 10);
      strandGeo.translate(0, -strandLen * 0.5, 0);
      geo.dispose();

      const mesh = new THREE.Mesh(strandGeo, hairMat);
      mesh.castShadow = true;

      if (style === 'high-ponytail') {
        mesh.position.set((i - 3) * 0.011, 0.06, -0.095);
        mesh.rotation.x = 0.35 + (i % 2) * 0.08;
        mesh.rotation.z = (i - 3) * 0.06;
      } else {
        const rad = 0.092;
        mesh.position.set(Math.cos(angle) * rad * 0.9, 0.01, Math.sin(angle) * rad * 0.9);
        mesh.rotation.z = -Math.cos(angle) * 0.16;
        mesh.rotation.x = 0.12;
      }

      hairStrandsGroup.add(mesh);
      hairStrands.push({
        mesh,
        baseRotX: mesh.rotation.x,
        baseRotZ: mesh.rotation.z,
        side: Math.sign(mesh.position.x),
      });
    }
  };
  rebuildHair(initialModel.hairStyle);

  // 4. ARTICULATED 3D ARMS, ELBOWS & HANDS (reaches down to hold/stop frock hem!)
  const upperArmGeo = createTaperedLimb(0.031, 0.033, 0.036, 0.25);
  upperArmGeo.translate(0, -0.25, 0); // pivot at shoulder top
  const forearmGeo = createTaperedLimb(0.022, 0.026, 0.03, 0.23);
  forearmGeo.translate(0, -0.23, 0); // pivot at elbow

  const createArmRig = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.15, 0.45, 0.0);
    spine.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, skinMat);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.25, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.23, 0);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), skinMat);
    palm.scale.set(0.85, 1.35, 0.55);
    palm.position.y = -0.025;
    hand.add(palm);
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = createArmRig(-1);
  const rightArm = createArmRig(1);

  // Simulation state
  let handHoldBlend = 0;
  let blinkTimer = 2.4;
  let blinkPhase = 0;
  let isBlinking = false;
  let tapReaction = 0;
  let gazeX = 0;
  let gazeY = 0;
  let prevWind = 0;

  return {
    group,
    applyTheme: (model: ModelProfile, dress: DressStyle, anisotropy: number) => {
      skinMat.color.set(model.skinBase);
      skinMat.sheenColor.set(model.skinHighlight);
      lipMat.color.set(model.lipColor);
      hairMat.color.set(model.hairPrimary);
      hairMat.sheenColor.set(model.hairHighlight);
      browMat.color.set(model.hairShadow);
      irisMat.color.set(model.eyeColor);
      rebuildHair(model.hairStyle);

      const tex = getDressTexture(dress, anisotropy);
      dressMat.map = tex;
      dressMat.sheenColor.set(dress.highlightColor);
      dressMat.needsUpdate = true;

      bodiceMat.map = tex;
      bodiceMat.sheenColor.set(dress.highlightColor);
      bodiceMat.needsUpdate = true;

      accentMat.color.set(dress.accentColor);
      shortsMat.color.set(dress.shortsColor);
      shoeMat.color.set(dress.shoeColor);

      group.scale.set(model.hipWidthScale, model.heightScale, model.hipWidthScale);
    },
    triggerTapReaction: () => {
      tapReaction = 1;
    },
    setGazeTarget: (nx: number, ny: number) => {
      gazeX = THREE.MathUtils.clamp(nx, -1, 1);
      gazeY = THREE.MathUtils.clamp(ny, -1, 1);
    },
    update: (time, dt, wind, windDir, exprMode, dress) => {
      const safeDt = Math.min(dt, 0.04);
      const dirBias = windDir === 'left' ? -1 : windDir === 'right' ? 1 : 0;

      // Living breathing & weight-shift posture
      const breath = Math.sin(time * 2.0);
      const sway = Math.sin(time * 0.9);
      pelvis.position.x = sway * 0.015 + dirBias * wind * 0.025;
      pelvis.rotation.z = sway * 0.02;
      spine.rotation.x = breath * 0.015 - wind * 0.045;
      spine.rotation.z = -sway * 0.018 + dirBias * wind * 0.05;

      if (tapReaction > 0) {
        tapReaction = Math.max(0, tapReaction - safeDt * 0.75);
      }

      // Head tilt & friendly gaze
      headPivot.rotation.y = THREE.MathUtils.lerp(
        headPivot.rotation.y,
        gazeX * 0.24 + sway * 0.05,
        1 - Math.exp(-6 * safeDt)
      );
      headPivot.rotation.x = THREE.MathUtils.lerp(
        headPivot.rotation.x,
        -gazeY * 0.14 + breath * 0.025 - wind * 0.05,
        1 - Math.exp(-6 * safeDt)
      );
      headPivot.rotation.z =
        sway * 0.04 + (tapReaction > 0 ? Math.sin(tapReaction * Math.PI) * -0.12 : 0);

      for (const p of pupils) {
        p.position.x = THREE.MathUtils.lerp(p.position.x, gazeX * 0.0032, 0.2);
        p.position.y = THREE.MathUtils.lerp(p.position.y, gazeY * 0.0022, 0.2);
      }

      // Blinking (natural + sudden gust trigger)
      if (wind - prevWind > 0.08 && !isBlinking && wind > 0.25) {
        isBlinking = true;
        blinkPhase = 0;
      }
      prevWind = wind;

      if (!isBlinking && time >= blinkTimer) {
        isBlinking = true;
        blinkPhase = 0;
      }
      if (isBlinking) {
        blinkPhase += safeDt / 0.15;
        if (blinkPhase >= 1) {
          isBlinking = false;
          blinkPhase = 0;
          blinkTimer = time + 2.2 + Math.random() * 2.5;
        }
      }
      const blinkAmount = isBlinking ? Math.sin(blinkPhase * Math.PI) : 0;

      // Facial expressions (eyes, brows, lips, blush)
      let activeExpr: 'smile' | 'playful' | 'surprise' | 'laugh' | 'wink' = 'smile';
      if (exprMode === 'auto') {
        if (tapReaction > 0.2) activeExpr = 'laugh';
        else if (wind > 0.72) activeExpr = 'laugh';
        else if (wind > 0.4) activeExpr = 'surprise';
        else if (wind > 0.14) activeExpr = 'playful';
        else activeExpr = 'smile';
      } else {
        activeExpr = exprMode;
      }

      eyelids.forEach((lid, idx) => {
        const winkClose = activeExpr === 'wink' && idx === 1 ? 0.88 : 0;
        const happySquint = activeExpr === 'laugh' && wind > 0.78 ? 0.55 : 0;
        const closeVal = Math.max(blinkAmount, winkClose, happySquint);
        lid.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.42, 0.08, closeVal);
      });

      brows.forEach((brow, idx) => {
        const side = idx === 0 ? -1 : 1;
        const lift = activeExpr === 'surprise' ? 0.006 : activeExpr === 'laugh' ? 0.003 : 0;
        brow.position.y = 0.024 + lift;
        brow.rotation.z = side * (activeExpr === 'surprise' ? 0.14 : -0.06);
      });

      blushMat.opacity = 0.22 + wind * 0.24 + (activeExpr === 'laugh' ? 0.14 : 0);

      if (activeExpr === 'surprise') {
        mouthCurve.scale.set(0.65, 1.3, 1);
        mouthOpenCavity.scale.set(0.75, 0.85, 0.45);
      } else if (activeExpr === 'laugh' || activeExpr === 'playful') {
        const openScale = activeExpr === 'laugh' ? 1.0 : 0.55;
        mouthCurve.scale.set(1.18, 1.15, 1);
        mouthOpenCavity.scale.set(1.15, openScale, 0.45);
      } else {
        mouthCurve.scale.set(1.0, 0.9, 1);
        mouthOpenCavity.scale.set(0.8, 0.01, 0.45);
      }

      // Smoothly transition arms from relaxed/wave pose down to holding the billowing 3D frock!
      const targetHold = wind > 0.11 ? THREE.MathUtils.clamp((wind - 0.11) / 0.28, 0, 1) : 0;
      handHoldBlend = THREE.MathUtils.lerp(handHoldBlend, targetHold, 1 - Math.exp(-8.5 * safeDt));

      const waveBlend = tapReaction > 0 ? Math.sin(tapReaction * Math.PI) : 0;
      const holdLiftTrack = wind * 0.18; // Hands follow slightly higher when gale pushes hard

      // Left arm (reaches forward/inward to press left-front skirt hem)
      leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(
        -0.18 + sway * 0.03,
        -0.38 - wind * 0.12,
        handHoldBlend
      );
      leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(
        0.06,
        -0.46 - holdLiftTrack,
        handHoldBlend
      );
      leftArm.elbow.rotation.x = THREE.MathUtils.lerp(-0.32, -0.58 - wind * 0.25, handHoldBlend);
      leftArm.elbow.rotation.z = THREE.MathUtils.lerp(0.14, 0.46, handHoldBlend);

      // Right arm (waves on tap when calm, or reaches down to hold right-front skirt hem!)
      const rIdleShoulderZ = THREE.MathUtils.lerp(
        0.18 - sway * 0.03,
        1.15 + Math.sin(time * 12) * 0.22,
        waveBlend
      );
      const rIdleElbowZ = THREE.MathUtils.lerp(-0.14, 0.95, waveBlend);
      rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(
        rIdleShoulderZ,
        0.38 + wind * 0.12,
        handHoldBlend
      );
      rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(
        0.06,
        -0.46 - holdLiftTrack,
        handHoldBlend
      );
      rightArm.elbow.rotation.x = THREE.MathUtils.lerp(-0.32, -0.58 - wind * 0.25, handHoldBlend);
      rightArm.elbow.rotation.z = THREE.MathUtils.lerp(rIdleElbowZ, -0.46, handHoldBlend);

      // Ribbon & Hair 3D wind physics
      ribbonPivot.rotation.z = 0.08 + wind * 0.95 + Math.sin(time * 8.5) * wind * 0.35;
      ribbonPivot.rotation.x = wind * 0.45 + Math.cos(time * 6.5) * wind * 0.25;

      for (let i = 0; i < hairStrands.length; i++) {
        const hs = hairStrands[i];
        const flutter = Math.sin(time * 7.2 + i * 0.85) * wind * 0.22;
        hs.mesh.rotation.z =
          hs.baseRotZ + hs.side * wind * 0.42 + dirBias * wind * 0.55 + flutter;
        hs.mesh.rotation.x = hs.baseRotX + wind * 0.38 + Math.cos(time * 6 + i) * wind * 0.18;
      }

      // 3D SKIRT CLOTH SIMULATION (48 radial columns x 16 rings)
      const skirtLen = 0.51;
      const waistRx = 0.105;
      const waistRz = 0.082;

      for (let c = 0; c < RADIAL_SEGS; c++) {
        const theta = (c / RADIAL_SEGS) * Math.PI * 2; // 0 = +Z (front), PI/2 = +X (right)
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);

        // Front-left & front-right clamping zones where her 3D hands hold the skirt down
        const distLeftHand = Math.abs(Math.atan2(Math.sin(theta + 0.45), Math.cos(theta + 0.45)));
        const distRightHand = Math.abs(Math.atan2(Math.sin(theta - 0.45), Math.cos(theta - 0.45)));
        const handDist = Math.min(distLeftHand, distRightHand);
        const handClampMask = Math.exp(-Math.pow(handDist / 0.36, 2));
        const frontBridge = cosT > 0.65 ? 0.55 : 0;
        const handResistance = handHoldBlend * Math.max(handClampMask * 0.72, frontBridge);

        // Directional wind boost across sides
        const dirFactor =
          dirBias === 0
            ? 1.0
            : 1.0 + dirBias * sinT * 0.35;

        const ripple =
          Math.sin(time * dress.flutterFreq + c * 0.65 - dirBias * time * 3.0) * 0.14 +
          Math.cos(time * (dress.flutterFreq * 1.4) - c * 0.9) * 0.08;

        const rawLift = Math.pow(wind, 1.15) * dress.liftSensitivity * dirFactor;
        const targetLift = THREE.MathUtils.clamp(
          rawLift * (1 - handResistance * 0.64) + ripple * wind * (1 - handResistance * 0.35),
          0,
          0.95
        );
        const targetFlare =
          0.19 * dress.flareSpread +
          targetLift * 0.32 * dress.flareSpread +
          Math.sin(time * dress.flutterFreq * 0.8 + c * 0.5) * wind * 0.06;

        const col = skirtCols[c];
        col.velLift += (targetLift - col.lift) * 62 * safeDt;
        col.velLift *= Math.exp(-7.5 * dress.damping * safeDt);
        col.lift = THREE.MathUtils.clamp(col.lift + col.velLift * safeDt, -0.02, 1.0);

        col.velFlare += (targetFlare - col.flare) * 52 * safeDt;
        col.velFlare *= Math.exp(-7.2 * dress.damping * safeDt);
        col.flare = Math.max(0.14, col.flare + col.velFlare * safeDt);
      }

      // Write updated 3D vertex positions into BufferGeometry
      const posAttr = skirtGeo.attributes.position as THREE.BufferAttribute;
      for (let r = 0; r < rows; r++) {
        const v = r / HEIGHT_SEGS; // 0 = waist, 1 = hem
        const curveWeight = Math.pow(v, 1.18);
        for (let c = 0; c < cols; c++) {
          const colIdx = c % RADIAL_SEGS;
          const col = skirtCols[colIdx];
          const theta = (colIdx / RADIAL_SEGS) * Math.PI * 2;
          const sinT = Math.sin(theta);
          const cosT = Math.cos(theta);

          // Pleat micro-folds around circumference
          const pleatDepth =
            dress.skirtPattern === 'pleats'
              ? Math.sin(colIdx * 1.57) * 0.014 * v
              : Math.sin(colIdx * 0.85 + time * 3 * wind) * 0.008 * v;

          const radX = THREE.MathUtils.lerp(waistRx, waistRx + col.flare + pleatDepth, curveWeight);
          const radZ = THREE.MathUtils.lerp(waistRz, waistRz + col.flare * 0.92 + pleatDepth, curveWeight);

          const windPushX = dirBias * wind * 0.16 * curveWeight;
          const x = sinT * radX + windPushX;
          const z = cosT * radZ;

          // Lift raises the lower skirt rings upward gracefully
          const liftY = col.lift * skirtLen * 0.56 * Math.pow(v, 1.12);
          const y = -v * skirtLen + liftY;

          const idx = r * cols + c;
          posAttr.setXYZ(idx, x, y, z);
        }
      }
      posAttr.needsUpdate = true;
      skirtGeo.computeVertexNormals();
    },
    dispose: () => {
      legGeo.dispose();
      torsoGeo.dispose();
      bodiceGeo.dispose();
      strapGeo.dispose();
      skirtGeo.dispose();
      headGeo.dispose();
      upperArmGeo.dispose();
      forearmGeo.dispose();
      skinMat.dispose();
      lipMat.dispose();
      blushMat.dispose();
      hairMat.dispose();
      irisMat.dispose();
      scleraMat.dispose();
      pupilMat.dispose();
      browMat.dispose();
      dressMat.dispose();
      bodiceMat.dispose();
      accentMat.dispose();
      shortsMat.dispose();
      shoeMat.dispose();
    },
  };
}
