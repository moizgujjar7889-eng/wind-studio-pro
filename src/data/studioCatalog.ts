export type ExpressionMode = 'auto' | 'smile' | 'playful' | 'laugh' | 'wink';
export type WindDirection = 'left' | 'up' | 'right';
export type ParticleTheme = 'sakura' | 'city-leaves' | 'golden-motes' | 'snow' | 'none';

export interface ModelProfile {
  id: string;
  name: string;
  origin: string;
  tagline: string;
  defaultDressId: string;
  skinBase: string;
  hairPrimary: string;
  lipColor: string;
  eyeColor: string;
}

export interface DressStyle {
  id: string;
  name: string;
  fabricLabel: string;
  primaryColor: string;
  secondaryColor: string;
  highlightColor: string;
  accentColor: string;
  skirtPattern: 'pleats' | 'polka' | 'floral' | 'tiered' | 'silk-sheen' | 'satin-wrap' | 'plain';
  hemLength: number; // 0-1 relative
}

export interface LocationPlace {
  id: string;
  name: string;
  atmosphere: string;
  imageUrl: string;
  fallbackGradient: string;
  particleTheme: ParticleTheme;
}

export const MODELS: ModelProfile[] = [
  {
    id: 'aria',
    name: 'Aria',
    origin: 'Tokyo',
    tagline: 'Soft breeze muse',
    defaultDressId: 'sakura-pleat',
    skinBase: '#F2D2C0',
    hairPrimary: '#2A1A14',
    lipColor: '#C45C6A',
    eyeColor: '#3D2B1F',
  },
  {
    id: 'luna',
    name: 'Luna',
    origin: 'Paris',
    tagline: 'Evening glow',
    defaultDressId: 'midnight-silk',
    skinBase: '#E8C4B0',
    hairPrimary: '#1C1210',
    lipColor: '#A13D4A',
    eyeColor: '#2C2218',
  },
  {
    id: 'mila',
    name: 'Mila',
    origin: 'Seoul',
    tagline: 'Playful wind',
    defaultDressId: 'polka-day',
    skinBase: '#F5D9C8',
    hairPrimary: '#3B2418',
    lipColor: '#D46A78',
    eyeColor: '#2E2319',
  },
  {
    id: 'nova',
    name: 'Nova',
    origin: 'New York',
    tagline: 'City energy',
    defaultDressId: 'satin-wrap',
    skinBase: '#EFD0BA',
    hairPrimary: '#1A100C',
    lipColor: '#B84A58',
    eyeColor: '#241C14',
  },
];

export const DRESSES: DressStyle[] = [
  {
    id: 'sakura-pleat',
    name: 'Sakura Pleats',
    fabricLabel: 'Soft chiffon',
    primaryColor: '#FFB7CF',
    secondaryColor: '#F48FB1',
    highlightColor: '#FFE0EC',
    accentColor: '#E91E63',
    skirtPattern: 'pleats',
    hemLength: 0.72,
  },
  {
    id: 'midnight-silk',
    name: 'Midnight Silk',
    fabricLabel: 'Liquid silk',
    primaryColor: '#1A1A2E',
    secondaryColor: '#16213E',
    highlightColor: '#0F3460',
    accentColor: '#E94560',
    skirtPattern: 'silk-sheen',
    hemLength: 0.85,
  },
  {
    id: 'polka-day',
    name: 'Polka Day',
    fabricLabel: 'Cotton blend',
    primaryColor: '#FFFFFF',
    secondaryColor: '#F5F5F5',
    highlightColor: '#FFF8F0',
    accentColor: '#FF6B6B',
    skirtPattern: 'polka',
    hemLength: 0.65,
  },
  {
    id: 'satin-wrap',
    name: 'Satin Wrap',
    fabricLabel: 'Satin',
    primaryColor: '#C9A86C',
    secondaryColor: '#A67C52',
    highlightColor: '#E8D5A3',
    accentColor: '#8B5A2B',
    skirtPattern: 'satin-wrap',
    hemLength: 0.78,
  },
  {
    id: 'floral-meadow',
    name: 'Floral Meadow',
    fabricLabel: 'Light linen',
    primaryColor: '#E8F5E9',
    secondaryColor: '#C8E6C9',
    highlightColor: '#F1F8E9',
    accentColor: '#81C784',
    skirtPattern: 'floral',
    hemLength: 0.7,
  },
  {
    id: 'tiered-rose',
    name: 'Tiered Rose',
    fabricLabel: 'Organza',
    primaryColor: '#FCE4EC',
    secondaryColor: '#F8BBD0',
    highlightColor: '#FFF0F5',
    accentColor: '#EC407A',
    skirtPattern: 'tiered',
    hemLength: 0.8,
  },
  {
    id: 'ocean-wave',
    name: 'Ocean Wave',
    fabricLabel: 'Soft jersey',
    primaryColor: '#B3E5FC',
    secondaryColor: '#81D4FA',
    highlightColor: '#E1F5FE',
    accentColor: '#0288D1',
    skirtPattern: 'pleats',
    hemLength: 0.68,
  },
  {
    id: 'ember-glow',
    name: 'Ember Glow',
    fabricLabel: 'Velvet soft',
    primaryColor: '#FF7043',
    secondaryColor: '#E64A19',
    highlightColor: '#FFAB91',
    accentColor: '#BF360C',
    skirtPattern: 'plain',
    hemLength: 0.75,
  },
];

export const PLACES: LocationPlace[] = [
  {
    id: 'bedroom',
    name: 'Soft Bedroom',
    atmosphere: 'Warm morning light',
    imageUrl: '/places/bedroom.jpg',
    fallbackGradient: 'linear-gradient(160deg, #e8d5c4 0%, #c9a98a 100%)',
    particleTheme: 'golden-motes',
  },
  {
    id: 'cafe',
    name: 'Paris Café',
    atmosphere: 'Golden hour terrace',
    imageUrl: '/places/cafe.jpg',
    fallbackGradient: 'linear-gradient(160deg, #d4a574 0%, #8b5a2b 100%)',
    particleTheme: 'city-leaves',
  },
  {
    id: 'house',
    name: 'Suburban Dusk',
    atmosphere: 'Quiet evening glow',
    imageUrl: '/places/house.jpg',
    fallbackGradient: 'linear-gradient(160deg, #7b8fa1 0%, #3d4f5f 100%)',
    particleTheme: 'none',
  },
];
