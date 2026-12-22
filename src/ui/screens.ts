import { STRINGS } from '../data/strings.ts';
import { TOWERS } from '../data/towers.ts';
import type { Quality } from '../render/renderer.ts';
import type { RunState } from '../sim/state.ts';
import type { UiActions } from './context.ts';
import { button, el } from './dom.ts';

/** Full-screen layers: title, menu and the end of a run. */
export class Screens {
  readonly node = el('div', 'screen');
  private readonly actions: UiActions;
  private readonly softwareRendering: boolean;

  constructor(actions: UiActions, softwareRendering: boolean) {
    this.actions = actions;
    this.softwareRendering = softwareRendering;
  }

  hide(): void {
    this.node.hidden = true;
    this.node.replaceChildren();
  }

  showTitle(): void {
    const keys = STRINGS.controls.map(([key, text]) =>
      el('div', '', el('dt', '', key), el('dd', '', text)),
    );
    this.show(
      'title-screen',
      el('p', 'overline', STRINGS.subtitle),
      el('h1', 'logo', STRINGS.title),
      el('p', 'lead', STRINGS.intro),
      button('big-button', () => this.actions.start(), STRINGS.start),
      ...(this.softwareRendering ? [el('p', 'warning', STRINGS.softwareRendering)] : []),
      el('dl', 'keys', ...keys),
    );
  }

  showMenu(quality: Quality): void {
    this.show(
      '',
      el('h1', '', STRINGS.paused),
      button('big-button', () => this.actions.closeMenu(), STRINGS.resume),
      button('big-button quiet', () => this.actions.toggleQuality(), STRINGS.graphics[quality]),
      button('big-button quiet', () => this.actions.restart(), STRINGS.restart),
      button('big-button quiet', () => this.actions.toTitle(), STRINGS.toTitle),
    );
  }

  showResult({ phase, wave, lives, stats }: RunState): void {
    const won = phase === 'won';
    const { summary } = STRINGS;
    const total = Object.values(stats.damageByTower).reduce((a, b) => a + b, 0);
    const facts: [string, number][] = [
      [summary.kills, stats.kills],
      [summary.leaks, stats.leaks],
      [summary.lives, lives],
      [summary.earned, stats.goldEarned],
      [summary.spent, stats.goldSpent],
    ];
    const bars = TOWERS.filter((t) => stats.damageByTower[t.id]).map((t) => {
      const share = Math.round((stats.damageByTower[t.id]! / total) * 100);
      const fill = el('div', 'fill');
      fill.style.width = `${share}%`;
      return el('li', '', el('span', '', t.name), el('div', 'bar', fill), el('b', '', `${share}%`));
    });
    this.show(
      won ? 'won' : 'lost',
      el('h1', '', won ? STRINGS.victory : STRINGS.defeat),
      el('p', 'lead', won ? STRINGS.victoryText : STRINGS.defeatText(wave)),
      el(
        'dl',
        'stats',
        ...facts.map(([k, v]) => el('div', '', el('dt', '', k), el('dd', '', String(v)))),
      ),
      ...(bars.length > 0 ? [el('h3', '', summary.damage), el('ul', 'shares', ...bars)] : []),
      button('big-button', () => this.actions.restart(), STRINGS.again),
      button('big-button quiet', () => this.actions.toTitle(), STRINGS.toTitle),
    );
  }

  private show(className: string, ...children: Node[]): void {
    this.node.hidden = false;
    this.node.className = `screen ${className}`;
    const box = el('div', 'dialog framed', ...children);
    box.setAttribute('role', 'dialog');
    this.node.replaceChildren(box);
  }
}
