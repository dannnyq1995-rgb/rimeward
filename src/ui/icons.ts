/** Hand-drawn SVG icons on a 24x24 grid. */
const PATHS = {
  gold: `<circle cx="12" cy="12" r="9" fill="#e9b23c" stroke="#7a4e10" stroke-width="1.6"/>
    <circle cx="12" cy="12" r="6.2" fill="none" stroke="#fbe08a" stroke-width="1.2"/>
    <path d="M8.5 14.5v-5l2 2 1.5-3 1.5 3 2-2v5z" fill="#7a4e10"/>`,
  essence: `<path d="M12 2 18.5 9 12 22 5.5 9z" fill="#4fb7e8" stroke="#124a6e" stroke-width="1.5"/>
    <path d="M12 2 9 9l3 13M5.5 9h13M12 2l3 7-3 13" fill="none" stroke="#d3f4ff" stroke-width="1"/>`,
  embers: `<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"
      fill="#f0702a" stroke="#70200a" stroke-width="1.5"/>
    <path d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5z" fill="#ffd56b"/>`,
  lives: `<path d="M12 2 20 5v7c0 5-4 8-8 10-4-2-8-5-8-10V5z" fill="#b83a3f" stroke="#4d1015"
      stroke-width="1.5"/>
    <path d="M12 5v14M7 10h10" stroke="#f7d9a6" stroke-width="2"/>`,
  wave: `<path d="M6 2v20" stroke="#6b4a34" stroke-width="2.2"/>
    <path d="M7 3h12l-3 5 3 5H7z" fill="#7d86d8" stroke="#2b2f66" stroke-width="1.5"/>`,
  pause: `<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>`,
  play: `<path d="M7 4l13 8-13 8z" fill="currentColor"/>`,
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
