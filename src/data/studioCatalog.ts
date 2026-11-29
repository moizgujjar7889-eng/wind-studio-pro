export type HairStyle = 'wavy-bob' | 'long-waves' | 'layered-auburn' | 'high-ponytail';
export type BodiceStyle = 'halter' | 'sweetheart' | 'scoop' | 'strappy' | 'puff-sleeve' | 'wrap';
export type SkirtPattern = 'pleats' | 'floral' | 'silk-sheen' | 'polka' | 'tiered' | 'satin-wrap';
export type ParticleTheme = 'sea-mist' | 'golden-motes' | 'sakura' | 'city-leaves' | 'meadow-seeds';
export type ExpressionMode = 'auto' | 'smile' | 'playful' | 'laugh' | 'wink';
export type WindDirection = 'up' | 'left' | 'right';

export interface ModelProfile {
  id: string;
  name: string;
  origin: string;
  tagline: string;
  defaultDressId: string;
  skinBase: string;
  skinShadow: string;
  skinHighlight: string;
  blushColor: string;
  lipColor: string;
  eyeColor: string;
  hairStyle: HairStyle;
  hairPrimary: string;
  hairShadow: string;
  hairHighlight: string;
  heightScale: number;
  hipWidthScale: number;
}

export interface DressStyle {
  id: string;
  name: string;
  fabricLabel: string;
  bodiceStyle: BodiceStyle;
  skirtPattern: SkirtPattern;
  primaryColor: string;
  secondaryColor: string;
  shadowColor: string;
  highlightColor: string;
  accentColor: string;
  liningColor: string;
  shortsColor: string;
  shoeColor: string;
  /** Higher = rises easier in gentle breeze */
  liftSensitivity: number;
  /** Speed of fabric ripple wave */
  flutterFreq: number;
  /** Outward flare width multiplier */
  flareSpread: number;
  /** Damping factor (lower = bouncier silk/chiffon, higher = structured cotton) */
  damping: number;
}

export interface LocationPlace {
  id: string;
  name: string;
  atmosphere: string;
  imageUrl: string;
  fallbackGradient: string;
  particleTheme: ParticleTheme;
  particleColor: string;
  /** Normalized vertical position of feet (0 = top, 1 = bottom) */
  groundYRatio: number;
  ambientLightTint: string;
  shadowAlpha: number;
}

export const MODELS: ModelProfile[] = [
  {
    id: 'maya',
    name: 'Maya',
    origin: 'Classic Studio',
    tagline: 'Playful & iconic with effortless charm',
    defaultDressId: 'ivory-pleats',
    skinBase: '#F2C6A9',
    skinShadow: '#DCA282',
    skinHighlight: '#FCE0CC',
    blushColor: 'rgba(236, 110, 122, 0.36)',
    lipColor: '#C94A5A',
    eyeColor: '#5B6E4A',
    hairStyle: 'wavy-bob',
    hairPrimary: '#4B3222',
    hairShadow: '#2E1D12',
    hairHighlight: '#7A563E',
    heightScale: 1.0,
    hipWidthScale: 1.0,
  },
  {
    id: 'aisha',
    name: 'Aisha',
    origin: 'Sunlit Editorial',
    tagline: 'Warm, expressive & radiant in any breeze',
    defaultDressId: 'sunflower-floral',
    skinBase: '#DDA982',
    skinShadow: '#BA8159',
    skinHighlight: '#EFC3A0',
    blushColor: 'rgba(222, 96, 102, 0.34)',
    lipColor: '#B44954',
    eyeColor: '#4E3422',
    hairStyle: 'long-waves',
    hairPrimary: '#1E1614',
    hairShadow: '#0F0A09',
    hairHighlight: '#43332E',
    heightScale: 1.01,
    hipWidthScale: 1.02,
  },
  {
    id: 'zara',
    name: 'Zara',
    origin: 'Parisian Chic',
    tagline: 'Poised smile with lively reactions',
    defaultDressId: 'crimson-silk',
    skinBase: '#F7D3BE',
    skinShadow: '#E2AF95',
    skinHighlight: '#FFE8DA',
    blushColor: 'rgba(240, 115, 130, 0.35)',
    lipColor: '#BD3348',
    eyeColor: '#3A725E',
    hairStyle: 'layered-auburn',
    hairPrimary: '#7C3221',
    hairShadow: '#4F1B10',
    hairHighlight: '#B0533A',
    heightScale: 0.99,
    hipWidthScale: 0.98,
  },
  {
    id: 'sana',
    name: 'Sana',
    origin: 'Coastal Breeze',
    tagline: 'Bright laugh & breezy energy',
    defaultDressId: 'sky-polka',
    skinBase: '#C88D68',
    skinShadow: '#A26B48',
    skinHighlight: '#DFA987',
    blushColor: 'rgba(218, 88, 104, 0.36)',
    lipColor: '#A94152',
    eyeColor: '#3B281E',
    hairStyle: 'high-ponytail',
    hairPrimary: '#241B19',
    hairShadow: '#120D0C',
    hairHighlight: '#4C3C37',
    heightScale: 1.0,
    hipWidthScale: 1.0,
  },
];

