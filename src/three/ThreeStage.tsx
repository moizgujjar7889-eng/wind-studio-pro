import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  DressStyle,
  ExpressionMode,
  LocationPlace,
  ModelProfile,
  ParticleTheme,
  WindDirection,
} from '../data/studioCatalog';
import { Character3DHandle, createCharacter3D } from './character3d';
import { ImportedCharacterHandle } from './customModelLoader';

export type CameraPreset = 'full' | 'portrait' | 'low' | 'orbit';

export interface CustomPlaceMedia {
  id: string;
  name: string;
  url: string;
  isVideo: boolean;
}

interface ThreeStageProps {
  model: ModelProfile;
  dress: DressStyle;
  place: LocationPlace;
  customPlace: CustomPlaceMedia | null;
  expressionMode: ExpressionMode;
  windDirection: WindDirection;
  targetWind: number;
  cameraPreset: CameraPreset;
  customCharacter: ImportedCharacterHandle | null;
  onModelTap?: () => void;
  onDropModelFile?: (file: File) => void;
  onDropPlaceFile?: (file: File) => void;
}

const CAMERA_PRESETS: Record<
  Exclude<CameraPreset, 'orbit'>,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  full: { pos: [0, 1.05, 3.18], target: [0, 0.86, 0] },
  portrait: { pos: [0.14, 1.44, 1.48], target: [0, 1.32, 0] },
  low: { pos: [0.28, 0.56, 2.45], target: [0, 0.9, 0] },
};

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function create3DWindParticles(theme: ParticleTheme) {
  const isPetalOrLeaf = theme === 'sakura' || theme === 'city-leaves';
  const count = isPetalOrLeaf ? 34 : 42;
  const colorHex =
    theme === 'sakura'
      ? 0xffb7cf
      : theme === 'city-leaves'
        ? 0xd67c32
        : theme === 'golden-motes'
          ? 0xffe4a8
          : 0xf5f9ff;

  const geo =
    theme === 'sakura'
      ? new THREE.PlaneGeometry(0.036, 0.05)
      : theme === 'city-leaves'
        ? new THREE.PlaneGeometry(0.052, 0.028)
        : new THREE.PlaneGeometry(0.14, 0.004);

  const mat = isPetalOrLeaf
    ? new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.58,
        metalness: 0.02,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.74,
      })
    : new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });

  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.frustumCulled = false;
  inst.visible = isPetalOrLeaf;

  const items = Array.from({ length: count }, () => ({
    x: (Math.random() - 0.5) * 5.8,
    y: 0.08 + Math.random() * 2.8,
    z: (Math.random() - 0.5) * 3.4,
    vx: isPetalOrLeaf ? (Math.random() - 0.5) * 0.22 : 0.4 + Math.random() * 0.4,
    vy: isPetalOrLeaf ? -0.14 - Math.random() * 0.22 : (Math.random() - 0.5) * 0.1,
    vz: (Math.random() - 0.5) * 0.16,
    rx: isPetalOrLeaf ? Math.random() * Math.PI * 2 : 0,
    ry: isPetalOrLeaf ? Math.random() * Math.PI * 2 : 0,
    rz: isPetalOrLeaf ? Math.random() * Math.PI * 2 : (Math.random() - 0.5) * 0.15,
    vr: 0.9 + Math.random() * 1.4,
    scale: 0.65 + Math.random() * 0.65,
  }));

  const update = (dt: number, wind: number, windDir: WindDirection) => {
    if (!isPetalOrLeaf) {
      const visible = wind > 0.06;
      inst.visible = visible;
      if (!visible) return;
      mat.opacity = Math.min(0.36, (wind - 0.06) * 0.52);
    }

    const dirBias = windDir === 'left' ? -1 : windDir === 'right' ? 1 : 0;
    for (let i = 0; i < count; i++) {
      const p = items[i];
      if (isPetalOrLeaf) {
        const windX = dirBias * wind * 3.2 + Math.sin(p.y * 2.3 + i) * (0.16 + wind * 0.72);
        const windY = windDir === 'up' ? wind * 1.9 - 0.18 : p.vy - wind * 0.06;
        p.x += (p.vx + windX) * dt;
        p.y += windY * dt;
        p.z += p.vz * dt;
        p.rx += p.vr * dt * (1 + wind * 2.0);
        p.ry += p.vr * 0.7 * dt * (1 + wind * 2.0);
        _dummy.scale.setScalar(p.scale);
      } else {
        const flowX = dirBias === 0 ? 0.85 : dirBias * 2.8;
        const flowY = windDir === 'up' ? 2.2 : 0.25;
        p.x += (flowX * wind + Math.sin(p.y * 3 + i) * 0.2) * dt;
        p.y += (flowY * wind + p.vy) * dt;
        p.z += p.vz * dt;
        p.rz = windDir === 'up' ? Math.PI * 0.42 : dirBias * 0.12;
        _dummy.scale.set(p.scale * (0.7 + wind * 1.1), 1, 1);
      }

      if (p.y < 0.04) {
        p.y = 2.75;
        p.x = (Math.random() - 0.5) * 5.2;
      } else if (p.y > 2.95) {
        p.y = 0.06;
        p.x = (Math.random() - 0.5) * 4.8;
      }
      if (p.x > 3.2) p.x = -3.1;
      if (p.x < -3.2) p.x = 3.1;

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    geo.dispose();
    mat.dispose();
  };

  return { inst, update, dispose };
}

