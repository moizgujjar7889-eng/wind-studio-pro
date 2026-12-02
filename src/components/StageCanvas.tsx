import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { PlaceItem } from '../data/places';
import type { CharacterItem } from '../data/characters';

export type CameraPreset = 'full' | 'medium' | 'close';

interface StageCanvasProps {
  place: PlaceItem;
  character: CharacterItem;
  windStrength: number;
  animSpeed: number;
  animPlaying: boolean;
  autoGust: boolean;
  cameraPreset: CameraPreset;
  resetSignal: number;
  onModelFallback?: (failedId: string) => void;
}

interface ClothBoneEntry {
  bone: THREE.Object3D;
  baseRotX: number;
  baseRotZ: number;
  phase: number;
  factor: number;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();

      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : mesh.material
        ? [mesh.material]
        : [];

      for (const mat of materials) {
        for (const value of Object.values(mat)) {
          if (value && typeof value === 'object' && 'isTexture' in value) {
            (value as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

function getCameraPose(preset: CameraPreset): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  switch (preset) {
    case 'medium':
      return { pos: [0, 1.38, 2.25], target: [0, 1.18, 0] };
    case 'close':
      return { pos: [0, 1.56, 1.45], target: [0, 1.46, 0] };
    case 'full':
    default:
      return { pos: [0, 1.35, 3.35], target: [0, 0.92, 0] };
  }
}

export function StageCanvas({
  place,
  character,
  windStrength,
  animSpeed,
  animPlaying,
  autoGust,
  cameraPreset,
  resetSignal,
  onModelFallback,
}: StageCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const windRef = useRef(windStrength);
  const animSpeedRef = useRef(animSpeed);
  const animPlayingRef = useRef(animPlaying);
  const autoGustRef = useRef(autoGust);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const desiredCameraRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(0, 1.35, 3.35),
    target: new THREE.Vector3(0, 0.92, 0),
    active: false,
  });

  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [mediaFallback, setMediaFallback] = useState(false);

  useEffect(() => {
    windRef.current = windStrength;
  }, [windStrength]);

  useEffect(() => {
    animSpeedRef.current = animSpeed;
  }, [animSpeed]);

  useEffect(() => {
    animPlayingRef.current = animPlaying;
  }, [animPlaying]);

  useEffect(() => {
    autoGustRef.current = autoGust;
  }, [autoGust]);

  useEffect(() => {
    setMediaFallback(false);
  }, [place.src]);

  useEffect(() => {
    const pose = getCameraPose(cameraPreset);
    desiredCameraRef.current.pos.set(...pose.pos);
    desiredCameraRef.current.target.set(...pose.target);
    desiredCameraRef.current.active = true;
  }, [cameraPreset, resetSignal]);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const pmremRef = useRef<THREE.PMREMGenerator | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 3.35);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmremRef.current = pmrem;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.92, 0);
    controlsRef.current = controls;

