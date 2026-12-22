import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Interaction } from '../src/ui/interaction.ts';
import { act, FAR, gold, newRun } from './helpers.ts';

/** A mortar of the given tier that was paid for before wave 1, selected in wave 1. */
function selectedMortar(tier: number) {
  const sim = newRun();
  act(sim, gold(1000), { type: 'build', tower: 'mortar', ...FAR });
  const { uid } = sim.state.towers[0]!;
  for (let i = 1; i < tier; i++) act(sim, { type: 'upgrade', tower: uid });
  const asked: number[] = [];
  const interaction = new Interaction(
    () => sim,
    () => {},
    (refund) => asked.push(refund),
  );
  interaction.selection = { kind: 'tower', uid };
  const sell = () => {
    interaction.sellSelected();
    act(sim);
    return sim.state.towers.length === 0;
  };
  return { sim, asked, sell };
}

describe('selling with a confirmation', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('asks before an expensive tower is sold at a loss', () => {
    const { sim, asked, sell } = selectedMortar(3);
    act(sim, { type: 'callWave' });
    expect(sell()).toBe(false);
    expect(asked).toEqual([Math.floor(sim.state.towers[0]!.invested * 0.7)]);
    vi.advanceTimersByTime(5000);
    expect(sell()).toBe(false); // Too late, so it asks again.
    vi.advanceTimersByTime(500);
    expect(sell()).toBe(true);
    expect(asked).toHaveLength(2);
  });

  it('sells at once when it is cheap or comes back in full', () => {
    const cheap = selectedMortar(1);
    act(cheap.sim, { type: 'callWave' });
    expect(cheap.sell()).toBe(true);
    expect(selectedMortar(3).sell()).toBe(true);
  });
});
