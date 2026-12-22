import type { BuildGhost } from '../render/buildPreview.ts';
import { findEnemy } from '../sim/pools.ts';
import type { Pick } from '../render/picking.ts';
import { getTower } from '../data/towers.ts';
import { BALANCE } from '../data/balance.ts';
import { sellRefund } from '../sim/economy.ts';
import { findTower, type RejectReason, whyNotBuild } from '../sim/rules.ts';
import type { Simulation } from '../sim/step.ts';

const CONFIRM_MS = 3000;

type Tile = { col: number; row: number };

/** What the player has selected or is about to build. Turns clicks into commands. */
export class Interaction {
  selection: Pick | undefined;
  /** Id of the tower being placed. */
  building: string | undefined;
  hoverTile: Tile | undefined;
  private readonly getSim: () => Simulation;
  private readonly onReject: (reason: RejectReason) => void;
  private readonly onConfirmSell: (refund: number) => void;
  /** Expensive tower the player was asked about, and until when a second press counts. */
  private sellAsked = { uid: -1, until: 0 };

  constructor(
    getSim: () => Simulation,
    onReject: (reason: RejectReason) => void,
    onConfirmSell: (refund: number) => void,
  ) {
    this.getSim = getSim;
    this.onReject = onReject;
    this.onConfirmSell = onConfirmSell;
  }

  get ghost(): BuildGhost | undefined {
    if (!this.building) return undefined;
    const valid = this.hoverTile !== undefined && this.checkBuild(this.hoverTile) === undefined;
    return { tower: this.building, tile: this.hoverTile, valid };
  }

  reset(): void {
    this.selection = undefined;
    this.building = undefined;
    this.hoverTile = undefined;
  }

  startBuilding(tower: string): void {
    if (this.getSim().state.gold < getTower(tower).cost) return this.onReject('gold');
    this.selection = undefined;
    this.building = tower;
  }

  /** Steps back once. Returns false when there was nothing to cancel. */
  cancel(): boolean {
    if (!this.building && !this.selection) return false;
    this.building = undefined;
    this.selection = undefined;
    return true;
  }

  /** `keepBuilding` (Shift) stays in build mode for the next tower. */
  click(picked: Pick | undefined, tile: Tile | undefined, keepBuilding: boolean): void {
    if (!this.building) {
      this.selection = picked;
      return;
    }
    if (!tile) return;
    const reason = this.checkBuild(tile);
    if (reason) return this.onReject(reason);
    const { cost } = getTower(this.building);
    this.getSim().send({ type: 'build', tower: this.building, ...tile });
    if (!keepBuilding || this.getSim().state.gold < 2 * cost) this.building = undefined;
  }

  upgradeSelected(): void {
    if (this.selection?.kind === 'tower') {
      this.getSim().send({ type: 'upgrade', tower: this.selection.uid });
    }
  }

  sellSelected(): void {
    if (this.selection?.kind !== 'tower') return;
    const { uid } = this.selection;
    const tower = findTower(this.getSim().state, uid);
    if (!tower) return;
    const refund = sellRefund(tower.invested, tower.investedThisPhase);
    const now = performance.now();
    const asked = this.sellAsked.uid === uid && now < this.sellAsked.until;
    if (tower.invested >= BALANCE.confirmSellFrom && refund < tower.invested && !asked) {
      this.sellAsked = { uid, until: now + CONFIRM_MS };
      return this.onConfirmSell(refund);
    }
    this.getSim().send({ type: 'sell', tower: this.selection.uid });
    this.selection = undefined;
  }

  selectNextTower(): void {
    const { towers } = this.getSim().state;
    if (towers.length === 0) return;
    const current = towers.findIndex((t) => t.uid === this.selection?.uid);
    this.building = undefined;
    this.selection = { kind: 'tower', uid: towers[(current + 1) % towers.length]!.uid };
  }

  /** Drops a selection whose unit is gone. */
  prune(): void {
    if (!this.selection) return;
    const { state } = this.getSim();
    const { kind, uid } = this.selection;
    const exists =
      kind === 'tower' ? findTower(state, uid) !== undefined : findEnemy(state.enemies, uid) !== -1;
    if (!exists) this.selection = undefined;
  }

  private checkBuild({ col, row }: Tile): RejectReason | undefined {
    const { world } = this.getSim();
    return whyNotBuild(world.state, world.grid, this.building!, col, row);
  }
}
