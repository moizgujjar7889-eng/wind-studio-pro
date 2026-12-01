# Breeze Studio

Interactive wind-physics stage with microphone blow detection, 3D animated characters and photo/video backgrounds.

## Run
```
npm install
npm run dev
```

## Add your own character
1. Compress the model first (gltf.report or `npx @gltf-transform/cli optimize in.glb out.glb --compress draco --texture-compress webp --texture-size 1024`). Target: under 3 MB.
2. Put the `.glb` in `public/models/`.
3. Add one entry in `src/data/builtinAssets.ts` (with `credit` text).

## Backgrounds
`public/places/` holds videos (video1-5.mp4, 720p/960px, no audio) and photos. Add an entry in `src/data/builtinAssets.ts` (video) or `src/data/studioCatalog.ts` (photo).

## Licenses
Each character's license is in `credit` inside `src/data/builtinAssets.ts`. CC-BY needs the author credit shown; CC-BY-NC (Mia) is not allowed in a commercial app. Garnet (Final Fantasy) and Ranma are copyrighted characters: remove them before a public or commercial release.
