import { useMemo, useState } from 'react';
import { PLACES, type PlaceItem } from './data/places';
import { CHARACTERS, type CharacterItem } from './data/characters';
import { useMicWind } from './hooks/useMicWind';
import { StageCanvas, type CameraPreset } from './components/StageCanvas';

export function App() {
  const [placeId, setPlaceId] = useState<string>(PLACES[0].id);
  const [characterId, setCharacterId] = useState<string>(CHARACTERS[0].id);
  const [wind, setWind] = useState<number>(PLACES[0].breezePreset);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('full');
  const [resetSignal, setResetSignal] = useState<number>(0);

  const { isListening, micLevel, toggleMic } = useMicWind();

  const place: PlaceItem = useMemo(
    () => PLACES.find((p) => p.id === placeId) ?? PLACES[0],
    [placeId]
  );

  const character: CharacterItem = useMemo(
    () => CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0],
    [characterId]
  );

  const activeWind = isListening ? Math.min(1, Math.max(wind, micLevel)) : wind;

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-slate-950 text-white">
      <StageCanvas
        place={place}
        character={character}
        windStrength={activeWind}
        animSpeed={1}
        animPlaying={true}
        autoGust={true}
        cameraPreset={cameraPreset}
        resetSignal={resetSignal}
      />

      <div className="absolute top-3 inset-x-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="rounded-full bg-slate-950/80 px-3 py-1.5 text-xs">
          {character.name} • {place.name}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleMic}
            className="rounded-full bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
          >
            {isListening ? 'Mic On' : 'Mic Blow'}
          </button>
          <button
            type="button"
            onClick={() =>
              setCameraPreset((p) => (p === 'full' ? 'medium' : p === 'medium' ? 'close' : 'full'))
            }
            className="rounded-full bg-slate-950/80 px-3 py-1.5 text-xs"
          >
            Cam: {cameraPreset}
          </button>
          <button
            type="button"
            onClick={() => {
              setCameraPreset('full');
              setResetSignal((n) => n + 1);
            }}
            className="rounded-full bg-slate-950/80 px-3 py-1.5 text-xs"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="absolute bottom-3 inset-x-3 z-10 mx-auto flex max-w-2xl flex-col gap-2 rounded-2xl bg-slate-950/85 p-3">
        <div className="flex items-center justify-between text-xs">
          <span>Wind</span>
          <span>{Math.round(activeWind * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={wind}
          onChange={(e) => setWind(parseFloat(e.target.value))}
          className="w-full"
        />

        <div className="flex gap-1.5 overflow-x-auto">
          {CHARACTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCharacterId(item.id)}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs ${
                item.id === character.id ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-white/10'
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto">
          {PLACES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setPlaceId(item.id);
                setWind(item.breezePreset);
              }}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs ${
                item.id === place.id ? 'bg-emerald-400 text-slate-950 font-semibold' : 'bg-white/10'
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
