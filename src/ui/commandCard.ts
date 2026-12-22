import { CARD_ACTIONS, DEFAULT_KEYMAP, keyLabel } from '../data/keymap.ts';
import { STRINGS } from '../data/strings.ts';
import { getTower, TOWERS } from '../data/towers.ts';
import { towerPortrait } from '../render/portraits.ts';
import { sellRefund, upgradeCost } from '../sim/economy.ts';
import { findTower } from '../sim/rules.ts';
import type { Tower } from '../sim/state.ts';
import type { Portraits, UiContext } from './context.ts';
import { button, el, Keyed, picture } from './dom.ts';
import { icon } from './icons.ts';
import { towerDps, towerStats } from './selectionPanel.ts';

interface Entry {
  /** Changes whenever the slot has to be redrawn. */
  key: string;
  picture: () => Element;
  title: string;
  text: string;
  stats?: [string, string][];
  cost?: number;
  affordable: boolean;
  active?: boolean;
  use(): void;
}

const SELL_SLOT = 11;

/** Bottom right 4x3 grid: the build menu, or the selected tower's commands. */
export class CommandCard {
  readonly node = el('div', 'command-card');
  readonly tooltip = el('div', 'tooltip framed');
  private readonly slots: { frame: Keyed; entry: Entry | undefined }[];
  private readonly tip = new Keyed(this.tooltip);
  private readonly portraits: Portraits;
  private hovered: number | undefined;

  constructor(portraits: Portraits) {
    this.portraits = portraits;
    this.node.ariaLabel = STRINGS.commandCard;
    this.tooltip.hidden = true;
    this.slots = CARD_ACTIONS.map((_, i) => {
      const frame = el('div', 'card-slot');
      frame.addEventListener('pointerenter', () => (this.hovered = i));
      frame.addEventListener('pointerleave', () => (this.hovered = undefined));
      this.node.append(frame);
      return { frame: new Keyed(frame), entry: undefined };
    });
  }

  /** Runs a slot's command. Returns false for an empty slot. */
  use(slot: number): boolean {
    const entry = this.slots[slot]?.entry;
    entry?.use();
    return entry !== undefined;
  }

  update(ctx: UiContext): void {
    const { selection } = ctx.interaction;
    const tower =
      selection?.kind === 'tower' ? findTower(ctx.world.state, selection.uid) : undefined;
    const entries = tower ? this.towerEntries(ctx, tower) : this.buildEntries(ctx);
    this.slots.forEach((slot, i) => {
      const entry = entries.get(i);
      slot.entry = entry;
      const key = entry ? `${entry.key}/${entry.cost}/${entry.affordable}/${entry.active}` : '';
      slot.frame.update(key || 'empty', () => this.drawSlot(i, entry));
    });
    this.showTooltip();
  }

  private buildEntries({ world, interaction }: UiContext): Map<number, Entry> {
    return new Map(
      TOWERS.map((data, i): [number, Entry] => [
        i,
        {
          key: data.id,
          picture: () => picture(this.portraits.get(towerPortrait(data.id, 1))!),
          title: data.name,
          text: data.description,
          stats: towerStats(data, 1),
          cost: data.cost,
          affordable: world.state.gold >= data.cost,
          active: interaction.building === data.id,
          use: () => interaction.startBuilding(data.id),
        },
      ]),
    );
  }

  private towerEntries({ world, interaction }: UiContext, tower: Tower): Map<number, Entry> {
    const entries = new Map<number, Entry>();
    const data = getTower(tower.type);
    const cost = upgradeCost(tower.type, tower.tier);
    if (cost !== undefined) {
      const next = tower.tier + 1;
      const before = new Map(towerStats(data, tower.tier));
      const gain = Math.round((towerDps(data, next) / towerDps(data, tower.tier) - 1) * 100);
      entries.set(0, {
        key: `upgrade/${tower.type}/${next}`,
        picture: () => picture(this.portraits.get(towerPortrait(tower.type, next))!),
        title: STRINGS.upgradeTo(data.name, next),
        text: `${STRINGS.stats.dps} +${gain}%`,
        stats: towerStats(data, next).map(([label, value]) =>
          before.get(label) === value ? [label, value] : [label, `${before.get(label)} → ${value}`],
        ),
        cost,
        affordable: world.state.gold >= cost,
        use: () => interaction.upgradeSelected(),
      });
    }
    const refund = sellRefund(tower.invested, tower.investedThisPhase);
    entries.set(SELL_SLOT, {
      key: `sell/${refund}`,
      picture: () => icon('sell'),
      title: STRINGS.sell,
      text: STRINGS.sellHint(refund),
      affordable: true,
      use: () => interaction.sellSelected(),
    });
    return entries;
  }

  private drawSlot(index: number, entry: Entry | undefined): Element[] {
    const key = el('kbd', '', keyLabel(DEFAULT_KEYMAP, CARD_ACTIONS[index]!));
    if (!entry) return [key];
    const node = button('card-button', () => this.use(index), entry.picture(), key);
    node.ariaLabel = entry.title;
    node.classList.toggle('too-expensive', !entry.affordable);
    node.classList.toggle('active', entry.active ?? false);
    if (entry.cost !== undefined) node.append(el('span', 'cost', String(entry.cost)));
    return [node];
  }

  private showTooltip(): void {
    const entry = this.hovered === undefined ? undefined : this.slots[this.hovered]!.entry;
    this.tooltip.hidden = !entry;
    if (!entry) return;
    this.tip.update(`${entry.key}/${entry.affordable}`, () => {
      const title = el('h3', '', entry.title);
      if (entry.cost !== undefined) {
        const price = el('span', entry.affordable ? 'price' : 'price missing', icon('gold'));
        price.append(String(entry.cost));
        title.append(price);
      }
      const rows = (entry.stats ?? []).map(([label, value]) =>
        el('div', '', el('dt', '', label), el('dd', '', value)),
      );
      return [title, el('p', '', entry.text), el('dl', 'stats', ...rows)];
    });
  }
}
