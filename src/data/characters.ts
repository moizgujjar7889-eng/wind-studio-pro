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
