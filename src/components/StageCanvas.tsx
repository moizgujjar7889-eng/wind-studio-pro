import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlaceItem } from '../data/places';

interface StageCanvasProps {
  place: PlaceItem;
  windStrength: number; // 0 to 1
  modelUrl?: string;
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
  windStrength,
  modelUrl = '/models/character.glb',
}: StageCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const windRef = useRef(windStrength);
  const [modelError, setModelError] = useState<string | null>(null);

  useEffect(() => {
    windRef.current = windStrength;
  }, [windStrength]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 3.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 1.0, 0);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.8);
    dirLight.position.set(2.5, 4, 3);
    scene.add(dirLight);

    let mixer: THREE.AnimationMixer | null = null;
    let loadedModel: THREE.Object3D | null = null;
    let isDisposed = false;

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (isDisposed) return;
        setModelError(null);

        loadedModel = gltf.scene;
        const box = new THREE.Box3().setFromObject(loadedModel);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const targetHeight = 1.8;
        const scale = size.y > 0 ? targetHeight / size.y : 1;
        loadedModel.scale.setScalar(scale);

        const scaledBox = new THREE.Box3().setFromObject(loadedModel);
        loadedModel.position.x -= (scaledBox.min.x + scaledBox.max.x) / 2;
        loadedModel.position.y -= scaledBox.min.y;
        loadedModel.position.z -= (scaledBox.min.z + scaledBox.max.z) / 2;

        scene.add(loadedModel);

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(loadedModel);
          const clip =
            gltf.animations.find((a) => a.name === 'CINEMA_4D_Main') ||
            gltf.animations[0];
          const action = mixer.clipAction(clip);
          action.play();
        }
      },
      undefined,
      () => {
        if (!isDisposed) {
          setModelError(`Could not load 3D model at ${modelUrl}`);
        }
      }
    );

    const handleResize = () => {
      if (!container) return;
      const nextW = container.clientWidth || window.innerWidth;
      const nextH = container.clientHeight || window.innerHeight;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };

    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const wind = windRef.current;
      if (mixer) {
        const animSpeed = 0.75 + wind * 1.1;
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
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      if (loadedModel) {
        disposeObject3D(loadedModel);
      }
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [modelUrl]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      {place.kind === 'image' ? (
        <img
          src={place.src}
          alt={place.name}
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
          className="h-full w-full object-cover"
        />
      )}

      <div ref={containerRef} className="pointer-events-auto absolute inset-0" />

      {modelError && (
        <div className="pointer-events-none absolute top-4 left-4 rounded-lg bg-amber-500/90 px-3 py-2 text-xs font-medium text-slate-950">
          {modelError}
        </div>
      )}
    </div>
  );
}
