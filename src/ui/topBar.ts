import { SPEEDS, type Speed } from '../data/speeds.ts';
import { STRINGS } from '../data/strings.ts';
import { earlyCallBonus } from '../sim/economy.ts';
import { TICKS_PER_SECOND } from '../sim/time.ts';
import type { UiActions, UiContext } from './context.ts';
import { button, el, setText } from './dom.ts';
import { icon, type IconName } from './icons.ts';

export class TopBar {
  readonly node: HTMLElement;
  private readonly gold = el('span', 'value');
  private readonly lives = el('span', 'value');
  private readonly wave = el('span', 'value');
  private readonly status = el('span', 'status');
  private readonly call: HTMLButtonElement;
  private readonly speeds = new Map<Speed, HTMLButtonElement>();
  private readonly pause: HTMLButtonElement;
  private shownPaused: boolean | undefined;
  private lastLives = 0;

  constructor(actions: UiActions) {
    this.call = button('stone-button call-wave', () => actions.callWave());
    this.pause = button('stone-button', () => actions.togglePause());
    const menu = button('stone-button', () => actions.openMenu(), icon('menu'));
    menu.title = menu.ariaLabel = STRINGS.menu;
    const speeds = el('div', 'speeds');
    for (const speed of SPEEDS) {
      const node = button('stone-button', () => actions.setSpeed(speed), `${speed}x`);
      node.title = STRINGS.speed(speed);
      this.speeds.set(speed, node);
      speeds.append(node);
    }
    speeds.append(this.pause, menu);

    const { resources } = STRINGS;
    this.node = el(
      'header',
      'top-bar framed',
      resource('gold', resources.gold, this.gold),
      resource('lives', resources.lives, this.lives),
      resource('wave', resources.wave, this.wave),
      el('div', 'wave-control', this.status, this.call),
      speeds,
    );
  }

  update({ world, speed, paused }: UiContext): void {
    const { state, map } = world;
    setText(this.gold, String(state.gold));
    setText(this.lives, String(state.lives));
    if (state.lives < this.lastLives) flash(this.lives.parentElement!);
    this.lastLives = state.lives;
    setText(this.wave, `${state.wave} / ${map.waves.length}`);

    const building = state.phase === 'build';
    const seconds = Math.ceil(Math.max(state.buildTicks, 0) / TICKS_PER_SECOND);
    let alive = state.spawnQueue.length;
    for (let i = 0; i < state.enemies.end; i++) alive += state.enemies.alive[i]!;
    if (!building) setText(this.status, STRINGS.enemiesLeft(alive));
    else if (state.buildTicks < 0) setText(this.status, STRINGS.waitingForYou);
    else setText(this.status, STRINGS.nextWaveIn(seconds));

    const bonus = state.buildTicks > 0 ? earlyCallBonus(state.buildTicks) : 0;
    const label = state.wave === 0 ? STRINGS.callFirstWave : STRINGS.callWave;
    setText(this.call, `${label} (N)${bonus > 0 ? ` +${bonus}` : ''}`);
    this.call.disabled = !building;
    this.call.classList.toggle('waiting', building && state.buildTicks < 0);

    for (const [value, node] of this.speeds) {
      node.ariaPressed = String(!paused && value === speed);
    }
    if (this.shownPaused !== paused) {
      this.shownPaused = paused;
      this.pause.replaceChildren(icon(paused ? 'play' : 'pause'));
      this.pause.ariaPressed = String(paused);
      this.pause.title = this.pause.ariaLabel = paused ? STRINGS.resume : STRINGS.pause;
    }
  }
}

function resource(name: IconName, label: string, value: HTMLElement): HTMLElement {
  const node = el('div', `resource ${name}`, icon(name), value);
  node.title = label;
  node.ariaLabel = label;
  return node;
}

function flash(node: HTMLElement): void {
  node.animate([{ background: '#d8382c' }, { background: '#1f2330' }], 600);
}
