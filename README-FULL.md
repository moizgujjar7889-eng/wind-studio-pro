# Breeze Studio — Full Configured Source Files

Matches your repository asset paths:
- Places & HDRs: `public/assets/places/...`
- Characters (.glb & .fbx): `public/assets/characters/...`

## Included Files
- `src/data/places.ts`: All 15 places (Bedroom, Cafe, House, Courtyard, Desert, Garden, Park, Rooftop, Terrace, Western + Scene 1..5 videos) and HDR lighting maps.
- `src/data/characters.ts`: All 25 character models (.glb + bunny-idle.fbx).
- `src/hooks/useMicWind.ts`: Microphone blow detection with proper cleanup.
- `src/components/StageCanvas.tsx`: GLTFLoader + FBXLoader, RGBELoader HDR lighting, auto-scale & floor grounding, animation play/pause, camera reset, and Three.js memory disposal.
- `src/App.tsx`: Full UI with Character selector, Place switcher, Mic blow toggle, Wind & Sensitivity sliders, Animation toggle, and View Reset.
