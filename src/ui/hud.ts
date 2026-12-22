import { STRINGS } from '../data/strings.ts';
import type { MapData } from '../data/types.ts';
import { type Speed, SPEEDS } from '../data/speeds.ts';
import { el, setText } from './dom.ts';
import { icon, type IconName } from './icons.ts';

export interface HudCallbacks {
  setSpeed(speed: Speed): void;
  togglePause(): void;
}

export interface HudState {
  wave: number;
  speed: Speed;
  paused: boolean;
}

const CARD_KEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X', 'C', 'V'];
const CAMPAIGN_WAVES = 40;

/** Top bar and bottom panel. In M0 the frame is real, most of its contents follow in M1. */
export class Hud {
  private readonly wave = el('span', 'value');
  private readonly speedButtons = new Map<Speed, HTMLButtonElement>();
  private readonly pauseButton = el('button', 'stone-button pause');
  private readonly panel: HTMLElement;
  private shownPaused: boolean | undefined;

  constructor(
    root: HTMLElement,
    map: MapData,
    minimap: HTMLCanvasElement,
    callbacks: HudCallbacks,
  ) {
    this.panel = this.buildBottomPanel(map, minimap);
    root.append(this.buildTopBar(callbacks), this.panel);
  }

  /** Height of the bottom panel in CSS pixels. */
  get panelHeight(): number {
    return this.panel.offsetHeight;
  }

  update(state: HudState): void {
    setText(this.wave, `${state.wave} / ${CAMPAIGN_WAVES}`);
    for (const [speed, button] of this.speedButtons) {
      const active = !state.paused && speed === state.speed;
      if (button.ariaPressed !== String(active)) button.ariaPressed = String(active);
    }
    if (this.shownPaused !== state.paused) {
      this.shownPaused = state.paused;
      this.pauseButton.replaceChildren(icon(state.paused ? 'play' : 'pause'));
      this.pauseButton.ariaPressed = String(state.paused);
      this.pauseButton.title = state.paused ? STRINGS.resume : STRINGS.pause;
      this.pauseButton.ariaLabel = this.pauseButton.title;
    }
  }

  private buildTopBar(callbacks: HudCallbacks): HTMLElement {
    const { resources } = STRINGS;
    const pending = () => el('span', 'value', '–');
    const speeds = el('div', 'speeds');
    for (const speed of SPEEDS) {
      const button = el('button', 'stone-button', `${speed}x`);
      button.title = STRINGS.speed(speed);
      button.addEventListener('click', () => callbacks.setSpeed(speed));
      this.speedButtons.set(speed, button);
      speeds.append(button);
    }
    this.pauseButton.addEventListener('click', () => callbacks.togglePause());
    speeds.append(this.pauseButton);

    return el(
      'header',
      'top-bar framed',
      resource('gold', resources.gold, pending()),
      resource('essence', resources.essence, pending()),
      resource('embers', resources.embers, pending()),
      resource('lives', resources.lives, pending()),
      resource('wave', resources.wave, this.wave),
      speeds,
    );
  }

  private buildBottomPanel(map: MapData, minimap: HTMLCanvasElement): HTMLElement {
    minimap.setAttribute('role', 'img');
    minimap.ariaLabel = STRINGS.minimap;
    const card = el('div', 'command-card');
    card.ariaLabel = STRINGS.commandCard;
    for (const key of CARD_KEYS) card.append(el('div', 'card-slot', el('kbd', '', key)));

    return el(
      'footer',
      'bottom-panel framed',
      el('div', 'minimap inset', minimap),
      el(
        'div',
        'selection inset',
        el('p', 'overline', STRINGS.subtitle),
        el('h1', '', map.name),
        el('p', 'tagline', map.tagline),
      ),
      card,
    );
  }
}

function resource(name: IconName, label: string, value: HTMLElement): HTMLElement {
  const node = el('div', `resource ${name}`, icon(name), value);
  node.title = label;
  node.ariaLabel = label;
  return node;
}
