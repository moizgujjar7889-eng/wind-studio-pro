import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Eye,
  EyeOff,
  ImagePlus,
  Mic,
  MicOff,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { useBlowDetector } from './audio/useBlowDetector';
import {
  DRESSES,
  DressStyle,
  ExpressionMode,
  LocationPlace,
  MODELS,
  ModelProfile,
  PLACES,
  WindDirection,
} from './data/studioCatalog';
import {
  ImportedCharacterHandle,
  loadCustomCharacterFile,
} from './three/customModelLoader';
import { CameraPreset, CustomPlaceMedia, ThreeStage } from './three/ThreeStage';
import { BUILTIN_CHARACTERS, BUILTIN_PLACES, BuiltinCharacter } from './data/builtinAssets';

type StudioTab = 'models' | 'dresses' | 'places' | 'controls';

const EXPRESSION_OPTIONS: { id: ExpressionMode; label: string }[] = [
  { id: 'auto', label: 'Auto Reactive' },
  { id: 'smile', label: 'Warm Smile' },
  { id: 'playful', label: 'Playful' },
  { id: 'laugh', label: 'Giggling' },
  { id: 'wink', label: 'Wink' },
];

const CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: 'full', label: 'Full 3D' },
  { id: 'portrait', label: 'Close-Up' },
  { id: 'low', label: 'Low Angle' },
  { id: 'orbit', label: '360° Orbit' },
];

