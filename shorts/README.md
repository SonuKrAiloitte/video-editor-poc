# Shorts

Renders vertical (1080x1920) Hindi explainer Shorts from `src/scenes.json`. Remotion puts the scenes and English titles together; the props are three.js models, so there are no stock photos or AI images.

```
npm install
npm run render    # writes out/burn-sample.mp4
npm run studio    # live preview
```

If Chrome Headless Shell is already installed, set `CHROME_PATH` to use it; otherwise Remotion downloads one.

| Path | What |
| --- | --- |
| `src/scenes.json` | Scene timing, wall colour, English titles, Hindi voiceover line |
| `src/Short.tsx` | Titles, marker strokes, film grain |
| `src/three/visuals.ts` | What moves in each scene, and the camera |
| `src/three/props.ts`, `textures.ts` | The 3D props and their painted textures |
| `src/three/skin.ts` | Skin cutaway diorama; preview it as the `SkinTest` composition |
| `scripts/make-sfx.mjs` | Synthesised sound effects, timed from `scenes.json` |
| `brand/` | Channel logo (`node scripts/make-brand.mjs`) and banner (`npm run banner`) |

## Status

- 15-second sample of the "toothpaste on burns" script. No voiceover yet, so scene lengths are estimates.
- Remotion has its own licence: larger companies need a paid one. Check it before commercial use.
- Fonts: Barlow Condensed (titles) and Baloo 2 (Hindi labels on props), both SIL Open Font Licence.
