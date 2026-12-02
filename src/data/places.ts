export type PlaceKind = 'image' | 'video';

export interface PlaceItem {
  id: string;
  name: string;
  kind: PlaceKind;
  src: string;
  posterOrThumb: string;
  envHdr?: string;
  breezePreset: number; // 0 to 1
}

export const PLACES: PlaceItem[] = [
  {
    id: 'bedroom',
    name: 'Bedroom',
    kind: 'image',
    src: '/assets/places/bedroom.jpg',
    posterOrThumb: '/assets/places/bedroom-thumb.jpg',
    breezePreset: 0.25,
  },
  {
    id: 'cafe',
    name: 'Cafe',
    kind: 'image',
    src: '/assets/places/cafe.jpg',
    posterOrThumb: '/assets/places/cafe-thumb.jpg',
    breezePreset: 0.4,
  },
  {
    id: 'house',
    name: 'House',
    kind: 'image',
    src: '/assets/places/house.jpg',
    posterOrThumb: '/assets/places/house-thumb.jpg',
    breezePreset: 0.35,
  },
  {
    id: 'courtyard',
    name: 'Courtyard',
    kind: 'image',
    src: '/assets/places/courtyard.jpg',
    posterOrThumb: '/assets/places/courtyard.jpg',
    envHdr: '/assets/places/courtyard_env.hdr',
    breezePreset: 0.45,
  },
  {
    id: 'desert',
    name: 'Desert',
    kind: 'image',
    src: '/assets/places/desert.jpg',
    posterOrThumb: '/assets/places/desert.jpg',
    envHdr: '/assets/places/desert_env.hdr',
    breezePreset: 0.7,
  },
  {
    id: 'garden',
    name: 'Garden',
    kind: 'image',
    src: '/assets/places/garden.jpg',
    posterOrThumb: '/assets/places/garden.jpg',
    envHdr: '/assets/places/garden_env.hdr',
    breezePreset: 0.5,
  },
  {
    id: 'park',
    name: 'Park',
    kind: 'image',
    src: '/assets/places/park.jpg',
    posterOrThumb: '/assets/places/park.jpg',
    envHdr: '/assets/places/park_env.hdr',
    breezePreset: 0.5,
  },
  {
    id: 'rooftop',
    name: 'Rooftop',
    kind: 'image',
    src: '/assets/places/rooftop.jpg',
    posterOrThumb: '/assets/places/rooftop.jpg',
    envHdr: '/assets/places/rooftop_env.hdr',
    breezePreset: 0.65,
  },
  {
    id: 'terrace',
    name: 'Terrace',
    kind: 'image',
    src: '/assets/places/terrace.jpg',
    posterOrThumb: '/assets/places/terrace.jpg',
    envHdr: '/assets/places/terrace_env.hdr',
    breezePreset: 0.55,
  },
  {
    id: 'western',
    name: 'Western',
    kind: 'image',
    src: '/assets/places/western.jpg',
    posterOrThumb: '/assets/places/western.jpg',
    envHdr: '/assets/places/western_env.hdr',
    breezePreset: 0.6,
  },
  {
    id: 'video-1',
    name: 'Scene 1',
    kind: 'video',
    src: '/assets/places/video1.mp4',
    posterOrThumb: '/assets/places/video1.jpg',
    breezePreset: 0.65,
  },
  {
    id: 'video-2',
    name: 'Scene 2',
    kind: 'video',
    src: '/assets/places/video2.mp4',
    posterOrThumb: '/assets/places/video2.jpg',
    breezePreset: 0.5,
  },
  {
    id: 'video-3',
    name: 'Scene 3',
    kind: 'video',
    src: '/assets/places/video3.mp4',
    posterOrThumb: '/assets/places/video3.jpg',
    breezePreset: 0.75,
  },
  {
    id: 'video-4',
    name: 'Scene 4',
    kind: 'video',
    src: '/assets/places/video4.mp4',
    posterOrThumb: '/assets/places/video4.jpg',
    breezePreset: 0.6,
  },
  {
    id: 'video-5',
    name: 'Scene 5',
    kind: 'video',
    src: '/assets/places/video5.mp4',
    posterOrThumb: '/assets/places/video5.jpg',
    breezePreset: 0.7,
  },
];
```[cite: 54]

---

### 2. `src/data/characters.ts`
```ts
export type ModelFormat = 'glb' | 'fbx';
export type DressCategory = 'gowns' | 'dresses' | 'characters';

