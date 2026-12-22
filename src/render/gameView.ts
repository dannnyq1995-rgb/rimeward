import { ENEMIES } from '../data/enemies.ts';
import { getTower } from '../data/towers.ts';
import type { MapData } from '../data/types.ts';
import type { SimEvent } from '../sim/events.ts';
import { findEnemy } from '../sim/pools.ts';
import { findTower } from '../sim/rules.ts';
import type { World } from '../sim/world.ts';
import { BuildPreview, type BuildGhost } from './buildPreview.ts';
import { HealthBars } from './fx/healthBars.ts';
import { Numbers } from './fx/numbers.ts';
import { Particles } from './fx/particles.ts';
import { Rings } from './fx/rings.ts';
import type { Pick } from './picking.ts';
import type { MapScene } from './scene/mapScene.ts';
import { ENEMY_HEIGHT, enemyPose, EnemyView } from './units/enemyView.ts';
import { ProjectileView } from './units/projectileView.ts';
import { TowerView } from './units/towerView.ts';

export interface ViewState {
  selection: Pick | undefined;
  ghost: BuildGhost | undefined;
  /** Whether the simulation runs. Shots leave no trail while it is paused. */
  moving: boolean;
}

const SELECTED = 0xffe08a;
const DEATH_COLORS: Record<string, number> = {
  frostling_runner: 0x8fdcff,
  bone_shambler: 0xe9dfc3,
  ironhide_brute: 0x9a78ad,
  rimeguard_knight: 0x8fb4e8,
};

/** Shows the moving parts of a run: units, shots, effects and build aids. */
export class GameView {
  private readonly enemies = new EnemyView();
  private readonly towers: TowerView;
  private readonly particles = new Particles();
  private readonly projectiles = new ProjectileView(this.particles);
  private readonly rings = new Rings();
  private readonly numbers = new Numbers();
  private readonly bars = new HealthBars();
  private readonly preview: BuildPreview;
  private readonly muzzles = new Map<number, number>();
  private readonly pose = { x: 0, z: 0 };

  constructor(map: MapData, { scene, terrain }: MapScene) {
    this.towers = new TowerView(terrain);
    this.preview = new BuildPreview(map, terrain);
    scene.add(
      this.enemies.group,
      this.towers.group,
      this.projectiles.group,
      this.preview.group,
      this.rings.mesh,
      this.particles.mesh,
      this.bars.mesh,
      this.numbers.mesh,
    );
  }

  /** Shadows of moving units. */
  set unitShadows(value: boolean) {
    this.enemies.castShadows = value;
  }

  /** Forgets the effects of the previous run. */
  reset(): void {
    this.particles.clear();
    this.rings.clear();
    this.numbers.clear();
    this.muzzles.clear();
  }

  /** `seconds` is effect time, faster at higher speeds. */
  update(world: World, view: ViewState, alpha: number, seconds: number, time: number): void {
    const { state, grid } = world;
    this.muzzles.clear();
    for (const tower of state.towers) this.muzzles.set(tower.uid, this.towers.muzzleHeight(tower));
    this.enemies.update(state, alpha);
    this.towers.update(state, seconds, time);
    this.projectiles.update(state, alpha, this.muzzles, view.moving);
    this.rings.begin(seconds);
    this.preview.update(view.ghost, state, grid, this.rings);
    this.drawAuras(world, time);
    this.drawSelection(world, view.selection, alpha);
    this.rings.end();
    this.particles.update(seconds);
    const { selection } = view;
    this.bars.update(state, alpha, selection?.kind === 'enemy' ? selection.uid : undefined);
    this.numbers.update(seconds);
  }

