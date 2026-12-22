# RIMEWARD

Original browser tower defense: three.js (WebGL), TypeScript, Vite, a deterministic simulation.

**Read first:** `PROGRESS.md` (where we are, what comes next). `SPEC.md` is the condensed spec.
`docs/BRIEF.md` is the owner's full brief; the corrections at its end override the rest of it. It has
the final word except for the listed deviations at the end of `SPEC.md`. Never edit `docs/BRIEF.md`.

## Commands

| Command                                        | Purpose                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                  | Dev server                                                                                              |
| `npm run check`                                | Typecheck, lint, unit tests, sim smoke test, name audit, all in parallel. Must pass before every commit |
| `npm run e2e`                                  | Builds, then browser tests                                                                              |
| `npm run shots`                                | Builds, then screenshots to `artifacts/shots/`. Open and look at them after visual changes              |
| `npm run bench`                                | Builds, then frame times to `artifacts/bench/latest.json`                                               |
| `npm run sim -- --strategy=balanced --runs=20` | Balance report from bot runs                                                                            |
| `npm run audit`                                | Scans shipped files for forbidden names and unrecorded assets                                           |
| `npm run format`                               | Prettier                                                                                                |

URL switches: `?test=1` (hooks on `window.__rimeward`), `?dev=1` (cheat buttons), `?bench=1&secs=20`, `?res=0.5`,
`?quality=high|low` (software rendering picks low by itself, so screenshots ask for high).

## Workflow

- One milestone at a time (`docs/BRIEF.md`, section 21). Then: checks, subagent review of the diff
  against `SPEC.md` (gaps and correctness, no style), update `PROGRESS.md`, commit, push, STOP and
  report with evidence.
- Ask first before: changing the stack, dropping a feature, adding a dependency, breaking the save
  format, redesigning a core system. Log small decisions in `PROGRESS.md`.

## Conventions

- `src/sim` and `src/data` are pure: no three, DOM, `Date`, `Math.random` or imports from outer
  layers. Lint and `tsconfig.sim.json` enforce this.
- The outside talks to the sim only through commands (`Simulation.send`) and reads state and
  events. Run state is plain data, because it is hashed, replayed and later saved.
- Randomness in the sim comes from the named streams in `src/sim/rng.ts`. Scenery and VFX use
  `VisualRandom`, never a sim stream.
- Content and tuning live in `src/data`. A new tower, enemy, item or map must not need new
  systems code. Player-facing text lives in `src/data/strings.ts`.
- Only `src/render/renderer.ts` and its low quality helpers (`backdrop.ts`, `bakedGround.ts`,
  `screenQuad.ts`) touch the WebGL renderer. New scenery that never moves goes through `markStill`. Models are merged recipes
  (`src/render/geometry/recipe.ts`), instanced per type.
- Keys map to actions in `src/data/keymap.ts`. Code asks for actions, never for keys.
- Files stay under 400 lines (lint error).

## Gotchas

- Node runs `tools/` and `src/sim` directly, without a build: relative imports need the `.ts`
  extension, and enums, parameter properties and namespaces are not allowed.
- TypeScript stays on 6.0.x until typescript-eslint supports 7. `@playwright/test` stays on
  1.63.0, which matches the Chromium preinstalled in the cloud container.
- The cloud container renders WebGL in software at a few fps. Browser tests must wait for game
  state, not for time. Real frame rates need a real GPU.
- Effect shaders convert to sRGB before multiplying by opacity (`premultiplied` in
  `src/render/fx/billboards.ts`). The other order turns faint overlays white on snow.
- `setViewOffset` centers the camera above the bottom panel. Unproject with the camera's own
  matrices and it is already accounted for.

## Assets and names

- Everything is original. No names, units, places, art or sounds from other games. The snowstorm
  event is called "Whiteout", because the usual word is also a game company's name.
- The game must be complete without any downloaded asset. CC0 only (fonts: OFL), every file
  recorded in `ASSET_LICENSES.md`. No scraping of asset sites.
- This repository is public: never commit Quaternius QAL files.
