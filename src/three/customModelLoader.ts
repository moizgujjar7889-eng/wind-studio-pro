import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DressStyle, ExpressionMode, WindDirection } from '../data/studioCatalog';
import { getDressTexture } from './textures';

export interface ImportedCharacterHandle {
  group: THREE.Group;
  fileName: string;
  animationNames: string[];
  activeAnimationIndex: number;
  hasSkirtOverlay: boolean;
  /** Separate clothing / accessory pieces found in the model (empty if it is one solid mesh) */
  outfitParts: { id: string; label: string; visible: boolean }[];
  setPartVisible: (id: string, visible: boolean) => void;
  setOutfitTint: (hex: string | null) => void;
  floorOffset: number;
  setFloorOffset: (offset: number) => void;
  setSkirtOverlay: (enabled: boolean, dress: DressStyle, maxAnisotropy: number) => void;
  setAnimationIndex: (idx: number) => void;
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

interface WindUniforms {
  uTime: { value: number };
  uWind: { value: number };
  uWindDir: { value: number };
  uHandHold: { value: number };
  uCharMinY: { value: number };
  uCharHeight: { value: number };
}

function findBone(
  root: THREE.Object3D,
  patterns: RegExp[],
  excludePattern = /twist|roll|end|nub|top|tip|helper|adjust|leaf/i
): THREE.Bone | null {
  const bones: THREE.Bone[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Bone).isBone || obj.type === 'Bone') {
      bones.push(obj as THREE.Bone);
    }
  });
  for (const rx of patterns) {
    const match = bones.find((b) => {
      const name = b.name || '';
      return rx.test(name) && !excludePattern.test(name);
    });
    if (match) return match;
  }
  return null;
}

function computeExactPosedBounds(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  let foundMesh = false;

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const pos = mesh.geometry?.attributes?.position as THREE.BufferAttribute | undefined;
    if (!pos || pos.count === 0) return;

    foundMesh = true;
    const isSkinned = (mesh as THREE.SkinnedMesh).isSkinnedMesh;
    const skinned = mesh as THREE.SkinnedMesh;
    const step = Math.max(1, Math.floor(pos.count / 1000));

    for (let i = 0; i < pos.count; i += step) {
      if (isSkinned && typeof skinned.getVertexPosition === 'function') {
        skinned.getVertexPosition(i, v);
        v.applyMatrix4(mesh.matrixWorld);
      } else {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      }
      if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) {
        box.expandByPoint(v);
      }
    }
  });

  if (!foundMesh || box.isEmpty()) {
    box.setFromObject(root);
  }
  return box;
}

type MeshCategory = 'skirt' | 'hair' | 'skin' | 'auto';

