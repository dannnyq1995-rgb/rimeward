import { ENEMIES } from '../data/enemies.ts';
import { STRINGS } from '../data/strings.ts';
import type { MapData } from '../data/types.ts';
import type { SimEvent } from '../sim/events.ts';
import { CommandCard } from './commandCard.ts';
import type { Portraits, UiActions, UiContext } from './context.ts';
import { el } from './dom.ts';
import { Messages } from './messages.ts';
import { Minimap } from './minimap.ts';
import { Screens } from './screens.ts';
import { SelectionPanel } from './selectionPanel.ts';
import { TopBar } from './topBar.ts';
import { WavePreview } from './wavePreview.ts';

/** The whole interface over the playfield. */
export class Hud {
  readonly card: CommandCard;
  readonly screens: Screens;
  readonly messages = new Messages();
  private readonly topBar: TopBar;
  private readonly minimap: Minimap;
  private readonly selection: SelectionPanel;
  private readonly preview: WavePreview;
  private readonly play: HTMLElement;
  private readonly panel: HTMLElement;

  constructor(
    root: HTMLElement,
    map: MapData,
    minimap: HTMLCanvasElement,
    portraits: Portraits,
    /** No graphics card available: tell the player how to change that. */
    softwareRendering: boolean,
    actions: UiActions,
  ) {
    this.topBar = new TopBar(actions);
    this.minimap = new Minimap(map, minimap, (x, z) => actions.moveCamera(x, z));
    this.selection = new SelectionPanel(portraits);
    this.card = new CommandCard(portraits);
    this.preview = new WavePreview(portraits);
    this.screens = new Screens(actions, softwareRendering);
    this.panel = el(
      'footer',
      'bottom-panel framed',
      this.minimap.node,
      this.selection.node,
      this.card.node,
    );
    this.play = el(
      'div',
      'play-ui',
      this.topBar.node,
      this.preview.node,
      this.messages.node,
      this.panel,
      this.card.tooltip,
    );
    root.append(this.play, this.screens.node);
  }

  set playing(value: boolean) {
    this.play.hidden = !value;
  }

  /** Height of the bottom panel in CSS pixels, 0 while hidden. */
  get panelHeight(): number {
    return this.panel.offsetHeight;
  }

  update(now: number, ctx: UiContext, view: readonly { x: number; z: number }[]): void {
    this.topBar.update(ctx);
    this.selection.update(ctx);
    this.card.update(ctx);
    this.preview.update(ctx);
    this.minimap.update(now, ctx, view);
  }

  handle(event: SimEvent): void {
    const { messages } = this;
    switch (event.type) {
      case 'waveStarted':
        return messages.announce(STRINGS.waveStarts(event.wave));
      case 'waveCleared':
        return messages.notify(STRINGS.waveCleared(event.wave, event.bonus), 'good');
      case 'leaked':
        return messages.notify(STRINGS.leaked(ENEMIES[event.enemy]!.name, event.lives), 'bad');
      case 'rejected':
        return messages.notify(STRINGS.rejected[event.reason], 'bad');
    }
  }
}
