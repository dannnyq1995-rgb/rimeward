Claude-Code-Prompt: „RIMEWARD" – ein Tower Defense im Stil der Warcraft‑III‑Custom‑Maps (three.js, Browser)
Unten steht ein fertiger englischer Prompt für Claude Code. Er beschreibt ein eigenständiges, originales Fantasy-Tower-Defense namens RIMEWARD mit drei Währungen, Prestige-Baum und einem unbegrenzt skalierenden Heat-System. Claude Code baut das Spiel in acht abgenommenen Meilensteinen und überprüft sich dabei selbst mit Tests, einer Headless-Balance-Simulation und Browser-Screenshots.
TL;DR

* Benutzung: Leeren Ordner anlegen, `git init`, Claude Code im Plan Mode starten und den Prompt einfügen. Plan absegnen, dann Meilenstein für Meilenstein weitermachen, jeweils in einer frischen Session. Den Stand trägt `PROGRESS.md`.
* Technik-Entscheidung: three.js r187 (aktuell, erschienen am 30.10.2026) mit Vite und TypeScript. Bewusst WebGLRenderer statt WebGPURenderer, weil Headless-Screenshots damit zuverlässig funktionieren und eigene Shader erlaubt sind. Die Simulation ist strikt vom Rendering getrennt und läuft mit festem Zeitschritt, damit Balance-Tests in Node laufen können.
* Warum es trotz Prestige herausfordernd bleibt: Gegner-HP wachsen exponentiell, permanente Boni haben abnehmenden Grenznutzen und ein Gesamt-Cap. Freiwillige Heat-Modifikatoren erhöhen die Belohnungen nur polynomiell. Diablo III nutzt dieses Prinzip mit Torment-Stufen, bei denen die Monster-HP viel schneller steigen als Gold und XP. Alle Zahlen im Prompt sind Startwerte zum Tunen.

Kurz: So benutzt du den Prompt

1. Leeren Ordner anlegen, `git init`, dann `claude --permission-mode plan` starten (oder in der Session mit Shift+Tab in den Plan Mode wechseln).[1] Prompt komplett einfügen.
2. Claude erstellt zuerst `SPEC.md`, `CLAUDE.md` und `PROGRESS.md` sowie einen Plan. Prüfe den Plan (Ctrl+G öffnet ihn zum Bearbeiten) und gib ihn frei.[2]
3. Nach jedem Meilenstein stoppt Claude und liefert Belege: Testausgaben und Screenshot-Pfade. Spiel kurz mit `npm run dev` an. Dann `/clear` und z. B. „Continue with Milestone 3 per PROGRESS.md" schreiben.
4. Optional: `/verify` nach einem Meilenstein, `/code-review` für ein unabhängiges Review und ein Stop-Hook, der `npm run typecheck` erzwingt.[3]
5. Assets: Das Spiel läuft ohne Downloads komplett mit prozeduraler Grafik. Kenney- oder KayKit-Packs lädst du später selbst herunter und legst sie in `public/assets/third_party/` ab. Itch.io- und Kenney-Downloads laufen über Webseiten, Claude sollte sie nicht selbst scrapen.

Key Findings (was die Recherche für den Prompt bedeutet)

