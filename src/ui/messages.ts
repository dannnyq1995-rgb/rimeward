import { el } from './dom.ts';

const MAX_TOASTS = 4;

/** Short notices: a large banner for waves, small lines for everything else. */
export class Messages {
  readonly node = el('div', 'messages');
  private readonly banner = el('div', 'banner');
  private readonly toasts = el('div', 'toasts');

  constructor() {
    this.toasts.setAttribute('role', 'status');
    this.node.append(this.banner, this.toasts);
  }

  announce(text: string): void {
    this.banner.replaceChildren(el('span', '', text));
  }

  /** Repeats of the newest line restart it instead of stacking up. */
  notify(text: string, tone: 'plain' | 'good' | 'bad' = 'plain'): void {
    const newest = this.toasts.lastElementChild;
    if (newest?.textContent === text) newest.remove();
    const line = el('p', tone, text);
    line.addEventListener('animationend', () => line.remove());
    this.toasts.append(line);
    while (this.toasts.childElementCount > MAX_TOASTS) this.toasts.firstElementChild!.remove();
  }

  clear(): void {
    this.banner.replaceChildren();
    this.toasts.replaceChildren();
  }
}
