export type PlaceKind = 'image' | 'video';

export interface PlaceItem {
  id: string;
  name: string;
  kind: PlaceKind;
  src: string;
  posterOrThumb: string;
  breezePreset: number; // 0 to 1
}

export const PLACES: PlaceItem[] = [
  {
    id: 'bedroom',
    name: 'Bedroom',
    kind: 'image',
    src: '/places/bedroom.jpg',
    posterOrThumb: '/places/bedroom-thumb.jpg',
    breezePreset: 0.25,
  },
  {
    id: 'cafe',
    name: 'Cafe',
    kind: 'image',
    src: '/places/cafe.jpg',
    posterOrThumb: '/places/cafe-thumb.jpg',
    breezePreset: 0.4,
  },
  {
    id: 'house',
    name: 'House',
    kind: 'image',
    src: '/places/house.jpg',
    posterOrThumb: '/places/house-thumb.jpg',
    breezePreset: 0.35,
  },
  {
    id: 'video-1',
    name: 'Scene 1',
    kind: 'video',
    src: '/places/video1.mp4',
    posterOrThumb: '/places/video1.jpg',
    breezePreset: 0.65,
  },
  {
    id: 'video-2',
    name: 'Scene 2',
    kind: 'video',
    src: '/places/video2.mp4',
    posterOrThumb: '/places/video2.jpg',
    breezePreset: 0.5,
  },
  {
    id: 'video-3',
    name: 'Scene 3',
    kind: 'video',
    src: '/places/video3.mp4',
    posterOrThumb: '/places/video3.jpg',
    breezePreset: 0.75,
  },
  {
    id: 'video-4',
    name: 'Scene 4',
    kind: 'video',
    src: '/places/video4.mp4',
    posterOrThumb: '/places/video4.jpg',
    breezePreset: 0.6,
  },
  {
    id: 'video-5',
    name: 'Scene 5',
    kind: 'video',
    src: '/places/video5.mp4',
    posterOrThumb: '/places/video5.jpg',
    breezePreset: 0.7,
  },
];
