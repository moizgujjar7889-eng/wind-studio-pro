import * as THREE from 'three';
import {
  DressStyle,
  ExpressionMode,
  ModelProfile,
  WindDirection,
} from '../data/studioCatalog';
import { getDressTexture } from './textures';

export interface Character3DHandle {
  group: THREE.Group;
  update: (
    elapsed: number,
    dt: number,
    wind: number,
    windDir: WindDirection,
    expression: ExpressionMode,
    dress: DressStyle
  ) => void;
  applyTheme: (model: ModelProfile, dress: DressStyle, maxAnisotropy: number) => void;
  setGazeTarget: (nx: number, ny: number) => void;
  triggerTapReaction: () => void;
  dispose: () => void;
}

export function createCharacter3D(
  model: ModelProfile,
  dress: DressStyle,
  maxAnisotropy = 4
): Character3DHandle {
  const group = new THREE.Group();
  group.name = 'BuiltinCharacter';

  // Simple stylized body (capsule-like) + head for demo when no custom model
  const bodyMat = new THREE.MeshStandardMaterial({
    color: model.skinBase,
    roughness: 0.55,
    metalness: 0.05,
  });
  const bodyGeo = new THREE.CapsuleGeometry(0.22, 0.85, 8, 16);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.85;
  body.castShadow = true;
  group.add(body);

  // Head
  const headGeo = new THREE.SphereGeometry(0.18, 24, 18);
  const head = new THREE.Mesh(headGeo, bodyMat.clone());
  head.position.y = 1.55;
  head.castShadow = true;
  group.add(head);

  // Hair cap
  const hairMat = new THREE.MeshStandardMaterial({
    color: model.hairPrimary,
    roughness: 0.7,
  });
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 1.62;
  hair.rotation.x = -0.15;
  group.add(hair);

  // Simple eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: model.eyeColor });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), eyeMat);
  leftEye.position.set(-0.06, 1.57, 0.15);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.06;
  group.add(leftEye, rightEye);

  // Lips
  const lipMat = new THREE.MeshBasicMaterial({ color: model.lipColor });
  const lips = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 4), lipMat);
  lips.scale.set(1.4, 0.35, 0.6);
  lips.position.set(0, 1.48, 0.155);
  group.add(lips);

  // Skirt / dress plane with wind simulation (simple cloth-like)
  const skirtMat = new THREE.MeshStandardMaterial({
    map: getDressTexture(dress, maxAnisotropy),
    side: THREE.DoubleSide,
    roughness: 0.45,
    metalness: 0.08,
  });
  const skirtGeo = new THREE.CylinderGeometry(0.28, 0.55, 0.7, 24, 4, true);
  const skirt = new THREE.Mesh(skirtGeo, skirtMat);
  skirt.position.y = 0.55;
  skirt.castShadow = true;
  group.add(skirt);

  // Store original positions for wind displacement
  const skirtPositions = skirtGeo.attributes.position;
  const originalSkirt = new Float32Array(skirtPositions.array as Float32Array);

  let gazeX = 0;
  let gazeY = 0;
  let tapTimer = 0;
  let currentDress = dress;
  let currentModel = model;

  const applyTheme = (m: ModelProfile, d: DressStyle, aniso: number) => {
    currentModel = m;
    currentDress = d;
    bodyMat.color.set(m.skinBase);
    (head.material as THREE.MeshStandardMaterial).color.set(m.skinBase);
    hairMat.color.set(m.hairPrimary);
    eyeMat.color.set(m.eyeColor);
    lipMat.color.set(m.lipColor);
    const tex = getDressTexture(d, aniso);
    skirtMat.map = tex;
    skirtMat.needsUpdate = true;
  };

  const update = (
    elapsed: number,
    dt: number,
    wind: number,
    windDir: WindDirection,
    expression: ExpressionMode,
    dressArg: DressStyle
  ) => {
    if (dressArg.id !== currentDress.id) {
      applyTheme(currentModel, dressArg, 4);
    }

    // Gentle idle breathing / sway
    const breath = Math.sin(elapsed * 1.6) * 0.008;
    body.scale.y = 1 + breath;
    head.position.y = 1.55 + breath * 0.5;

    // Wind on skirt
    const dirBias = windDir === 'left' ? -1 : windDir === 'right' ? 1 : 0;
    const pos = skirtPositions;
    for (let i = 0; i < pos.count; i++) {
      const ox = originalSkirt[i * 3];
      const oy = originalSkirt[i * 3 + 1];
      const oz = originalSkirt[i * 3 + 2];
      const heightFactor = (oy + 0.35) / 0.7; // 0 at top, 1 at bottom
      const flap =
        Math.sin(elapsed * 4.2 + oy * 8 + i * 0.3) * wind * 0.12 * heightFactor +
        dirBias * wind * 0.18 * heightFactor;
      pos.setXYZ(i, ox + flap, oy, oz + Math.cos(elapsed * 3.1 + i) * wind * 0.06 * heightFactor);
    }
    pos.needsUpdate = true;
    skirtGeo.computeVertexNormals();

    // Gaze / expression
    head.rotation.y = THREE.MathUtils.damp(head.rotation.y, gazeX * 0.35, 4, dt);
    head.rotation.x = THREE.MathUtils.damp(head.rotation.x, -gazeY * 0.2, 4, dt);

    if (expression === 'smile' || expression === 'auto') {
      lips.scale.y = 0.45 + Math.sin(elapsed * 2) * 0.05;
    } else if (expression === 'laugh') {
      lips.scale.set(1.6, 0.55, 0.7);
    } else if (expression === 'playful') {
      lips.scale.y = 0.4 + Math.sin(elapsed * 5) * 0.08;
    }

    if (tapTimer > 0) {
      tapTimer -= dt;
      head.rotation.z = Math.sin(tapTimer * 20) * 0.08;
    } else {
      head.rotation.z = THREE.MathUtils.damp(head.rotation.z, 0, 6, dt);
    }
  };

  return {
    group,
    update,
    applyTheme,
    setGazeTarget: (nx, ny) => {
      gazeX = nx;
      gazeY = ny;
    },
    triggerTapReaction: () => {
      tapTimer = 0.6;
    },
    dispose: () => {
      bodyGeo.dispose();
      headGeo.dispose();
      skirtGeo.dispose();
      bodyMat.dispose();
      hairMat.dispose();
      eyeMat.dispose();
      lipMat.dispose();
      skirtMat.dispose();
    },
  };
}
