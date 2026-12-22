import { Euler, Group, Matrix4, Quaternion, Vector3 } from 'three';
import { TOWERS } from '../../data/towers.ts';
import type { RunState, Tower } from '../../sim/state.ts';
import { towerModel, type TowerModel } from '../geometry/towers.ts';
import { InstanceBatch } from '../instances.ts';
import { toonMaterial } from '../materials.ts';
import type { Terrain } from '../scene/ground.ts';

const CAPACITY = 256;
/** How fast heads turn, in radians per second. */
const TURN_SPEED = 14;
const RECOIL_TICKS = 6;
/** Seconds the pop-in after building or upgrading takes. */
const POP_SECONDS = 0.35;

interface Look {
  turn: number;
  tier: number;
  /** Seconds since it was built or upgraded. */
  age: number;
}

export class TowerView {
  readonly group = new Group();
  private readonly batches = new Map<
    string,
    { model: TowerModel; base: InstanceBatch; head: InstanceBatch }
  >();
  private readonly looks = new Map<number, Look>();
  private readonly terrain: Terrain;
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly scale = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly euler = new Euler();

  constructor(terrain: Terrain) {
    this.terrain = terrain;
    const material = toonMaterial();
    for (const tower of TOWERS) {
      for (let tier = 1; tier <= tower.tiers.length; tier++) {
        const model = towerModel(tower.id, tier);
        const base = new InstanceBatch(model.base, material, CAPACITY);
        const head = new InstanceBatch(model.head, material, CAPACITY);
        for (const { mesh } of [base, head]) {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          this.group.add(mesh);
        }
        this.batches.set(`${tower.id}/${tier}`, { model, base, head });
      }
    }
  }

  /** Top of the tower's head, where its shots start. */
  muzzleHeight(tower: Tower): number {
    return this.terrain.heightAt(tower.x, tower.z) + towerModel(tower.type, tower.tier).headHeight;
  }

  update(state: RunState, seconds: number, time: number): void {
    for (const { base, head } of this.batches.values()) {
      base.begin();
      head.begin();
    }
    for (const tower of state.towers) {
      const look = this.advance(tower, seconds);
      const { model, base, head } = this.batches.get(`${tower.type}/${tower.tier}`)!;
      const y = this.terrain.heightAt(tower.x, tower.z);
      const pop = popScale(look.age / POP_SECONDS);

      this.position.set(tower.x, y, tower.z);
      this.scale.set(2 - pop, pop, 2 - pop);
      base.add(this.matrix.compose(this.position, this.rotation.identity(), this.scale));

      const recoil = Math.max(1 - (state.tick - tower.lastShotTick) / RECOIL_TICKS, 0);
      if (model.headMotion === 'float') {
        const hover = Math.sin(time * 1.8 + tower.uid) * 0.1;
        this.position.y += model.headHeight * pop + hover;
        this.euler.set(0, time * 0.9 + tower.uid, 0);
        this.scale.setScalar(pop * (1 + recoil * 0.35));
      } else {
        this.position.x -= Math.cos(look.turn) * recoil * 0.25;
        this.position.z -= Math.sin(look.turn) * recoil * 0.25;
        this.position.y += model.headHeight * pop;
        this.euler.set(0, -look.turn, 0);
        this.scale.setScalar(pop);
      }
      head.add(
        this.matrix.compose(this.position, this.rotation.setFromEuler(this.euler), this.scale),
      );
    }
    for (const { base, head } of this.batches.values()) {
      base.end();
      head.end();
    }
    if (this.looks.size > state.towers.length) this.forgetSold(state);
  }

  private advance(tower: Tower, seconds: number): Look {
    const wanted = Math.atan2(tower.aimZ - tower.z, tower.aimX - tower.x);
    let look = this.looks.get(tower.uid);
    if (!look) {
      look = { turn: wanted, tier: tower.tier, age: 0 };
      this.looks.set(tower.uid, look);
      return look;
    }
    look.age += seconds;
    if (look.tier !== tower.tier) {
      look.tier = tower.tier;
      look.age = 0;
    }
    const gap = Math.atan2(Math.sin(wanted - look.turn), Math.cos(wanted - look.turn));
    const step = TURN_SPEED * seconds;
    look.turn += Math.min(Math.max(gap, -step), step);
    return look;
  }

  private forgetSold(state: RunState): void {
    const standing = new Set(state.towers.map((t) => t.uid));
    for (const uid of this.looks.keys()) if (!standing.has(uid)) this.looks.delete(uid);
  }
}

/** Rises from half height, overshoots a little and settles at 1. */
function popScale(t: number): number {
  if (t >= 1) return 1;
  const back = t - 1;
  return 0.5 + 0.5 * (1 + 2.7 * back ** 3 + 1.7 * back ** 2);
}
