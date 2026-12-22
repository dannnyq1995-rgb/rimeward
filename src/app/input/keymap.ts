/** Everything a key can do. Code asks for actions, never for keys, so keys stay rebindable. */
export type Action =
  | 'panLeft'
  | 'panRight'
  | 'panUp'
  | 'panDown'
  | 'resetRotation'
  | 'speed1'
  | 'speed2'
  | 'speed3'
  | 'togglePause'
  | 'toggleDebug';

/** KeyboardEvent.code values per action. */
export type Keymap = Record<Action, readonly string[]>;

export const DEFAULT_KEYMAP: Keymap = {
  panLeft: ['ArrowLeft'],
  panRight: ['ArrowRight'],
  panUp: ['ArrowUp'],
  panDown: ['ArrowDown'],
  resetRotation: ['Home'],
  speed1: ['F1'],
  speed2: ['F2'],
  speed3: ['F3'],
  togglePause: ['KeyP', 'Escape'],
  toggleDebug: ['F9'],
};

export function actionForCode(keymap: Keymap, code: string): Action | undefined {
  return (Object.keys(keymap) as Action[]).find((action) => keymap[action].includes(code));
}
