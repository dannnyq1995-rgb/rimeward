import { ENEMIES } from '../data/enemies.ts';
import type { Cheat } from '../sim/commands.ts';
import { button, el } from './dom.ts';

/** Cheats for development, opened with ?dev=1. */
export function devPanel(run: (cheat: Cheat) => void, currentWave: () => number): HTMLElement {
  return el(
    'div',
    'dev-panel',
    button('', () => run({ type: 'gold', amount: 500 }), '+500 gold'),
    button('', () => run({ type: 'skipToWave', wave: currentWave() + 2 }), 'Skip a wave'),
    ...ENEMIES.map((enemy) =>
      button('', () => run({ type: 'spawn', enemy: enemy.id, count: 5 }), `5x ${enemy.name}`),
    ),
  );
}
