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
  | 'cancel'
  | 'callWave'
  | 'upgrade'
  | 'sell'
  | 'nextTower'
  | 'jumpToAlert'
  | 'toggleDebug'
  | CardAction;

/** Slots of the 4x3 command card, row by row. */
export const CARD_ACTIONS = [
  'card0',
  'card1',
  'card2',
  'card3',
  'card4',
  'card5',
  'card6',
  'card7',
  'card8',
  'card9',
  'card10',
  'card11',
] as const;
export type CardAction = (typeof CARD_ACTIONS)[number];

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
  togglePause: ['KeyP'],
  cancel: ['Escape'],
  callWave: ['KeyN'],
  upgrade: ['KeyU'],
  sell: ['Delete'],
  nextTower: ['Tab'],
  jumpToAlert: ['Space'],
  toggleDebug: ['F9'],
  card0: ['KeyQ'],
  card1: ['KeyW'],
  card2: ['KeyE'],
  card3: ['KeyR'],
  card4: ['KeyA'],
  card5: ['KeyS'],
  card6: ['KeyD'],
  card7: ['KeyF'],
  card8: ['KeyZ'],
  card9: ['KeyX'],
  card10: ['KeyC'],
  card11: ['KeyV'],
};

export function actionForCode(keymap: Keymap, code: string): Action | undefined {
  return (Object.keys(keymap) as Action[]).find((action) => keymap[action].includes(code));
}

/** Short name of an action's first key, for buttons and tooltips. */
export function keyLabel(keymap: Keymap, action: Action): string {
  const code = keymap[action][0] ?? '';
  return code
    .replace(/^(Key|Digit|Arrow)/, '')
    .replace('Delete', 'Del')
    .replace('Escape', 'Esc');
}