export const DRESSES: DressStyle[] = [
  {
    id: 'ivory-pleats',
    name: 'Ivory Pleated Classic',
    fabricLabel: 'Silk Georgette',
    bodiceStyle: 'halter',
    skirtPattern: 'pleats',
    primaryColor: '#FAF5EC',
    secondaryColor: '#EFE6D5',
    shadowColor: '#D6C8B0',
    highlightColor: '#FFFFFF',
    accentColor: '#E5D5BA',
    liningColor: '#F3EBDD',
    shortsColor: '#F5EFE6',
    shoeColor: '#F6EFE4',
    liftSensitivity: 1.05,
    flutterFreq: 8.2,
    flareSpread: 1.15,
    damping: 0.84,
  },
  {
    id: 'sunflower-floral',
    name: 'Sunflower Floral Midi',
    fabricLabel: 'Breezy Cotton',
    bodiceStyle: 'sweetheart',
    skirtPattern: 'floral',
    primaryColor: '#FFF5DB',
    secondaryColor: '#F6DC97',
    shadowColor: '#D7B975',
    highlightColor: '#FFFDF5',
    accentColor: '#E89B2D',
    liningColor: '#FBF0D3',
    shortsColor: '#FFF8E8',
    shoeColor: '#C58F5E',
    liftSensitivity: 0.92,
    flutterFreq: 7.0,
    flareSpread: 1.08,
    damping: 0.87,
  },
  {
    id: 'crimson-silk',
    name: 'Crimson Silk Skater',
    fabricLabel: 'Satin Silk',
    bodiceStyle: 'scoop',
    skirtPattern: 'silk-sheen',
    primaryColor: '#C82942',
    secondaryColor: '#9E1A30',
    shadowColor: '#6E0F1F',
    highlightColor: '#EE6278',
    accentColor: '#F2B8C2',
    liningColor: '#A81E34',
    shortsColor: '#2B161B',
    shoeColor: '#24181C',
    liftSensitivity: 1.0,
    flutterFreq: 8.8,
    flareSpread: 1.2,
    damping: 0.82,
  },
  {
    id: 'sky-polka',
    name: 'Sky Polka-Dot Chiffon',
    fabricLabel: 'Airy Chiffon',
    bodiceStyle: 'strappy',
    skirtPattern: 'polka',
    primaryColor: '#5EA8E6',
    secondaryColor: '#3E88CC',
    shadowColor: '#2864A0',
    highlightColor: '#98CEFA',
    accentColor: '#FFFFFF',
    liningColor: '#7AB9EE',
    shortsColor: '#EBF5FF',
    shoeColor: '#F4F7FA',
    liftSensitivity: 1.14,
    flutterFreq: 9.4,
    flareSpread: 1.22,
    damping: 0.81,
  },
  {
    id: 'lavender-tiered',
    name: 'Lavender Tiered Ruffle',
    fabricLabel: 'Layered Organza',
    bodiceStyle: 'puff-sleeve',
    skirtPattern: 'tiered',
    primaryColor: '#C5A3E8',
    secondaryColor: '#A47ED2',
    shadowColor: '#7853A8',
    highlightColor: '#E2CCF7',
    accentColor: '#F3E8FF',
    liningColor: '#B590DE',
    shortsColor: '#F2EAFB',
    shoeColor: '#E8DCF5',
    liftSensitivity: 1.08,
    flutterFreq: 7.8,
    flareSpread: 1.18,
    damping: 0.85,
  },
  {
    id: 'emerald-wrap',
    name: 'Emerald Satin Wrap',
    fabricLabel: 'Fluid Satin',
    bodiceStyle: 'wrap',
    skirtPattern: 'satin-wrap',
    primaryColor: '#188464',
    secondaryColor: '#0E6249',
    shadowColor: '#084130',
    highlightColor: '#48B996',
    accentColor: '#D6F2E7',
    liningColor: '#126E53',
    shortsColor: '#122922',
    shoeColor: '#C9A875',
    liftSensitivity: 0.96,
    flutterFreq: 7.5,
    flareSpread: 1.12,
    damping: 0.86,
  },
];

