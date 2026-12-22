import { getTower, TOWERS } from '../../src/data/towers.ts';
import type { TowerData } from '../../src/data/types.ts';
import type { Command } from '../../src/sim/commands.ts';
import { upgradeCost } from '../../src/sim/economy.ts';
import { type PathPoint, tileToWorld } from '../../src/sim/path.ts';
import { createRng, deriveSeed, nextFloat } from '../../src/sim/rng.ts';
import { towerAt } from '../../src/sim/rules.ts';
import type { Simulation } from '../../src/sim/step.ts';

export const STRATEGIES = ['balanced', 'greedy', 'aoe-heavy', 'none'] as const;
export type Strategy = (typeof STRATEGIES)[number];

/** Target share of gold per tower type. */
const MIX: Record<Exclude<Strategy, 'none'>, Record<string, number>> = {
  balanced: { arbalest: 0.4, mortar: 0.35, frost: 0.25 },
  greedy: { arbalest: 1 },
  'aoe-heavy': { mortar: 0.8, frost: 0.2 },
};

/** How far a bot's judgement of a tile may be off. Makes every seed play differently. */
const MISJUDGE = 0.3;

interface Spot {
  col: number;
  row: number;
  /** Meters of lane in range, blurred by MISJUDGE. */
  value: number;
}

interface Plan {
  command: Command;
  cost: number;
}

/** Plays like a decent beginner: spends its gold as it comes, on spots that cover much road. */
export class Bot {
  private readonly sim: Simulation;
  private readonly strategy: Strategy;
  private readonly spots = new Map<string, Spot[]>();
  private plan: Plan | undefined;

  constructor(sim: Simulation, strategy: Strategy) {
    this.sim = sim;
    this.strategy = strategy;
    for (const tower of TOWERS) this.spots.set(tower.id, this.rankSpots(tower));
  }

  /** Call between ticks. Sends at most one purchase at a time. */
  act(): void {
    const { state } = this.sim;
    if (this.strategy !== 'none') {
      this.plan ??= this.nextPurchase(this.strategy);
      if (this.plan && this.plan.cost <= state.gold) {
        this.sim.send(this.plan.command);
        this.plan = undefined;
        return;
      }
    }
    // The first wave waits for the player, so start it once the gold is spent.
    if (state.phase === 'build' && state.buildTicks === -1) this.sim.send({ type: 'callWave' });
  }

  private nextPurchase(strategy: Exclude<Strategy, 'none'>): Plan | undefined {
    const { state } = this.sim;
    const invested = (type: string) =>
      state.towers.filter((t) => t.type === type).reduce((sum, t) => sum + t.invested, 0);
    const types = Object.entries(MIX[strategy]).sort(
      ([a, shareA], [b, shareB]) => invested(a) / shareA - invested(b) / shareB,
    );
    for (const [type] of types) {
      const plan = this.bestFor(getTower(type));
      if (plan) return plan;
    }
    return undefined;
  }

  /** The better deal per gold: a new tower on the best free tile, or an upgrade. */
  private bestFor(tower: TowerData): Plan | undefined {
    const { state } = this.sim;
    const spots = this.spots.get(tower.id)!;
    const dps = (tier: number) => tower.tiers[tier - 1]!.damage / tower.tiers[tier - 1]!.interval;
    let best: (Plan & { worth: number }) | undefined;
    const offer = (command: Command, cost: number, gain: number) => {
      const worth = gain / cost;
      if (!best || worth > best.worth) best = { command, cost, worth };
    };

    const free = spots.find((s) => !towerAt(state, s.col, s.row));
    if (free) {
      const { col, row, value } = free;
      offer({ type: 'build', tower: tower.id, col, row }, tower.cost, dps(1) * value);
    }
    for (const own of state.towers) {
      if (own.type !== tower.id) continue;
      const cost = upgradeCost(own.type, own.tier);
      const spot = spots.find((s) => s.col === own.col && s.row === own.row);
      if (cost === undefined || !spot) continue;
      const gain = (dps(own.tier + 1) - dps(own.tier)) * spot.value;
      offer({ type: 'upgrade', tower: own.uid }, cost, gain);
    }
    return best;
  }

  private rankSpots(tower: TowerData): Spot[] {
    const { map, path, grid, state } = this.sim.world;
    const rng = createRng(deriveSeed(state.seed, `bot-${tower.id}`));
    const range = tower.tiers[0]!.range;
    const point: PathPoint = { x: 0, z: 0, dx: 0, dz: 0 };
    const spots: Spot[] = [];
    for (let row = 0; row < map.rows; row++) {
      for (let col = 0; col < map.cols; col++) {
        if (!grid.isOpen(col, row)) continue;
        const { x, z } = tileToWorld(map, [col, row]);
        let covered = 0;
        for (let d = this.sim.world.spawnAt; d < this.sim.world.gateAt; d++) {
          path.sample(d, point);
          const reach = Math.hypot(point.x - x, point.z - z);
          if (reach <= range && reach >= tower.minRange) covered++;
        }
        const value = covered * (1 + (nextFloat(rng) * 2 - 1) * MISJUDGE);
        if (covered > 0) spots.push({ col, row, value });
      }
    }
    return spots.sort((a, b) => b.value - a.value);
  }
}
