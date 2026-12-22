/** Hand-drawn SVG icons on a 24x24 grid. */
const PATHS = {
  gold: `<circle cx="12" cy="12" r="9" fill="#e9b23c" stroke="#7a4e10" stroke-width="1.6"/>
    <circle cx="12" cy="12" r="6.2" fill="none" stroke="#fbe08a" stroke-width="1.2"/>
    <path d="M8.5 14.5v-5l2 2 1.5-3 1.5 3 2-2v5z" fill="#7a4e10"/>`,
  lives: `<path d="M12 2 20 5v7c0 5-4 8-8 10-4-2-8-5-8-10V5z" fill="#b83a3f" stroke="#4d1015"
      stroke-width="1.5"/>
    <path d="M12 5v14M7 10h10" stroke="#f7d9a6" stroke-width="2"/>`,
  wave: `<path d="M6 2v20" stroke="#6b4a34" stroke-width="2.2"/>
    <path d="M7 3h12l-3 5 3 5H7z" fill="#7d86d8" stroke="#2b2f66" stroke-width="1.5"/>`,
  sell: `<circle cx="9.5" cy="14" r="7" fill="#e9b23c" stroke="#7a4e10" stroke-width="1.6"/>
    <circle cx="9.5" cy="14" r="4.4" fill="none" stroke="#fbe08a" stroke-width="1.1"/>
    <path d="M14 8V3h7v7h-5M21 3l-7 7" fill="none" stroke="#9fe39a" stroke-width="2.2"/>`,
  menu: `<path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2.6"/>`,
  pause: `<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>`,
  play: `<path d="M7 4l13 8-13 8z" fill="currentColor"/>`,
  up: `<path d="M12 3l8 9h-5v9H9v-9H4z" fill="#ffd97a" stroke="#6f4716" stroke-width="1.5"/>`,
} as const;

export type IconName = keyof typeof PATHS;

export function icon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon');
  svg.innerHTML = PATHS[name];
  return svg;
}
