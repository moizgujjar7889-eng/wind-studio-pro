import { useCallback, useMemo, useState } from 'react';
import { PLACES, type PlaceItem } from './data/places';
import {
  CHARACTERS,
  type CharacterItem,
  type DressCategory,
} from './data/characters';
import { useMicWind } from './hooks/useMicWind';
import { StageCanvas, type CameraPreset } from './components/StageCanvas';

type DockTab = 'none' | 'places' | 'models' | 'wind';

export function App() {
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(PLACES[0].id);
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>(CHARACTERS[0].id);
  const [unavailableIds, setUnavailableIds] = useState<Record<string, true>>({});
  const [categoryFilter, setCategoryFilter] = useState<'all' | DressCategory>('all');
  const [manualWind, setManualWind] = useState<number>(PLACES[0].breezePreset);
  const [sensitivity, setSensitivity] = useState<number>(1.6);
  const [animSpeed, setAnimSpeed] = useState<number>(1.0);
  const [animPlaying, setAnimPlaying] = useState<boolean>(true);
  const [autoGust, setAutoGust] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('full');
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<DockTab>('places');
  const [cleanPreview, setCleanPreview] = useState<boolean>(false);

  const { isListening, micLevel, error: micError, toggleMic } = useMicWind({
    sensitivity,
  });

  const availableCharacters = useMemo(
    () => CHARACTERS.filter((c) => !unavailableIds[c.id]),
    [unavailableIds]
  );

  const filteredCharacters = useMemo(() => {
    if (categoryFilter === 'all') return availableCharacters;
    return availableCharacters.filter((c) => c.category === categoryFilter);
  }, [availableCharacters, categoryFilter]);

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

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-slate-950 text-white select-none">
      <StageCanvas
        place={selectedPlace}
        character={selectedCharacter}
        windStrength={effectiveWind}
        animSpeed={animSpeed}
        animPlaying={animPlaying}
        autoGust={autoGust}
        cameraPreset={cameraPreset}
        resetSignal={resetSignal}
        onModelFallback={handleModelFallback}
      />

      {cleanPreview ? (
        <button
          type="button"
          onClick={() => setCleanPreview(false)}
          className="fixed top-3 right-3 z-20 rounded-full border border-white/15 bg-slate-950/75 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-slate-900"
        >
          Show Controls
        </button>
      ) : (
        <>
          {/* Top Minimal Bar */}
          <div className="pointer-events-none absolute top-3 inset-x-3 z-10 flex items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/70 px-3 py-1.5 text-xs backdrop-blur-md">
              <span className="font-semibold text-white">{selectedCharacter.name}</span>
              <span className="text-white/30">•</span>
              <span className="text-slate-300">{selectedPlace.name}</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleCameraPreset}
                className="rounded-full border border-white/10 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-sky-200 backdrop-blur-md hover:bg-slate-900"
              >
                Cam: {cameraPreset.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => setAnimPlaying((prev) => !prev)}
                className="rounded-full border border-white/10 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-slate-900"
              >
                {animPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCameraPreset('full');
                  setResetSignal((n) => n + 1);
                }}
                className="rounded-full border border-white/10 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-slate-900"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setCleanPreview(true)}
                className="rounded-full border border-white/10 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 backdrop-blur-md hover:bg-slate-900"
              >
                Hide
              </button>
            </div>
          </div>

          {/* Bottom Compact Floating Studio Dock */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 p-3 pb-4">
            {activeTab === 'places' && (
              <div className="pointer-events-auto flex w-full max-w-2xl gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-slate-950/80 p-2 backdrop-blur-xl">
                {PLACES.map((place) => {
                  const active = place.id === selectedPlace.id;
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlaceId(place.id);
                        setManualWind(place.breezePreset);
                      }}
                      className={`flex shrink-0 flex-col items-center gap-1 rounded-xl border p-1 transition ${
                        active
                          ? 'border-sky-400 bg-sky-500/20'
                          : 'border-transparent bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <img
                        src={place.posterOrThumb}
                        alt={place.name}
                        className="h-11 w-16 rounded-lg object-cover"
                      />
                      <span className="max-w-[64px] truncate text-[10px] font-medium text-white">
                        {place.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'models' && (
              <div className="pointer-events-auto flex w-full max-w-2xl flex-col gap-2 rounded-2xl border border-white/10 bg-slate-950/85 p-2 backdrop-blur-xl">
                <div className="flex items-center gap-1.5 overflow-x-auto px-1">
                  {(
                    [
                      ['all', 'All'],
                      ['gowns', 'Gowns & Robes'],
                      ['dresses', 'Dresses'],
                      ['characters', 'Characters'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCategoryFilter(key)}
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                        categoryFilter === key
                          ? 'bg-sky-500 text-slate-950 font-semibold'
                          : 'bg-white/10 text-slate-300 hover:bg-white/15'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                  {filteredCharacters.map((charItem) => {
                    const active = charItem.id === selectedCharacter.id;
                    return (
                      <button
                        key={charItem.id}
                        type="button"
                        onClick={() => setSelectedCharacterId(charItem.id)}
                        className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                          active
                            ? 'border-sky-400 bg-sky-500/25 text-white'
                            : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        {charItem.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'wind' && (
              <div className="pointer-events-auto flex w-full max-w-md flex-col gap-2.5 rounded-2xl border border-white/10 bg-slate-950/85 px-4 py-3 backdrop-blur-xl">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Breeze Strength</span>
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

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Mic Sensitivity</span>
                  <span className="font-semibold text-emerald-300">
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

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Motion Speed</span>
                  <span className="font-semibold text-violet-300">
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

                <div className="flex items-center justify-between pt-0.5">
                  <button
                    type="button"
                    onClick={() => setAutoGust((prev) => !prev)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      autoGust
                        ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    Auto Breeze Wave: {autoGust ? 'ON' : 'OFF'}
                  </button>

                  {micError && (
                    <span className="text-[11px] text-amber-300">{micError}</span>
                  )}
                </div>
              </div>
            )}

            {/* Main Compact Floating Pill Bar */}
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/85 p-1.5 shadow-2xl backdrop-blur-xl">
              <button
                type="button"
                onClick={toggleMic}
                className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  isListening
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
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
                Models
              </button>

              <button
                type="button"
                onClick={() => toggleTab('wind')}
                className={`rounded-full px-3 py-2 text-xs font-medium transition ${
                  activeTab === 'wind'
                    ? 'bg-white/20 text-white'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                Wind {Math.round(effectiveWind * 100)}%
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
