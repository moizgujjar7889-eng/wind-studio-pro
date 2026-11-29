<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/a94f68ca-c4b4-43e6-a1ae-103f650c5ba6

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Built-in characters & places
- `public/models/` : mia.glb, dancer.glb, ranma.glb (Models tab -> tap to load)
- `public/places/` : place1-5.mp4 + .jpg posters (Places tab -> tap to play)
- To add more: drop a .glb in `public/models/` and add a line in `src/data/builtinAssets.ts`.
