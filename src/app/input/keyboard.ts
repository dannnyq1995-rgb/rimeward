import { type Action, actionForCode, type Keymap } from '../../data/keymap.ts';

export class Keyboard {
  private readonly held = new Set<Action>();

  /** `onPress` returns whether the action applies right now. If not, the browser keeps the key. */
  constructor(keymap: Keymap, onPress: (action: Action) => boolean) {
    window.addEventListener('keydown', (event) => {
      // Alt is not excluded: it is held while rotating, and Alt+Left would leave the page.
      if (event.ctrlKey || event.metaKey) return;
      const action = actionForCode(keymap, event.code);
      if (!action) return;
      if (event.repeat) {
        if (this.held.has(action)) event.preventDefault();
        return;
      }
      if (!onPress(action)) return;
      // F1 and F3 would otherwise open the browser's help and search.
      event.preventDefault();
      this.held.add(action);
    });
    window.addEventListener('keyup', (event) => {
      const action = actionForCode(keymap, event.code);
      if (action) this.held.delete(action);
    });
    // Keys released while another window has focus never send a keyup.
    window.addEventListener('blur', () => this.held.clear());
  }

  isHeld(action: Action): boolean {
    return this.held.has(action);
  }
}
