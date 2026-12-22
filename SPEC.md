# RIMEWARD: condensed specification

Source: `docs/BRIEF.md` (section numbers in brackets). Its closing
corrections override it. The shifts listed at the end of this file override both. Anywhere else,
the brief wins. Full number tables stay in the brief and move into
`src/data` as they are built. All balance numbers are starting values.

## Product [1]

Single-player fantasy tower defense in the browser. The player is a Warden-Commander defending the
bastions of Aldermoor against the Hollow Host, Ashen Brood, Thornwild and Skyborne. Chunky low-poly
look, hand-painted textures, tilted strategy camera, ornate stone, wood and gold UI. English text.
Fully original, fully playable with no downloaded assets.

## Architecture [2]

- Vite, strict TypeScript, three.js 0.187.x with WebGLRenderer, DOM/CSS HUD, zod, Vitest, Playwright.
- Layers: `sim` (pure) and `data` ← `render`, `ui`, `audio`, `meta` ← `app` (wiring).
- 30 ticks/s. Speed (0.5/1/2/3x) changes ticks per frame, never the tick length. Max 8 ticks per
  frame, the backlog beyond that is dropped. Rendering interpolates between the last two ticks.
- Commands in, events out. Seed + command log = exact replay. State is plain data.
- mulberry32, one stream each for spawns, combat, events, shop, relics.
- Enemies and projectiles: struct-of-arrays with free lists, spatial hash for targeting.
- 1 tile = 2 world units, 1 tower = 1 tile. Lanes are smoothed waypoints sampled by distance; the
  open map uses grid A* and rejects placements that block the path.
- Data is validated with zod at startup in dev builds.
- Saves (M5): versioned JSON in localStorage, migrations, backup slot, mid-run snapshot,
  export/import with checksum.
- F9 overlay. `?dev=1` cheat panel (gold, skip wave, spawn, Heat), `?test=1` hooks, `?bench=1`.

## Controls [3, corrected]

- Pitch 56°, FOV 35. Wheel zooms; arrow keys, screen edge (toggleable) and middle-drag pan;
  alt-drag rotates ±35°; Home resets.
- Left click selects, right click cancels or moves the hero, Shift keeps building.
- QWER/ASDF/ZXCV: command card only. 1-6 items, Space last alert, Tab cycle towers, U upgrade,
  Del sell (confirm if expensive), N call wave, P/Esc pause, F1/F2/F3 = 1x/2x/3x, F9 overlay.
- All keys rebindable. Clickable minimap at the bottom left.

## Content

| System              | Requirement                                                                                                                                                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Maps [4]            | Frostmere Pass, Ashen Barrows, Thornveil Woods, Sunken Harbor of Lirr, The Shattered Plain (mazing, palisades), Crown of Rime. Own mechanic, palette and music each. Unlock by clearing wave 20 of the previous map. 3 stars |
| Combat [5]          | 5 damage types + Pure, 7 armor types, multiplier table, numeric armor (also negative), fixed order of operations documented in `docs/combat.md`, 7 status effects, half CC duration on bosses                                |
| Towers [6]          | 9 towers, T1-T3, one of two T4 branches, T5 capstone once per map. Veterancy, 7 targeting modes, adjacency synergies. Sell 100% in the same build phase, else 70%                                                            |
| Enemies [7]         | 16 types with a unique silhouette, elites from wave 8 with 1-3 of 6 affixes                                                                                                                                                  |
| Waves [8]           | 40 per map, bosses at 10/20/30/40, Endless after that. HP ×1.115 per wave, then ×1.07 with a linear ramp. Build phase 20 s, early call pays 2 gold/s. Preview of the next 2 waves                                            |
| Bosses [9]          | Grimmaw, Korrgath Emberhorn, The Thornfather, Matron Vexhollow, Skyreaver Matriarch, Valcorath. Phases, telegraphed abilities, boss bar                                                                                      |
| Events [10]         | 9 seeded events, at most 1 per 3 waves, announced a wave ahead. Map mechanics use the same system                                                                                                                            |
| Economy [11]        | Gold (start 250, bounty ×1.04 per wave, clear bonus 25+5w, 2% interest with cap), Essence (run only), Embers (prestige)                                                                                                      |
| Items [12]          | 14 items, 6 slots, stock every 5 waves, paid rerolls, prices rise with waves                                                                                                                                                 |
| Hero, relics [13]   | 3 heroes, levels 1-10, 3 abilities + ultimate. About 30 relics, 1 of 3 drafts                                                                                                                                                |
| Prestige [14]       | Embers → Renown by square root, mid-run altar after bosses, Hall of Legends with about 30 nodes, damage bonus soft-capped at +150%, respec                                                                                   |
| Trials of Rime [15] | 13 Heat modifiers + endless Abyssal Depth, reward 1 + 0.10H + 0.005H², one-time Heat Seals, cosmetics                                                                                                                        |
| Extras [16]         | Daily challenge, codex, about 30 achievements, statistics and charts, accessibility, settings, tutorial                                                                                                                      |
| HUD, menus [17]     | Top bar, bottom panel (minimap, selection, 4x3 command card), wave preview, boss bar, all menu screens                                                                                                                       |
| Audio [18]          | WebAudio buses, voice limits, procedural SFX and generative music, optional CC0 files                                                                                                                                        |
| Assets [19]         | Optional manifest layer with silent procedural fallback, `docs/ASSETS.md`, `npm run assets:index`                                                                                                                            |

