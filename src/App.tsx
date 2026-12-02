TSX icon
upgrade_v4/App
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PLACES,
  type PlaceCategory,
  type PlaceItem,
} from './data/places';
import {
  CHARACTERS,
  type CharacterItem,
  type DressCategory,
} from './data/characters';
import { useMicWind } from './hooks/useMicWind';
import {
  StageCanvas,
  prefetchCharacterModels,
  type CameraPreset,
  type LightingMood,
} from './components/StageCanvas';

type DockTab = 'none' | 'places' | 'models' | 'studio';

export function App() {
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(PLACES[0].id);
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>(CHARACTERS[0].id);
  const [unavailableIds, setUnavailableIds] = useState<Record<string, true>>({});
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, true>>({});

  const [placeFilter, setPlaceFilter] = useState<PlaceCategory>('all');
  const [dressFilter, setDressFilter] = useState<'all' | DressCategory>('all');

  const [manualWind, setManualWind] = useState<number>(PLACES[0].breezePreset);
  const [windDirection, setWindDirection] = useState<number>(0.35);
  const [sensitivity, setSensitivity] = useState<number>(1.6);
  const [animSpeed, setAnimSpeed] = useState<number>(1.0);
  const [animPlaying, setAnimPlaying] = useState<boolean>(true);
  const [autoTurntable, setAutoTurntable] = useState<boolean>(false);
  const [autoGust, setAutoGust] = useState<boolean>(true);
  const [lightingMood, setLightingMood] = useState<LightingMood>('studio');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('full');
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [screenshotSignal, setScreenshotSignal] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<DockTab>('places');
  const [cleanPreview, setCleanPreview] = useState<boolean>(false);
  const [modelMeta, setModelMeta] = useState<{
    hasBones: boolean;
    hasAnim: boolean;
    cached: boolean;
  }>({ hasBones: false, hasAnim: false, cached: false });

  const { isListening, micLevel, error: micError, toggleMic } = useMicWind({
    sensitivity,
  });

  // Preload top models silently in background so switching feels instant
  useEffect(() => {
    prefetchCharacterModels(CHARACTERS);
  }, []);

  const availableCharacters = useMemo(
    () => CHARACTERS.filter((c) => !unavailableIds[c.id]),
    [unavailableIds]
  );

  const filteredCharacters = useMemo(() => {
    if (dressFilter === 'all') return availableCharacters;
    return availableCharacters.filter((c) => c.category === dressFilter);
  }, [availableCharacters, dressFilter]);

  const filteredPlaces = useMemo(() => {
    if (placeFilter === 'all') return PLACES;
    return PLACES.filter((p) => p.category === placeFilter);
  }, [placeFilter]);

  const selectedPlace: PlaceItem = useMemo(
    () => PLACES.find((p) => p.id === selectedPlaceId) ?? PLACES[0],
    [selectedPlaceId]
  );

  const selectedCharacter: CharacterItem = useMemo(
    () =>
      availableCharacters.find((c) => c.id === selectedCharacterId) ??
      availableCharacters[0] ??
      CHARACTERS[0],
    [availableCharacters, selectedCharacterId]
  );

  const handleModelFallback = useCallback((failedId: string) => {
    setUnavailableIds((prev) => ({ ...prev, [failedId]: true }));
    setSelectedCharacterId('garnet');
  }, []);

  const effectiveWind = useMemo(() => {
    if (isListening) {
      return Math.min(1, Math.max(manualWind, micLevel));
    }
    return manualWind;
  }, [isListening, manualWind, micLevel]);

  const toggleTab = (tab: DockTab) => {
    setActiveTab((prev) => (prev === tab ? 'none' : tab));
  };

  const cycleCameraPreset = () => {
    setCameraPreset((prev) => {
      if (prev === 'full') return 'medium';
      if (prev === 'medium') return 'close';
      return 'full';
    });
  };

  const stepModel = (dir: -1 | 1) => {
    if (availableCharacters.length === 0) return;
    const idx = availableCharacters.findIndex((c) => c.id === selectedCharacter.id);
    const nextIdx =
      (idx + dir + availableCharacters.length) % availableCharacters.length;
    setSelectedCharacterId(availableCharacters[nextIdx].id);
  };

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-slate-950 text-white select-none">
      <StageCanvas
        place={selectedPlace}
        character={selectedCharacter}
        windStrength={effectiveWind}
        windDirection={windDirection}
        animSpeed={animSpeed}
        animPlaying={animPlaying}
        autoTurntable={autoTurntable}
        autoGust={autoGust}
        lightingMood={lightingMood}
        cameraPreset={cameraPreset}
        resetSignal={resetSignal}
        screenshotSignal={screenshotSignal}
        onModelFallback={handleModelFallback}
        onModelReady={setModelMeta}
      />

      {cleanPreview ? (
        <button
          type="button"
          onClick={() => setCleanPreview(false)}
          className="fixed top-3 right-3 z-20 rounded-full border border-white/15 bg-slate-950/80 px-3.5 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur-xl hover:bg-slate-900"
        >
          Show UI
        </button>
      ) : (
        <>
          {/* Top Glassmorphic HUD */}
          <div className="pointer-events-none absolute top-3 inset-x-3 z-10 flex items-center justify-between gap-2">
            {/* Active Character & Place Status Pill */}
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-1.5 text-xs shadow-lg backdrop-blur-xl">
              <button
                type="button"
                onClick={() => stepModel(-1)}
                aria-label="Previous model"
                className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[11px] hover:bg-white/20"
              >
                ‹
              </button>
              <div className="flex items-center gap-1.5 px-1">
                <span className="font-semibold text-white">
                  {selectedCharacter.name}
                </span>
                {modelMeta.hasBones && (
                  <span className="rounded-full bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-sky-300">
                    Cloth
                  </span>
                )}
                <span className="text-white/25">•</span>
                <span className="text-slate-300">{selectedPlace.name}</span>
              </div>
              <button
                type="button"
                onClick={() => stepModel(1)}
                aria-label="Next model"
                className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[11px] hover:bg-white/20"
              >
                ›
              </button>
            </div>

            {/* Quick Action Pills */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleCameraPreset}
                className="rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-medium text-sky-200 shadow-lg backdrop-blur-xl hover:bg-slate-900"
              >
                {cameraPreset.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => setAnimPlaying((prev) => !prev)}
                className="rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg backdrop-blur-xl hover:bg-slate-900"
              >
                {animPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => setScreenshotSignal((n) => n + 1)}
                className="rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-medium text-emerald-300 shadow-lg backdrop-blur-xl hover:bg-slate-900"
              >
                Snap
              </button>
              <button
                type="button"
                onClick={() => setCleanPreview(true)}
                className="rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 shadow-lg backdrop-blur-xl hover:bg-slate-900"
              >
                Hide
              </button>
            </div>
          </div>

          {/* Bottom Floating Studio Dock */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 p-3 pb-4">
            {/* PLACES DRAWER */}
            {activeTab === 'places' && (
              <div className="pointer-events-auto flex w-full max-w-2xl flex-col gap-2 rounded-2xl border border-white/15 bg-slate-950/85 p-2.5 shadow-2xl backdrop-blur-2xl">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {(
                      [
                        ['all', 'All Places'],
                        ['indoor', 'Indoor'],
                        ['outdoor', 'Outdoor'],
                        ['cinematic', 'Video Scenes'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPlaceFilter(key)}
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                          placeFilter === key
                            ? 'bg-white text-slate-950 font-semibold'
                            : 'bg-white/10 text-slate-300 hover:bg-white/15'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-400">
                    {filteredPlaces.length} scenes
                  </span>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-0.5">
                  {filteredPlaces.map((place) => {
                    const active = place.id === selectedPlace.id;
                    const thumbBroken = Boolean(brokenThumbs[place.id]);
                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => {
                          setSelectedPlaceId(place.id);
                          setManualWind(place.breezePreset);
                        }}
                        className={`group flex shrink-0 flex-col items-center gap-1 rounded-xl border p-1 transition ${
                          active
                            ? 'border-sky-400 bg-sky-500/20 shadow-md shadow-sky-500/20'
                            : 'border-white/5 bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        {thumbBroken ? (
                          <div
                            className="flex h-11 w-16 items-center justify-center rounded-lg text-[10px] font-semibold text-white/90"
                            style={{ background: place.fallbackGradient }}
                          >
                            {place.kind === 'video' ? '▶' : '✦'}
                          </div>
                        ) : (
                          <img
                            src={place.posterOrThumb}
                            alt={place.name}
                            onError={() =>
                              setBrokenThumbs((prev) => ({
                                ...prev,
                                [place.id]: true,
                              }))
                            }
                            className="h-11 w-16 rounded-lg object-cover"
                          />
                        )}
                        <span className="max-w-[64px] truncate text-[10px] font-medium text-white">
                          {place.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MODELS & DRESSES DRAWER */}
            {activeTab === 'models' && (
              <div className="pointer-events-auto flex w-full max-w-2xl flex-col gap-2 rounded-2xl border border-white/15 bg-slate-950/85 p-2.5 shadow-2xl backdrop-blur-2xl">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {(
                      [
                        ['all', 'All'],
                        ['gowns', 'Long Gowns'],
                        ['dresses', 'Dresses'],
                        ['characters', 'Characters'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDressFilter(key)}
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                          dressFilter === key
                            ? 'bg-sky-400 text-slate-950 font-semibold'
                            : 'bg-white/10 text-slate-300 hover:bg-white/15'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-400">
                    {filteredCharacters.length} models
                  </span>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-0.5">
                  {filteredCharacters.map((charItem) => {
                    const active = charItem.id === selectedCharacter.id;
                    return (
                      <button
                        key={charItem.id}
                        type="button"
                        onClick={() => setSelectedCharacterId(charItem.id)}
                        className={`flex shrink-0 flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition ${
                          active
                            ? 'border-sky-400 bg-sky-500/25 text-white shadow-md shadow-sky-500/20'
                            : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold">
                            {charItem.name}
                          </span>
                          {charItem.badge && (
                            <span className="rounded bg-white/15 px-1.5 py-0.2 text-[9px] font-medium text-sky-200">
                              {charItem.badge}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {charItem.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* WIND & STUDIO FX DRAWER */}
            {activeTab === 'studio' && (
              <div className="pointer-events-auto flex w-full max-w-md flex-col gap-2.5 rounded-2xl border border-white/15 bg-slate-950/90 px-4 py-3 shadow-2xl backdrop-blur-2xl">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Breeze Power</span>
                  <span className="font-semibold text-sky-300">
                    {Math.round(effectiveWind * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={manualWind}
                  onChange={(e) => setManualWind(parseFloat(e.target.value))}
                  className="w-full accent-sky-400"
                />

                {isListening && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-75"
                      style={{ width: `${Math.round(micLevel * 100)}%` }}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Wind Angle</span>
                      <span className="text-sky-300">
                        {windDirection > 0.1
                          ? 'Right'
                          : windDirection < -0.1
                          ? 'Left'
                          : 'Center'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={windDirection}
                      onChange={(e) => setWindDirection(parseFloat(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Motion Speed</span>
                      <span className="text-violet-300">
                        {animSpeed.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.2}
                      step={0.1}
                      value={animSpeed}
                      onChange={(e) => setAnimSpeed(parseFloat(e.target.value))}
                      className="w-full accent-violet-400"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Mic Sensitivity</span>
                    <span className="text-emerald-300">
                      {sensitivity.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={3}
                    step={0.1}
                    value={sensitivity}
                    onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </div>

                {/* Lighting Mood + Toggles */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                  <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5">
                    {(['studio', 'golden', 'moonlight'] as const).map((mood) => (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => setLightingMood(mood)}
                        className={`rounded-md px-2 py-1 text-[10px] font-medium capitalize transition ${
                          lightingMood === mood
                            ? 'bg-white text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {mood}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAutoGust((prev) => !prev)}
                      className={`rounded-lg border px-2 py-1 text-[10px] font-medium ${
                        autoGust
                          ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      Wave
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoTurntable((prev) => !prev)}
                      className={`rounded-lg border px-2 py-1 text-[10px] font-medium ${
                        autoTurntable
                          ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      360°
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCameraPreset('full');
                        setResetSignal((n) => n + 1);
                      }}
                      className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-medium text-slate-200 hover:bg-white/10"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {micError && (
                  <div className="text-[11px] text-amber-300">{micError}</div>
                )}
              </div>
            )}

            {/* Main Compact Floating Pill Bar */}
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/85 p-1.5 shadow-2xl backdrop-blur-2xl">
              <button
                type="button"
                onClick={toggleMic}
                className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  isListening
                    ? 'bg-emerald-400 text-slate-950 shadow-md shadow-emerald-400/30'
                    : 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                }`}
              >
                {isListening ? 'Mic On' : 'Mic Blow'}
              </button>

              <button
                type="button"
                onClick={() => toggleTab('places')}
                className={`rounded-full px-3 py-2 text-xs font-medium transition ${
                  activeTab === 'places'
                    ? 'bg-white/20 text-white'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                Places
              </button>

              <button
                type="button"
                onClick={() => toggleTab('models')}
                className={`rounded-full px-3 py-2 text-xs font-medium transition ${
                  activeTab === 'models'
                    ? 'bg-white/20 text-white'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                Outfits
              </button>

              <button
                type="button"
                onClick={() => toggleTab('studio')}
                className={`rounded-full px-3 py-2 text-xs font-medium transition ${
                  activeTab === 'studio'
                    ? 'bg-white/20 text-white'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                Studio {Math.round(effectiveWind * 100)}%
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