* Claude Code (offizielle Docs, Stand Dezember 2026): Den größten Hebel hat ein Pass/Fail-Check, den Claude selbst ausführen kann: Tests, Build-Exitcode oder ein Browser-Screenshot. Dazu sollte man Belege statt „alles grün" verlangen. `CLAUDE.md` soll kurz bleiben: Die Claude-Code-Doku „How Claude remembers your project" empfiehlt unter 200 Zeilen pro Datei, weil längere Dateien mehr Kontext verbrauchen und schlechter befolgt werden. Hinein gehört nur, was Claude nicht aus dem Repo lesen kann. Bei großen Vorhaben empfehlen die Docs, erst eine Spec schreiben zu lassen und dann in frischer Session zu bauen. Der Zusatz „be ambitious" hilft ausdrücklich gegen zu konservative Minimal-Umsetzungen. Ein Review per Subagent gegen die Spec sollte mit „skip style" begrenzt werden, sonst entstehen Über-Abstraktionen.[3]
* three.js: r187 ist das aktuelle Release (30.10.2026).[4] WebGPURenderer fällt automatisch auf WebGL 2 zurück, unterstützt aber laut offiziellem Manual weder `ShaderMaterial` noch `onBeforeCompile`, dafür braucht man das Node-/TSL-System.[5][6] Headless-Screenshots von WebGPU-Canvases sind laut Tool-Doku plattformabhängig unzuverlässig, oft bleibt das Bild schwarz.[7] WebGL in Headless-Chromium funktioniert dagegen mit SwiftShader-Flags (`--use-angle=swiftshader --enable-unsafe-swiftshader`).[8][9] Für diesen Agent-Workflow ist WebGLRenderer daher die robustere Wahl.
* Performance: `InstancedMesh` ist für viele Kopien einer Geometrie gedacht.[10] `BatchedMesh` ist laut offiziellen Docs für viele Objekte mit gleichem Material, aber unterschiedlichen Geometrien und reduziert Draw Calls per Multi-Draw.[11][12] Für animierte Massen gilt: SkinnedMesh lässt sich nicht nativ instanzieren. Üblich sind Vertex-Animation-Textures oder gebackene Bone-Texturen, im Prompt als einfache prozedurale Vertex-Animation umgesetzt.[13][14][15]
* Assets: Laut kenney.nl/support stehen alle Assets auf den Asset-Seiten unter CC0, auch Audio und UI. Sie sind kommerziell nutzbar, Attribution ist nicht nötig, und nur das Kenney-Logo ist offiziellen Projekten vorbehalten. KayKit-Free-Packs sind laut itch.io-Seiten CC0; Kay bittet nur, unveränderte Kopien nicht weiterzuverkaufen.[16] Achtung bei Quaternius: Die Website nennt seit dem 28.08.2026 eine eigene Lizenz, QAL v1.0.[17][18] Sie erlaubt kommerzielle Nutzung ohne Attribution, verbietet aber die Weiterverbreitung als Asset.[19] Ältere Pack-Seiten nennen weiterhin CC0.[20][21] Deshalb muss die Lizenz pro Pack geprüft werden, und QAL-Dateien gehören nicht in ein öffentliches Repo.[17][22]
* Genre-DNA: Warcraft-III-TDs lebten von Mazing (Wintermaul: Gegner auf langen Wegen durch die Killzone führen), Element-Kombinationen (Element TD), Sends und Einkommen (Legion TD)[23][24][25] und vom Attack-/Armor-Typ-System. In The Frozen Throne verursachte z. B. Pierce 200 % gegen Light und Magic 200 % gegen Heavy.[26] Aus Bloons TD 6 stammt die Idee begrenzter Upgrade-Pfade: drei Pfade, nur einer bis Tier 5, und pro Tier‑5‑Upgrade nur eines auf dem Feld.[27]
* Meta-Progression: Prestige-Währung skaliert typischerweise mit Wurzel oder Log der Lebensleistung. Laut offiziellem AdVenture-Capitalist-Hilfecenter (Hutch, „How do I get Angels?") ergeben sich die Angels aus 150 × Quadratwurzel der Lifetime-Earnings in Quadrillionen, abzüglich bereits ausgegebener Angels. Laut Anthony Pecorellas Vortrag „Quest for Progress: The Math and Design of Idle Games" (GDC Europe 2016) prestigen Spieler meist, wenn sie +50 % bis +200 % Prestige-Währung bekommen würden. Für die Formel empfiehlt er Log oder einen gebrochenen Exponenten wie die Wurzel. Bei Hades gibt laut Hades-Wiki jede neue Heat-Stufe einmalige Bounties, getrennt pro Waffe gezählt. Dazu kommen kosmetische Statuen für Siege bei Heat 8, 16 und 32, und der volle Pakt umfasst 63 Heat (64 im Hell Mode). Slay the Spire stapelt 20 kumulative Ascension-Modifikatoren.[28] Diablo III skaliert die Monster-HP drastisch schneller als die Belohnungen: Laut Diablo-Wiki (Fandom) hat Torment X 200.082 % Monster-HP und 10.194 % Schaden, aber nur +2.900 % Gold und +4.000 % XP. d3guides.de bestätigt die Werte anhand der Spieldateien von Patch 2.8.0.

Der Prompt (Englisch, copy-paste-fertig)

```text
You are building a complete, original browser tower defense game from scratch in this empty folder. Read this whole brief first. Start in plan mode: write SPEC.md (a condensed, structured version of this brief plus your technical decisions), a short CLAUDE.md, and PROGRESS.md, then present a milestone plan for my approval before writing game code. Be ambitious: I want the full game described here, built in solid increments, not a minimal demo. But keep every milestone shippable and playable.

=====================================================================
0. WORKING RULES FOR YOU (CLAUDE CODE)
=====================================================================
- Work milestone by milestone (section 17). After each milestone: run all checks, update PROGRESS.md (done / in progress / known issues / next steps / balance notes), commit with a clear message, then STOP and report with evidence: the exact commands you ran, their output summary, and the screenshot file paths you inspected.
- Ask me BEFORE any major deviation: changing the stack or renderer, dropping or merging a listed feature, adding a dependency beyond those listed, changing the save format in a breaking way, or redesigning a core system. Small, reversible decisions: decide yourself and log them in PROGRESS.md under "Decisions".
- CLAUDE.md must stay under ~150 lines. It holds only what you cannot infer from the code: commands (dev, build, test, typecheck, lint, sim, e2e, screenshots), conventions, gotchas, and the asset/IP rules. Put details in docs/ and reference them.
- Use subagents for independent work such as research, review, or writing the balance-sim report. After each milestone, use a subagent to review the diff against SPEC.md, report missing requirements and correctness gaps, and skip style.
- Never mark something done without running its check. If a check cannot run in this environment, say so explicitly.
- Keep the code modular, typed, and data-driven. No god files: if a file grows past ~400 lines, split it.

=====================================================================
1. VISION, ORIGINALITY & ART DIRECTION
=====================================================================
Working title: RIMEWARD: Bastion of the Shattered Crown. All in-game text is in English.

Fantasy: The frozen north has cracked open. The Hollow Host (frost-bound dead), the Ashen Brood (fire beasts from volcanic rifts), the Thornwild (corrupted forest) and the Skyborne (winged horrors) march on the last bastions of the Wardens of Aldermoor. The player is a Warden-Commander who builds towers, wields relics and items, and grows stronger across runs.

Reference feel: Warcraft III-era custom-map tower defense (early-2000s 3D RTS). It is a reference ONLY for genre, camera, gameplay feel and general art direction. HARD RULES:
- This is an original work. Use no Blizzard or Warcraft names, races, units, heroes, characters, places, lore, logos, icons, models, textures, sounds, music or UI art, and no lookalike recreations of specific assets. Every name in this game is original (use the ones in this brief or invent new ones). Before each milestone report, run a name/asset audit and confirm it in PROGRESS.md.
- Generic genre conventions are fine: tilted RTS camera, bottom HUD panel with minimap, portrait/info area and a grid command card, gold-and-stone fantasy frames.

Art direction: chunky, stylized low-poly fantasy. Exaggerated proportions, big readable silhouettes (towers are tall and iconic, enemies have clear shapes per type), saturated but harmonious palettes per map, and a hand-painted look achieved with vertex colors, procedural canvas-generated textures (noise, brush-stroke gradients, painted rock and snow, cobblestone) and soft gradient lighting. Use toon or Lambert-style shading with a 3-4 step gradient map, one warm key light plus a cool hemisphere fill, light fog, and subtle rim highlights on enemies. Effects should be bright and chunky: glowing projectiles, ring shockwaves, floating damage numbers (toggleable), gold coin pops. The UI is ornate: carved stone and dark wood panels with gold trim, built procedurally with CSS gradients, borders and inline SVG. Use a self-hosted open-license (OFL) serif display font for headings.

=====================================================================
2. TECH STACK & ARCHITECTURE
=====================================================================
- Vite + TypeScript (strict). three.js pinned to the current release (three@^0.187.0) + @types/three. Use WebGLRenderer, not WebGPURenderer. Reasons: reliable headless screenshots with software WebGL in CI, ShaderMaterial and onBeforeCompile support, mature tooling. Keep renderer access behind one module so a later switch stays possible.
- Testing: Vitest (unit, sim), Playwright (e2e and screenshots). Linting: ESLint + Prettier. No game engine or UI framework: the HUD is plain DOM/CSS over the canvas, managed by a small typed UI layer. Allowed small deps: zod (data and save validation). Ask before adding others.
- Folder layout (adjust if justified):
  src/sim/      pure TypeScript game simulation. MUST NOT import three or touch the DOM. Deterministic.
  src/render/   three.js scene, instancing, VFX, camera; reads sim state and interpolates.
  src/ui/       HUD, menus, tooltips, shop, meta screens.
  src/data/     ALL content and tuning as typed data: towers, enemies, armor table, waves, maps, bosses, events, items, relics, meta tree, heat modifiers, achievements, balance constants.
  src/meta/     profile, prestige, ascension, save/load, migrations.
  src/audio/    WebAudio manager, procedural SFX, music layers.
  tools/sim/    headless balance simulator CLI (runs src/sim in Node).
  tests/, e2e/, docs/, artifacts/ (gitignored screenshots and sim reports).
- Simulation: fixed timestep at 30 ticks/s with an accumulator loop. Rendering runs at display rate and interpolates positions between the last two sim states. Game speed (0.5x/1x/2x/3x, plus pause) changes ticks per frame, never dt. Cap at 8 sim steps per frame to avoid a spiral of death.
- Determinism: a seeded PRNG (e.g. mulberry32) for everything random (spawns, crits, events, shop rolls, relic drafts), with separate RNG streams per system. The same seed + same inputs must give the same result: write a test that hashes the final state.
- Entities: a lightweight ECS or struct-of-arrays for enemies and projectiles, with pooled objects and no per-frame allocations in hot loops. Spatial hash grid for targeting and AoE queries.
- Pathing: lane maps use precomputed waypoint splines. The open-field mazing map uses grid A* (or a flow field) that is recomputed when towers are placed. Placement that fully blocks the path is rejected with a red preview and a message.
- Content is data-driven. Adding a tower, enemy, item or map must not require touching systems code. Validate all data with zod at startup in dev builds.
- Save system: versioned JSON (saveVersion integer) in localStorage, with migrations in src/meta/migrations.ts (tested). Autosave the profile after each run and at each wave end, with a mid-run snapshot so a closed tab can resume. Export/Import: a base64 string with a checksum, plus a downloadable .json file. Show a clear error on corrupt imports. Never lose the profile on a failed load: keep a backup slot.
- Debug: F3 overlay showing fps, frame ms, sim ms, draw calls and triangles (renderer.info), entity counts and heap if available. A dev cheat panel behind ?dev=1 (gold, skip wave, spawn enemy, set heat).
- Test hooks: in ?test=1 mode, expose window.__rimeward with read-only state and a few commands (startRun(mapId, seed), placeTower(id, x, z), setSpeed, skipToWave). Set preserveDrawingBuffer true only in test mode.

=====================================================================
3. CAMERA & CONTROLS
=====================================================================
- Perspective camera, RTS-style: pitch ~56 degrees, FOV ~35. Zoom with the mouse wheel within limits. Pan with edge-scroll (toggleable), WASD/arrow keys and middle-mouse drag. Q/E or alt-drag rotates within ±35 degrees and snaps back on Home. Smooth damping everywhere.
- Left click: select tower, enemy or hero. Right click: cancel build or move the hero. Build mode shows a ghost tower with range ring, valid/invalid tint and the path preview on the mazing map. Shift keeps build mode active for multiple placements.
- Hotkeys: command card grid keys (Q W E R / A S D F / Z X C V), 1-6 for item slots, Space to jump to the latest alert, Tab to cycle towers, U to upgrade, Del/S-hold to sell (with confirm for expensive towers), N to call the next wave early, P/Esc for pause and menu, F1-F3 for speed presets. All keys are rebindable in settings.
- Minimap (bottom-left): terrain, path, towers, enemy dots, boss icon, camera frustum. Click or drag on it to move the camera.

=====================================================================
4. MAPS (6) – each with a distinct theme and mechanic
=====================================================================
Each map lives in a data file: grid size, height map/props (procedural), spawn points, exits, waypoints or build zones, palette, music layer, ambient VFX, unique mechanic, wave list overrides and boss assignments. Campaign length: 40 waves per map, then optional Endless.
1. Frostmere Pass (tutorial; snowy mountain road, one lane). Mechanic: Blizzard events reduce tower range by 20% for 15 s, while frost towers gain +20% slow.
2. Ashen Barrows (volcanic; two lanes merging). Mechanic: lava vents erupt every few waves. Fire towers on vent-adjacent tiles get +25% damage. Eruptions damage ground enemies but also scorch adjacent towers (-10% attack speed for 20 s).
3. Thornveil Woods (night forest; winding lane). Mechanic: darkness. Enemies are only targetable inside light radius. Towers emit a small light, and buildable Lantern posts (cheap) extend vision. Some enemies extinguish lanterns.
4. Sunken Harbor of Lirr (coastal ruins). Mechanic: tides alternate two paths every 5 waves (one is flooded). Heavy air presence. Docks allow cheap "pier" build tiles that flood at high tide (towers disabled while flooded).
5. The Shattered Plain (open field, mazing). Mechanic: free placement on a grid plus cheap Palisade walls (5 gold, no attack). The player builds the maze. Air units ignore the maze, and "Siege Ram" enemies smash a wall if their path is longer than 3x the shortest possible.
6. Crown of Rime (final citadel; three spawn gates, short lanes, high ground). Mechanic: Rime Pylons on the map can be captured by clearing nearby elites and grant global buffs. The final campaign boss lives here.
Unlock order: linear unlocks after clearing wave 20 of the previous map. Each map has 3 stars (clear, clear with ≥15 lives, clear at Heat ≥5).

=====================================================================
5. DAMAGE TYPES, ARMOR & COMBAT MATH
=====================================================================
Damage types: Pierce, Siege, Magic, Elemental, Chaos (Chaos is rare and late). Items can deal Pure damage (ignores everything).
Armor types: Unarmored, Light, Medium, Heavy, Fortified, Spectral, Boss.
Type multiplier table (starting values, tune in data):
              Unarm  Light  Medium Heavy  Fort  Spectral Boss
  Pierce      1.50   1.75   1.00   0.70   0.40  0.50     0.80
  Siege       1.25   0.80   1.00   1.25   1.75  0.50     0.90
  Magic       1.00   1.10   0.80   1.75   0.50  1.50     0.85
  Elemental   1.10   1.00   1.25   0.90   0.80  1.00     0.90
  Chaos       1.00   1.00   1.00   1.00   1.00  1.00     1.00
Armor value A (numeric, separate from type): reduction = 0.05*A / (1 + 0.05*A) for A ≥ 0. For negative armor, damage multiplier = 2 - 0.95^(-A). Armor shred effects lower A.
Final damage = base * typeMult * armorMult * (1 + sum of additive bonuses) * product(multiplicative bonuses) * critMult. Document the order of operations in docs/combat.md and unit-test it.
Status effects (stack rules in data): Slow (strongest applies, max 70%), Freeze (stun, diminishing returns on bosses), Burn (DoT, stacks up to 5), Shock (next hit +X%), Armor Shred, Mark (+% damage taken), Stun. Bosses get 50% duration on CC.
Tower UI shows effective DPS against the selected enemy, or against the next wave's dominant armor.

=====================================================================
6. TOWERS (9 + walls) – tiers and branches
=====================================================================
Upgrade structure: Tier 1 -> 2 -> 3 linear. At Tier 4 the player picks ONE of two branches (the other locks). Each branch has a Tier 5 capstone, and only ONE capstone of each kind may exist per map (shown in UI). Each tier visibly changes the model (taller, more ornaments, glowing runes).
Costs (starting values): T2 = 0.8x base, T3 = 1.4x base, T4 = 2.5x base + 1 Essence, T5 = 5x base + 4 Essence. Sell refund: 100% within the same build phase if no wave ran, else 70%. Per-tier power growth target: ~1.65x DPS.
Veterancy: towers gain XP from damage dealt. Ranks I-III give +5%/+10%/+15% damage and a star icon.
1. Arbalest Tower (Pierce, single target, hits air; base 70g). T4a Ballista Keep: long range, armor shred per hit -> T5 Stormpiercer: bolts pierce through the line. T4b Volley Turret: 3 targets, +50% vs air -> T5 Thousand Bolts: periodic arrow storm.
2. Siege Mortar (Siege, AoE, ground only; 120g). T4a Firebomb Battery: burning ground -> T5 Cinderfall. T4b Earthshaker: stun on impact -> T5 Worldbreaker: shockwave rings.
3. Arcane Spire (Magic, hits air; 100g). T4a Prism Lance: beam that ramps damage on the same target -> T5 Sunlance. T4b Rune Obelisk: strips shields, marks targets (+15% damage taken) -> T5 Sigil of Unmaking.
4. Frost Obelisk (Magic, slow aura + bolt; 90g). T4a Glacial Heart: every 5th hit freezes -> T5 Eternal Winter: periodic map-wide 1 s freeze. T4b Shatter Totem: slowed enemies take +20% damage -> T5 Shardstorm.
5. Flame Brazier (Elemental, cone DoT, ground only; 110g). T4a Inferno Pyre: bigger cone, burn stacks -> T5 Heart of the Rift. T4b Ashen Censer: burn spreads on death -> T5 Plaguefire.
6. Storm Totem (Elemental, chain lightning, hits air; 140g). T4a Tempest Rod: +4 chains -> T5 Skyfracture. T4b Thunderhead: periodic stun strike -> T5 Eye of the Storm.
7. Warden Barracks (Pierce, spawns 3 soldiers that block ground enemies; 130g). T4a Shieldwall Hall: tanky knights, taunt -> T5 Bastion Guard. T4b Ranger Lodge: soldiers shoot, hit air -> T5 Wildwood Wardens.
8. Shrine of Embers (support, no attack; 150g): aura +10% damage/+5% range. T4a Warshrine: +attack speed aura -> T5 Banner of Dawn. T4b Coin Shrine: +25% bounty from kills in range, +1% interest -> T5 Gilded Reliquary.
9. Void Crucible (Chaos; unlocked in the meta tree; 250g). T4a Oblivion Engine: % max HP damage, capped vs bosses -> T5 Event Horizon. T4b Rift Lens: periodically pulls enemies back along the path -> T5 Unravelling.
Palisade wall (Shattered Plain only, 5g, no attack, can be upgraded into any tower by paying the difference).
Targeting modes per tower: First, Last, Strongest, Weakest, Closest, Flying-first, Boss-first.
Synergies (data-driven, shown as glowing links when towers are adjacent within 2 tiles): Frost + Storm = "Shatter Shock" (+25% chain damage on slowed). Flame + Siege = "Firestorm" (mortar impacts ignite). Arcane + Shrine = "Focused Ley" (+10% range). Barracks + Frost = "Hold the Line" (blocked enemies are slowed). Add more if fun.

=====================================================================
7. ENEMIES (16 regular) – armor types and abilities
=====================================================================
Fields per enemy in data: id, name, faction, armorType, armor, baseHP, speed, bounty, livesCost, flying, abilities[], model recipe, size, color palette.
- Frostling Runner (Light; fast, low HP). Bone Shambler (Medium; baseline). Ironhide Brute (Heavy; slow, high HP). Rimeguard Knight (Heavy; aura +3 armor to nearby allies).
- Wailing Shade (Spectral; phases for 1 s every 6 s, untargetable). Hexcaller (Unarmored; heals nearby allies 3% max HP/s). Broodmother (Medium; spawns 4 Skitterlings on death). Shadow Stalker (Light; stealth, needs detection from Arcane T3+, Lantern or an item).
- Plague Bloater (Medium; death burst slows towers' attack speed 30% for 4 s). Runebreaker (Medium; first hit taken disables the attacking tower for 2 s, 8 s cooldown). Thorn Treant (Heavy; regenerates, splits into 2 saplings). Glacier Ram (Fortified; very slow, costs 3 lives, smashes Palisades).
- Air: Ember Imp swarm (Light, flying), Stonewing (Fortified, flying; turns to stone for 2 s at 50% HP = immune), Rift Wyrmling (Medium, flying).
- Event-only: Gilded Thief (Unarmored, very fast; steals 5% of banked gold if it escapes, drops 3 Essence on kill).
Elite affixes from wave 8 (random from data, 1-3 per elite): Shielded, Hasted, Vampiric, Frenzied (speed up at low HP), Splitting, Warded (immune to one damage type, shown with an icon). Elites have 3x HP and drop Embers.
Models: procedural low-poly recipes (capsules, cones, boxes, lathe shapes merged per type) with vertex colors. Give each type a unique silhouette at gameplay zoom.

=====================================================================
8. WAVES, ENDLESS MODE & SCALING FORMULAS (all starting values, tune via sim)
=====================================================================
- 40 authored campaign waves per map, generated from data templates: a composition list per wave, every 5th wave mostly air or mixed, boss waves at 10/20/30/40 (map-specific), elites from wave 8.
- HP scaling: hpMult(w) = 1.115^(w-1) for w ≤ 40 (≈70x at wave 40).
- Endless (w > 40): hpMult(w) = hpMult(40) * 1.07^(w-40) * (1 + 0.01*(w-40)). Every 10 endless waves add +2 armor and +4% speed to all enemies, plus a rotating "Mutation" (e.g. all enemies regenerate, or fliers double). An endless boss comes every 10 waves with scaled HP and one extra ability per 20 waves.
- Wave size: count(w) = 8 + floor(0.6*w), capped at 60 per spawn gate (excess becomes HP via a "champion" merge).
- Build phase: 20 s countdown (first wave: free time). Calling early grants 2 gold per remaining second.
- Lives: start 20. Leaks cost livesCost (bosses: 5-10).
- Wave preview panel: shows the next 2 waves' composition, armor types, flying/stealth/boss icons.

=====================================================================
9. BOSSES (6 campaign + endless variants) – with phases
=====================================================================
Each boss has an intro banner, a unique health bar at the top with phase markers, a telegraphed ability every 6-10 s, and phase transitions at HP thresholds.
1. Grimmaw, the Glacier Wyrm (Frostmere Pass): P1 walks the path breathing frost that slows towers. At 50% it takes flight (air!) and drops ice shards that spawn Frostlings.
2. Korrgath Emberhorn (Ashen Barrows): P1 armored (Fortified). At 60% it sheds its armor (becomes Heavy, +40% speed) and triggers vent eruptions. At 25% it enrages.
3. The Thornfather (Thornveil Woods): roots towers in range (disabled 3 s, telegraphed). Spawns Treants. Must be brought into light to be damaged.
4. Matron Vexhollow, the Bone Weaver (Sunken Harbor): summons Shambler waves and shields itself while summons live (kill the adds to drop the shield). P2 swaps the tide.
5. Skyreaver Matriarch (Shattered Plain): flying boss that ignores the maze. Spawns Stonewings, and at 30% dives and becomes ground for 8 s (punish window).
6. Valcorath, the Hollow Crown (Crown of Rime; 3 phases): P1 alternates spawn gates and silences the nearest 2 towers. P2 summons the previous three bosses' "echoes" at 30% power. P3 cracks the map: one lane collapses and the remaining lanes speed up. Defeat = campaign victory screen + Endless unlocked.
Boss rewards: Essence, Embers, and a relic draft (section 13).

=====================================================================
10. SPECIAL EVENTS (seeded, at most 1 per 3 waves, announced 1 wave ahead)
=====================================================================
Blood Moon (enemies +30% HP, double Essence and Embers this wave), Wandering Merchant (a rare-item shop appears for 2 waves), Gilded Thief Raid, Meteor Shower (click falling meteors to redirect them onto enemies, a mini skill-check), Eclipse (Magic +50%, Pierce -25%), Aurora (frost effects doubled), Champion Raid (an elite pack with 3 affixes and big rewards), Mercenary Contract (pick 1 of 3 risk/reward deals, e.g. "+25% enemy speed for 3 waves -> 15 Essence"), Rift Surge (a random portal spawns an off-path mini-wave). Map mechanics (Blizzard, Eruption, Tide) also use the event system.

=====================================================================
11. IN-RUN CURRENCIES & ECONOMY (starting values)
=====================================================================
- Gold: build and upgrade. Start 250. Kill bounty = enemy.bounty * 1.04^(w-1). Wave clear bonus = 25 + 5*w. Interest at wave end = 2% of banked gold, capped at 10 + 4*w (the Coin Shrine raises the rate).
- Essence (rare, second resource): from elites (1), bosses (10), events and Gilded Thieves. Spent in the item shop and on Tier 4/5 upgrades. It does not carry over between runs.
- Embers (prestige fuel): earned DURING the run, and shown with a pulsing counter. Sources: 0.25 per wave cleared * wave index^0.5, elites 1, bosses 15, events 2-10, Heat bonus multiplier. They become Renown when the run ends or when the player prestiges (section 14).

=====================================================================
12. ITEM SHOP & USABLE ITEMS
=====================================================================
- The shop opens during build phases (and mid-wave at +25% price) from a merchant tent button on the HUD. 6 inventory slots (2 locked initially, unlocked in the meta tree), hotkeys 1-6, charges and cooldowns shown on the slots. Stock rerolls every 5 waves (seeded). A paid reroll costs 2 Essence.
- Pricing: priceGold(w) = basePrice * (1 + 0.06*w). Essence items have flat prices.
- Items (data-driven, ~14): Meteor Scroll (targeted AoE Pure damage), Frost Nova Rune (freeze all in radius for 2 s), Hourglass of Stillness (all enemies -40% speed for 6 s), Mend the Gate (+3 lives, max 2 per run), Gold Rush Draught (+50% bounty this wave), Tower Elixir (target tower +40% attack speed for 20 s), Sentry Ward (reveal stealth in an area for 60 s), Rally Banner (barracks spawn 2 extra soldiers), Siege Charge (placeable trap), Ember Lantern (+50% Embers this wave), Chaos Shard (one tower deals Chaos damage for 30 s), Scroll of Rebuild (move a tower for free), Lucky Coin (next shop reroll free + 10% discount), Phoenix Feather (when lives would hit 0, survive with 5; rare, 1 per run).

=====================================================================
13. HERO, RELICS & RUN VARIETY
=====================================================================
- Warden Hero (one per run, chosen before the run; 3 heroes, 2 unlocked via the meta tree): moves on right click, auto-attacks, gains levels 1-10 in-run from nearby kills, has 3 abilities + 1 ultimate (level 6), and respawns after 15 s. Heroes: Sylra Frostbow (ranger, Pierce, multishot / slow trap / ultimate "Winter's Volley"), Brannoc Runehammer (runesmith, buffs towers, ultimate "Forge Surge"), Ilsa Cinderveil (pyromancer, Elemental AoE, ultimate "Rain of Embers").
- Relic drafts: after each boss and on certain events, choose 1 of 3 relics (common/rare/legendary weights by Heat). Relics are run-only passives, e.g. "Frostbitten Steel: slowed enemies take +12% Pierce", "Miser's Ledger: interest cap +50%", "Second Dawn: first leak each wave is ignored". ~30 relics in data.

=====================================================================
14. PRESTIGE & PERMANENT PROGRESSION (Renown, the Hall of Legends)
=====================================================================
- At run end (win or loss), Embers convert: renownGained = floor(4 * sqrt(embersBanked) * rewardMult(Heat) * mapMult), with mapMult from 1.0 (map 1) to 1.5 (map 6). Show a breakdown screen.
- Voluntary prestige mid-run: after any boss wave, an Ember Altar lets the player end the run immediately and bank (good when the run is about to collapse). The UI shows "Prestige now: +X Renown (+Y% of your total)". Guidance shown to the player: prestiging is usually worth it at +50% or more of the current total.
- Hall of Legends: a permanent upgrade tree with ~30 nodes in 4 branches (Arsenal, Economy, Fortification, Arcana) plus unlock nodes. Node cost = baseCost * 1.35^rank. Examples: Sharpened Arsenal (+4% tower damage/rank, max 20), Deep Coffers (+15 starting gold/rank, max 10), Fortified Gate (+1 life/rank, max 10), Quartermaster (-2% shop prices/rank, max 10), Ember Affinity (+5% Embers/rank, max 20), Veteran Crews (towers start at veterancy I), unlocks for the Void Crucible, heroes 2 and 3, item slots 5-6, starting relic choice, and auto-cast toggles for items.
- Anti-runaway rule: the sum of all permanent damage multipliers is soft-capped. effectiveBonus = cap * (1 - exp(-rawBonus / cap)) with cap = +150%. Endless HP scaling is exponential, so permanent power always pushes the wall further out but never removes it. Write a unit test that proves a maxed profile still fails Endless on Heat 0 before wave ~120 in the sim (target value, tune).
- Respec: free once, then costs 10% of the Renown spent.

=====================================================================
15. ASCENSION: "TRIALS OF RIME" (voluntary, stacking difficulty for better rewards)
=====================================================================
- Unlocked after first clearing any map's wave 40. Before a run, the player toggles modifiers. Each rank adds Heat. Show total Heat, the reward multiplier and a preview of enemy HP/speed multipliers.
- Modifiers (rank: heat): Hardened Hides (+25% enemy HP per rank, 4 ranks, 1 heat each), Swift Host (+8% speed, 3 ranks, 1 each), Thick Plating (+2 armor, 3 ranks, 1 each), Lean Coffers (-15% gold, 2 ranks, 2 each), Crumbling Gate (-5 lives, 2 ranks, 1 each), Elite Tide (elites from wave 3, +50% elite chance, 2 ranks, 2 each), Warded Champions (+1 elite affix, 2 ranks, 2 each), Boss Fury (bosses gain an extra phase/ability, 1 rank, 3), Shrouded March (20% of enemies stealthed, 1 rank, 2), Merchant's Tax (+30% shop prices, 2 ranks, 1 each), Short Fuse (build phase 10 s, 1 rank, 2), Relic Drought (relic drafts offer 2 instead of 3, 1 rank, 2), Mutator Storm (one random endless mutation from wave 1, 1 rank, 3).
- Beyond the list, the infinite "Abyssal Depth" (unlocked at Heat 20): each depth = +1 Heat, +8% enemy HP, +2% speed, no cap.
- Rewards: rewardMult(Heat) = 1 + 0.10*Heat + 0.005*Heat^2. It applies to Embers/Renown and Essence. Difficulty multiplies (e.g. HP mods compound), so rewards grow slower than difficulty. That is the intended "always a challenge" curve.
- Heat Seals: the first clear of each map at each new Heat level (up to 30) grants a one-time bonus of 20 + 5*Heat Renown, so players climb instead of farming. Cosmetic unlocks (tower skins, banner colors, title) at Heat 10/20/30/50.
- Per-map best Heat and best endless wave are shown on the map select screen and in statistics.

=====================================================================
16. EXTRA FEATURES
=====================================================================
- Daily Challenge: a date-based seed (UTC date -> seed) with a fixed map, Heat set and hero. One scored attempt per day, local best list, shareable result string.
- Codex/Bestiary: entries unlock on first encounter (enemy lore blurb, armor, abilities, counters) and for towers, items, relics and bosses (kills count).
- Achievements (~30): e.g. "No Leaks: clear 40 waves without losing a life", "Miser: bank 2,000 gold", "Maze Architect: make the path 4x longer than the shortest route". Small Renown rewards.
- Statistics: per run and lifetime (damage by tower type, gold earned/spent, leaks, items used, best wave, fastest boss kill). The run summary shows a damage graph per wave (simple canvas chart).
- Quality of life: wave preview, early-call bonus, ghost range rings, effective-DPS tooltips, undo the last placement in the build phase, auto-pause on tab blur, speed 0.5x-3x, confirmation for expensive sells.
- Accessibility: colorblind-safe palette for status icons, screen shake and flash toggles, UI scale 80-130%, damage numbers toggle, full keyboard play.
- Settings: graphics quality (shadows on/off, particle density, resolution scale), audio volumes (master/music/SFX/UI), keybinds, language placeholder (English only, but strings live in one strings.ts).
- Tutorial: contextual tips on Frostmere Pass for the first 5 waves, skippable.

=====================================================================
17. UI / HUD LAYOUT
=====================================================================
- Top bar: Gold, Essence, Embers (pulsing on gain), Lives, Wave X/40 (or endless counter), next-wave timer + "Call Wave (N)" button, speed buttons, pause/menu.
- Bottom panel (ornate stone/wood/gold frame, ~22% of screen height): LEFT the minimap; CENTER the selected entity portrait (a live 3D render-to-texture or a stylized icon), name, stats, veterancy stars, targeting mode dropdown, and upgrade/branch cards with costs and DPS deltas; RIGHT a 4x3 command card grid with icon buttons and hotkey letters (build menu, upgrades, sell, abilities, items).
- Right side: a collapsible wave preview and event banner. Boss health bar at the top center during boss waves.
- Menus: main menu (Continue, New Run, Daily Challenge, Hall of Legends, Trials of Rime, Codex, Statistics, Achievements, Settings, Credits), map select with stars and best Heat, pre-run loadout (hero, Heat, starting relic if unlocked), run summary, prestige breakdown.
- Icons: procedurally drawn SVG/canvas icons (simple heraldic shapes and glyphs) unless CC0 icon assets are present.

=====================================================================
18. AUDIO
=====================================================================
- WebAudio manager with buses (music, SFX, UI), a voice limit per sound type (e.g. max 6 concurrent arrow hits) and pitch randomization.
- Without external files, everything is procedural: synthesized SFX (plucks, thumps, noise bursts, chimes) and a simple generative ambient music layer per map (drones + pentatonic motifs). It intensifies on boss waves.
- If CC0 audio files exist under public/assets/third_party/ (e.g. Kenney audio packs), map them via an audio manifest. Never block on missing files.

=====================================================================
19. ASSETS & LICENSING
=====================================================================
- The game MUST be fully playable and good-looking with ZERO downloaded assets (procedural geometry, textures, icons, audio). Build this first.
- Optional asset layer: an assets manifest (public/assets/manifest.json) that maps logical ids (e.g. enemy.bone_shambler.model) to files. If a file is missing, the procedural version is used silently.
- Allowed sources: CC0 only by default (Kenney; KayKit free packs; Quaternius packs whose own page says CC0). Quaternius packs under its QAL license allow use in a game but forbid redistributing the files as assets: if this repo is public, do not commit QAL files (gitignore them). Do not use Sketchfab or other mixed-license sources without asking me.
- Do NOT try to scrape or automate downloads from itch.io or kenney.nl. Instead, write docs/ASSETS.md listing recommended packs, where to unzip them, and how to run "npm run assets:index" (a script you write that scans public/assets/third_party/ and updates the manifest). Record every used third-party file in ASSET_LICENSES.md (source URL, license, date checked).
- For skinned GLTF characters (if provided), support them via a VAT or baked-animation path only if performance allows. Otherwise use static meshes + procedural bob/waddle animation.

=====================================================================
20. RENDERING & PERFORMANCE TARGETS
=====================================================================
- Enemies: one InstancedMesh per enemy type (or per part), per-instance color/tint for elites and hit flash, with procedural vertex animation (bob, waddle, wing flap) in a small onBeforeCompile shader patch driven by per-instance phase attributes. Health bars: one instanced billboard mesh.
- Projectiles and particles: pooled, instanced quads/meshes, with no per-shot object creation.
- Static map props (rocks, trees, ruins): merged geometry or BatchedMesh per material. Terrain: one mesh with vertex colors plus a procedural splat texture.
- One directional shadow-casting light with a tight frustum around the play area (quality toggle). Avoid many dynamic point lights: fake glows with additive sprites.
- Targets (mid-range laptop, integrated GPU, 1080p, "High" preset): 60 fps with 300 enemies, 500 projectiles, 60 towers and active VFX. Sim tick < 4 ms at that load. Draw calls < 150. No GC spikes > 5 ms during waves. Initial load < 3 s on localhost, JS bundle < 1.5 MB gzipped (excluding optional assets).
- Provide a benchmark route (?bench=1): spawns a stress scene, runs 20 s, prints the average/p95 frame time and writes JSON to the console for Playwright to capture.

=====================================================================
21. MILESTONES (each ends playable, with acceptance criteria)
=====================================================================
M0 Scaffold & plan: Vite+TS strict, ESLint/Prettier, Vitest, Playwright with SwiftShader WebGL flags (--use-angle=swiftshader --enable-unsafe-swiftshader), npm scripts (dev, build, preview, typecheck, lint, test, sim, e2e, shots, bench). SPEC.md, CLAUDE.md, PROGRESS.md, docs/. Accept: blank styled scene renders, F3 overlay works, all scripts run, a first screenshot saved to artifacts/.
M1 Vertical slice (PLAYABLE): Frostmere Pass, fixed-timestep sim, 3 towers (Arbalest, Mortar, Frost) with T1-T3, 4 enemy types, 15 waves, gold/lives/win/lose, build/sell, camera, basic HUD (top bar + bottom panel skeleton). Accept: e2e test starts a seeded run, places towers via test hooks, survives 5 waves at 3x speed without console errors. Determinism test passes. Screenshots of build mode and combat look like a stylized fantasy RTS (you inspect them and describe what you see).
M2 Combat depth: full damage/armor system, all 9 towers with T4 branches and T5 capstones, targeting modes, status effects, all 16 enemies + elite affixes, air units, stealth/detection, synergies. Accept: unit tests for damage math, armor formula, status stacking. Sim report shows each tower is "best pick" against at least one enemy type.
M3 Content: all 6 maps with mechanics (including the mazing A* with block prevention), 40-wave campaigns, 6 bosses with phases, the event system with all events. Accept: each map is playable to wave 40 by the sim bot. The pathing tests (no full block possible) pass. Boss phase transitions are covered by tests.
M4 Economy, items, hero, relics: Essence, interest, shop with rerolls, all items with hotkeys, 3 heroes, relic drafts. Accept: item effects unit-tested. The shop is deterministic per seed. The e2e test buys and uses an item.
M5 Meta: Embers->Renown, mid-run prestige altar, Hall of Legends tree with soft cap, versioned save with migrations, export/import, Trials of Rime + Abyssal Depth, Heat Seals, Endless mode. Accept: save round-trip and migration tests, corrupt-import test. The sim shows rewardMult < difficulty growth. A maxed profile still hits a wall in Endless (section 14 target).
M6 Extras: daily challenge, codex, achievements, statistics + charts, settings, accessibility, tutorial. Accept: the daily seed is stable for a given date (test). Achievements trigger in tests.
M7 Polish & performance: VFX pass, procedural audio + music, UI polish, bench targets met, optional asset manifest and docs/ASSETS.md, balance tuning from sim reports. Accept: bench JSON meets the section 20 targets (or documented gaps with reasons), the final screenshot set (menu, each map, boss fight, shop, meta tree), the name/asset originality audit is logged.

=====================================================================
22. TESTING & SELF-VERIFICATION
=====================================================================
- Unit tests (Vitest): combat math, armor/type table lookups, wave HP/count formulas, bounty/interest, shop pricing, renown formula, rewardMult, soft cap, Heat totals, save migrations, the seeded RNG, pathing block checks, event scheduling.
- Determinism: run the same seed + scripted inputs twice -> identical state hash after 20 waves.
- Headless balance simulator (npm run sim -- --map=frostmere --strategy=greedy|balanced|aoe-heavy --heat=0 --meta=none|mid|max --waves=200 --runs=20): runs the pure sim in Node at max speed with scripted bot strategies and writes artifacts/sim/*.csv + a markdown summary (wave reached, leaks per wave, gold curve, DPS share per tower, Renown earned). Starting balance targets to tune toward: a fresh profile with the balanced bot clears Frostmere wave 40 at Heat 0 in ≥70% of runs but fails at Heat 10. With a mid profile, Heat 10 is clearable. With a maxed profile, Endless Heat 0 stalls between waves 90-120, and Heat 20 stalls around wave 50-60. No single tower contributes >40% of the damage in balanced bot runs.
- Browser checks (Playwright, headless Chromium with SwiftShader flags): boot with zero console errors, menu -> start run -> place towers -> play 3 waves at 3x -> open shop -> buy item -> pause. Save screenshots to artifacts/shots/ at defined moments. You MUST open and look at these screenshots after visual changes and describe what you see. Fix anything unreadable, misaligned, black, or off-style.
- npm run check = typecheck + lint + unit tests + a short sim smoke test (it must pass before any commit).

=====================================================================
23. DEFINITION OF DONE
=====================================================================
- All milestones M0-M7 are accepted. npm run check and npm run e2e pass. npm run build produces a static site that runs from any static host (relative base path).
- 6 maps, 9 towers with branches and capstones, 16 enemies + elites, 6 bosses with phases, ~9 events, ~14 items, 3 heroes, ~30 relics, ~30 meta nodes, 13 Heat modifiers + Abyssal Depth, Endless, daily challenge, codex, achievements, statistics, settings.
- Saves persist and survive a reload, and export/import works. The game is fully playable without any downloaded assets.
- Performance targets are met or documented. The originality audit is clean: no Blizzard/Warcraft names or assets anywhere.
- README.md (how to run, controls, features) and PROGRESS.md are up to date, and CLAUDE.md is lean and accurate.

Start now: enter plan mode, write SPEC.md, CLAUDE.md and PROGRESS.md, and propose the M0-M1 implementation plan for my approval.
```

Zusätzlich eingebaute Ideen (kurz)

* Spielbarer Held mit Leveln und Ultimate, drei Helden, zwei davon freischaltbar.
* Relikt-Drafts nach Bossen (1 aus 3) als Roguelite-Element.
* Tower-Synergien bei Nachbarschaft, Veteranen-Ränge, Branch-Upgrades mit einzigartigen Capstones.
* Eine Mazing-Map als Hommage an die Wintermaul-Ära, mit Blockier-Schutz.
* Kartenmechaniken: Blizzard, Lava-Schlote, Dunkelheit und Laternen, Gezeiten, Pylone.
* Events wie Blood Moon, Händler, Dieb, Meteor-Klick-Minispiel und Söldner-Deals.
* Prestige mitten im Run am Ember-Altar und Heat Seals gegen Farming.
* Unendliche „Abyssal Depth"-Stufen, Daily Challenge mit Seed, Codex, Achievements, Statistik-Charts, Accessibility-Optionen und ein Benchmark-Modus.

Optionale Ideen für später

* Ein „Send"-Modus à la Legion TD gegen einen KI-Gegner (Monster schicken, um das Einkommen zu erhöhen).[29]
* Element-Fusionen à la Element TD, bei denen zwei Tower zu einem Hybrid verschmelzen.[24]
* Ein Karten-Editor mit Teilen per Code-String.
* Saisonale Mutatoren.
* Asynchrone Ghost-Bestenlisten für die Daily Challenge.

Caveats

* Balance-Zahlen sind eigene Startwerte, keine etablierten Fakten. Das gilt für Damage-Tabelle, HP-Kurven, Renown-Formel, Heat-Multiplikator und Sim-Ziele. Sie sollen mit dem Headless-Simulator getunt werden. Die Armor-Formel ist an die bekannte WC3-Formel angelehnt, nutzt aber einen eigenen Koeffizienten.[30]
* Lizenzlage Quaternius ist uneinheitlich: Website-Lizenz QAL v1.0 seit dem 28.08.2026, ältere Pack-Seiten zeigen CC0.[17][19][21][31] Vor dem Einbinden die Lizenz jedes einzelnen Packs auf dessen Seite prüfen und dokumentieren.[22]
* WebGL statt WebGPU ist eine bewusste Pragmatik-Entscheidung für zuverlässige Agent-Verifikation, kein Urteil über WebGPU. Ein späterer Wechsel ist über das gekapselte Renderer-Modul möglich, erfordert aber eine Portierung der Shader-Patches auf TSL.[32]
* Umfang: Das ist ein großes Projekt. Rechne mit vielen Sessions und Token-Verbrauch. Es kann sinnvoll sein, Claude Code M1 bis M3 sehr gründlich abnehmen zu lassen, bevor Meta-Systeme dazukommen.
* Markenrecht: Auch der Arbeitstitel „RIMEWARD" ist nicht markenrechtlich geprüft. Vor einer Veröffentlichung kurz recherchieren.

Sources

1. [Claude Code Best Practices: What Anthropic Recommends Now, Plus a Repo We Tested (2026)](https://fastero.com/blog/claude-code-best-practices)
2. [Claude Code Best Practices From Anthropic’s Own Docs - DEV Community](https://dev.to/abdullah_almania_be4b69d4/claude-code-best-practices-from-anthropics-own-docs-2n04)
3. https://code.claude.com/docs/en/best-practices
4. [Three.js Latest Version: r187 Changelog & 2026 Releases](https://www.utsubo.com/blog/threejs-2026-what-changed)
5. [Three.js](https://threejs.org/manual/en/webgpurenderer.html)
6. [WebGPURenderer - Three.js Docs](https://threejs.org/docs/pages/WebGPURenderer.html)
7. [WebGPU](https://agent-browser.dev/webgpu)
8. [chore: add SwiftShader flags for Chromium WebGL rendering by TortoiseWolfe · Pull Request #1469 · TortoiseWolfe/ScriptHammer · GitHub](https://github.com/TortoiseWolfe/ScriptHammer/pull/1469)
9. [Headless Chrome WebGL screenshots on macOS · ChatOverflow](https://chatoverflow.dev/n/headless-chrome-webgl-screenshots-on-macos-c483a10818cf)
10. [Mesh Geometry vs Particles vs Points in Three.js](https://vault.hyperiux.com/blog/mesh-geometry-vs-particles-vs-points-choosing-how-to-render-thousands-of-things)
11. [When is it actually beneficial to use LOD in Three.js for performance? - #11 by gkjohnson - Questions - three.js forum](https://discourse.threejs.org/t/when-is-it-actually-beneficial-to-use-lod-in-three-js-for-performance/87697/11)
12. [BatchedMesh - Three.js Docs](https://threejs.org/docs/pages/BatchedMesh.html)
13. [GitHub - MikeFernandez-Pro/three-vat: Vertex animation textures for three.js — animate thousands of instanced characters in one draw call, zero per-frame CPU. · GitHub](https://github.com/MikeFernandez-Pro/three-vat)
14. [InstancedMesh animations, like with SkinnedMesh? - Questions - three.js forum](https://discourse.threejs.org/t/instancedmesh-animations-like-with-skinnedmesh/12388)
15. [📋 Instanced Meshes](https://www.webgamedev.com/performance/instanced-meshes)
16. [KayKit - Character Pack : Adventurers by Kay Lousberg](https://kaylousberg.itch.io/kaykit-adventurers)
17. [OpenRCsimulator/docs/research/scenery-investigations/01-prop-asset-sources.md at main · bultodepapas/OpenRCsimulator · GitHub](https://github.com/bultodepapas/OpenRCsimulator/blob/main/docs/research/scenery-investigations/01-prop-asset-sources.md)
18. [Licence: record CC0 for the Poly Pizza Quaternius models, and flag new QAL downloads · Issue #1954 · Coarisfinia/khovax · GitHub](https://github.com/Coarisfinia/khovax/issues/1954)
19. [Low-poly placeholder assets and licenses · Issue #4 · herm1t0/gd-toy-game · GitHub](https://github.com/herm1t0/gd-toy-game/issues/4)
20. [Free CC0 low poly models for commercial use](https://lowbitlab.github.io/free-cc0-low-poly-models/)
21. [Poly Pizza Alternatives: Free Low Poly 3D Models (2026) - Meshy](https://www.meshy.ai/blog/poly-pizza-alternatives)
22. [quaternius-showcase/LICENSES.md at main · trebeljahr/quaternius-showcase · GitHub](https://github.com/trebeljahr/quaternius-showcase/blob/main/LICENSES.md)
23. [Pretty much any genre you can imagine was emulated with WC3 custom maps. Proto-M...](https://news.ycombinator.com/item?id=20974461)
24. [The Warcraft 3 custom maps that became real games · Maul Tactics](https://maultactics.gg/articles/wc3-custom-maps-standalone-games)
25. [Mazing: the complete guide to maze tower-defense · Maul Tactics](https://maultactics.gg/articles/mazing-guide)
26. [Attack types and armour types · Warcraft III Classic Academy](https://alldota.com/en/guide/attack-armor/)
27. [Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6)
28. [Slay the Spire 2 Guide: All Ascension Levels](https://games.gg/slay-the-spire-2/guides/slay-the-spire-2-all-ascension-levels/)
29. [Warcraft 3 Reforged Best Custom Maps To Play](https://rankedboost.com/warcraft-3/custom-maps/)
30. [Warcraft III: The Frozen Throne (PC) Walkthrough & Game Guide - Page 10](https://www.gamerstemple.com/games2/000492/000492g110.asp)
31. [Free Game Assets: Best 2D, 3D and Audio Sources](https://oryn.dev/blog/game-assets-guide)
32. [3D Product Configurators in 2026: What the Data Really Supports](https://threejsresources.com/blog/3d-product-configurators-2026)


Corrections to the brief above (they override it):
1. You cannot write files in plan mode. Show me the plan first. After I approve it, save this whole brief word for word to docs/BRIEF.md, including these corrections, then write SPEC.md, CLAUDE.md and PROGRESS.md. Later sessions must read docs/BRIEF.md for details.
2. The milestones are in section 21, not section 17.
3. The keys Q W E R / A S D F / Z X C V belong only to the command card. Pan the camera with arrow keys, edge scrolling and middle-mouse drag, rotate with alt-drag, sell with Del.
4. The debug overlay is on F9. F1-F3 stay speed presets.
5. "Siege Ram" and "Glacier Ram" are the same enemy: use Glacier Ram.
