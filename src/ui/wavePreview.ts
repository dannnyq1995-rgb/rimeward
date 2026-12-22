import { ENEMIES } from '../data/enemies.ts';
import { STRINGS } from '../data/strings.ts';
import { enemyPortrait } from '../render/portraits.ts';
import { waveData, waveEntries } from '../sim/systems/waves.ts';
import type { Portraits, UiContext } from './context.ts';
import { el, Keyed, picture } from './dom.ts';

const SHOWN = 2;

/** Right edge: what the next two waves bring. */
export class WavePreview {
  readonly node = el('aside', 'wave-preview framed');
  private readonly content = new Keyed(this.node);
  private readonly portraits: Portraits;

  constructor(portraits: Portraits) {
    this.portraits = portraits;
  }

  update({ world: { state, map } }: UiContext): void {
    this.node.hidden = state.wave >= map.waves.length;
    this.content.update(String(state.wave), () => [
      el('h3', '', STRINGS.upcoming),
      ...Array.from({ length: SHOWN }, (_, i) => state.wave + 1 + i).flatMap((number) => {
        const wave = waveData(map, number);
        if (!wave) return [];
        const rows = waveEntries(wave, number).map(({ enemy, count }) => {
          const data = ENEMIES[enemy]!;
          const armor = `${STRINGS.armorTypes[data.armorType]} ${data.armor}`;
          return el(
            'li',
            '',
            picture(this.portraits.get(enemyPortrait(data.id))!),
            el('span', 'count', `${count}×`),
            el('span', 'who', data.name, el('small', '', armor)),
          );
        });
        return [el('h4', '', STRINGS.waveStarts(number)), el('ul', '', ...rows)];
      }),
    ]);
  }
}
