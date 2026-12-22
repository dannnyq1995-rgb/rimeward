import type { MapData } from '../../data/types.ts';
import type { LanePath, PathPoint } from '../../sim/path.ts';
import { VisualRandom } from '../noise.ts';
import type { Terrain } from '../scene/ground.ts';

const css = (hex: number, alpha = 1) =>
  `rgba(${(hex >> 16) & 255}, ${(hex >> 8) & 255}, ${hex & 255}, ${alpha})`;

/** Paints the whole map from above: brushed snow, a worn road and half-buried cobbles. */
export function paintGround(
  map: MapData,
  path: LanePath,
  terrain: Terrain,
  pixelWidth: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const scale = pixelWidth / terrain.width;
  canvas.width = pixelWidth;
  canvas.height = Math.round(terrain.depth * scale);
  const ctx = canvas.getContext('2d')!;
  // From here on, draw in world units.
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  ctx.lineCap = 'round';

  const random = new VisualRandom(map.scenerySeed, 'ground');
  paintBase(ctx, map, terrain, random);
  paintRoad(ctx, map, path, random);
  paintDrifts(ctx, map, path, random);
  return canvas;
}

function paintBase(
  ctx: CanvasRenderingContext2D,
  { palette }: MapData,
  { width, depth }: Terrain,
  random: VisualRandom,
): void {
  ctx.fillStyle = css(palette.ground);
  ctx.fillRect(-width / 2, -depth / 2, width, depth);
  const x = () => random.range(-width / 2, width / 2);
  const z = () => random.range(-depth / 2, depth / 2);

  for (let i = 0; i < 90; i++) {
    blob(ctx, x(), z(), random.range(3, 8), palette.groundShade, random.range(0.08, 0.26));
  }
  // Long strokes that roughly follow one direction read as wind-blown snow.
  for (let i = 0; i < 4200; i++) {
    const px = x();
    const pz = z();
    const length = random.range(0.5, 2.6);
    const angle = random.range(-0.45, 0.25);
    ctx.strokeStyle = css(random.pick(palette.groundStrokes), random.range(0.18, 0.55));
    ctx.lineWidth = random.range(0.07, 0.38);
    ctx.beginPath();
    ctx.moveTo(px, pz);
    ctx.quadraticCurveTo(
      px + length * 0.5,
      pz + random.range(-0.3, 0.3),
      px + Math.cos(angle) * length,
      pz + Math.sin(angle) * length,
    );
    ctx.stroke();
  }
}

function paintRoad(
  ctx: CanvasRenderingContext2D,
  { palette, roadWidth }: MapData,
  path: LanePath,
  random: VisualRandom,
): void {
  const half = roadWidth / 2;
  const p: PathPoint = { x: 0, z: 0, dx: 0, dz: 0 };
  const layer = (step: number, draw: (point: PathPoint) => void) => {
    for (let d = 0; d <= path.length; d += step) draw(path.sample(d, p));
  };
  /** Point beside the road's center line. */
  const beside = (point: PathPoint, offset: number) =>
    [point.x - point.dz * offset, point.z + point.dx * offset] as const;

  layer(0.5, (c) => blob(ctx, c.x, c.z, half + 1.7, palette.groundShade, 0.22));
  // Overlapping discs of random size give the road a ragged edge.
  layer(0.22, (c) => {
    const [x, z] = beside(c, random.range(-0.25, 0.25));
    disc(ctx, x, z, half * random.range(0.92, 1.12), css(palette.roadEdge, 0.5));
  });
  layer(0.22, (c) => {
    const [x, z] = beside(c, random.range(-0.2, 0.2));
    disc(ctx, x, z, half * random.range(0.8, 0.94), css(palette.road, 0.6));
  });

  // Cobbles in staggered rows. Some are missing, more so towards the edge.
  let row = 0;
  layer(0.46, (c) => {
    row++;
    for (let offset = -half + 0.25; offset < half - 0.1; offset += 0.5) {
      const across = offset + (row % 2) * 0.25;
      if (random.range(0, 1) < 0.1 + 0.4 * Math.abs(across / half) ** 3) continue;
      const [x, z] = beside(c, across + random.range(-0.05, 0.05));
      cobble(ctx, x, z, Math.atan2(c.dz, c.dx), random.pick(palette.cobbles), random);
    }
  });
}

function cobble(
  ctx: CanvasRenderingContext2D,
  x: number,
  z: number,
  angle: number,
  color: number,
  random: VisualRandom,
): void {
  const w = random.range(0.17, 0.22);
  const h = random.range(0.18, 0.23);
  ctx.save();
  ctx.translate(x, z);
  ctx.rotate(angle + random.range(-0.15, 0.15));
  ctx.fillStyle = 'rgba(52, 46, 58, 0.55)';
  ctx.beginPath();
  ctx.roundRect(-w - 0.03, -h - 0.02, w * 2 + 0.07, h * 2 + 0.08, 0.1);
  ctx.fill();
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.roundRect(-w, -h, w * 2, h * 2, 0.09);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 248, 235, 0.28)';
  ctx.beginPath();
  ctx.roundRect(-w + 0.03, -h + 0.03, w * 1.3, h * 0.8, 0.06);
  ctx.fill();
  ctx.restore();
}

/** Snow blown back over the road's edges. */
function paintDrifts(
  ctx: CanvasRenderingContext2D,
  { palette, roadWidth }: MapData,
  path: LanePath,
  random: VisualRandom,
): void {
  const p: PathPoint = { x: 0, z: 0, dx: 0, dz: 0 };
  for (let d = 0; d < path.length; d += random.range(0.3, 1.1)) {
    path.sample(d, p);
    const side = random.pick([-1, 1]) * (roadWidth / 2) * random.range(0.85, 1.25);
    ctx.save();
    ctx.translate(p.x - p.dz * side, p.z + p.dx * side);
    ctx.rotate(Math.atan2(p.dz, p.dx) + random.range(-0.3, 0.3));
    ctx.fillStyle = css(random.pick(palette.groundStrokes), random.range(0.55, 0.95));
    ctx.beginPath();
    ctx.ellipse(0, 0, random.range(0.3, 1.2), random.range(0.1, 0.3), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function disc(ctx: CanvasRenderingContext2D, x: number, z: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, z, r, 0, Math.PI * 2);
  ctx.fill();
}

function blob(
  ctx: CanvasRenderingContext2D,
  x: number,
  z: number,
  radius: number,
  color: number,
  alpha: number,
): void {
  const gradient = ctx.createRadialGradient(x, z, 0, x, z, radius);
  gradient.addColorStop(0, css(color, alpha));
  gradient.addColorStop(1, css(color, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2);
}