function attachWindShaderToMaterial(
  mat: THREE.Material,
  uniforms: WindUniforms,
  category: MeshCategory
) {
  if (!mat || (mat as { userData: Record<string, unknown> }).userData?.__breezeWindHooked) return;
  const stdMat = mat as THREE.MeshStandardMaterial;

  // Calibrate PBR envMapIntensity so Sketchfab/VRoid models aren't over-exposed/washed out
  if (typeof stdMat.envMapIntensity === 'number') {
    stdMat.envMapIntensity = Math.min(stdMat.envMapIntensity, 0.42);
  }

  // Skin/body/shoe meshes never deform as cloth
  if (category === 'skin') {
    stdMat.needsUpdate = true;
    return;
  }

  const supported =
    stdMat.isMeshStandardMaterial ||
    (mat as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial ||
    (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial ||
    (mat as THREE.MeshPhongMaterial).isMeshPhongMaterial ||
    (mat as THREE.MeshLambertMaterial).isMeshLambertMaterial;

  if (!supported) return;

  stdMat.userData.__breezeWindHooked = true;
  const catFlag = category === 'hair' ? 2 : category === 'skirt' ? 1 : 0;

  const prevOnBeforeCompile = stdMat.onBeforeCompile;
  stdMat.onBeforeCompile = (shader, renderer) => {
    if (prevOnBeforeCompile) {
      prevOnBeforeCompile.call(stdMat, shader, renderer);
    }
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;
    shader.uniforms.uWindDir = uniforms.uWindDir;
    shader.uniforms.uHandHold = uniforms.uHandHold;
    shader.uniforms.uCharMinY = uniforms.uCharMinY;
    shader.uniforms.uCharHeight = uniforms.uCharHeight;
    shader.uniforms.uWindCategory = { value: catFlag };

    shader.vertexShader =
      `
      uniform float uTime;
      uniform float uWind;
      uniform float uWindDir;
      uniform float uHandHold;
      uniform float uCharMinY;
      uniform float uCharHeight;
      uniform int uWindCategory;
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_BATCHING
        mvPosition = batchMatrix * mvPosition;
      #endif
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif

      vec4 breezeWorldPos = modelMatrix * mvPosition;
      float normH = clamp((breezeWorldPos.y - uCharMinY) / max(0.1, uCharHeight), 0.0, 1.0);

      if (uWind > 0.005) {
        if (uWindCategory == 2 || (uWindCategory == 0 && normH > 0.80)) {
          // Hair flutter
          float hairT = clamp((normH - 0.72) / 0.28, 0.0, 1.0);
          float hWave = sin(uTime * 7.8 + breezeWorldPos.x * 16.0 + breezeWorldPos.y * 10.0);
          breezeWorldPos.x += (uWindDir * 0.075 + hWave * 0.028) * uWind * hairT;
          breezeWorldPos.y += abs(hWave) * 0.028 * uWind * hairT;
          breezeWorldPos.z -= 0.04 * uWind * hairT;
        } else if (uWindCategory == 1 || (uWindCategory == 0 && normH > 0.24 && normH < 0.61)) {
          vec2 radial = vec2(breezeWorldPos.x, breezeWorldPos.z);
          float radLen = length(radial);
          // For auto/merged meshes, protect inner leg cores and outer arms
          float outerSkirtMask = uWindCategory == 1
            ? 1.0
            : smoothstep(0.095, 0.145, radLen) * (1.0 - smoothstep(0.28, 0.36, radLen));

          // Skirt starts from waist (~0.63) down across both mini (~0.38) and maxi (~0.10) hemlines
          float skirtSpan = uWindCategory == 1 ? 0.30 : 0.36;
          float skirtT = clamp((0.63 - normH) / skirtSpan, 0.0, 1.0);
          float bellMask = pow(skirtT, 1.15) * outerSkirtMask;

          vec2 radDir = radLen > 0.02 ? radial / radLen : vec2(0.0, 1.0);
          float frontZone = smoothstep(0.2, 0.88, radDir.y);
          float handClamp = 1.0 - uHandHold * frontZone * 0.62;

          float theta = atan(breezeWorldPos.x, breezeWorldPos.z);
          float ripple = sin(uTime * 8.8 + theta * 5.0 - uWindDir * uTime * 2.5) * 0.044
                       + cos(uTime * 12.6 - theta * 8.0) * 0.022;

          float liftY = (uWind * 0.30 * handClamp + ripple * uWind * 0.72) * bellMask;
          float flareR = (uWind * 0.24 + ripple * uWind * 0.52) * bellMask * (0.65 + 0.35 * handClamp);

          breezeWorldPos.y += max(-0.02, liftY);
          breezeWorldPos.x += radDir.x * flareR + uWindDir * uWind * 0.14 * bellMask;
          breezeWorldPos.z += radDir.y * flareR;
        }
      }

      mvPosition = viewMatrix * breezeWorldPos;
      gl_Position = projectionMatrix * mvPosition;
      `
    );
  };
  stdMat.customProgramCacheKey = () => `breeze-wind-v3-${catFlag}`;
  stdMat.needsUpdate = true;
}


interface OutfitPartInternal {
  id: string;
  label: string;
  meshes: THREE.Mesh[];
  visible: boolean;
}

const BODY_LIKE = /body|face|skin|eye|lash|brow|mouth|teeth|tongue|head$/i;
const GENERIC_CLOTH =
  /(^|[_\s.-])(jacket|coat|cape|cloak|shirt|top|skirt|dress|pants|shorts|stocking|sock|boot|shoe|hat|ribbon|bow|scarf|armor|glove|headband|bag)([_\s.-]|$)/i;

function classifyOutfitMesh(
  meshName: string,
  matNames: string
): { id: string; label: string } | null {
  const n = meshName.toLowerCase();
  const m = matNames.toLowerCase();
  if (/headband/.test(n)) return { id: 'headband', label: 'Headband' };
  if (/hair_floating|floating_hair/.test(n)) return { id: 'floating-hair', label: 'Floating Hair' };
  if (/fishnet/.test(n) || (n === '5' && /tersuit/.test(m))) return { id: 'fishnet', label: 'Fishnet' };
  if (/ter_?suit/.test(n)) return { id: 'suit', label: 'Suit' };
  if (/glove/.test(n)) return { id: 'gloves', label: 'Gloves' };
  if (!BODY_LIKE.test(n) && GENERIC_CLOTH.test(n)) {
    const label = meshName
      .replace(/[_.-]+/g, ' ')
      .replace(/\s+\d+$/g, '')
      .trim();
    return { id: `part-${n.replace(/[^a-z0-9]+/g, '-')}`, label: label || 'Outfit piece' };
  }
  return null;
}

export async function loadCustomCharacterFile(
  file: File,
  initialDress: DressStyle,
  maxAnisotropy: number
): Promise<ImportedCharacterHandle> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const buffer = await file.arrayBuffer();

  let loadedRoot: THREE.Object3D;
  let animations: THREE.AnimationClip[] = [];

  if (ext === 'fbx') {
    const fbxLoader = new FBXLoader();
    loadedRoot = fbxLoader.parse(buffer, '');
    animations = (loadedRoot as THREE.Group & { animations?: THREE.AnimationClip[] }).animations ?? [];
  } else if (ext === 'glb' || ext === 'gltf') {
    const gltfLoader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    gltfLoader.setDRACOLoader(dracoLoader);
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
      (resolve, reject) => {
        gltfLoader.parse(buffer, '', resolve, reject);
      }
    );
    loadedRoot = gltf.scene;
    animations = gltf.animations ?? [];
    dracoLoader.dispose();
  } else {
    throw new Error('Please upload a .glb, .gltf, or .fbx 3D character file from Sketchfab or Mixamo.');
  }

  // Strip embedded cameras or lights from Sketchfab exports
  const toRemove: THREE.Object3D[] = [];
  loadedRoot.traverse((obj) => {
    if ((obj as THREE.Light).isLight || (obj as THREE.Camera).isCamera) {
      toRemove.push(obj);
    }
  });
  toRemove.forEach((obj) => obj.parent?.remove(obj));

  const wrapper = new THREE.Group();
  const modelHolder = new THREE.Group();
  modelHolder.add(loadedRoot);
  wrapper.add(modelHolder);

  const mixer = new THREE.AnimationMixer(loadedRoot);
  let activeAnimationIndex = 0;
  let currentAction: THREE.AnimationAction | null = null;
  if (animations.length > 0) {
    currentAction = mixer.clipAction(animations[0]);
    currentAction.play();
    mixer.update(0);
  }

  // Measure posed bounds and normalize to 1.70m standing cleanly at y = 0
  const rawBox = computeExactPosedBounds(loadedRoot);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);

  const targetHeight = 1.7;
  const scaleFactor = targetHeight / Math.max(rawSize.y, 0.01);
  loadedRoot.scale.multiplyScalar(scaleFactor);

  const scaledBox = computeExactPosedBounds(loadedRoot);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  loadedRoot.position.x -= scaledCenter.x;
  loadedRoot.position.z -= scaledCenter.z;
  loadedRoot.position.y -= scaledBox.min.y;

  const finalBox = computeExactPosedBounds(loadedRoot);
  const charMinY = finalBox.min.y;
  const charHeight = Math.max(0.5, finalBox.max.y - finalBox.min.y);

  const windUniforms: WindUniforms = {
    uTime: { value: 0 },
    uWind: { value: 0 },
    uWindDir: { value: 0 },
    uHandHold: { value: 0 },
    uCharMinY: { value: charMinY },
    uCharHeight: { value: charHeight },
  };

  const morphMeshes: THREE.Mesh[] = [];
  loadedRoot.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        morphMeshes.push(mesh);
      }

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const combinedName = `${mesh.name} ${mats.map((m) => m?.name ?? '').join(' ')}`.toLowerCase();

      let cat: MeshCategory = 'auto';
      if (/skirt|dress|frock|gown|cloth|cape|tunic|ruffle|pleat|outfit|garment|fabric|costume|apparel|lace|silk|satin|tulle|chiffon|hem|frill|bottom/.test(combinedName)) {
        cat = 'skirt';
      } else if (/hair|ponytail|bangs|locks|fringe|braid|twintail/.test(combinedName)) {
        cat = 'hair';
      } else if (/skin|head|face|body|eye|lash|brow|cornea|sclera|iris|pupil|tooth|teeth|tongue|lip|mouth|nail|ear|neck|torso|thigh|calf|shoe|boot|heel|sandal|leg|arm|hand|foot|feet/.test(combinedName)) {
        cat = 'skin';
      }

      mats.forEach((m) => {
        if (!m) return;
        m.side = THREE.DoubleSide;
        attachWindShaderToMaterial(m, windUniforms, cat);
      });
    }
  });

  // Discover skeleton bones across Mixamo, Sketchfab, Blender, ReadyPlayerMe, CC3, and VRM conventions
  const headBone = findBone(loadedRoot, [
    /head$/i,
    /mixamorig:?head/i,
    /j_bip_c_head/i,
    /bip.*head/i,
    /(^|[^a-z])head([^a-z]|$)/i,
  ]);
  const spineBone = findBone(loadedRoot, [
    /spine2$/i,
    /spine1$/i,
    /j_bip_c_upperchest/i,
    /j_bip_c_chest/i,
    /j_bip_c_spine/i,
    /mixamorig:?spine/i,
    /chest/i,
    /spine/i,
  ]);

  const leftArmBone = findBone(loadedRoot, [
    /leftarm$/i,
    /leftupperarm/i,
    /j_bip_l_upperarm/i,
    /upperarm_l/i,
    /upper_arm\.?l/i,
    /l_upperarm/i,
    /(^|[^a-z])(left|l)[_\s.-]*(upper[_\s.-]*)?arm/i,
    /(upper[_\s.-]*)?arm[_\s.-]*(left|l)([^a-z]|$)/i,
  ]);
  const leftForearmBone = findBone(loadedRoot, [
    /leftforearm$/i,
    /leftlowerarm/i,
    /j_bip_l_lowerarm/i,
    /forearm_l/i,
    /forearm\.?l/i,
    /l_forearm/i,
    /(^|[^a-z])(left|l)[_\s.-]*(fore[_\s.-]*arm|lower[_\s.-]*arm|elbow)/i,
    /(fore[_\s.-]*arm|lower[_\s.-]*arm)[_\s.-]*(left|l)([^a-z]|$)/i,
  ]);
  const leftHandBone =
    findBone(
      loadedRoot,
      [
        /lefthand$/i,
        /j_bip_l_hand/i,
        /hand_l/i,
        /hand\.?l/i,
        /l_hand/i,
        /wrist_l/i,
        /(^|[^a-z])(left|l)[_\s.-]*(hand|wrist)/i,
        /(hand|wrist)[_\s.-]*(left|l)([^a-z]|$)/i,
      ],
      /thumb|index|middle|ring|pinky|finger|end|nub/i
    ) ??
    (leftForearmBone?.children.find((c) => (c as THREE.Bone).isBone || c.type === 'Bone') as
      | THREE.Bone
      | undefined) ??
    null;

  const rightArmBone = findBone(loadedRoot, [
    /rightarm$/i,
    /rightupperarm/i,
    /j_bip_r_upperarm/i,
    /upperarm_r/i,
    /upper_arm\.?r/i,
    /r_upperarm/i,
    /(^|[^a-z])(right|r)[_\s.-]*(upper[_\s.-]*)?arm/i,
    /(upper[_\s.-]*)?arm[_\s.-]*(right|r)([^a-z]|$)/i,
  ]);
  const rightForearmBone = findBone(loadedRoot, [
    /rightforearm$/i,
    /rightlowerarm/i,
    /j_bip_r_lowerarm/i,
    /forearm_r/i,
    /forearm\.?r/i,
    /r_forearm/i,
    /(^|[^a-z])(right|r)[_\s.-]*(fore[_\s.-]*arm|lower[_\s.-]*arm|elbow)/i,
    /(fore[_\s.-]*arm|lower[_\s.-]*arm)[_\s.-]*(right|r)([^a-z]|$)/i,
  ]);
  const rightHandBone =
    findBone(
      loadedRoot,
      [
        /righthand$/i,
        /j_bip_r_hand/i,
        /hand_r/i,
        /hand\.?r/i,
        /r_hand/i,
        /wrist_r/i,
        /(^|[^a-z])(right|r)[_\s.-]*(hand|wrist)/i,
        /(hand|wrist)[_\s.-]*(right|r)([^a-z]|$)/i,
      ],
      /thumb|index|middle|ring|pinky|finger|end|nub/i
    ) ??
    (rightForearmBone?.children.find((c) => (c as THREE.Bone).isBone || c.type === 'Bone') as
      | THREE.Bone
      | undefined) ??
    null;

  // Save rest quaternions for static rigs so poses don't accumulate across frames
  const restQuats = new Map<THREE.Bone, THREE.Quaternion>();
  [
    headBone,
    spineBone,
    leftArmBone,
    leftForearmBone,
    rightArmBone,
    rightForearmBone,
  ].forEach((b) => {
    if (b) restQuats.set(b, b.quaternion.clone());
  });

  // Optional Extra Skirt Overlay (strictly OFF by default)
  const overlayCols = 40;
  const overlayRows = 14;
  const overlayGeo = new THREE.BufferGeometry();
  const oVerts = new Float32Array((overlayCols + 1) * (overlayRows + 1) * 3);
  const oUvs = new Float32Array((overlayCols + 1) * (overlayRows + 1) * 2);
  const oIndices: number[] = [];
  for (let r = 0; r <= overlayRows; r++) {
    for (let c = 0; c <= overlayCols; c++) {
      const idx = r * (overlayCols + 1) + c;
      oUvs[idx * 2] = c / overlayCols;
      oUvs[idx * 2 + 1] = 1 - r / overlayRows;
    }
  }
  for (let r = 0; r < overlayRows; r++) {
    for (let c = 0; c < overlayCols; c++) {
      const a = r * (overlayCols + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (overlayCols + 1) + c;
      const e = d + 1;
      oIndices.push(a, d, b, b, d, e);
    }
  }
  overlayGeo.setAttribute('position', new THREE.BufferAttribute(oVerts, 3));
  overlayGeo.setAttribute('uv', new THREE.BufferAttribute(oUvs, 2));
  overlayGeo.setIndex(oIndices);

  const overlayMat = new THREE.MeshPhysicalMaterial({
    map: getDressTexture(initialDress, maxAnisotropy),
    roughness: 0.48,
    sheen: 0.8,
    sheenColor: new THREE.Color(initialDress.highlightColor),
    side: THREE.DoubleSide,
  });
  const overlayMesh = new THREE.Mesh(overlayGeo, overlayMat);
  overlayMesh.position.set(0, charHeight * 0.56, 0);
  overlayMesh.castShadow = true;
  overlayMesh.receiveShadow = true;
  overlayMesh.visible = false;
  wrapper.add(overlayMesh);

  // Detect separate clothing pieces so they can be switched on/off from the UI
  const outfitMap = new Map<string, OutfitPartInternal>();
  loadedRoot.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const hit = classifyOutfitMesh(mesh.name, mats.map((m) => m?.name ?? '').join(' '));
    if (!hit) return;
    const existing = outfitMap.get(hit.id);
    if (existing) existing.meshes.push(mesh);
    else outfitMap.set(hit.id, { id: hit.id, label: hit.label, meshes: [mesh], visible: true });
  });
  const outfitList = Array.from(outfitMap.values());
  const outfitParts = outfitList.map((p) => ({ id: p.id, label: p.label, visible: true }));
  const tintOriginals = new Map<THREE.Material, THREE.Color>();

  let hasSkirtOverlay = false;
  let floorOffset = 0;
  let handHoldBlend = 0;
  let blinkTimer = 2.0;
  let blinkPhase = 0;
  let isBlinking = false;

  const _worldA = new THREE.Vector3();
  const _worldB = new THREE.Vector3();
  const _targetElbow = new THREE.Vector3();
  const _targetHand = new THREE.Vector3();
  const _dirNow = new THREE.Vector3();
  const _dirGoal = new THREE.Vector3();
  const _deltaWorldQuat = new THREE.Quaternion();
  const _parentWorldQuat = new THREE.Quaternion();
  const _invParentQuat = new THREE.Quaternion();
  const _eulerOffset = new THREE.Euler();
  const _quatOffset = new THREE.Quaternion();

  const alignBoneTowardWorldPoint = (
    bone: THREE.Bone | null,
    childBone: THREE.Bone | null,
    goalWorldPos: THREE.Vector3,
    weight: number
  ) => {
    if (!bone || !childBone || weight < 0.01) return;
    bone.updateWorldMatrix(true, false);
    childBone.updateWorldMatrix(true, false);
    bone.getWorldPosition(_worldA);
    childBone.getWorldPosition(_worldB);

    _dirNow.subVectors(_worldB, _worldA);
    _dirGoal.subVectors(goalWorldPos, _worldA);
    if (_dirNow.lengthSq() < 1e-6 || _dirGoal.lengthSq() < 1e-6) return;

    _dirNow.normalize();
    _dirGoal.normalize();

    _deltaWorldQuat.setFromUnitVectors(_dirNow, _dirGoal);
    _quatOffset.identity().slerp(_deltaWorldQuat, Math.min(0.95, weight));

    if (bone.parent) {
      bone.parent.getWorldQuaternion(_parentWorldQuat);
      _invParentQuat.copy(_parentWorldQuat).invert();
      bone.quaternion.premultiply(_parentWorldQuat);
      bone.quaternion.premultiply(_quatOffset);
      bone.quaternion.premultiply(_invParentQuat);
    }
  };

  const setMorphByPatterns = (patterns: RegExp[], val: number) => {
    for (const m of morphMeshes) {
      const dict = m.morphTargetDictionary;
      const infl = m.morphTargetInfluences;
      if (!dict || !infl) continue;
      for (const key of Object.keys(dict)) {
        if (patterns.some((rx) => rx.test(key))) {
          infl[dict[key]] = val;
        }
      }
    }
  };

  return {
    group: wrapper,
    fileName: file.name,
    animationNames: animations.map((a, idx) => a.name || `Clip ${idx + 1}`),
    activeAnimationIndex,
    hasSkirtOverlay,
    outfitParts,
    setPartVisible: (id: string, visible: boolean) => {
      const part = outfitMap.get(id);
      if (!part) return;
      part.visible = visible;
      part.meshes.forEach((m) => {
        m.visible = visible;
      });
      const entry = outfitParts.find((p) => p.id === id);
      if (entry) entry.visible = visible;
    },
    setOutfitTint: (hex: string | null) => {
      outfitList.forEach((p) => {
        if (p.id === 'floating-hair') return;
        p.meshes.forEach((m) => {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => {
            const std = mat as THREE.MeshStandardMaterial;
            if (!std || !std.color) return;
            if (!tintOriginals.has(mat)) tintOriginals.set(mat, std.color.clone());
            if (hex) std.color.set(hex);
            else std.color.copy(tintOriginals.get(mat)!);
          });
        });
      });
    },
    floorOffset,
    setFloorOffset: (offset: number) => {
      floorOffset = offset;
      modelHolder.position.y = offset;
      overlayMesh.position.y = charHeight * 0.56 + offset;
      windUniforms.uCharMinY.value = charMinY + offset;
    },
    setSkirtOverlay: (enabled, dress, anisotropy) => {
      hasSkirtOverlay = enabled;
      overlayMesh.visible = enabled;
      overlayMat.map = getDressTexture(dress, anisotropy);
      overlayMat.sheenColor.set(dress.highlightColor);
      overlayMat.needsUpdate = true;
    },
    setAnimationIndex: (idx) => {
      if (idx < 0 || idx >= animations.length) return;
      const nextAction = mixer.clipAction(animations[idx]);
      if (currentAction && currentAction !== nextAction) {
        currentAction.fadeOut(0.3);
      }
      nextAction.reset().fadeIn(0.3).play();
      currentAction = nextAction;
      activeAnimationIndex = idx;
    },
    update: (time, dt, wind, windDir, exprMode, dress) => {
      const safeDt = Math.min(dt, 0.04);
      const dirBias = windDir === 'left' ? -1 : windDir === 'right' ? 1 : 0;

      if (animations.length > 0) {
        mixer.update(safeDt);
      } else {
        // Restore bind rest quaternions before applying procedural living motion
        restQuats.forEach((q, bone) => bone.quaternion.copy(q));
        modelHolder.position.y = floorOffset + Math.sin(time * 2.0) * 0.004;
        modelHolder.rotation.y = Math.sin(time * 0.7) * 0.05;
      }

      const targetHold = wind > 0.1 ? THREE.MathUtils.clamp((wind - 0.1) / 0.28, 0, 1) : 0;
      handHoldBlend = THREE.MathUtils.lerp(handHoldBlend, targetHold, 1 - Math.exp(-8.5 * safeDt));

      windUniforms.uTime.value = time;
      windUniforms.uWind.value = wind;
      windUniforms.uWindDir.value = dirBias;
      windUniforms.uHandHold.value = handHoldBlend;

      // Living breathing & head movement
      if (spineBone) {
        _eulerOffset.set(Math.sin(time * 1.9) * 0.016 - wind * 0.05, 0, dirBias * wind * 0.05);
        _quatOffset.setFromEuler(_eulerOffset);
        spineBone.quaternion.multiply(_quatOffset);
      }
      if (headBone) {
        _eulerOffset.set(
          Math.sin(time * 1.6) * 0.035 - wind * 0.035,
          Math.sin(time * 0.85) * 0.09,
          Math.cos(time * 1.1) * 0.03
        );
        _quatOffset.setFromEuler(_eulerOffset);
        headBone.quaternion.multiply(_quatOffset);
      }

      // Pose arms naturally out of stiff A-pose (if no animation clip) AND bring hands to front skirt when blowing!
      const waistY = charHeight * 0.54 + floorOffset;
      const poseWeight = animations.length === 0 ? 0.92 : handHoldBlend * 0.85;

      if (poseWeight > 0.01) {
        modelHolder.updateMatrixWorld(true);
        const swayArm = Math.sin(time * 1.5) * 0.015;
        // Left Arm: relax near left hip in calm -> move forward onto front-left skirt hem when blowing!
        const lElbowX = THREE.MathUtils.lerp(-0.24, -0.27, handHoldBlend);
        const lElbowY = THREE.MathUtils.lerp(waistY + 0.04 + swayArm, waistY + 0.02 + wind * 0.03, handHoldBlend);
        const lElbowZ = THREE.MathUtils.lerp(-0.02, 0.06, handHoldBlend);
        _targetElbow.set(lElbowX, lElbowY, lElbowZ);
        alignBoneTowardWorldPoint(leftArmBone, leftForearmBone, _targetElbow, poseWeight);

        const lHandX = THREE.MathUtils.lerp(-0.21, -0.14, handHoldBlend);
        const lHandY = THREE.MathUtils.lerp(waistY - 0.16 + swayArm, waistY - 0.18 + wind * 0.05, handHoldBlend);
        const lHandZ = THREE.MathUtils.lerp(0.06, 0.19, handHoldBlend);
        _targetHand.set(lHandX, lHandY, lHandZ);
        alignBoneTowardWorldPoint(leftForearmBone, leftHandBone, _targetHand, poseWeight);

        // Right Arm: relax near right hip in calm -> move forward onto front-right skirt hem when blowing!
        const rElbowX = THREE.MathUtils.lerp(0.24, 0.27, handHoldBlend);
        const rElbowY = THREE.MathUtils.lerp(waistY + 0.04 - swayArm, waistY + 0.02 + wind * 0.03, handHoldBlend);
        const rElbowZ = THREE.MathUtils.lerp(-0.02, 0.06, handHoldBlend);
        _targetElbow.set(rElbowX, rElbowY, rElbowZ);
        alignBoneTowardWorldPoint(rightArmBone, rightForearmBone, _targetElbow, poseWeight);

        const rHandX = THREE.MathUtils.lerp(0.21, 0.14, handHoldBlend);
        const rHandY = THREE.MathUtils.lerp(waistY - 0.16 - swayArm, waistY - 0.18 + wind * 0.05, handHoldBlend);
        const rHandZ = THREE.MathUtils.lerp(0.06, 0.19, handHoldBlend);
        _targetHand.set(rHandX, rHandY, rHandZ);
        alignBoneTowardWorldPoint(rightForearmBone, rightHandBone, _targetHand, poseWeight);
      }

      // Facial expressions via morph targets if present
      if (morphMeshes.length > 0) {
        if (!isBlinking && time >= blinkTimer) {
          isBlinking = true;
          blinkPhase = 0;
        }
        if (isBlinking) {
          blinkPhase += safeDt / 0.15;
          if (blinkPhase >= 1) {
            isBlinking = false;
            blinkPhase = 0;
            blinkTimer = time + 2.2 + Math.random() * 2.6;
          }
        }
        const blinkAmt = isBlinking ? Math.sin(blinkPhase * Math.PI) : 0;
        setMorphByPatterns([/eyeBlink/i, /blink/i], blinkAmt);

        const smileVal =
          exprMode === 'smile' || exprMode === 'playful'
            ? 0.75
            : exprMode === 'laugh'
              ? 0.95
              : wind > 0.15
                ? 0.65
                : 0.35;
        setMorphByPatterns([/mouthSmile/i, /smile/i, /happy/i], smileVal);

        const jawVal =
          exprMode === 'laugh'
            ? 0.45
            : exprMode === 'auto' && wind > 0.45
              ? (wind - 0.45) * 0.65
              : 0;
        setMorphByPatterns([/jawOpen/i, /mouthOpen/i], jawVal);
      }

      if (hasSkirtOverlay) {
        const pos = overlayGeo.attributes.position as THREE.BufferAttribute;
        const skirtLen = charHeight * 0.29;
        for (let r = 0; r <= overlayRows; r++) {
          const v = r / overlayRows;
          const cw = Math.pow(v, 1.15);
          for (let c = 0; c <= overlayCols; c++) {
            const cMod = c % overlayCols;
            const theta = (cMod / overlayCols) * Math.PI * 2;
            const sinT = Math.sin(theta);
            const cosT = Math.cos(theta);

            const frontHold = cosT > 0.45 ? handHoldBlend * 0.58 : 0;
            const ripple =
              Math.sin(time * dress.flutterFreq + cMod * 0.7) * wind * 0.06 * cw;
            const lift =
              Math.pow(wind, 1.15) * dress.liftSensitivity * (1 - frontHold) * 0.54 * skirtLen * cw;
            const rad =
              THREE.MathUtils.lerp(0.125, 0.32 * dress.flareSpread + wind * 0.18, cw) + ripple * 0.25;

            const idx = r * (overlayCols + 1) + c;
            pos.setXYZ(
              idx,
              sinT * rad + dirBias * wind * 0.14 * cw,
              -v * skirtLen + lift + ripple,
              cosT * rad * 0.92
            );
          }
        }
        pos.needsUpdate = true;
        overlayGeo.computeVertexNormals();
      }
    },
    dispose: () => {
      mixer.stopAllAction();
      overlayGeo.dispose();
      overlayMat.dispose();
      loadedRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat?.dispose());
          else m.material?.dispose();
        }
      });
    },
  };
}
