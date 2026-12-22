import type { WaveData } from '../types.ts';

const RUNNER = 'frostling_runner';
const SHAMBLER = 'bone_shambler';
const BRUTE = 'ironhide_brute';
const KNIGHT = 'rimeguard_knight';

/** The first 15 waves. The full campaign has 40 (milestone M3). */
export const frostmereWaves: readonly WaveData[] = [
  { groups: [{ enemy: SHAMBLER, share: 1 }], spacing: 1.5 },
  {
    groups: [
      { enemy: SHAMBLER, share: 2 },
      { enemy: RUNNER, share: 1 },
    ],
    spacing: 1.3,
  },
  { groups: [{ enemy: RUNNER, share: 1 }], spacing: 0.7 },
  {
    groups: [
      { enemy: BRUTE, share: 1 },
      { enemy: SHAMBLER, share: 4 },
    ],
    spacing: 1.3,
  },
  {
    groups: [
      { enemy: SHAMBLER, share: 1 },
      { enemy: RUNNER, share: 1 },
    ],
    spacing: 0.8,
    mixed: true,
  },
  {
    groups: [
      { enemy: BRUTE, share: 2 },
      { enemy: RUNNER, share: 3 },
    ],
    spacing: 1.2,
  },
  {
    groups: [
      { enemy: KNIGHT, share: 1 },
      { enemy: SHAMBLER, share: 4 },
    ],
    spacing: 0.9,
    mixed: true,
  },
  { groups: [{ enemy: RUNNER, share: 1 }], spacing: 0.4 },
  {
    groups: [
      { enemy: KNIGHT, share: 1 },
      { enemy: BRUTE, share: 2 },
      { enemy: SHAMBLER, share: 2 },
    ],
    spacing: 1.2,
    mixed: true,
  },
  { groups: [{ enemy: BRUTE, share: 1 }], spacing: 1.4 },
  {
    groups: [
      { enemy: SHAMBLER, share: 1 },
      { enemy: RUNNER, share: 1 },
    ],
    spacing: 0.4,
    mixed: true,
  },
  {
    groups: [
      { enemy: KNIGHT, share: 1 },
      { enemy: RUNNER, share: 2 },
    ],
    spacing: 0.7,
    mixed: true,
  },
  {
    groups: [
      { enemy: KNIGHT, share: 1 },
      { enemy: SHAMBLER, share: 2 },
    ],
    spacing: 0.8,
    mixed: true,
  },
  {
    groups: [
      { enemy: BRUTE, share: 1 },
      { enemy: KNIGHT, share: 1 },
      { enemy: SHAMBLER, share: 1 },
      { enemy: RUNNER, share: 1 },
    ],
    spacing: 0.8,
    mixed: true,
  },
  {
    groups: [
      { enemy: BRUTE, share: 2 },
      { enemy: KNIGHT, share: 1 },
    ],
    spacing: 1,
    mixed: true,
  },
];