export const PLACES: LocationPlace[] = [
  {
    id: 'seaside',
    name: 'Seaside Boardwalk',
    atmosphere: 'Golden hour ocean breeze',
    imageUrl: '/src/assets/images/place_seaside_boardwalk_1795354710063.jpg',
    fallbackGradient: 'linear-gradient(180deg, #164e63 0%, #0e7490 45%, #78350f 100%)',
    particleTheme: 'sea-mist',
    particleColor: 'rgba(255, 248, 225, 0.72)',
    groundYRatio: 0.89,
    ambientLightTint: 'rgba(255, 224, 178, 0.14)',
    shadowAlpha: 0.42,
  },
  {
    id: 'parisian',
    name: 'Parisian Terrace',
    atmosphere: 'Sunlit rooftop afternoon',
    imageUrl: '/src/assets/images/place_parisian_terrace_1795354710301.jpg',
    fallbackGradient: 'linear-gradient(180deg, #78716c 0%, #a8a29e 50%, #d6d3d1 100%)',
    particleTheme: 'golden-motes',
    particleColor: 'rgba(255, 232, 168, 0.68)',
    groundYRatio: 0.89,
    ambientLightTint: 'rgba(255, 238, 200, 0.12)',
    shadowAlpha: 0.38,
  },
  {
    id: 'blossom',
    name: 'Blossom Garden',
    atmosphere: 'Spring sakura petal breeze',
    imageUrl: '/src/assets/images/place_blossom_garden_1795354709952.jpg',
    fallbackGradient: 'linear-gradient(180deg, #831843 0%, #3f6212 55%, #44403c 100%)',
    particleTheme: 'sakura',
    particleColor: 'rgba(255, 204, 220, 0.88)',
    groundYRatio: 0.89,
    ambientLightTint: 'rgba(255, 220, 230, 0.10)',
    shadowAlpha: 0.40,
  },
  {
    id: 'metro',
    name: 'Vintage Metro Plaza',
    atmosphere: 'Iconic city avenue updraft',
    imageUrl: '/src/assets/images/place_metro_plaza_1795354709513.jpg',
    fallbackGradient: 'linear-gradient(180deg, #475569 0%, #78350f 55%, #292524 100%)',
    particleTheme: 'city-leaves',
    particleColor: 'rgba(235, 168, 92, 0.82)',
    groundYRatio: 0.89,
    ambientLightTint: 'rgba(255, 215, 165, 0.12)',
    shadowAlpha: 0.44,
  },
  {
    id: 'alpine',
    name: 'Alpine Overlook',
    atmosphere: 'Crisp mountain ridge wind',
    imageUrl: '/src/assets/images/place_alpine_meadow_1795354710319.jpg',
    fallbackGradient: 'linear-gradient(180deg, #1e3a8a 0%, #065f46 60%, #334155 100%)',
    particleTheme: 'meadow-seeds',
    particleColor: 'rgba(255, 255, 255, 0.82)',
    groundYRatio: 0.89,
    ambientLightTint: 'rgba(220, 240, 255, 0.10)',
    shadowAlpha: 0.36,
  },
];
