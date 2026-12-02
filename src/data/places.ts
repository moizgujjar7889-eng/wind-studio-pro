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
