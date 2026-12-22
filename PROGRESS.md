# Progress

## Status

| Milestone         | State                                               |
| ----------------- | --------------------------------------------------- |
| M0 Scaffold       | Done 2026-12-22, accepted by the owner              |
| M1 Vertical slice | Done 2026-12-22, waiting for the owner's acceptance |
| M2-M7             | Not started                                         |

## Done in M1

- Sim: three towers with three tiers, four ground enemies, 15 waves, gold, lives, build timer, early
  call, win and lose. The full damage formula is in place (`docs/combat.md`).
- Bots `balanced`, `greedy`, `aoe-heavy`, `none` with a balance report (`npm run sim`).
- Instanced units with walk cycle, health bars, projectiles, impacts, damage numbers, gold pops,
  build preview with grid and range.
- HUD: top bar, live minimap, selection panel, command card with tooltips, wave preview, notices.
  Title, menu and result screens.
- `?dev=1` cheat buttons, `?bench=1` stress scene (60 towers, 300 enemies). Content is validated
  with zod in dev builds only.

## Next: M2 (combat depth)

Write a short plan first. Scope: `SPEC.md`, milestone table and deviations (Essence and interest move
into M2). Ask the owner about the look before the content multiplies.

## Known issues

- Frame rate is unverified on real hardware. The container renders in software (about 3 fps at
  1080p), so its frame times say nothing about a GPU.

## Decisions

- 2026-12-21 Plan approval covers `typescript-eslint`, `@eslint/js` and `@types/node`.
- 2026-12-21 Plan approval covers the milestone shifts listed in `SPEC.md`.
- 2026-12-21 The snowstorm event is called "Whiteout". The brief's word is also a company name and
  would trip the name audit. Reported to the owner with M0.
- 2026-12-21 Glows partly cover the background instead of only adding light, which burned out to
  white on snow.
- 2026-12-22 Preview server is stopped with SIGTERM in browser tests. A hard kill left Vite's lock
  file behind and broke every second run.
- 2026-12-22 Edge scrolling has a switch in code (`CameraControls.edgeScroll`). Its setting comes
  with the settings screen in M6.

- 2026-12-22 Selling at a loss asks for a second press once 200 or more gold went into the tower.
- 2026-12-22 Building, upgrading and selling also work while the game is paused.
- 2026-12-22 The first wave waits for the player. The build timer starts after it.
- 2026-12-22 Essence and embers stay hidden in the top bar until they exist.

- 2026-12-22 The owner saw almost 100% CPU load. Game code needs about 2 ms per frame, the rest was
  drawing without a graphics card. Now the title screen says so when the browser renders in
  software. Low quality (half resolution, shadows only for still objects, 30 fps) starts by itself
  there and after steady slowness, and the menu can switch it. High quality draws at most about
  80 fps on fast screens. The full settings screen stays in M6.

## Balance notes

2026-12-22, `npm run sim -- --strategy=<name> --runs=20`, Frostmere, 15 waves:

| Bot       | Wins  | Lives left | Reading                                  |
| --------- | ----- | ---------- | ---------------------------------------- |
| balanced  | 20/20 | 12.3       | Damage: arbalest 39, mortar 45, frost 16 |
| aoe-heavy | 20/20 | 9.1        | Mortar plus frost is enough              |
| greedy    | 0/20  | 0          | Arbalest alone falls in wave 14-15       |
| none      | 0/20  | 0          | Lost in wave 3                           |

- Wave 14 was harder than wave 15. The groups were swapped, so the last wave is now the climax.
- The slice is on the easy side for a planning player, on purpose for the first map. Difficulty
  levels come later.
- The mortar deals 45% of the damage. The 40% cap in `SPEC.md` is a target for all nine towers;
  check it again in M2.
- A run takes about 28 minutes at 1x without early calls.

## Originality audit

| Date       | Milestone | Result                                                                                                                    |
| ---------- | --------- | ------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-22 | M0        | `npm run audit` clean. All models, textures and icons are generated in code. Only third-party file: the Cinzel font (OFL) |
| 2026-12-22 | M1        | `npm run audit` clean. New models, icons, portraits and effects are all generated in code. No new third-party files       |
