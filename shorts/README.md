# Shorts

Renders vertical (1080x1920) Hindi explainer Shorts from `src/scenes.json`. Remotion puts the scenes, titles and captions together; the props are three.js models, so there are no stock photos or AI images.

```
npm install
npm run render    # writes out/burn-sample.mp4
npm run studio    # live preview
```

If Chrome Headless Shell is already installed, set `CHROME_PATH` to use it; otherwise Remotion downloads one.

| Path | What |
| --- | --- |
| `src/scenes.json` | Scene timing, wall colour, title, spoken line |
| `src/Short.tsx` | Titles, captions, marker strokes, film grain |
| `src/three/visuals.ts` | What moves in each scene, and the camera |
| `src/three/props.ts`, `textures.ts` | The 3D props and their painted textures |
| `scripts/make-sfx.mjs` | Synthesised sound effects, timed from `scenes.json` |

## Status

- 15-second sample of the "toothpaste on burns" script. No voiceover yet, so caption word timing is an even spread, not real timestamps.
- Remotion has its own licence: larger companies need a paid one. Check it before commercial use.
- Fonts: Baloo 2 and Mukta, both SIL Open Font Licence.
