import './ui/styles/base.css';
import './ui/styles/hud.css';
import './ui/styles/panels.css';
import './ui/styles/screens.css';
import { runBenchmark } from './app/bench.ts';
import { Game } from './app/game.ts';
import { parseLaunchOptions } from './app/launchOptions.ts';
import { installTestHooks } from './app/testHooks.ts';
import { STRINGS } from './data/strings.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

if (canvas.ownerDocument.createElement('canvas').getContext('webgl2')) {
  if (import.meta.env.DEV) {
    // Kept out of the production build together with zod.
    const { validateContent } = await import('./data/schema.ts');
    validateContent();
  }
  const options = parseLaunchOptions(window.location.search);
  const game = new Game(canvas, ui, options);
  if (options.test) installTestHooks(game);
  game.start();
  if (options.bench) runBenchmark(game, options.benchSeconds);
} else {
  ui.textContent = STRINGS.webglMissing;
  ui.classList.add('fatal');
}
