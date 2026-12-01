import { useMemo, useState } from 'react';
import { PLACES, type PlaceItem } from './data/places';
import { CHARACTERS, type CharacterItem } from './data/characters';
import { useMicWind } from './hooks/useMicWind';
import { StageCanvas } from './components/StageCanvas';

export function App() {
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(PLACES[0].id);
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>(CHARACTERS[0].id);
  const [manualWind, setManualWind] = useState<number>(PLACES[0].breezePreset);
  const [sensitivity, setSensitivity] = useState<number>(1.6);
  const [animPlaying, setAnimPlaying] = useState<boolean>(true);
  const [resetSignal, setResetSignal] = useState<number>(0);

  const { isListening, micLevel, error: micError, toggleMic } = useMicWind({
    sensitivity,
  });

  const selectedPlace: PlaceItem = useMemo(
    () => PLACES.find((p) => p.id === selectedPlaceId) ?? PLACES[0],
    [selectedPlaceId]
  );

  const selectedCharacter: CharacterItem = useMemo(
    () => CHARACTERS.find((c) => c.id === selectedCharacterId) ?? CHARACTERS[0],
    [selectedCharacterId]
  );

  const effectiveWind = useMemo(() => {
    if (isListening) {
      return Math.min(1, Math.max(manualWind, micLevel));
    }
    return manualWind;
  }, [isListening, manualWind, micLevel]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 text-white select-none">
      <StageCanvas
        place={selectedPlace}
        character={selectedCharacter}
        windStrength={effectiveWind}
        animPlaying={animPlaying}
        resetSignal={resetSignal}
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-2.5 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent p-3 sm:p-4">
        <div className="pointer-events-auto mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-slate-900/85 px-4 py-2.5 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleMic}
              className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
                isListening
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {isListening ? 'Mic Active (Stop)' : 'Enable Mic Blow'}
            </button>

            <button
              type="button"
              onClick={() => setAnimPlaying((prev) => !prev)}
              className="rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20 transition"
            >
              {animPlaying ? 'Pause Anim' : 'Play Anim'}
            </button>

            <button
              type="button"
              onClick={() => setResetSignal((n) => n + 1)}
              className="rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20 transition"
            >
              Reset View
            </button>

            <div className="px-2 text-xs text-slate-300">
              Wind: <span className="font-semibold text-sky-300">{Math.round(effectiveWind * 100)}%</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <span>Character</span>
              <select
                value={selectedCharacter.id}
                onChange={(e) => setSelectedCharacterId(e.target.value)}
                className="rounded-xl border border-white/15 bg-slate-800 px-3 py-1.5 text-xs font-medium text-white focus:border-sky-400 focus:outline-none"
              >
                {CHARACTERS.map((charItem) => (
                  <option key={charItem.id} value={charItem.id}>
                    {charItem.name} ({charItem.format.toUpperCase()})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex w-28 sm:w-32 items-center gap-2 text-xs text-slate-300">
              <span>Wind</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={manualWind}
                onChange={(e) => setManualWind(parseFloat(e.target.value))}
                className="w-full accent-sky-400"
              />
            </label>

            <label className="flex w-24 sm:w-28 items-center gap-2 text-xs text-slate-300">
              <span>Sens</span>
              <input
                type="range"
                min={0.5}
                max={3}
                step={0.1}
                value={sensitivity}
                onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </label>
          </div>
        </div>

        {micError && (
          <div className="pointer-events-auto mx-auto rounded-xl border border-amber-400/30 bg-amber-500/20 px-4 py-1.5 text-xs text-amber-200">
            {micError}
          </div>
        )}

        <div className="pointer-events-auto mx-auto flex w-full max-w-6xl gap-2 overflow-x-auto pb-1">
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
                className={`group relative flex shrink-0 items-center gap-2 rounded-xl border p-1.5 pr-3 transition ${
                  active
                    ? 'border-sky-400 bg-sky-500/20'
                    : 'border-white/10 bg-slate-900/80 hover:border-white/25'
                }`}
              >
                <img
                  src={place.posterOrThumb}
                  alt={place.name}
                  className="h-10 w-14 rounded-lg object-cover"
                />
                <div className="text-left">
                  <div className="text-xs font-semibold text-white">{place.name}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    {place.kind}{place.envHdr ? ' · HDR' : ''}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default App;
