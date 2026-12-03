export interface BuiltinCharacter {
  id: string;
  name: string;
  url: string;
  blurb: string;
  accent: string;
  credit: string;
}

export interface BuiltinPlace {
  id: string;
  name: string;
  url: string;
  isVideo: boolean;
  poster: string;
  blurb: string;
}

export const BUILTIN_CHARACTERS: BuiltinCharacter[] = [
  {
    id: 'walk-girl',
    name: 'Walk Girl',
    url: '/models/walk-girl.glb',
    blurb: 'Animated walk cycle · CC-friendly',
    accent: '#f472b6',
    credit: 'Walk Girl model — optimized for web',
  },
  {
    id: 'garnet',
    name: 'Garnet',
    url: '/models/garnet.glb',
    blurb: 'Fantasy character · fan use only',
    accent: '#a855f7',
    credit: 'Garnet (Final Fantasy inspired) — copyrighted, remove for commercial',
  },
  {
    id: 'ranma',
    name: 'Ranma',
    url: '/models/ranma.glb',
    blurb: 'Classic anime style · fan use only',
    accent: '#38bdf8',
    credit: 'Ranma — copyrighted character, remove for public release',
  },
  {
    id: 'mia',
    name: 'Mia',
    url: '/models/mia.glb',
    blurb: 'High detail · CC-BY-NC (non-commercial)',
    accent: '#34d399',
    credit: 'Mia — CC-BY-NC, not for commercial apps',
  },
];

export const BUILTIN_PLACES: BuiltinPlace[] = [
  {
    id: 'video-lake',
    name: 'Lake Como',
    url: '/places/video1.mp4',
    isVideo: true,
    poster: '/places/video1.jpg',
    blurb: 'Aerial Italian lakeside',
  },
  {
    id: 'video-rain',
    name: 'Neon Rain Night',
    url: '/places/video2.mp4',
    isVideo: true,
    poster: '/places/video2.jpg',
    blurb: 'Wet streets & neon lights',
  },
  {
    id: 'video-beach',
    name: 'Aerial Beach',
    url: '/places/video3.mp4',
    isVideo: true,
    poster: '/places/video3.jpg',
    blurb: 'Crystal clear shoreline',
  },
  {
    id: 'video-neon',
    name: 'Neon Tunnel',
    url: '/places/video4.mp4',
    isVideo: true,
    poster: '/places/video4.jpg',
    blurb: 'Synthwave corridor',
  },
  {
    id: 'video-snow',
    name: 'Snow Forest Path',
    url: '/places/video5.mp4',
    isVideo: true,
    poster: '/places/video5.jpg',
    blurb: 'Winter walkway',
  },
];
