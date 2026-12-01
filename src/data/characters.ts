export type ModelFormat = 'glb' | 'fbx';

export interface CharacterItem {
  id: string;
  name: string;
  src: string;
  format: ModelFormat;
}

export const CHARACTERS: CharacterItem[] = [
  { id: 'garnet', name: 'Garnet', src: '/assets/characters/garnet.glb', format: 'glb' },
  { id: 'anna-summer-dress', name: 'Anna Summer Dress', src: '/assets/characters/anna-summer-dress.glb', format: 'glb' },
  { id: 'blonde-gray-dress', name: 'Blonde Gray Dress', src: '/assets/characters/blonde-gray-dress.glb', format: 'glb' },
  { id: 'brown-halter-dress', name: 'Brown Halter Dress', src: '/assets/characters/brown-halter-dress.glb', format: 'glb' },
  { id: 'cream-underdress', name: 'Cream Underdress', src: '/assets/characters/cream-underdress.glb', format: 'glb' },
  { id: 'elegance-dress', name: 'Elegance Dress', src: '/assets/characters/elegance-dress.glb', format: 'glb' },
  { id: 'ginget', name: 'Ginget', src: '/assets/characters/ginget.glb', format: 'glb' },
  { id: 'gown-golden', name: 'Gown Golden', src: '/assets/characters/gown-golden.glb', format: 'glb' },
  { id: 'gown-navy-court', name: 'Gown Navy Court', src: '/assets/characters/gown-navy-court.glb', format: 'glb' },
  { id: 'gown-red-renaissance', name: 'Gown Red Renaissance', src: '/assets/characters/gown-red-renaissance.glb', format: 'glb' },
  { id: 'kira', name: 'Kira', src: '/assets/characters/kira.glb', format: 'glb' },
  { id: 'long-hair-mini-dress', name: 'Long Hair Mini Dress', src: '/assets/characters/long-hair-mini-dress.glb', format: 'glb' },
  { id: 'mannequin-anna', name: 'Mannequin Anna', src: '/assets/characters/mannequin-anna.glb', format: 'glb' },
  { id: 'melisa', name: 'Melisa', src: '/assets/characters/melisa.glb', format: 'glb' },
  { id: 'mia', name: 'Mia', src: '/assets/characters/mia.glb', format: 'glb' },
  { id: 'nicole', name: 'Nicole', src: '/assets/characters/nicole.glb', format: 'glb' },
  { id: 'ranma', name: 'Ranma', src: '/assets/characters/ranma.glb', format: 'glb' },
  { id: 'rebeca', name: 'Rebeca', src: '/assets/characters/rebeca.glb', format: 'glb' },
  { id: 'robe-blue', name: 'Robe Blue', src: '/assets/characters/robe-blue.glb', format: 'glb' },
  { id: 'ruffle-dress-rigged', name: 'Ruffle Dress Rigged', src: '/assets/characters/ruffle-dress-rigged.glb', format: 'glb' },
  { id: 'short-denim-dress', name: 'Short Denim Dress', src: '/assets/characters/short-denim-dress.glb', format: 'glb' },
  { id: 'surcoat-embroidered', name: 'Surcoat Embroidered', src: '/assets/characters/surcoat-embroidered.glb', format: 'glb' },
  { id: 'walk-girl', name: 'Walk Girl', src: '/assets/characters/walk-girl.glb', format: 'glb' },
  { id: 'woman-dress-2', name: 'Woman Dress 2', src: '/assets/characters/woman-dress-2.glb', format: 'glb' },
  { id: 'bunny-idle', name: 'Bunny Idle', src: '/assets/characters/bunny-idle.fbx', format: 'fbx' },
];