export default function App() {
  const [selectedModelId, setSelectedModelId] = useState<string>(MODELS[0].id);
  const [selectedDressId, setSelectedDressId] = useState<string>(MODELS[0].defaultDressId);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(PLACES[0].id);
  const [expressionMode, setExpressionMode] = useState<ExpressionMode>('auto');
  const [windDirection, setWindDirection] = useState<WindDirection>('up');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('full');
  const [activeTab, setActiveTab] = useState<StudioTab>('models');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Wind sources
  const [sliderWind, setSliderWind] = useState<number>(0);
  const [isHoldingBlow, setIsHoldingBlow] = useState<boolean>(false);
  const [holdBoostWind, setHoldBoostWind] = useState<number>(0);
  const [micSensitivity, setMicSensitivity] = useState<number>(1.35);

  // Custom Sketchfab / Mixamo 3D model state
  const [customCharacter, setCustomCharacter] = useState<ImportedCharacterHandle | null>(null);
  const [importLoading, setImportLoading] = useState<boolean>(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [customOverlayEnabled, setCustomOverlayEnabled] = useState<boolean>(false);
  const [customAnimIndex, setCustomAnimIndex] = useState<number>(0);
  const [customFloorOffset, setCustomFloorOffset] = useState<number>(0);
  const modelFileInputRef = useRef<HTMLInputElement>(null);
  const [activeBuiltinCharId, setActiveBuiltinCharId] = useState<string | null>(null);
  const [outfitVersion, setOutfitVersion] = useState<number>(0);
  const [outfitTint, setOutfitTintState] = useState<string | null>(null);

  // Custom User Place (Photo / Video background)
  const [customPlaces, setCustomPlaces] = useState<CustomPlaceMedia[]>([]);
  const [activeCustomPlaceId, setActiveCustomPlaceId] = useState<string | null>(null);
  const placeFileInputRef = useRef<HTMLInputElement>(null);

  const [hasInteracted, setHasInteracted] = useState<boolean>(false);

  const {
    micStatus,
    micWindLevel,
    rawInputLevel,
    isBlowing,
    errorMessage,
    startMic,
    stopMic,
    calibrateNoiseFloor,
    updateWindSound,
  } = useBlowDetector({ sensitivity: micSensitivity });

  const activeModel: ModelProfile = useMemo(
    () => MODELS.find((m) => m.id === selectedModelId) ?? MODELS[0],
    [selectedModelId]
  );

  const activeDress: DressStyle = useMemo(
    () => DRESSES.find((d) => d.id === selectedDressId) ?? DRESSES[0],
    [selectedDressId]
  );

  const activePlace: LocationPlace = useMemo(
    () => PLACES.find((p) => p.id === selectedPlaceId) ?? PLACES[0],
    [selectedPlaceId]
  );

  const activeCustomPlace: CustomPlaceMedia | null = useMemo(
    () =>
      customPlaces.find((p) => p.id === activeCustomPlaceId) ??
      BUILTIN_PLACES.find((p) => p.id === activeCustomPlaceId) ??
      null,
    [customPlaces, activeCustomPlaceId]
  );

  // Smooth ramp for Hold-to-Blow button / Spacebar
  const holdRafRef = useRef<number>(0);
  useEffect(() => {
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setHoldBoostWind((prev) => {
        const target = isHoldingBlow ? 0.96 : 0;
        const rate = isHoldingBlow ? 3.2 : 2.1;
        const next = prev + (target - prev) * (1 - Math.exp(-rate * dt));
        return next < 0.004 && !isHoldingBlow ? 0 : next;
      });
      holdRafRef.current = requestAnimationFrame(tick);
    };
    holdRafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(holdRafRef.current);
  }, [isHoldingBlow]);

  const effectiveWind = Math.min(1, Math.max(micWindLevel, sliderWind, holdBoostWind));
  const windPercent = Math.round(effectiveWind * 100);

  useEffect(() => {
    updateWindSound(effectiveWind, isMuted);
  }, [effectiveWind, isMuted, updateWindSound]);

  useEffect(() => {
    if (customCharacter) {
      customCharacter.setSkirtOverlay(customOverlayEnabled, activeDress, 4);
    }
  }, [customCharacter, customOverlayEnabled, activeDress]);

  useEffect(() => {
    if (customCharacter) {
      customCharacter.setFloorOffset(customFloorOffset);
    }
  }, [customCharacter, customFloorOffset]);

  useEffect(() => {
    return () => {
      customCharacter?.dispose();
    };
  }, [customCharacter]);

  useEffect(() => {
    return () => {
      customPlaces.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [customPlaces]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsHoldingBlow(true);
        setHasInteracted(true);
      } else if (e.key === 'h' || e.key === 'H') {
        setZenMode((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsHoldingBlow(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleImportModelFile = useCallback(
    async (file: File) => {
      setImportLoading(true);
      setImportError(null);
      setHasInteracted(true);
      try {
        const handle = await loadCustomCharacterFile(file, activeDress, 4);
        setCustomCharacter((prev) => {
          prev?.dispose();
          return handle;
        });
        setActiveBuiltinCharId(null);
        setCustomOverlayEnabled(false);
        setCustomAnimIndex(0);
        setCustomFloorOffset(0);
        setOutfitTintState(null);
        setOutfitVersion((v) => v + 1);
      } catch (err) {
        setImportError(
          err instanceof Error
            ? err.message
            : 'Could not load 3D file. Use a .glb, .gltf, or .fbx file.'
        );
      } finally {
        setImportLoading(false);
      }
    },
    [activeDress]
  );

  const handleLoadBuiltinCharacter = useCallback(
    async (item: BuiltinCharacter) => {
      setImportLoading(true);
      setImportError(null);
      setHasInteracted(true);
      try {
        const res = await fetch(item.url);
        if (!res.ok) throw new Error(`Could not download ${item.name} (${res.status}).`);
        const blob = await res.blob();
        const file = new File([blob], `${item.name}.glb`, { type: 'model/gltf-binary' });
        const handle = await loadCustomCharacterFile(file, activeDress, 4);
        setCustomCharacter((prev) => {
          prev?.dispose();
          return handle;
        });
        setActiveBuiltinCharId(item.id);
        setCustomOverlayEnabled(false);
        setCustomAnimIndex(0);
        setCustomFloorOffset(0);
        setOutfitTintState(null);
        setOutfitVersion((v) => v + 1);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Could not load this character.');
      } finally {
        setImportLoading(false);
      }
    },
    [activeDress]
  );

  const handleImportPlaceFile = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    const isVideo = /\.(mp4|webm|mov)$/i.test(file.name) || file.type.startsWith('video/');
    const id = `custom-place-${Date.now()}`;
    const entry: CustomPlaceMedia = {
      id,
      name: file.name.replace(/\.[^.]+$/, ''),
      url,
      isVideo,
    };
    setCustomPlaces((prev) => [entry, ...prev]);
    setActiveCustomPlaceId(id);
    setHasInteracted(true);
  }, []);

  const handleSelectBuiltinModel = useCallback((model: ModelProfile) => {
    setCustomCharacter((prev) => {
      prev?.dispose();
      return null;
    });
    setImportError(null);
    setActiveBuiltinCharId(null);
    setSelectedModelId(model.id);
    setSelectedDressId(model.defaultDressId);
  }, []);

  const handleToggleMic = useCallback(() => {
    setHasInteracted(true);
    if (micStatus === 'active' || micStatus === 'requesting') {
      stopMic();
    } else {
      startMic();
    }
  }, [micStatus, startMic, stopMic]);

  const handleTabClick = (tab: StudioTab) => {
    if (activeTab === tab && drawerOpen) {
      setDrawerOpen(false);
    } else {
      setActiveTab(tab);
      setDrawerOpen(true);
    }
  };

  const windDescription =
    windPercent < 12
      ? 'Calm Breeze'
      : windPercent < 42
        ? 'Light Flutter'
        : windPercent < 72
          ? 'Holding Hem'
          : 'Strong Gust';

  return (
    <div className="relative flex flex-col w-screen h-[100dvh] overflow-hidden bg-stone-950 text-stone-100">
      {/* Hidden file inputs for user's local 3D Characters & Places */}
      <input
        ref={modelFileInputRef}
        type="file"
        accept=".glb,.gltf,.fbx"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImportModelFile(file);
          e.target.value = '';
        }}
      />
      <input
        ref={placeFileInputRef}
        type="file"
        accept="image/*,video/mp4,video/webm"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImportPlaceFile(file);
          e.target.value = '';
        }}
      />

      {/* TOP BAR: Strictly 3 zones */}
      {!zenMode && (
        <header className="relative z-30 flex items-center justify-between gap-8 px-4 sm:px-6 h-13 bg-stone-950 border-b border-white/10 shrink-0">
          <a
            href="#stage"
            onClick={(e) => {
              e.preventDefault();
              setZenMode(false);
            }}
            className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-stone-50 whitespace-nowrap shrink-0"
          >
            Breeze Studio
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-300">
            {(
              [
                ['models', '3D Models'],
                ['dresses', 'Dresses'],
                ['places', 'Places'],
                ['controls', 'Mood & Mic'],
              ] as [StudioTab, string][]
            ).map(([tabId, label]) => {
              const isActive = drawerOpen && activeTab === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => handleTabClick(tabId)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-white border-rose-400'
                      : 'text-stone-400 border-transparent hover:text-stone-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleToggleMic}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-400 ${
                micStatus === 'active'
                  ? 'bg-rose-500 text-white hover:bg-rose-600'
                  : 'bg-stone-100 text-stone-950 hover:bg-white'
              }`}
            >
              {micStatus === 'active' ? (
                <>
                  <Mic className="w-4 h-4 shrink-0" />
                  <span>Mic Active</span>
                </>
              ) : micStatus === 'requesting' ? (
                <>
                  <Mic className="w-4 h-4 shrink-0" />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <MicOff className="w-4 h-4 shrink-0" />
                  <span>Enable Mic</span>
                </>
              )}
            </button>
          </div>
        </header>
      )}

      {/* MAIN REALISTIC STAGE VIEWPORT */}
      <main id="stage" className="relative flex-1 min-h-0 w-full overflow-hidden">
        <ThreeStage
          model={activeModel}
          dress={activeDress}
          place={activePlace}
          customPlace={activeCustomPlace}
          expressionMode={expressionMode}
          windDirection={windDirection}
          targetWind={effectiveWind}
          cameraPreset={cameraPreset}
          customCharacter={customCharacter}
          onModelTap={() => setHasInteracted(true)}
          onDropModelFile={handleImportModelFile}
          onDropPlaceFile={handleImportPlaceFile}
        />

        {/* Top-Left Minimal Metadata & Live Wind Meter */}
        <div className="absolute top-3 left-4 sm:top-4 sm:left-6 z-20 pointer-events-none">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            <span className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-white">
              {customCharacter
                ? customCharacter.fileName.replace(/\.(glb|gltf|fbx)$/i, '')
                : activeModel.name}
            </span>
            <span aria-hidden="true" className="text-white/60">·</span>
            <span className="font-medium text-stone-100">
              {customCharacter && !customOverlayEnabled ? 'Original Outfit' : activeDress.name}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-white/60">·</span>
            <span className="hidden sm:inline text-stone-200">
              {activeCustomPlace ? activeCustomPlace.name : activePlace.name}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-3 text-xs text-stone-100 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            <span className="font-mono tabular-nums font-semibold text-white">
              {windPercent}%
            </span>
            <span>{windDescription}</span>
            {isBlowing && micStatus === 'active' && (
              <span className="text-rose-300 font-medium">Blowing detected</span>
            )}
          </div>
          <div className="mt-1.5 w-36 sm:w-44 h-1.5 rounded-full bg-black/50 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-rose-300 to-rose-500 transition-[width] duration-75"
              style={{ width: `${windPercent}%` }}
            />
          </div>
        </div>

        {/* Top-Right Compact Actions */}
        <div className="absolute top-3 right-4 sm:top-4 sm:right-6 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMuted((prev) => !prev)}
            title={isMuted ? 'Unmute Wind Audio' : 'Mute Wind Audio'}
            aria-label={isMuted ? 'Unmute Wind Audio' : 'Mute Wind Audio'}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-stone-950/80 hover:bg-stone-900 text-stone-100 border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setZenMode((prev) => !prev)}
            title={zenMode ? 'Show Controls (H)' : 'Clean View (H)'}
            aria-label={zenMode ? 'Show Controls' : 'Clean View'}
            className="min-w-[36px] min-h-[36px] px-2.5 rounded-lg bg-stone-950/80 hover:bg-stone-900 text-stone-100 border border-white/15 flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
          >
            {zenMode ? (
              <>
                <Eye className="w-4 h-4" />
                <span className="hidden sm:inline">Show UI</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4" />
                <span className="hidden sm:inline">Clean View</span>
              </>
            )}
          </button>
        </div>

        {/* First-Load Tip */}
        {!hasInteracted && !zenMode && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-3.5 py-1.5 rounded-lg bg-stone-950/85 border border-white/15 text-xs text-stone-100 whitespace-nowrap">
            Drag to orbit 360° · Blow into mic or hold Spacebar · Drop .GLB/.FBX model or Place photo
          </div>
        )}

        {/* Inline Error Notification */}
        {(errorMessage || importError) && !zenMode && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-md w-[92vw] px-4 py-2.5 rounded-xl bg-stone-950/92 border border-rose-400/35 text-xs text-stone-200 flex items-center justify-between gap-3">
            <span>{importError || errorMessage}</span>
            <button
              type="button"
              onClick={() => {
                if (importError) setImportError(null);
                else startMic();
              }}
              className="text-rose-300 hover:text-rose-200 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {importError ? 'Dismiss' : 'Retry'}
            </button>
          </div>
        )}
      </main>

      {/* COMPACT BOTTOM CONTROL DOCK */}
      {!zenMode && (
        <section
          aria-label="Wind and Stage Controls"
          className="relative z-30 bg-stone-950 border-t border-white/10 shrink-0"
        >
          {/* Row 1: Primary Wind + Camera Controls */}
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-1.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <button
                type="button"
                onPointerDown={() => {
                  setIsHoldingBlow(true);
                  setHasInteracted(true);
                }}
                onPointerUp={() => setIsHoldingBlow(false)}
                onPointerLeave={() => setIsHoldingBlow(false)}
                onPointerCancel={() => setIsHoldingBlow(false)}
                className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-transform active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer select-none ${
                  isHoldingBlow
                    ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/25'
                    : 'bg-rose-500/90 hover:bg-rose-500 text-white'
                }`}
              >
                <Wind className="w-4 h-4 shrink-0" />
                <span>{isHoldingBlow ? 'Blowing...' : 'Hold to Blow'}</span>
              </button>

              <div className="flex items-center gap-2 flex-1 min-w-[90px] max-w-xs">
                <label htmlFor="wind-slider" className="sr-only">
                  Manual Wind Strength
                </label>
                <input
                  id="wind-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(sliderWind * 100)}
                  onChange={(e) => {
                    setSliderWind(Number(e.target.value) / 100);
                    setHasInteracted(true);
                  }}
                  className="breeze-slider w-full"
                />
                {sliderWind > 0 && (
                  <button
                    type="button"
                    onClick={() => setSliderWind(0)}
                    title="Reset wind slider"
                    aria-label="Reset wind slider"
                    className="min-w-[30px] min-h-[30px] rounded-md text-stone-400 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Camera View Angles */}
            <div
              role="group"
              aria-label="Camera Presets"
              className="hidden lg:flex items-center gap-1 p-1 rounded-lg bg-stone-900 border border-white/10 shrink-0"
            >
              <Camera className="w-3.5 h-3.5 text-stone-400 ml-1.5 mr-1" />
              {CAMERA_OPTIONS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraPreset(cam.id)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cameraPreset === cam.id
                      ? 'bg-stone-100 text-stone-950'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            {/* Wind Direction */}
            <div
              role="group"
              aria-label="Wind Direction"
              className="flex items-center gap-1 p-1 rounded-lg bg-stone-900 border border-white/10 shrink-0"
            >
              {(
                [
                  ['left', ArrowLeft, 'Left'],
                  ['up', ArrowUp, 'Up'],
                  ['right', ArrowRight, 'Right'],
                ] as const
              ).map(([dir, Icon, label]) => {
                const active = windDirection === dir;
                return (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setWindDirection(dir)}
                    title={`${label} Breeze`}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-stone-100 text-stone-950'
                        : 'text-stone-400 hover:text-stone-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Mobile Tab Switcher & Desktop Collapse Toggle */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex md:hidden items-center gap-1 p-1 rounded-lg bg-stone-900 border border-white/10">
                {(
                  [
                    ['models', 'Model'],
                    ['dresses', 'Dress'],
                    ['places', 'Place'],
                    ['controls', 'Mood'],
                  ] as [StudioTab, string][]
                ).map(([tabId, label]) => (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => handleTabClick(tabId)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      drawerOpen && activeTab === tabId
                        ? 'bg-rose-500 text-white'
                        : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen((prev) => !prev)}
                className="hidden md:flex min-h-[34px] px-3 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 border border-white/10 text-xs font-medium text-stone-200 items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{drawerOpen ? 'Hide Tray' : 'Customize'}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Active Studio Tray */}
          {drawerOpen && (
            <div className="border-t border-white/10 bg-stone-900/70">
              <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2">
                {/* 3D MODELS TAB */}
                {activeTab === 'models' && (
                  <div className="flex items-stretch gap-2.5 overflow-x-auto pb-0.5">
                    <button
                      type="button"
                      disabled={importLoading}
                      onClick={() => modelFileInputRef.current?.click()}
                      className={`flex items-center gap-2.5 min-w-[205px] p-2 rounded-xl border text-left transition-colors shrink-0 cursor-pointer disabled:opacity-60 ${
                        customCharacter
                          ? 'bg-stone-800 border-rose-400/80'
                          : 'bg-stone-900 border-dashed border-white/25 hover:border-rose-400/70'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-full shrink-0 bg-rose-500/20 border border-rose-400/40 flex items-center justify-center">
                        <Upload className="w-4 h-4 text-rose-300" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-white truncate">
                          {importLoading
                            ? 'Loading 3D Model...'
                            : customCharacter
                              ? 'Change .GLB / .FBX'
                              : 'Load Sketchfab / Mixamo'}
                        </div>
                        <p className="text-[11px] text-stone-300 truncate">
                          .glb, .gltf, or .fbx file
                        </p>
                      </div>
                    </button>

                    {BUILTIN_CHARACTERS.map((item) => {
                      const isSelected = !!customCharacter && activeBuiltinCharId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={importLoading}
                          title={item.credit}
                          onClick={() => handleLoadBuiltinCharacter(item)}
                          className={`flex items-center gap-2.5 min-w-[185px] p-2 rounded-xl border text-left transition-colors shrink-0 cursor-pointer disabled:opacity-60 ${
                            isSelected
                              ? 'bg-stone-800 border-rose-400/80'
                              : 'bg-stone-900 border-white/10 hover:border-rose-400/60'
                          }`}
                        >
                          <div
                            className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-sm font-bold text-white"
                            style={{ background: `linear-gradient(135deg, ${item.accent}, #1c1917)` }}
                          >
                            {item.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{item.name}</div>
                            <p className="text-[11px] text-stone-300 truncate">{item.blurb}</p>
                          </div>
                        </button>
                      );
                    })}

                    {customCharacter && (
                      <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-stone-800 border border-rose-400/50 shrink-0">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white truncate max-w-[120px]">
                              {customCharacter.fileName}
                            </span>
                            <button
                              type="button"
                              onClick={() => setCustomOverlayEnabled((prev) => !prev)}
                              className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                                customOverlayEnabled
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-stone-700 text-stone-200 hover:bg-stone-600'
                              }`}
                            >
                              {customOverlayEnabled ? 'Extra Skirt On' : 'Add Extra Skirt'}
                            </button>
                            {customCharacter.animationNames.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next =
                                    (customAnimIndex + 1) % customCharacter.animationNames.length;
                                  setCustomAnimIndex(next);
                                  customCharacter.setAnimationIndex(next);
                                }}
                                className="px-2 py-0.5 rounded bg-stone-700 hover:bg-stone-600 text-[11px] text-stone-200 cursor-pointer"
                              >
                                Clip {customAnimIndex + 1}/{customCharacter.animationNames.length}
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-stone-300 whitespace-nowrap">
                              Floor Height
                            </span>
                            <input
                              type="range"
                              min={-0.6}
                              max={0.6}
                              step={0.02}
                              value={customFloorOffset}
                              onChange={(e) => setCustomFloorOffset(Number(e.target.value))}
                              className="breeze-slider w-24"
                            />
                            {customFloorOffset !== 0 && (
                              <button
                                type="button"
                                onClick={() => setCustomFloorOffset(0)}
                                className="text-[10px] text-rose-300 hover:text-rose-200 cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          {customCharacter.outfitParts.length > 0 && (
                            <div key={outfitVersion} className="mt-1.5 space-y-1">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="text-[10px] text-stone-300 mr-1">Outfit</span>
                                {customCharacter.outfitParts.map((part) => (
                                  <button
                                    key={part.id}
                                    type="button"
                                    onClick={() => {
                                      customCharacter.setPartVisible(part.id, !part.visible);
                                      setOutfitVersion((v) => v + 1);
                                    }}
                                    className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                                      part.visible
                                        ? 'bg-rose-500 text-white'
                                        : 'bg-stone-700 text-stone-400 line-through hover:bg-stone-600'
                                    }`}
                                  >
                                    {part.label}
                                  </button>
                                ))}
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-stone-300 mr-1">Colour</span>
                                {['#ff5c8a', '#a855f7', '#38bdf8', '#34d399', '#fbbf24', '#f8fafc'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    title="Tint outfit"
                                    onClick={() => {
                                      customCharacter.setOutfitTint(c);
                                      setOutfitTintState(c);
                                    }}
                                    className={`w-4 h-4 rounded-full border cursor-pointer ${
                                      outfitTint === c ? 'border-white scale-110' : 'border-white/30'
                                    }`}
                                    style={{ backgroundColor: c }}
                                  />
                                ))}
                                {outfitTint && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      customCharacter.setOutfitTint(null);
                                      setOutfitTintState(null);
                                    }}
                                    className="text-[10px] text-rose-300 hover:text-rose-200 cursor-pointer ml-1"
                                  >
                                    Original
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectBuiltinModel(activeModel)}
                          title="Remove custom model"
                          className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-stone-700 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {MODELS.map((model) => {
                      const isSelected = !customCharacter && model.id === activeModel.id;
                      const signatureDress = DRESSES.find((d) => d.id === model.defaultDressId);
                      return (
                        <button
                          key={model.id}
                          type="button"
                          onClick={() => handleSelectBuiltinModel(model)}
                          className={`flex items-center gap-2.5 min-w-[195px] p-2 rounded-xl border text-left transition-colors shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-stone-800 border-rose-400/70'
                              : 'bg-stone-900 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div
                            className="w-10 h-10 rounded-full shrink-0 border border-white/20 flex items-center justify-center relative overflow-hidden"
                            style={{ backgroundColor: model.skinBase }}
                          >
                            <div
                              className="absolute top-0 inset-x-0 h-4.5 rounded-t-full"
                              style={{ backgroundColor: model.hairPrimary }}
                            />
                            <div
                              className="w-3.5 h-1 rounded-full mt-2.5"
                              style={{ backgroundColor: model.lipColor }}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-serif text-base font-bold text-white truncate">
                                {model.name}
                              </span>
                              <span className="text-[11px] text-stone-400 truncate">
                                {model.origin}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-300 truncate">
                              {signatureDress?.name ?? model.tagline}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* DRESSES TAB */}
                {activeTab === 'dresses' && (
                  <div className="flex items-stretch gap-2.5 overflow-x-auto pb-0.5">
                    {DRESSES.map((dress) => {
                      const isSelected = dress.id === activeDress.id;
                      const isModelsOwn = dress.id === activeModel.defaultDressId;
                      return (
                        <button
                          key={dress.id}
                          type="button"
                          onClick={() => setSelectedDressId(dress.id)}
                          className={`flex items-center gap-2.5 min-w-[195px] p-2 rounded-xl border text-left transition-colors shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-stone-800 border-rose-400/70'
                              : 'bg-stone-900 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div
                            className="w-10 h-10 rounded-lg shrink-0 border border-white/20 relative overflow-hidden"
                            style={{
                              background: `linear-gradient(135deg, ${dress.highlightColor}, ${dress.primaryColor} 55%, ${dress.secondaryColor})`,
                            }}
                          >
                            {dress.skirtPattern === 'polka' && (
                              <div
                                className="absolute inset-0 opacity-90"
                                style={{
                                  backgroundImage: `radial-gradient(${dress.accentColor} 2px, transparent 2px)`,
                                  backgroundSize: '10px 10px',
                                }}
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {dress.name}
                            </div>
                            <div className="text-[11px] text-stone-400 truncate">
                              {dress.fabricLabel}
                              {isModelsOwn ? ` · ${activeModel.name}` : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* PLACES TAB (Realistic Photorealistic Places + User Photo/Video Importer) */}
                {activeTab === 'places' && (
                  <div className="flex items-stretch gap-2.5 overflow-x-auto pb-0.5">
                    <button
                      type="button"
                      onClick={() => placeFileInputRef.current?.click()}
                      className="flex items-center gap-2.5 min-w-[195px] p-2 rounded-xl border border-dashed border-white/25 hover:border-rose-400/70 bg-stone-900 text-left transition-colors shrink-0 cursor-pointer"
                    >
                      <div className="w-12 h-10 rounded-lg shrink-0 bg-rose-500/20 border border-rose-400/40 flex items-center justify-center">
                        <ImagePlus className="w-4 h-4 text-rose-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          Load Your Place
                        </div>
                        <div className="text-[11px] text-stone-300 truncate">
                          Photo or Video (.jpg, .mp4)
                        </div>
                      </div>
                    </button>

                    {BUILTIN_PLACES.map((bp) => {
                      const isSelected = activeCustomPlaceId === bp.id;
                      return (
                        <button
                          key={bp.id}
                          type="button"
                          onClick={() => {
                            setActiveCustomPlaceId(bp.id);
                            setHasInteracted(true);
                          }}
                          className={`flex items-center gap-2.5 min-w-[195px] p-1.5 rounded-xl border text-left shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-stone-800 border-rose-400/70'
                              : 'bg-stone-900 border-white/10 hover:border-rose-400/50'
                          }`}
                        >
                          <div className="w-14 h-10 rounded-lg shrink-0 overflow-hidden border border-white/15 bg-stone-800">
                            <img src={bp.poster} alt={bp.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{bp.name}</div>
                            <div className="text-[11px] text-stone-400 truncate">{bp.blurb}</div>
                          </div>
                        </button>
                      );
                    })}

                    {customPlaces.map((cp) => {
                      const isSelected = activeCustomPlaceId === cp.id;
                      return (
                        <div
                          key={cp.id}
                          className={`flex items-center gap-2 min-w-[195px] p-1.5 rounded-xl border shrink-0 ${
                            isSelected
                              ? 'bg-stone-800 border-rose-400/70'
                              : 'bg-stone-900 border-white/10'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveCustomPlaceId(cp.id)}
                            className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                          >
                            <div className="w-14 h-10 rounded-lg shrink-0 overflow-hidden border border-white/15 bg-stone-800">
                              {cp.isVideo ? (
                                <video src={cp.url} muted className="w-full h-full object-cover" />
                              ) : (
                                <img
                                  src={cp.url}
                                  alt={cp.name}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">
                                {cp.name}
                              </div>
                              <div className="text-[11px] text-stone-400">
                                {cp.isVideo ? 'Custom Video' : 'Custom Photo'}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              URL.revokeObjectURL(cp.url);
                              setCustomPlaces((prev) => prev.filter((item) => item.id !== cp.id));
                              if (activeCustomPlaceId === cp.id) setActiveCustomPlaceId(null);
                            }}
                            title="Remove place"
                            className="p-1 rounded text-stone-400 hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}

                    {PLACES.map((place) => {
                      const isSelected = !activeCustomPlaceId && place.id === activePlace.id;
                      return (
                        <button
                          key={place.id}
                          type="button"
                          onClick={() => {
                            setActiveCustomPlaceId(null);
                            setSelectedPlaceId(place.id);
                          }}
                          className={`flex items-center gap-2.5 min-w-[205px] p-1.5 rounded-xl border text-left transition-colors shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-stone-800 border-rose-400/70'
                              : 'bg-stone-900 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div
                            className="w-14 h-10 rounded-lg shrink-0 overflow-hidden border border-white/15"
                            style={{ background: place.fallbackGradient }}
                          >
                            <img
                              src={place.imageUrl}
                              alt={place.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {place.name}
                            </div>
                            <div className="text-[11px] text-stone-400 truncate">
                              {place.atmosphere}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* MOOD, CAMERA & MIC TAB */}
                {activeTab === 'controls' && (
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-stone-400 flex items-center gap-1.5 mr-1">
                        <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                        <span>Expression:</span>
                      </span>
                      {EXPRESSION_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setExpressionMode(opt.id)}
                          className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            expressionMode === opt.id
                              ? 'bg-rose-500 text-white'
                              : 'bg-stone-800 text-stone-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex lg:hidden items-center gap-1">
                        {CAMERA_OPTIONS.map((cam) => (
                          <button
                            key={cam.id}
                            type="button"
                            onClick={() => setCameraPreset(cam.id)}
                            className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                              cameraPreset === cam.id
                                ? 'bg-stone-100 text-stone-950'
                                : 'bg-stone-800 text-stone-300'
                            }`}
                          >
                            {cam.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2.5">
                        <label
                          htmlFor="mic-sensitivity"
                          className="text-xs text-stone-300 whitespace-nowrap"
                        >
                          Mic Sensitivity
                        </label>
                        <input
                          id="mic-sensitivity"
                          type="range"
                          min={0.5}
                          max={2.5}
                          step={0.05}
                          value={micSensitivity}
                          onChange={(e) => setMicSensitivity(Number(e.target.value))}
                          className="breeze-slider w-24"
                        />
                        <span className="font-mono tabular-nums text-xs text-stone-200 w-9">
                          {micSensitivity.toFixed(1)}x
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 rounded-full bg-stone-800 overflow-hidden">
                          <div
                            className="h-full bg-rose-400 transition-[width] duration-75"
                            style={{ width: `${Math.min(100, Math.round(rawInputLevel * 180))}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={calibrateNoiseFloor}
                          disabled={micStatus !== 'active'}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-medium text-stone-200 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Calibrate Quiet
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
