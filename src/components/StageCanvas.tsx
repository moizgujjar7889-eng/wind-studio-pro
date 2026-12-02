import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { PlaceItem } from '../data/places';
import type { CharacterItem } from '../data/characters';

export type CameraPreset = 'full' | 'medium' | 'close';
export type LightingMood = 'studio' | 'golden' | 'moonlight';

interface StageCanvasProps {
  place: PlaceItem;
  character: CharacterItem;
  windStrength: number; // 0 to 1
  windDirection: number; // -1 to 1 (left to right)
  animSpeed: number; // 0.2 to 2.2
  animPlaying: boolean;
  autoTurntable: boolean;
  autoGust: boolean;
  lightingMood: LightingMood;
  cameraPreset: CameraPreset;
  resetSignal: number;
  screenshotSignal: number;
  onModelFallback?: (failedId: string) => void;
  onModelReady?: (info: { hasBones: boolean; hasAnim: boolean; cached: boolean }) => void;
}

interface ClothBoneEntry {
  bone: THREE.Object3D;
  baseRotX: number;
  baseRotZ: number;
  phase: number;
  factor: number;
}

interface CachedTemplate {
  scene: THREE.Object3D;
  animations: THREE.AnimationClip[];
}

// Global in-memory cache for instant switching & background preloading
const MODEL_TEMPLATE_CACHE = new Map<string, CachedTemplate>();
const MODEL_INFLIGHT = new Map<string, Promise<CachedTemplate | null>>();
const HDR_ENV_CACHE = new Map<string, THREE.Texture>();

function createSharedGltfLoader(): { loader: GLTFLoader; dispose: () => void } {
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  dracoLoader.preload();

  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);
  loader.setMeshoptDecoder(MeshoptDecoder);

  return {
    loader,
    dispose: () => dracoLoader.dispose(),
  };
}

function loadTemplateCached(character: CharacterItem): Promise<CachedTemplate | null> {
  const cached = MODEL_TEMPLATE_CACHE.get(character.id);
  if (cached) {
    return Promise.resolve(cached);
  }

  const existingPromise = MODEL_INFLIGHT.get(character.id);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = new Promise<CachedTemplate | null>((resolve) => {
    const timeoutId = window.setTimeout(() => {
      MODEL_INFLIGHT.delete(character.id);
      resolve(null);
    }, 18000);

    const finish = (result: CachedTemplate | null) => {
      window.clearTimeout(timeoutId);
      MODEL_INFLIGHT.delete(character.id);
      if (result) {
        MODEL_TEMPLATE_CACHE.set(character.id, result);
      }
      resolve(result);
    };

    if (character.format === 'fbx') {
      const fbxLoader = new FBXLoader();
      fbxLoader.load(
        character.src,
        (fbx) => finish({ scene: fbx, animations: fbx.animations || [] }),
        undefined,
        () => finish(null)
      );
    } else {
      const { loader, dispose } = createSharedGltfLoader();
      loader.load(
        character.src,
        (gltf: GLTF) => {
          dispose();
          finish({ scene: gltf.scene, animations: gltf.animations || [] });
        },
        undefined,
        () => {
          dispose();
          finish(null);
        }
      );
    }
  });

  MODEL_INFLIGHT.set(character.id, promise);
  return promise;
}

