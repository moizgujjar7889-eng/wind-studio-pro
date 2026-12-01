import type { CustomPlaceMedia } from '../three/ThreeStage';

const base = import.meta.env.BASE_URL ?? '/';

export interface BuiltinCharacter {
  id: string;
  name: string;
  blurb: string;
  url: string;
  accent: string;
  /** Credit line (author + license). Show it in the app's Credits. */
  credit: string;
}

export interface BuiltinPlace extends CustomPlaceMedia {
  poster: string;
  blurb: string;
}

// To add your own character: put the .glb in public/models/ and add one line here.
export const BUILTIN_CHARACTERS: BuiltinCharacter[] = [
  {
    id: 'walk-girl',
    name: 'Walk Girl',
    blurb: 'Animated walk',
    url: `${base}models/walk-girl.glb`,
    accent: '#f472b6',
    credit: '"character girl animated walk v02" by shahabahmed (Sketchfab), CC-BY-4.0',
  },
  {
    id: 'mia',
    name: 'Mia',
    blurb: 'Anime girl (non-commercial only)',
    url: `${base}models/mia.glb`,
    accent: '#a78bfa',
    credit: '"anime girl Mia Ter" by ChamberSu1996 (Sketchfab), CC-BY-NC-4.0',
  },
  {
    id: 'ranma',
    name: 'Ranma Girl',
    blurb: 'Anime pigtail girl',
    url: `${base}models/ranma.glb`,
    accent: '#fb923c',
    credit: '"Kiss - Girl Ranma" by Gostbento (Sketchfab), CC-BY-4.0',
  },
  {
    id: 'garnet',
    name: 'Garnet',
    blurb: 'Hooded fantasy girl',
    url: `${base}models/garnet.glb`,
    accent: '#34d399',
    credit: '"Garnet with Hood - Final Fantasy IX" by Kiklox (Sketchfab), CC-BY-4.0',
  },
];

export const BUILTIN_PLACES: BuiltinPlace[] = [
  { id: 'vid-lake-town', name: 'Lake Town', blurb: 'Video · aerial', url: `${base}places/video1.mp4`, poster: `${base}places/video1.jpg`, isVideo: true },
  { id: 'vid-neon-street', name: 'Neon Rain Street', blurb: 'Video · night', url: `${base}places/video2.mp4`, poster: `${base}places/video2.jpg`, isVideo: true },
  { id: 'vid-beach', name: 'Beach Shore', blurb: 'Video · aerial', url: `${base}places/video3.mp4`, poster: `${base}places/video3.jpg`, isVideo: true },
  { id: 'vid-neon-tunnel', name: 'Neon Tunnel', blurb: 'Video · abstract', url: `${base}places/video4.mp4`, poster: `${base}places/video4.jpg`, isVideo: true },
  { id: 'vid-snow-path', name: 'Snow Path', blurb: 'Video · winter', url: `${base}places/video5.mp4`, poster: `${base}places/video5.jpg`, isVideo: true },
];
