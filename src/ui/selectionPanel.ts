import { ENEMIES } from '../data/enemies.ts';
import { STRINGS } from '../data/strings.ts';
import { getTower } from '../data/towers.ts';
import type { TowerData } from '../data/types.ts';
import { findEnemy } from '../sim/pools.ts';
import { enemyPortrait, towerPortrait } from '../render/portraits.ts';
import { findTower } from '../sim/rules.ts';
import type { RunState, Tower } from '../sim/state.ts';
import type { Portraits, UiContext } from './context.ts';
import { el, Keyed, picture, setText } from './dom.ts';

const { stats: LABELS } = STRINGS;
const short = (n: number) => String(Math.round(n * 10) / 10);

export const towerDps = (data: TowerData, tier: number) =>
  data.tiers[tier - 1]!.damage / data.tiers[tier - 1]!.interval;

/** Name and value pairs of a tower tier. Shared with the command card's tooltips. */
export function towerStats(data: TowerData, tier: number): [string, string][] {
  const { damage, interval, range } = data.tiers[tier - 1]!;
  const rows: [string, string][] = [
    [LABELS.damage, `${short(damage)} ${STRINGS.damageTypes[data.damageType]}`],
    [LABELS.rate, `${short(interval)}s`],
    [LABELS.dps, short(towerDps(data, tier))],
    [LABELS.range, short(range)],
  ];
  if (data.projectile.splash > 0) rows.push([LABELS.splash, short(data.projectile.splash)]);
  if (data.slowAura) rows.push([LABELS.slow, `${Math.round(data.slowAura[tier - 1]! * 100)}%`]);
  return rows;
}

/** Center of the bottom panel: details of the selected tower or enemy. */
export class SelectionPanel {
  readonly node = el('div', 'selection inset');
  private readonly content = new Keyed(this.node);
  private readonly portraits: Portraits;
  /** Values that change while the same unit stays selected. */
  private readonly live = new Map<string, HTMLElement>();
  private readonly healthFill = el('div', 'fill');

  constructor(portraits: Portraits) {
    this.portraits = portraits;
  }

  update({ world, interaction }: UiContext): void {
    const { state, map } = world;
    const { selection } = interaction;
    if (selection?.kind === 'tower') {
      const tower = findTower(state, selection.uid);
      if (tower) return this.showTower(tower);
    } else if (selection) {
      const slot = findEnemy(state.enemies, selection.uid);
      if (slot !== -1) return this.showEnemy(state, slot);
    }
    const hint = state.towers.length === 0 ? STRINGS.hintBuild : STRINGS.hintSelect;
    this.content.update(`none/${hint}`, () => [
      el(
        'div',
        'about-map',
        el('p', 'overline', STRINGS.subtitle),
        el('h1', '', map.name),
        el('p', 'tagline', hint),
      ),
    ]);
  }

  private showTower(tower: Tower): void {
    const data = getTower(tower.type);
    this.content.update(`tower/${tower.uid}/${tower.tier}`, () => [
      picture(this.portraits.get(towerPortrait(tower.type, tower.tier))!, 'portrait'),
      el(
        'div',
        'details',
        el('h2', '', data.name, el('span', 'tier', STRINGS.tier(tower.tier))),
        this.table([...towerStats(data, tower.tier), [LABELS.kills, '0'], [LABELS.dealt, '0']]),
        el('p', 'description', data.description),
      ),
    ]);
    this.set(LABELS.kills, String(tower.kills));
    this.set(LABELS.dealt, String(Math.round(tower.damageDealt)));
  }

  private showEnemy({ enemies }: RunState, slot: number): void {
    const data = ENEMIES[enemies.type[slot]!]!;
    this.content.update(`enemy/${enemies.uid[slot]}`, () => [
      picture(this.portraits.get(enemyPortrait(data.id))!, 'portrait hostile'),
      el(
        'div',
        'details',
        el('h2', '', data.name, el('span', 'tier', data.faction)),
        el('div', 'health', this.healthFill, this.cell(LABELS.health, '')),
        this.table([
          [LABELS.armor, ''],
          [LABELS.speed, ''],
          [LABELS.bounty, String(enemies.bounty[slot])],
          [LABELS.lives, String(data.livesCost)],
        ]),
        el('p', 'description', data.description),
      ),
    ]);
    const [hp, maxHp] = [Math.max(enemies.hp[slot]!, 0), enemies.maxHp[slot]!];
    this.set(LABELS.health, `${Math.ceil(hp)} / ${Math.ceil(maxHp)}`);
    this.healthFill.style.width = `${(hp / maxHp) * 100}%`;
    const bonus = enemies.bonusArmor[slot]!;
    const armor = `${STRINGS.armorTypes[data.armorType]} ${data.armor}`;
    this.set(LABELS.armor, bonus > 0 ? `${armor} +${bonus}` : armor);
    const slow = enemies.slow[slot]!;
    const speed = short(data.speed * (1 - slow));
    this.set(LABELS.speed, slow > 0 ? `${speed} (-${Math.round(slow * 100)}%)` : speed);
  }

  private table(rows: [string, string][]): HTMLElement {
    return el(
      'dl',
      'stats',
      ...rows.map(([label, value]) => el('div', '', el('dt', '', label), this.cell(label, value))),
    );
  }

  private cell(label: string, value: string): HTMLElement {
    const node = el(label === LABELS.health ? 'span' : 'dd', '', value);
    this.live.set(label, node);
    return node;
  }

  private set(label: string, value: string): void {
    setText(this.live.get(label)!, value);
  }
}
