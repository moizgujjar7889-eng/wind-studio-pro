import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { DressStyle } from '../data/studioCatalog';
import { WindDirection, ExpressionMode } from '../data/studioCatalog';
import { getDressTexture } from './textures';

export interface OutfitPart {
  id: string;
  label: string;
  visible: boolean;
  mesh: THREE.Object3D;
}

export interface ImportedCharacterHandle {
  group: THREE.Group;
  fileName: string;
  animationNames: string[];
  outfitParts: OutfitPart[];
  setSkirtOverlay: (enabled: boolean, dress: DressStyle, aniso: number) => void;
  setFloorOffset: (offset: number) => void;
  setAnimationIndex: (idx: number) => void;
  setPartVisible: (id: string, visible: boolean) => void;
  setOutfitTint: (color: string | null) => void;
  update: (
    elapsed: number,
    dt: number,
    wind: number,
    windDir: WindDirection,
    expression: ExpressionMode,
    dress: DressStyle
  ) => void;
  dispose: () => void;
}

export async function loadCustomCharacterFile(
  file: File,
  dress: DressStyle,
  maxAnisotropy = 4
): Promise<ImportedCharacterHandle> {
  const url = URL.createObjectURL(file);
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  let root: THREE.Object3D;
  let animations: THREE.AnimationClip[] = [];

  try {
    if (ext === 'glb' || ext === 'gltf') {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(url);
      root = gltf.scene;
      animations = gltf.animations || [];
    } else if (ext === 'fbx') {
      const loader = new FBXLoader();
      root = await loader.loadAsync(url);
      animations = (root as any).animations || [];
    } else {
      throw new Error('Unsupported format. Use .glb, .gltf or .fbx');
    }
  } finally {
    URL.revokeObjectURL(url);
  }

  // Normalize size & position
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z);
  const scale = 1.7 / maxDim;
  root.scale.setScalar(scale);

  box.setFromObject(root);
  const center = new THREE.Vector3();
  box.getCenter(center);
  root.position.sub(center);
  root.position.y -= box.min.y * scale; // feet on ground

  const group = new THREE.Group();
  group.add(root);

  // Collect potential outfit meshes (by name heuristics)
  const outfitParts: OutfitPart[] = [];
  const meshList: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      meshList.push(mesh);
      const name = (mesh.name || '').toLowerCase();
      if (
        name.includes('skirt') ||
        name.includes('dress') ||
        name.includes('cloth') ||
        name.includes('outfit') ||
        name.includes('top') ||
        name.includes('bottom') ||
        name.includes('hair')
      ) {
        outfitParts.push({
          id: mesh.uuid,
          label: mesh.name || `Part ${outfitParts.length + 1}`,
          visible: true,
          mesh,
        });
      }
    }
  });

  // Animation mixer
  const mixer = new THREE.AnimationMixer(root);
  let currentAction: THREE.AnimationAction | null = null;
  if (animations.length > 0) {
    currentAction = mixer.clipAction(animations[0]);
    currentAction.play();
  }

  // Optional skirt overlay
  let overlayMesh: THREE.Mesh | null = null;
  let floorOffset = 0;

  const setSkirtOverlay = (enabled: boolean, d: DressStyle, aniso: number) => {
    if (overlayMesh) {
      group.remove(overlayMesh);
      overlayMesh.geometry.dispose();
      (overlayMesh.material as THREE.Material).dispose();
      overlayMesh = null;
    }
    if (enabled) {
      const geo = new THREE.CylinderGeometry(0.3, 0.6, 0.75, 24, 4, true);
      const mat = new THREE.MeshStandardMaterial({
        map: getDressTexture(d, aniso),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        roughness: 0.4,
      });
      overlayMesh = new THREE.Mesh(geo, mat);
      overlayMesh.position.y = 0.55 + floorOffset;
      overlayMesh.castShadow = true;
      group.add(overlayMesh);
    }
  };

  const setFloorOffset = (offset: number) => {
    floorOffset = offset;
    group.position.y = offset;
    if (overlayMesh) overlayMesh.position.y = 0.55 + offset;
  };

  const setAnimationIndex = (idx: number) => {
    if (animations.length === 0) return;
    const i = ((idx % animations.length) + animations.length) % animations.length;
    if (currentAction) currentAction.stop();
    currentAction = mixer.clipAction(animations[i]);
    currentAction.reset().play();
  };

  const setPartVisible = (id: string, visible: boolean) => {
    const part = outfitParts.find((p) => p.id === id);
    if (part) {
      part.visible = visible;
      part.mesh.visible = visible;
    }
  };

  let tintColor: string | null = null;
  const originalColors = new Map<THREE.Material, THREE.Color>();

  const setOutfitTint = (color: string | null) => {
    tintColor = color;
    meshList.forEach((mesh) => {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (!(mat as any).color) return;
        const m = mat as THREE.MeshStandardMaterial;
        if (!originalColors.has(m)) {
          originalColors.set(m, m.color.clone());
        }
        if (color) {
          m.color.set(color);
        } else {
          m.color.copy(originalColors.get(m)!);
        }
      });
    });
  };

  const update = (
    _elapsed: number,
    dt: number,
    wind: number,
    windDir: WindDirection,
    _expression: ExpressionMode,
    _dress: DressStyle
  ) => {
    mixer.update(dt);

    // Simple wind sway on whole group for imported models
    const dirBias = windDir === 'left' ? -1 : windDir === 'right' ? 1 : 0;
    const sway = Math.sin(_elapsed * 3.5) * wind * 0.04;
    group.rotation.z = sway * 0.6 + dirBias * wind * 0.03;
    group.rotation.x = Math.sin(_elapsed * 2.2) * wind * 0.015;

    if (overlayMesh) {
      const geo = overlayMesh.geometry as THREE.CylinderGeometry;
      const pos = geo.attributes.position;
      // lightweight flap
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const h = (y + 0.4) / 0.8;
        const flap = Math.sin(_elapsed * 5 + i * 0.4) * wind * 0.1 * h;
        // we don't mutate original every frame for performance in this simplified version
      }
    }
  };

  return {
    group,
    fileName: file.name,
    animationNames: animations.map((a) => a.name || 'Clip'),
    outfitParts,
    setSkirtOverlay,
    setFloorOffset,
    setAnimationIndex,
    setPartVisible,
    setOutfitTint,
    update,
    dispose: () => {
      mixer.stopAllAction();
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
      if (overlayMesh) {
        overlayMesh.geometry.dispose();
        (overlayMesh.material as THREE.Material).dispose();
      }
    },
  };
}
