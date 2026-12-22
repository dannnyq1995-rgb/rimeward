# Progress

## Status

| Milestone         | State                                               |
| ----------------- | --------------------------------------------------- |
| M0 Scaffold       | Done 2026-12-22, waiting for the owner's acceptance |
| M1 Vertical slice | Planned, not started                                |
| M2-M7             | Not started                                         |

## Done in M0

- Tooling: Vite, strict TypeScript, ESLint, Prettier, Vitest, Playwright, all npm scripts.
- Sim core: seeded streams, state hash, commands, events, replay from the command log.
- Frostmere Pass scenery: painted ground, cobbled road from the lane data, firs, ruins, braziers,
  rift, bastion gate, snowfall.
- Camera with all controls, fixed-step clock with speeds and pause.
- HUD frame, F9 overlay, `?test=1` hooks, `?bench=1`.

## Not real yet

- The HUD shows "–" for gold, essence, embers and lives. Command card slots are empty.
- The minimap is a still picture.
- `npm run sim` steps an empty world. There are no bots yet.
- `?bench=1` measures the static map, not the stress load of section 20.

## Next: M1 (plan approved 2026-12-21)

Build order: data with zod validation → sim (grid, damage, economy, waves, movement, targeting,
towers, projectiles, status) → bots and balance report → rendering → UI → tests → visual pass →
review. Starting values, distances in world units (2 per tile):

| Tower         | Cost | Damage / interval | Range      | Special           |
| ------------- | ---- | ----------------- | ---------- | ----------------- |
| Arbalest      | 70   | 14 Pierce / 0.8 s | 8          | single target     |
| Siege Mortar  | 120  | 40 Siege / 2.5 s  | 9, min 2.5 | 1.8 splash radius |
| Frost Obelisk | 90   | 10 Magic / 1.2 s  | 6          | 25% slow aura     |

| Enemy            | Armor            | HP  | Speed | Bounty |
| ---------------- | ---------------- | --- | ----- | ------ |
| Frostling Runner | Light 0          | 50  | 3.4   | 5      |
| Bone Shambler    | Medium 1         | 90  | 2.0   | 6      |
| Ironhide Brute   | Heavy 4          | 240 | 1.3   | 14     |
| Rimeguard Knight | Heavy 5, +3 aura | 320 | 1.5   | 18     |

Tiers use the brief's cost factors and about 1.65x DPS each. Win after wave 15. Acceptance: `SPEC.md`.
Ask the owner about the look before M2 multiplies the content.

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

## Balance notes

None yet.

## Originality audit

| Date       | Milestone | Result                                                                                                                    |
| ---------- | --------- | ------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-22 | M0        | `npm run audit` clean. All models, textures and icons are generated in code. Only third-party file: the Cinzel font (OFL) |
