# Shorts

Renders vertical (1080x1920) Hindi explainer Shorts from `src/videos/*.json`. Remotion puts the scenes and English titles together; the props are three.js models, so there are no stock photos or AI images.

```
npm install
npm run burn      # writes out/burn.mp4
npm run swing     # writes out/swing.mp4
npm run studio    # live preview
```

If Chrome Headless Shell is already installed, set `CHROME_PATH` to use it; otherwise Remotion downloads one.

| Path | What |
| --- | --- |
| `src/videos/*.json` | One file per video: scene timing, wall colour, English titles, Hindi voiceover line |
| `src/Short.tsx` | Titles, marker strokes, film grain |
| `src/three/visuals.ts` | What moves in each scene, and the camera |
| `src/three/props.ts`, `textures.ts` | The 3D props and their painted textures |
| `src/three/set.ts` | The cut-open mini kitchen most scenes sit in |
| `src/three/skin.ts` | Skin cutaway: paste, trapped heat, tap and water |
| `scripts/make-sfx.mjs` | Synthesised sound effects, timed from the video file |
| `brand/` | Channel logo (`node scripts/make-brand.mjs`) and banner (`npm run banner`) |

## Status

- 23-second sample, in a diorama style, of the "toothpaste on burns" script. No voiceover yet, so scene lengths are estimates.
- Remotion has its own licence: larger companies need a paid one. Check it before commercial use.
- Fonts: Barlow Condensed (titles) and Baloo 2 (Hindi labels on props), both SIL Open Font Licence.
