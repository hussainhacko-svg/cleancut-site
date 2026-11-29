# CleanCut site

Product site for [CleanCut](https://github.com/hussainhacko-svg/CleanCut), the Android video editor.
React 19 + Vite + Tailwind CSS 4. Theme: **Cutroom Dark** (`THEME.md`).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
```

- `src/components/EditorSim.tsx` — interactive editor in the hero (scrub, snap, trim, split, speed, LUTs, undo/redo)
- `src/components/FlowSection.tsx` + `src/lib/curve.ts` — speed-curve editor using the app's preset points, monotone cubic in log-speed, 64 steps
- `src/components/ToolsSection.tsx` — filters, masks, transitions, Arabic/Latin text, keyframes, overlay animation demos
- `src/lib/scenes.ts` — procedural stand-in footage drawn on canvas
- `public/icons/` — copied from the app's `assets/icons` (duotone category icons + app logo)
