import type { CustomPlaceMedia } from '../three/ThreeStage';

const base = import.meta.env.BASE_URL ?? '/';

export interface BuiltinCharacter {
  id: string;
  name: string;
  blurb: string;
  url: string;
  accent: string;
}

export interface BuiltinPlace extends CustomPlaceMedia {
  poster: string;
  blurb: string;
}

export const BUILTIN_CHARACTERS: BuiltinCharacter[] = [
  { id: 'mia', name: 'Mia', blurb: 'Anime girl · outfit buttons', url: `${base}models/mia.glb`, accent: '#f472b6' },
  { id: 'dancer', name: 'Dancer Girl', blurb: 'Realistic cartoon · dance', url: `${base}models/dancer.glb`, accent: '#a78bfa' },
  { id: 'ranma', name: 'Ranma Girl', blurb: 'Cute pigtail anime girl', url: `${base}models/ranma.glb`, accent: '#fb923c' },
];

export const BUILTIN_PLACES: BuiltinPlace[] = [
  { id: 'vid-night-street', name: 'Night Street', blurb: 'Video · city lights', url: `${base}places/place1.mp4`, poster: `${base}places/place1.jpg`, isVideo: true },
  { id: 'vid-city-lane', name: 'City Lane', blurb: 'Video · quiet street', url: `${base}places/place2.mp4`, poster: `${base}places/place2.jpg`, isVideo: true },
  { id: 'vid-neon-cafe', name: 'Neon Cafe', blurb: 'Video · cozy cafe', url: `${base}places/place3.mp4`, poster: `${base}places/place3.jpg`, isVideo: true },
  { id: 'vid-sunflowers', name: 'Sunflower Field', blurb: 'Video · golden sunrise', url: `${base}places/place4.mp4`, poster: `${base}places/place4.jpg`, isVideo: true },
  { id: 'vid-beach', name: 'Beach Waves', blurb: 'Video · ocean shore', url: `${base}places/place5.mp4`, poster: `${base}places/place5.jpg`, isVideo: true },
];