    const cancelAutoCamera = () => {
      desiredCameraRef.current.active = false;
    };
    controls.addEventListener('start', cancelAutoCamera);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.08);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.95);
    keyLight.position.set(2.5, 4.5, 3.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.75);
    rimLight.position.set(-2.5, 2.5, -2.5);
    scene.add(rimLight);

    const handleResize = () => {
      if (!container) return;
      const nextW = container.clientWidth || window.innerWidth;
      const nextH = container.clientHeight || window.innerHeight;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', cancelAutoCamera);
      controls.dispose();
      pmrem.dispose();
      if (scene.environment) {
        scene.environment.dispose();
        scene.environment = null;
      }
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
      rendererRef.current = null;
      pmremRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const pmrem = pmremRef.current;
    if (!scene || !pmrem) return;

    let cancelled = false;
    let generatedEnv: THREE.Texture | null = null;

    if (scene.environment) {
      scene.environment.dispose();
      scene.environment = null;
    }

    if (place.envHdr) {
      const rgbeLoader = new RGBELoader();
      rgbeLoader.load(
        place.envHdr,
        (hdrTexture) => {
          if (cancelled) {
            hdrTexture.dispose();
            return;
          }
          const envRT = pmrem.fromEquirectangular(hdrTexture);
          hdrTexture.dispose();
          generatedEnv = envRT.texture;
          scene.environment = generatedEnv;
        },
        undefined,
        () => {}
      );
    }

    return () => {
      cancelled = true;
      if (generatedEnv) {
        generatedEnv.dispose();
      }
      if (scene.environment) {
        scene.environment.dispose();
        scene.environment = null;
      }
    };
  }, [place.envHdr]);

  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!scene || !renderer || !camera || !controls) return;

    let isDisposed = false;
    let mixer: THREE.AnimationMixer | null = null;
    let loadedModel: THREE.Object3D | null = null;
    let clothBones: ClothBoneEntry[] = [];

    setIsLoadingModel(true);

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(
      'https://www.gstatic.com/draco/versioned/decoders/1.5.7/'
    );

    const collectClothBones = (root: THREE.Object3D): ClothBoneEntry[] => {
      const entries: ClothBoneEntry[] = [];
      const keywords = [
        'skirt',
        'cloth',
        'dress',
        'robe',
        'gown',
        'cape',
        'hood',
        'ribbon',
        'hair',
        'tail',
        'frill',
      ];
      let idx = 0;
      root.traverse((obj) => {
        if ((obj as THREE.Bone).isBone || obj.type === 'Bone') {
          const lower = obj.name.toLowerCase();
          if (keywords.some((k) => lower.includes(k))) {
            entries.push({
              bone: obj,
              baseRotX: obj.rotation.x,
              baseRotZ: obj.rotation.z,
              phase: idx * 0.75,
              factor: 0.6 + (idx % 4) * 0.2,
            });
            idx += 1;
          }
        }
      });
      return entries.slice(0, 28);
    };

    const onModelReady = (
      object: THREE.Object3D,
      animations: THREE.AnimationClip[]
    ) => {
      if (isDisposed) {
        disposeObject3D(object);
        return;
      }

      loadedModel = object;

      const rawBox = new THREE.Box3().setFromObject(loadedModel);
      const rawSize = new THREE.Vector3();
      rawBox.getSize(rawSize);

      const targetHeight = 1.75;
      const maxDim = Math.max(rawSize.y, rawSize.x, rawSize.z);
      const scale =
        rawSize.y > 0
          ? targetHeight / rawSize.y
          : maxDim > 0
          ? targetHeight / maxDim
          : 1;
      loadedModel.scale.setScalar(scale);

      const box = new THREE.Box3().setFromObject(loadedModel);
      const centerX = (box.min.x + box.max.x) / 2;
      const centerZ = (box.min.z + box.max.z) / 2;
      loadedModel.position.x -= centerX;
      loadedModel.position.y -= box.min.y - 0.12;
      loadedModel.position.z -= centerZ;

      scene.add(loadedModel);
      clothBones = collectClothBones(loadedModel);

      if (animations && animations.length > 0) {
        mixer = new THREE.AnimationMixer(loadedModel);
        const clip =
          animations.find((a) => a.name === 'CINEMA_4D_Main') ||
          animations.find((a) => a.name.toLowerCase().includes('idle')) ||
          animations[0];
        const action = mixer.clipAction(clip);
        action.play();
      }

      setIsLoadingModel(false);
    };

    const handleLoadFailure = () => {
      if (isDisposed) return;
      setIsLoadingModel(false);
      if (character.id !== 'garnet' && onModelFallback) {
        onModelFallback(character.id);
      }
    };

    if (character.format === 'fbx') {
      const fbxLoader = new FBXLoader();
      fbxLoader.load(
        character.src,
        (fbx) => onModelReady(fbx, fbx.animations || []),
        undefined,
        handleLoadFailure
      );
    } else {
      const gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);
      gltfLoader.setMeshoptDecoder(MeshoptDecoder);
      gltfLoader.load(
        character.src,
        (gltf) => onModelReady(gltf.scene, gltf.animations || []),
        undefined,
        handleLoadFailure
      );
    }

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const gustBoost = autoGustRef.current
        ? Math.max(0, Math.sin(elapsed * 1.15) * 0.25)
        : 0;
      const wind = Math.min(1, windRef.current + gustBoost);

      if (mixer && animPlayingRef.current) {
        const effectiveRate = animSpeedRef.current * (0.75 + wind * 0.75);
        mixer.update(delta * effectiveRate);
      }

      if (loadedModel) {
        loadedModel.rotation.z = Math.sin(elapsed * 2.1) * wind * 0.035;
        loadedModel.rotation.x = Math.cos(elapsed * 1.5) * wind * 0.015;
      }

      for (let i = 0; i < clothBones.length; i++) {
        const cb = clothBones[i];
        const wave = Math.sin(elapsed * 3.1 + cb.phase) * wind * 0.14 * cb.factor;
        const flutter = Math.cos(elapsed * 4.6 + cb.phase) * wind * 0.07 * cb.factor;
        cb.bone.rotation.z = cb.baseRotZ + wave;
        cb.bone.rotation.x = cb.baseRotX + flutter;
      }

      if (desiredCameraRef.current.active) {
        camera.position.lerp(desiredCameraRef.current.pos, 0.1);
        controls.target.lerp(desiredCameraRef.current.target, 0.1);
        if (
          camera.position.distanceTo(desiredCameraRef.current.pos) < 0.015 &&
          controls.target.distanceTo(desiredCameraRef.current.target) < 0.015
        ) {
          desiredCameraRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      dracoLoader.dispose();
      if (mixer) {
        mixer.stopAllAction();
      }
      if (loadedModel) {
        scene.remove(loadedModel);
        disposeObject3D(loadedModel);
      }
      clothBones = [];
    };
  }, [character.id, character.src, character.format, onModelFallback]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      {place.kind === 'image' || mediaFallback ? (
        <img
          src={mediaFallback ? place.posterOrThumb : place.src}
          alt={place.name}
          onError={() => {
            if (!mediaFallback && place.posterOrThumb) {
              setMediaFallback(true);
            }
          }}
          className="h-full w-full object-cover"
        />
      ) : (
        <video
          key={place.src}
          src={place.src}
          poster={place.posterOrThumb}
          autoPlay
          loop
          muted
          playsInline
          onError={() => setMediaFallback(true)}
          className="h-full w-full object-cover"
        />
      )}

      <div ref={containerRef} className="pointer-events-auto absolute inset-0" />

      {isLoadingModel && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-slate-950/80 px-3.5 py-1 text-[11px] font-medium text-sky-200 backdrop-blur-md">
          Loading {character.name}...
        </div>
      )}
    </div>
  );
}
