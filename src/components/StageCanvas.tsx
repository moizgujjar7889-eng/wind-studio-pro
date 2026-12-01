import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import type { PlaceItem } from '../data/places';
import type { CharacterItem } from '../data/characters';

interface StageCanvasProps {
  place: PlaceItem;
  character: CharacterItem;
  windStrength: number; // 0 to 1
  animPlaying: boolean;
  resetSignal: number;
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

export function StageCanvas({
  place,
  character,
  windStrength,
  animPlaying,
  resetSignal,
}: StageCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const windRef = useRef(windStrength);
  const animPlayingRef = useRef(animPlaying);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [mediaFallback, setMediaFallback] = useState(false);

  useEffect(() => {
    windRef.current = windStrength;
  }, [windStrength]);

  useEffect(() => {
    animPlayingRef.current = animPlaying;
  }, [animPlaying]);

  useEffect(() => {
    setMediaFallback(false);
  }, [place.src]);

  useEffect(() => {
    if (resetSignal === 0) return;
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 1.35, 3.2);
      controlsRef.current.target.set(0, 0.95, 0);
      controlsRef.current.update();
    }
  }, [resetSignal]);

  // Base WebGL scene + renderer + camera + controls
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
    camera.position.set(0, 1.35, 3.2);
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
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmremRef.current = pmrem;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0.95, 0);
    controlsRef.current = controls;

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.05);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(2.5, 4.5, 3.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa5f3fc, 0.7);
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

  // Environment HDR loader when place has envHdr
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
        () => {
          // Fallback silently to directional/ambient lights if HDR fails
        }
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

  // Character loader (.glb + .fbx) + animation loop
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!scene || !renderer || !camera || !controls) return;

    let isDisposed = false;
    let mixer: THREE.AnimationMixer | null = null;
    let loadedModel: THREE.Object3D | null = null;

    setIsLoadingModel(true);
    setModelError(null);

    const onModelReady = (object: THREE.Object3D, animations: THREE.AnimationClip[]) => {
      if (isDisposed) {
        disposeObject3D(object);
        return;
      }

      loadedModel = object;

      const rawBox = new THREE.Box3().setFromObject(loadedModel);
      const rawSize = new THREE.Vector3();
      rawBox.getSize(rawSize);

      const targetHeight = 1.8;
      const maxDim = Math.max(rawSize.y, rawSize.x, rawSize.z);
      const scale = rawSize.y > 0 ? targetHeight / rawSize.y : maxDim > 0 ? targetHeight / maxDim : 1;
      loadedModel.scale.setScalar(scale);

      const box = new THREE.Box3().setFromObject(loadedModel);
      const centerX = (box.min.x + box.max.x) / 2;
      const centerZ = (box.min.z + box.max.z) / 2;
      loadedModel.position.x -= centerX;
      loadedModel.position.y -= box.min.y;
      loadedModel.position.z -= centerZ;

      scene.add(loadedModel);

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

    const onModelFail = () => {
      if (!isDisposed) {
        setModelError(`Failed to load model: ${character.src}`);
        setIsLoadingModel(false);
      }
    };

    if (character.format === 'fbx') {
      const fbxLoader = new FBXLoader();
      fbxLoader.load(
        character.src,
        (fbx) => onModelReady(fbx, fbx.animations || []),
        undefined,
        onModelFail
      );
    } else {
      const gltfLoader = new GLTFLoader();
      gltfLoader.load(
        character.src,
        (gltf) => onModelReady(gltf.scene, gltf.animations || []),
        undefined,
        onModelFail
      );
    }

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const wind = windRef.current;
      if (mixer && animPlayingRef.current) {
        const animSpeed = 0.7 + wind * 1.15;
        mixer.update(delta * animSpeed);
      }

      if (loadedModel) {
        loadedModel.rotation.z = Math.sin(elapsed * 2.2) * wind * 0.04;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      if (mixer) {
        mixer.stopAllAction();
      }
      if (loadedModel) {
        scene.remove(loadedModel);
        disposeObject3D(loadedModel);
      }
    };
  }, [character.src, character.format]);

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
        <div className="pointer-events-none absolute top-4 right-4 rounded-lg bg-slate-900/85 px-3 py-1.5 text-xs font-medium text-sky-200 border border-white/10">
          Loading {character.name}...
        </div>
      )}

      {modelError && (
        <div className="pointer-events-none absolute top-4 left-4 rounded-lg bg-amber-500/95 px-3 py-2 text-xs font-semibold text-slate-950">
          {modelError}
        </div>
      )}
    </div>
  );
}