export const ThreeStage: React.FC<ThreeStageProps> = ({
  model,
  dress,
  place,
  customPlace,
  expressionMode,
  windDirection,
  targetWind,
  cameraPreset,
  customCharacter,
  onModelTap,
  onDropModelFile,
  onDropPlaceFile,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [bgErrorMap, setBgErrorMap] = useState<Record<string, boolean>>({});

  const liveRef = useRef({
    model,
    dress,
    place,
    expressionMode,
    windDirection,
    targetWind,
    cameraPreset,
    customCharacter,
    onModelTap,
  });
  liveRef.current = {
    model,
    dress,
    place,
    expressionMode,
    windDirection,
    targetWind,
    cameraPreset,
    customCharacter,
    onModelTap,
  };

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    keyLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    builtinChar: Character3DHandle;
    particles: ReturnType<typeof create3DWindParticles>;
    activeCustomGroup: THREE.Group | null;
    maxAnisotropy: number;
    cameraTransitioning: boolean;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.05, 3.18);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.86, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.05;
    controls.maxDistance = 5.5;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.49;

    // 3-Point Realistic Studio + Sunlight Rig (balanced to preserve natural skin & fabric contrast)
    const hemiLight = new THREE.HemisphereLight(0xffe8d2, 0x4c4038, 0.52);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe5c4, 1.32);
    keyLight.position.set(3.2, 5.8, 4.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -2.8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4e8ff, 0.38);
    rimLight.position.set(-3.0, 3.6, -3.5);
    scene.add(rimLight);

    // Real 3D Shadow Catcher Floor (blends character's 3D shadow directly onto photo/video backdrop!)
    const shadowFloorGeo = new THREE.PlaneGeometry(8, 8);
    shadowFloorGeo.rotateX(-Math.PI / 2);
    const shadowFloorMat = new THREE.ShadowMaterial({ opacity: 0.36 });
    const shadowFloor = new THREE.Mesh(shadowFloorGeo, shadowFloorMat);
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // Subtle soft contact shadow disc beneath feet (visible even in software WebGL)
    const contactCanvas = document.createElement('canvas');
    contactCanvas.width = 128;
    contactCanvas.height = 128;
    const cctx = contactCanvas.getContext('2d')!;
    const cGrad = cctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    cGrad.addColorStop(0, 'rgba(10,8,6,0.48)');
    cGrad.addColorStop(0.55, 'rgba(10,8,6,0.18)');
    cGrad.addColorStop(1, 'rgba(10,8,6,0)');
    cctx.fillStyle = cGrad;
    cctx.fillRect(0, 0, 128, 128);
    const contactTex = new THREE.CanvasTexture(contactCanvas);
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.002;
    scene.add(contactPlane);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const init = liveRef.current;

    const builtinChar = createCharacter3D(init.model, init.dress, maxAnisotropy);
    scene.add(builtinChar.group);

    const particles = create3DWindParticles(init.place.particleTheme);
    scene.add(particles.inst);

    sceneRefs.current = {
      scene,
      renderer,
      camera,
      controls,
      keyLight,
      hemiLight,
      builtinChar,
      particles,
      activeCustomGroup: null,
      maxAnisotropy,
      cameraTransitioning: false,
    };

    const onControlsStart = () => {
      if (sceneRefs.current) {
        sceneRefs.current.cameraTransitioning = false;
      }
    };
    controls.addEventListener('start', onControlsStart);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resize = () => {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    let frameId = 0;
    let disposed = false;
    let smoothedWind = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const state = liveRef.current;
      const refs = sceneRefs.current;
      if (!refs) return;

      smoothedWind = THREE.MathUtils.lerp(
        smoothedWind,
        state.targetWind,
        1 - Math.exp(-10 * dt)
      );

      // Living parallax motion on photorealistic backdrop synchronized with camera azimuth + gentle breeze
      if (bgLayerRef.current) {
        const az = controls.getAzimuthalAngle();
        const panX = THREE.MathUtils.clamp(-az * 28, -40, 40) + Math.sin(elapsed * 0.45) * 6;
        const panY = Math.cos(elapsed * 0.35) * 3 + smoothedWind * 4;
        const scale = 1.07 + smoothedWind * 0.015;
        bgLayerRef.current.style.transform = `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      }

      // 3D Wind particles
      refs.particles.update(dt, smoothedWind, state.windDirection);

      // Update active character (real Sketchfab/Mixamo .GLB/.FBX OR built-in 3D rig)
      if (state.customCharacter) {
        refs.builtinChar.group.visible = false;
        state.customCharacter.update(
          elapsed,
          dt,
          smoothedWind,
          state.windDirection,
          state.expressionMode,
          state.dress
        );
      } else {
        refs.builtinChar.group.visible = true;
        refs.builtinChar.update(
          elapsed,
          dt,
          smoothedWind,
          state.windDirection,
          state.expressionMode,
          state.dress
        );
      }

      if (state.cameraPreset === 'orbit') {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.35;
      } else {
        controls.autoRotate = false;
        if (refs.cameraTransitioning) {
          const preset = CAMERA_PRESETS[state.cameraPreset];
          _goalPos.set(preset.pos[0], preset.pos[1], preset.pos[2]);
          _goalTarget.set(preset.target[0], preset.target[1], preset.target[2]);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _goalPos.x, 6, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _goalPos.y, 6, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _goalPos.z, 6, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _goalTarget.x, 6, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _goalTarget.y, 6, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _goalTarget.z, 6, dt);
          if (camera.position.distanceTo(_goalPos) < 0.015) {
            refs.cameraTransitioning = false;
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      builtinChar.dispose();
      refsCleanup();
      shadowFloorGeo.dispose();
      shadowFloorMat.dispose();
      contactTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };

    function refsCleanup() {
      sceneRefs.current?.particles.dispose();
    }
  }, []);

  // Sync Model & Dress theme updates
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.builtinChar.applyTheme(model, dress, refs.maxAnisotropy);
  }, [model, dress]);

  // Sync Place Particle Theme
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.scene.remove(refs.particles.inst);
    refs.particles.dispose();
    const nextParticles = create3DWindParticles(place.particleTheme);
    refs.particles = nextParticles;
    refs.scene.add(nextParticles.inst);
  }, [place.id, place.particleTheme]);

  // Sync Custom Imported Sketchfab/Mixamo Character
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    if (refs.activeCustomGroup) {
      refs.scene.remove(refs.activeCustomGroup);
      refs.activeCustomGroup = null;
    }
    if (customCharacter) {
      refs.scene.add(customCharacter.group);
      refs.activeCustomGroup = customCharacter.group;
      // Reset camera smoothly to Full 3D framing whenever a new character loads
      refs.cameraTransitioning = true;
    }
  }, [customCharacter]);

  useEffect(() => {
    if (sceneRefs.current && cameraPreset !== 'orbit') {
      sceneRefs.current.cameraTransitioning = true;
    }
  }, [cameraPreset]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    sceneRefs.current?.builtinChar.setGazeTarget(nx, ny);
  };

  const handleDoubleClick = () => {
    sceneRefs.current?.builtinChar.triggerTapReaction();
    onModelTap?.();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (['glb', 'gltf', 'fbx'].includes(ext)) {
      onDropModelFile?.(file);
    } else if (['jpg', 'jpeg', 'png', 'webp', 'mp4', 'webm'].includes(ext)) {
      onDropPlaceFile?.(file);
    }
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      onPointerMove={handlePointerMove}
      onDoubleClick={handleDoubleClick}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={handleDrop}
    >
      {/* Living Photorealistic Backdrop (Custom Photo/Video OR High-Res Place Photo with Parallax) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ background: place.fallbackGradient }}
      >
        <div ref={bgLayerRef} className="w-full h-full will-change-transform">
          {customPlace ? (
            customPlace.isVideo ? (
              <video
                key={customPlace.url}
                src={customPlace.url}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <img
                key={customPlace.url}
                src={customPlace.url}
                alt={customPlace.name}
                className="w-full h-full object-cover object-center"
              />
            )
          ) : (
            !bgErrorMap[place.id] && (
              <img
                key={place.id}
                src={place.imageUrl}
                alt={`${place.name} backdrop`}
                referrerPolicy="no-referrer"
                onError={() => setBgErrorMap((prev) => ({ ...prev, [place.id]: true }))}
                className="w-full h-full object-cover object-center"
              />
            )
          )}
        </div>
        {/* Subtle top/bottom vignette scrim */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/55 pointer-events-none" />
      </div>

      {/* Transparent 3D WebGL Layer (3D Character + Real Shadows + 3D Wind Particles) */}
      <div ref={mountRef} className="relative z-10 w-full h-full" />

      {isDraggingFile && (
        <div className="absolute inset-4 z-30 rounded-2xl border-2 border-dashed border-rose-400 bg-stone-950/85 flex flex-col items-center justify-center text-center pointer-events-none">
          <p className="font-serif text-2xl font-bold text-white">
            Drop 3D Character or Place Background
          </p>
          <p className="mt-1 text-sm text-stone-300">
            Supports .GLB / .FBX characters and .JPG / .PNG / .MP4 places
          </p>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-30 bg-stone-950/90 flex items-center justify-center p-6 text-center">
          <p className="text-sm text-stone-200">
            3D graphics context paused. Restoring automatically...
          </p>
        </div>
      )}
    </div>
  );
};