  handle(event: SimEvent): void {
    const { particles, rings, numbers } = this;
    switch (event.type) {
      case 'hit': {
        const y = ENEMY_HEIGHT[ENEMIES[event.enemy]!.id]!;
        numbers.show(
          String(Math.max(Math.round(event.amount), 1)),
          event.x,
          y,
          event.z,
          0xfff1c9,
          0.62,
        );
        break;
      }
      case 'impact':
        this.showImpact(event.kind, event.x, event.z, event.radius);
        break;
      case 'killed': {
        const { id, size } = ENEMIES[event.enemy]!;
        const color = DEATH_COLORS[id] ?? 0xffffff;
        particles.burst(event.x, size, event.z, {
          count: Math.round(8 + size * 12),
          color,
          size: [0.34 * size + 0.1, 0.05],
          life: [0.4, 0.8],
          out: 3.2,
          up: 5.5,
          gravity: 14,
          solid: true,
          spread: size * 0.6,
        });
        particles.burst(event.x, size, event.z, {
          count: 5,
          color: 0xe8f4ff,
          size: [0.8 * size + 0.3, 2.2 * size + 0.5],
          life: [0.35, 0.6],
          out: 0.9,
          up: 0.8,
          cover: 0.9,
          opacity: 0.5,
        });
        particles.burst(event.x, 1.2, event.z, {
          count: 3,
          color: 0xffc83d,
          size: [0.26, 0.2],
          life: [0.6, 0.9],
          out: 1.4,
          up: 6.5,
          gravity: 15,
          solid: true,
        });
        numbers.show(`+${event.bounty}`, event.x, ENEMY_HEIGHT[id]! + 0.9, event.z, 0xffcf3f, 0.85);
        break;
      }
      case 'built':
      case 'upgraded':
        rings.shockwave(event.x, event.z, 2.6, event.type === 'built' ? 0xffffff : 0xffd35c, 0.45);
        particles.burst(event.x, 0.4, event.z, {
          count: 14,
          color: event.type === 'built' ? 0xf4f9ff : 0xffd97a,
          size: [0.7, 1.4],
          life: [0.3, 0.6],
          out: 3,
          up: 1.4,
          cover: 0.85,
          opacity: 0.7,
        });
        break;
      case 'sold':
        particles.burst(event.x, 1, event.z, {
          count: 16,
          color: 0x9aa1b5,
          size: [0.36, 0.1],
          life: [0.4, 0.8],
          out: 3,
          up: 5,
          gravity: 14,
          solid: true,
          spread: 0.6,
        });
        numbers.show(`+${event.refund}`, event.x, 2.5, event.z, 0xffcf3f, 1);
        break;
      case 'leaked':
        rings.shockwave(event.x, event.z, 4.5, 0xff3b2f, 0.7);
        particles.burst(event.x, 1.4, event.z, {
          count: 18,
          color: 0xff5a3a,
          size: [1, 0.1],
          life: [0.4, 0.8],
          out: 4,
          up: 3,
        });
        break;
    }
  }

  private showImpact(kind: string, x: number, z: number, radius: number): void {
    const { particles, rings } = this;
    if (kind === 'shell') {
      rings.shockwave(x, z, radius * 1.15, 0xffa23f, 0.4);
      particles.burst(x, 0.5, z, {
        count: 7,
        color: 0xffb04a,
        size: [2.2, 0.4],
        life: [0.15, 0.32],
        out: 3,
        up: 2.2,
        cover: 0.55,
      });
      particles.burst(x, 0.3, z, {
        count: 9,
        color: 0x5d6070,
        size: [0.9, 2.3],
        life: [0.5, 0.95],
        out: 2.2,
        up: 1.8,
        cover: 0.85,
        opacity: 0.5,
      });
      particles.burst(x, 0.2, z, {
        count: 12,
        color: 0x7b6a5d,
        size: [0.24, 0.12],
        life: [0.4, 0.8],
        out: 5,
        up: 7,
        gravity: 18,
        solid: true,
      });
    } else if (kind === 'shard') {
      particles.burst(x, 0.9, z, {
        count: 7,
        color: 0xb9f1ff,
        size: [0.24, 0.04],
        life: [0.2, 0.45],
        out: 3.4,
        up: 3,
        gravity: 10,
        solid: true,
      });
      particles.burst(x, 0.9, z, {
        count: 1,
        color: 0x6fd6ff,
        size: [1.3, 0.3],
        life: [0.18, 0.22],
        out: 0,
        up: 0,
        cover: 0.4,
      });
    } else {
      particles.burst(x, 0.9, z, {
        count: 4,
        color: 0xffe9ad,
        size: [0.18, 0.04],
        life: [0.12, 0.28],
        out: 4,
        up: 2.5,
        gravity: 8,
        solid: true,
      });
    }
  }

  /** Faint ring that keeps pulsing outwards around slowing towers. */
  private drawAuras({ state }: World, time: number): void {
    for (const tower of state.towers) {
      const data = getTower(tower.type);
      if (!data.slowAura) continue;
      const { range } = data.tiers[tower.tier - 1]!;
      const t = (time * 0.45 + tower.uid * 0.37) % 1;
      this.rings.add(tower.x, tower.z, range * t, 0x4fc8ff, 0.5 * (1 - t), 0.35, 0.12);
    }
  }

  private drawSelection({ state }: World, selection: Pick | undefined, alpha: number): void {
    if (selection?.kind === 'tower') {
      const tower = findTower(state, selection.uid);
      if (!tower) return;
      const { tiers, minRange } = getTower(tower.type);
      this.rings.add(tower.x, tower.z, 1.25, SELECTED, 1, 0.14);
      this.rings.add(tower.x, tower.z, tiers[tower.tier - 1]!.range, SELECTED, 0.75, 0.1, 0.08);
      if (minRange > 0) this.rings.add(tower.x, tower.z, minRange, 0xff6a55, 0.6, 0.08);
    } else if (selection) {
      const slot = findEnemy(state.enemies, selection.uid);
      if (slot === -1) return;
      enemyPose(state, slot, alpha, this.pose);
      const { size } = ENEMIES[state.enemies.type[slot]!]!;
      this.rings.add(this.pose.x, this.pose.z, size + 0.35, 0xff5a45, 1, 0.12, 0, 0.06);
    }
  }
}