## Performance targets [20]

High preset, 1080p, integrated GPU: 60 fps with 300 enemies, 500 projectiles and 60 towers.
Sim tick < 4 ms, draw calls < 150, no GC pause > 5 ms, load < 3 s, JS < 1.5 MB gzipped.
Frame rate can only be confirmed on real hardware; the rest is measured in the container.

## Milestones and acceptance [21]

|     | Scope                                                                                             | Accepted when                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| M0  | Scaffold, styled blank scene, tools                                                               | Scene renders, F9 works, all scripts run, first screenshot inspected                                                                                                           |
| M1  | Frostmere, Arbalest/Mortar/Frost T1-T3, 4 ground enemies, 15 waves, build/upgrade/sell, HUD, bots | E2E survives 5 waves at 3x without console errors; same hash after 15 waves; balanced bot wins ≥70% of 20 seeds, no towers loses; screenshots look like a stylized fantasy RTS |
| M2  | Full combat, 9 towers, 16 enemies, elites, synergies, veterancy                                   | Unit tests for damage, armor, stacking; sim shows each tower best against some enemy                                                                                           |
| M3  | 6 maps, 40 waves, 6 bosses, events                                                                | Bot reaches wave 40 on every map; pathing and boss phase tests                                                                                                                 |
| M4  | Shop, items, heroes, relics                                                                       | Item tests; shop deterministic per seed; e2e buys and uses an item                                                                                                             |
| M5  | Prestige, saves, Trials of Rime, Endless                                                          | Round-trip, migration and corrupt-import tests; rewards grow slower than difficulty; a maxed profile hits a wall                                                               |
| M6  | Daily, codex, achievements, statistics, settings, accessibility, tutorial                         | Daily seed stable per date; achievements trigger in tests                                                                                                                      |
| M7  | VFX, audio, UI polish, performance, final balance                                                 | Bench targets met or gaps documented; full screenshot set; clean audit                                                                                                         |

Balance targets [22]: fresh profile, balanced bot, Frostmere wave 40: ≥70% at Heat 0, fails at
Heat 10. Mid profile clears Heat 10. Maxed profile stalls in Endless at waves 90-120 (Heat 0) and
50-60 (Heat 20). No tower above 40% of the damage.

## Deviations from the brief

Approved by the owner with the M0/M1 plan on 2026-12-21:

- Essence counter, interest and T4/T5 Essence costs: M4 → M2. The shop stays in M4.
- Void Crucible is freely available from M2 until the meta tree locks it in M5.
- M3 announces the Wandering Merchant and pays boss currencies. Shop stock and relic drafts: M4.
- Ember counter: M3. Conversion to Renown: M5.
- Frostmere's snowstorm event: M3.

Decided during M0, reported to the owner, easy to revert:

- The snowstorm event is called "Whiteout" instead of "Blizzard" (also a game company's name).
