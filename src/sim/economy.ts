import { BALANCE } from '../data/balance.ts';
import { getTower } from '../data/towers.ts';
import { TICKS_PER_SECOND } from './time.ts';

export const hpMultiplier = (wave: number) => BALANCE.hpGrowth ** (wave - 1);

export const enemyCount = (wave: number) =>
  Math.min(
    BALANCE.waveCount.base + Math.floor(BALANCE.waveCount.perWave * wave),
    BALANCE.waveCount.cap,
  );

export const bountyFor = (baseBounty: number, wave: number) =>
  Math.round(baseBounty * BALANCE.bountyGrowth ** (wave - 1));

export const clearBonus = (wave: number) =>
  BALANCE.clearBonus.base + BALANCE.clearBonus.perWave * wave;

/** Gold for calling a wave before the build phase ends, per full second left. */
export const earlyCallBonus = (ticksLeft: number) =>
  Math.floor(ticksLeft / TICKS_PER_SECOND) * BALANCE.earlyCallGoldPerSecond;

/** Price of the next tier, or undefined at the top. `tier` starts at 1. */
export function upgradeCost(towerId: string, tier: number): number | undefined {
  const factor = BALANCE.upgradeCostFactors[tier - 1];
  return factor === undefined ? undefined : Math.round(getTower(towerId).cost * factor);
}

/**
 * Gold spent during the current build phase comes back in full, the rest at 70%.
 * The tiny extra keeps 90 * 0.7 = 62.99999999999999 from being cut to 62.
 */
export const sellRefund = (invested: number, investedThisPhase: number) =>
  investedThisPhase + Math.floor((invested - investedThisPhase) * BALANCE.refund + 1e-9);
