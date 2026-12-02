export type ModelFormat = 'glb' | 'fbx';
export type DressCategory = 'gowns' | 'dresses' | 'characters';

export interface CharacterItem {
  id: string;
  name: string;
  subtitle: string;
  src: string;
  format: ModelFormat;
  category: DressCategory;
  badge?: string;
}

export const CHARACTERS: CharacterItem[] = [
  { id: 'garnet', name: 'Garnet', subtitle: 'Hooded Cloak', src: '/assets/characters/garnet.glb', format: 'glb', category: 'characters', badge: 'Fast' },
  { id: 'gown-golden', name: 'Golden Gown', subtitle: 'Royal Flowing', src: '/assets/characters/gown-golden.glb', format: 'glb', category: 'gowns', badge: 'Long' },
  { id: 'gown-navy-court', name: 'Navy Gown', subtitle: 'Court Silk', src: '/assets/characters/gown-navy-court.glb', format: 'glb', category: 'gowns', badge: 'Long' },
  { id: 'gown-red-renaissance', name: 'Red Gown', subtitle: 'Renaissance', src: '/assets/characters/gown-red-renaissance.glb', format: 'glb', category: 'gowns', badge: 'Long' },
  { id: 'robe-blue', name: 'Blue Robe', subtitle: 'Layered Drape', src: '/assets/characters/robe-blue.glb', format: 'glb', category: 'gowns', badge: 'Long' },
  { id: 'surcoat-embroidered', name: 'Surcoat', subtitle: 'Embroidered', src: '/assets/characters/surcoat-embroidered.glb', format: 'glb', category: 'gowns', badge: 'Long' },
  { id: 'elegance-dress', name: 'Elegance', subtitle: 'Evening Satin', src: '/assets/characters/elegance-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'anna-summer-dress', name: 'Anna Summer', subtitle: 'Light Breeze', src: '/assets/characters/anna-summer-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'blonde-gray-dress', name: 'Blonde Gray', subtitle: 'Pleated Skirt', src: '/assets/characters/blonde-gray-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'brown-halter-dress', name: 'Brown Halter', subtitle: 'Flow Skirt', src: '/assets/characters/brown-halter-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'cream-underdress', name: 'Cream Dress', subtitle: 'Soft Linen', src: '/assets/characters/cream-underdress.glb', format: 'glb', category: 'dresses' },
  { id: 'long-hair-mini-dress', name: 'Mini Dress', subtitle: 'Hair & Hem', src: '/assets/characters/long-hair-mini-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'ruffle-dress-rigged', name: 'Ruffle Dress', subtitle: 'Rigged Tiers', src: '/assets/characters/ruffle-dress-rigged.glb', format: 'glb', category: 'dresses', badge: 'Rigged' },
  { id: 'short-denim-dress', name: 'Denim Dress', subtitle: 'Casual Cut', src: '/assets/characters/short-denim-dress.glb', format: 'glb', category: 'dresses' },
  { id: 'woman-dress-2', name: 'Woman Dress', subtitle: 'Classic Midi', src: '/assets/characters/woman-dress-2.glb', format: 'glb', category: 'dresses' },
  { id: 'ginget', name: 'Ginget', subtitle: 'Stylized Look', src: '/assets/characters/ginget.glb', format: 'glb', category: 'characters' },
  { id: 'kira', name: 'Kira', subtitle: 'Modern Outfit', src: '/assets/characters/kira.glb', format: 'glb', category: 'characters' },
  { id: 'mannequin-anna', name: 'Mannequin', subtitle: 'Atelier Form', src: '/assets/characters/mannequin-anna.glb', format: 'glb', category: 'characters' },
  { id: 'melisa', name: 'Melisa', subtitle: 'Runway Pose', src: '/assets/characters/melisa.glb', format: 'glb', category: 'characters' },
  { id: 'mia', name: 'Mia', subtitle: 'Studio Rig', src: '/assets/characters/mia.glb', format: 'glb', category: 'characters' },
  { id: 'nicole', name: 'Nicole', subtitle: 'Fashion Fit', src: '/assets/characters/nicole.glb', format: 'glb', category: 'characters' },
  { id: 'ranma', name: 'Ranma', subtitle: 'Tunic & Sash', src: '/assets/characters/ranma.glb', format: 'glb', category: 'characters' },
  { id: 'rebeca', name: 'Rebeca', subtitle: 'Grace Motion', src: '/assets/characters/rebeca.glb', format: 'glb', category: 'characters' },
  { id: 'walk-girl', name: 'Walk Girl', subtitle: 'Catwalk Loop', src: '/assets/characters/walk-girl.glb', format: 'glb', category: 'characters', badge: 'Walk' },
  { id: 'bunny-idle', name: 'Bunny Idle', subtitle: 'FBX Character', src: '/assets/characters/bunny-idle.fbx', format: 'fbx', category: 'characters' },
];
