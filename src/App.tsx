import { useMemo, useState } from 'react';
import { PLACES, type PlaceItem } from './data/places';
import { useMicWind } from './hooks/useMicWind';
import { StageCanvas } from './components/StageCanvas';

export function App() {
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(PLACES[0].id);
  const [manualWind, setManualWind] = useState<number>(0.35);
  const [sensitivity, setSensitivity] = useState<number>(1.6);

  const { isListening, micLevel, error: micError, toggleMic } = useMicWind({
    sensitivity,
  });

  const selectedPlace: PlaceItem = useMemo(
    () => PLACES.find((p) => p.id === selectedPlaceId) ?? PLACES[0],
    [selectedPlaceId]
  );

  const effectiveWind = useMemo(() => {
    if (isListening) {
      return Math.min(1, Math.max(manualWind, micLevel));
    }
    return manualWind;
  }, [isListening, manualWind, micLevel]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 text-white">
      <StageCanvas place={selectedPlace} windStrength={effectiveWind} />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent p-4">
        <div className="pointer-events-auto mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-slate-900/80 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleMic}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                isListening
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {isListening ? 'Mic Active (Stop)' : 'Enable Mic Blow'}
            </button>

            <div className="text-xs text-slate-300">
              Wind: <span className="font-semibold text-white">{Math.round(effectiveWind * 100)}%</span>
            </div>
          </div>

          <div className="flex flex-1 items-center gap-4 min-w-[220px] max-w-md">
            <label className="flex flex-1 items-center gap-2 text-xs text-slate-300">
              <span>Manual</span>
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

            <label className="flex w-32 items-center gap-2 text-xs text-slate-300">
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
          <div className="pointer-events-auto mx-auto rounded-xl bg-amber-500/20 px-4 py-1.5 text-xs text-amber-200 border border-amber-400/30">
            {micError}
          </div>
        )}

        <div className="pointer-events-auto mx-auto flex w-full max-w-5xl gap-2.5 overflow-x-auto pb-1">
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
                className={`group relative flex shrink-0 items-center gap-2.5 rounded-xl border p-1.5 pr-3 transition ${
                  active
                    ? 'border-sky-400 bg-sky-500/20'
                    : 'border-white/10 bg-slate-900/75 hover:border-white/25'
                }`}
              >
                <img
                  src={place.posterOrThumb}
                  alt={place.name}
                  className="h-11 w-14 rounded-lg object-cover"
                />
                <div className="text-left">
                  <div className="text-xs font-semibold text-white">{place.name}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    {place.kind}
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
