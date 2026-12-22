export type TilePoint = readonly [col: number, row: number];

/** Colors are 0xRRGGBB. */
export interface MapPalette {
  fog: number;
  ground: number;
  groundStrokes: readonly number[];
  groundShade: number;
  road: number;
  roadEdge: number;
  cobbles: readonly number[];
  rock: number;
  rockTop: number;
  foliage: readonly number[];
  bark: number;
  keyLight: number;
  skyLight: number;
  bounceLight: number;
}

export interface MapData {
  id: string;
  name: string;
  tagline: string;
  cols: number;
  rows: number;
  /** Lane from the spawn to the gate. May start and end outside the grid. */
  waypoints: readonly TilePoint[];
  roadWidth: number;
  /** Seed for scenery only. It has no effect on the simulation. */
  scenerySeed: number;
  palette: MapPalette;
}
