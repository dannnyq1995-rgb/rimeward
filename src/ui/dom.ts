type Child = Node | string;

/** Creates an element with a class list and children. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

export function button(
  className: string,
  onClick: () => void,
  ...children: Child[]
): HTMLButtonElement {
  const node = el('button', className, ...children);
  node.type = 'button';
  node.addEventListener('click', () => {
    // Otherwise the next Space or Enter would press it again instead of reaching the game.
    node.blur();
    onClick();
  });
  return node;
}

/** Writes text only when it changed, so idle frames cause no layout work. */
export function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

/** Rebuilds a node's children only when `key` changed since the last call. */
export class Keyed {
  private key: string | undefined;
  readonly node: HTMLElement;

  constructor(node: HTMLElement) {
    this.node = node;
  }

  update(key: string, build: () => Child[]): void {
    if (key === this.key) return;
    this.key = key;
    this.node.replaceChildren(...build());
  }
}

export function picture(source: string, className = ''): HTMLImageElement {
  const node = el('img', className);
  node.src = source;
  node.alt = '';
  node.draggable = false;
  return node;
}