// Prefetch lightweight priority models in background after initial render
export function prefetchCharacterModels(characters: CharacterItem[]) {
  characters.slice(0, 4).forEach((item, index) => {
    window.setTimeout(() => {
      void loadTemplateCached(item);
    }, 1200 + index * 1400);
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
  windDirection,
  animSpeed,
  animPlaying,
  autoTurntable,
  autoGust,
  lightingMood,
  cameraPreset,
  resetSignal,
  screenshotSignal,
  onModelFallback,
  onModelReady,
}: StageCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);

  const windRef = useRef(windStrength);
  const windDirRef = useRef(windDirection);
  const animSpeedRef = useRef(animSpeed);
  const animPlayingRef = useRef(animPlaying);
  const turntableRef = useRef(autoTurntable);
  const autoGustRef = useRef(autoGust);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);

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
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [bgMode, setBgMode] = useState<'primary' | 'thumb' | 'gradient'>('primary');

  useEffect(() => {
    windRef.current = windStrength;
  }, [windStrength]);

  useEffect(() => {
    windDirRef.current = windDirection;
  }, [windDirection]);

  useEffect(() => {
    animSpeedRef.current = animSpeed;
  }, [animSpeed]);

  useEffect(() => {
    animPlayingRef.current = animPlaying;
  }, [animPlaying]);

  useEffect(() => {
    turntableRef.current = autoTurntable;
  }, [autoTurntable]);

  useEffect(() => {
    autoGustRef.current = autoGust;
  }, [autoGust]);

  useEffect(() => {
    setBgMode('primary');
  }, [place.id, place.src]);

  useEffect(() => {
    const pose = getCameraPose(cameraPreset);
    desiredCameraRef.current.pos.set(...pose.pos);
    desiredCameraRef.current.target.set(...pose.target);
    desiredCameraRef.current.active = true;
  }, [cameraPreset, resetSignal]);

  // Lighting mood controller
  useEffect(() => {
    const key = keyLightRef.current;
    const rim = rimLightRef.current;
    const amb = ambientLightRef.current;
    if (!key || !rim || !amb) return;

    if (lightingMood === 'golden') {
      amb.color.setHex(0xffe4c4);
      amb.intensity = 1.05;
      key.color.setHex(0xffb74d);
      key.intensity = 2.15;
      rim.color.setHex(0xff8a65);
      rim.intensity = 0.95;
    } else if (lightingMood === 'moonlight') {
      amb.color.setHex(0x93c5fd);
      amb.intensity = 0.85;
      key.color.setHex(0xbfdbfe);
      key.intensity = 1.65;
      rim.color.setHex(0x38bdf8);
      rim.intensity = 1.15;
    } else {
      amb.color.setHex(0xffffff);
      amb.intensity = 1.1;
      key.color.setHex(0xffffff);
      key.intensity = 1.95;
      rim.color.setHex(0xbae6fd);
      rim.intensity = 0.8;
    }
  }, [lightingMood]);

  // Snapshot capture
  useEffect(() => {
    if (screenshotSignal === 0) return;
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;

    renderer.render(scene, camera);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = renderer.domElement.width;
    outCanvas.height = renderer.domElement.height;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

    try {
      if (place.kind === 'video' && bgVideoRef.current && bgMode === 'primary') {
        ctx.drawImage(bgVideoRef.current, 0, 0, outCanvas.width, outCanvas.height);
      } else if (bgImgRef.current && bgMode !== 'gradient') {
        ctx.drawImage(bgImgRef.current, 0, 0, outCanvas.width, outCanvas.height);
      }
      ctx.drawImage(renderer.domElement, 0, 0, outCanvas.width, outCanvas.height);

      const link = document.createElement('a');
      link.download = `breeze-studio-${character.id}-${place.id}.png`;
      link.href = outCanvas.toDataURL('image/png');
      link.click();
    } catch {
      const link = document.createElement('a');
      link.download = `breeze-studio-${character.id}.png`;
      link.href = renderer.domElement.toDataURL('image/png');
      link.click();
    }
  }, [screenshotSignal, character.id, place.id, place.kind, bgMode]);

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
      preserveDrawingBuffer: true,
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
    controls.minDistance = 1.0;
    controls.maxDistance = 6.0;
    controls.target.set(0, 0.92, 0);
    controlsRef.current = controls;

    const cancelAutoCamera = () => {
      desiredCameraRef.current.active = false;
    };
    controls.addEventListener('start', cancelAutoCamera);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(ambientLight);
    ambientLightRef.current = ambientLight;

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.95);
    keyLight.position.set(2.5, 4.5, 3.2);
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.8);
    rimLight.position.set(-2.5, 2.5, -2.5);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    // Subtle ground contact shadow disc
    const shadowGeo = new THREE.CircleGeometry(0.68, 32);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.115;
    scene.add(shadowDisc);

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
      shadowGeo.dispose();
      shadowMat.dispose();
      pmrem.dispose();
      scene.environment = null;
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
      rendererRef.current = null;
      pmremRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, []);

  // Cached HDR environment loading
  useEffect(() => {
    const scene = sceneRef.current;
    const pmrem = pmremRef.current;
    if (!scene || !pmrem) return;

    let cancelled = false;
    scene.environment = null;

    if (place.envHdr) {
      const cachedHdr = HDR_ENV_CACHE.get(place.envHdr);
      if (cachedHdr) {
        scene.environment = cachedHdr;
        return;
      }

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
          HDR_ENV_CACHE.set(place.envHdr!, envRT.texture);
          scene.environment = envRT.texture;
        },
        undefined,
        () => {}
      );
    }

    return () => {
      cancelled = true;
    };
  }, [place.envHdr]);

  // Load & animate character with instant cache + cloth bone sway
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!scene || !renderer || !camera || !controls) return;

    let isDisposed = false;
    let mixer: THREE.AnimationMixer | null = null;
    let activeInstance: THREE.Object3D | null = null;
    let clothBones: ClothBoneEntry[] = [];
    let progressTimer: number | null = null;

    const alreadyCached = MODEL_TEMPLATE_CACHE.has(character.id);
    if (!alreadyCached) {
      setIsLoadingModel(true);
      setLoadProgress(12);
      progressTimer = window.setInterval(() => {
        setLoadProgress((prev) => (prev < 88 ? prev + 6 : prev));
      }, 220);
    } else {
      setIsLoadingModel(false);
      setLoadProgress(100);
    }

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
        'sleeve',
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
              phase: idx * 0.72,
              factor: 0.65 + (idx % 4) * 0.2,
            });
            idx += 1;
          }
        }
      });
      return entries.slice(0, 32);
    };

    void loadTemplateCached(character).then((template) => {
      if (progressTimer !== null) {
        window.clearInterval(progressTimer);
        progressTimer = null;
      }
      if (isDisposed) return;

      if (!template) {
        setIsLoadingModel(false);
        if (character.id !== 'garnet' && onModelFallback) {
          onModelFallback(character.id);
        }
        return;
      }

      const cloned = cloneSkeleton(template.scene);
      activeInstance = cloned;

      const rawBox = new THREE.Box3().setFromObject(cloned);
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
      cloned.scale.setScalar(scale);

      const box = new THREE.Box3().setFromObject(cloned);
      const centerX = (box.min.x + box.max.x) / 2;
      const centerZ = (box.min.z + box.max.z) / 2;
      cloned.position.x -= centerX;
      cloned.position.y -= box.min.y - 0.12;
      cloned.position.z -= centerZ;

      scene.add(cloned);
      clothBones = collectClothBones(cloned);

      const hasAnim = template.animations.length > 0;
      if (hasAnim) {
        mixer = new THREE.AnimationMixer(cloned);
        const clip =
          template.animations.find((a) => a.name === 'CINEMA_4D_Main') ||
          template.animations.find((a) => a.name.toLowerCase().includes('idle')) ||
          template.animations[0];
        const action = mixer.clipAction(clip);
        action.play();
      }

      setLoadProgress(100);
      setIsLoadingModel(false);
      onModelReady?.({
        hasBones: clothBones.length > 0,
        hasAnim,
        cached: alreadyCached,
      });
    });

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
      const dir = windDirRef.current;

      if (mixer && animPlayingRef.current) {
        const effectiveRate = animSpeedRef.current * (0.75 + wind * 0.75);
        mixer.update(delta * effectiveRate);
      }

      if (activeInstance) {
        if (turntableRef.current) {
          activeInstance.rotation.y += delta * 0.45;
        }
        const sideLean = dir * wind * 0.04;
        activeInstance.rotation.z = sideLean + Math.sin(elapsed * 2.1) * wind * 0.03;
        activeInstance.rotation.x = Math.cos(elapsed * 1.5) * wind * 0.015;
      }

      for (let i = 0; i < clothBones.length; i++) {
        const cb = clothBones[i];
        const directionalPush = dir * wind * 0.12 * cb.factor;
        const wave = Math.sin(elapsed * 3.2 + cb.phase) * wind * 0.15 * cb.factor;
        const flutter = Math.cos(elapsed * 4.8 + cb.phase) * wind * 0.08 * cb.factor;
        cb.bone.rotation.z = cb.baseRotZ + directionalPush + wave;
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
      if (progressTimer !== null) {
        window.clearInterval(progressTimer);
      }
      cancelAnimationFrame(rafId);
      if (mixer) {
        mixer.stopAllAction();
      }
      if (activeInstance) {
        scene.remove(activeInstance);
      }
      clothBones = [];
    };
  }, [character, onModelFallback, onModelReady]);

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: place.fallbackGradient }}
    >
      {bgMode !== 'gradient' && (
        place.kind === 'video' && bgMode === 'primary' ? (
          <video
            ref={bgVideoRef}
            key={place.src}
            src={place.src}
            poster={place.posterOrThumb}
            autoPlay
            loop
            muted
            playsInline
            onError={() => setBgMode('thumb')}
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            ref={bgImgRef}
            src={bgMode === 'thumb' ? place.posterOrThumb : place.src}
            alt={place.name}
            onError={() => {
              if (bgMode === 'primary' && place.posterOrThumb !== place.src) {
                setBgMode('thumb');
              } else {
                setBgMode('gradient');
              }
            }}
            className="h-full w-full object-cover"
          />
        )
      )}

      {/* Subtle studio vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_45%,rgba(2,6,23,0.55)_100%)]" />

      <div ref={containerRef} className="pointer-events-auto absolute inset-0" />

      {isLoadingModel && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/85 px-4 py-2 text-xs text-white shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-2 font-medium text-sky-200">
            <span className="h-2 w-2 animate-ping rounded-full bg-sky-400" />
            <span>Loading {character.name} ({loadProgress}%)</span>
          </div>
          <div className="h-1 w-36 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-150"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
