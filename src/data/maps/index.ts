import type { MapData } from '../types.ts';
import { frostmere } from './frostmere.ts';

export const MAPS: Readonly<Record<string, MapData>> = { [frostmere.id]: frostmere };

export function getMap(id: string): MapData {
  const map = MAPS[id];
  if (!map) throw new Error(`Unknown map "${id}". Known maps: ${Object.keys(MAPS).join(', ')}`);
  return map;
}