export interface CharacterItem {
  id: string;
  name: string;
  src: string;
  format: ModelFormat;
  category: DressCategory;
}

export const CHARACTERS: CharacterItem[] = [
  { id: 'garnet', name: 'Garnet', src: '/assets/characters/garnet.glb', format: 'glb', category: 'characters' },
  { id: 'gown-golden', name: 'Golden Gown', src: '/assets/characters/gown-golden.glb', format: 'glb', category: 'gowns' },
  { id: 'gown-navy-court', name: 'Navy Gown', src: '/assets/characters/gown-navy-court.glb', format: 'glb', category: 'gowns' },
  { id: 'gown-red-renaissance', name: 'Red Gown', src: '/assets/characters/gown-red-renaissance.glb', format: 'glb', category: 'gowns' },
  { id: 'robe-blue', name: 'Blue Robe', src: '/assets/characters/robe-blue.glb', format: 'glb', category: 'gowns' },
  { id: 'surcoat-embroidered', name: 'Surcoat', src: '/assets/characters/surcoat-embroidered.glb', format: 'glb', category: 'gowns' },
  { id: 'elegance-dress', name: 'Elegance', src: '/assets/characters/elegance-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'anna-summer-dress', name: 'Anna Summer', src: '/assets/characters/anna-summer-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'blonde-gray-dress', name: 'Blonde Gray', src: '/assets/characters/blonde-gray-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'brown-halter-dress', name: 'Brown Halter', src: '/assets/characters/brown-halter-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'cream-underdress', name: 'Cream Dress', src: '/assets/characters/cream-underdress.glb', format: 'glb', category: 'dresses' },
  { id: 'long-hair-mini-dress', name: 'Mini Dress', src: '/assets/characters/long-hair-mini-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'ruffle-dress-rigged', name: 'Ruffle Dress', src: '/assets/characters/ruffle-dress-rigged.glb', format: 'glb', category: 'dresses' },
  { id: 'short-denim-dress', name: 'Denim Dress', src: '/assets/characters/short-denim-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'woman-dress-2', name: 'Woman Dress', src: '/assets/characters/woman-dress-2.glb', format: 'glb', category: 'dresses' },
  { id: 'ginget', name: 'Ginget', src: '/assets/characters/ginget.glb', format: 'glb', category: 'characters' },
  { id: 'kira', name: 'Kira', src: '/assets/characters/kira.glb', format: 'glb', category: 'characters' },
  { id: 'mannequin-anna', name: 'Mannequin', src: '/assets/characters/mannequin-anna.glb', format: 'glb', category: 'characters' },
  { id: 'melisa', name: 'Melisa', src: '/assets/characters/melisa.glb', format: 'glb', category: 'characters' },
  { id: 'mia', name: 'Mia', src: '/assets/characters/mia.glb', format: 'glb', category: 'characters' },
  { id: 'nicole', name: 'Nicole', src: '/assets/characters/nicole.glb', format: 'glb', category: 'characters' },
  { id: 'ranma', name: 'Ranma', src: '/assets/characters/ranma.glb', format: 'glb', category: 'characters' },
  { id: 'rebeca', name: 'Rebeca', src: '/assets/characters/rebeca.glb', format: 'glb', category: 'characters' },
  { id: 'walk-girl', name: 'Walk Girl', src: '/assets/characters/walk-girl.glb', format: 'glb', category: 'characters' },
  { id: 'bunny-idle', name: 'Bunny Idle', src: '/assets/characters/bunny-idle.fbx', format: 'fbx', category: 'characters' },
];
```[cite: 53]

---

### 3. `src/hooks/useMicWind.ts`
```ts
import { useCallback, useEffect, useRef, useState } from 'react';

interface UseMicWindOptions {
  sensitivity?: number;
  smoothing?: number;
}

export function useMicWind({
  sensitivity = 1.6,
  smoothing = 0.82,
}: UseMicWindOptions = {}) {
  const [isListening, setIsListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const smoothValueRef = useRef(0);

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    smoothValueRef.current = 0;
    setMicLevel(0);
    setIsListening(false);
  }, []);

  const startMic = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Mic unsupported on this browser.');
      return;
    }

    try {
      stopMic();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
        video: false,
      });

      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;
      streamRef.current = stream;
      setIsListening(true);

      const tick = () => {
        if (!analyserRef.current) return;
        analyserRef.current
