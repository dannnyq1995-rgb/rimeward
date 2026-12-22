import { CanvasTexture, Color, LinearFilter } from 'three';
import { VisualRandom } from '../noise.ts';
import { premultiplied, QuadBatch } from './billboards.ts';

const GLYPHS = '0123456789+';
const CELL = 64;
const CAPACITY = 900;
const MAX_LABELS = 220;
const GLYPH_ADVANCE = 0.56;

const VERTEX = /* glsl */ `
  attribute vec4 aPlace; // xyz, size
  attribute vec4 aColor; // rgb, opacity
  attribute vec4 aGlyph; // index, horizontal offset
  varying vec2 vUv;
  varying vec4 vColor;

  void main() {
    vUv = vec2((aGlyph.x + uv.x) / ${GLYPHS.length}.0, uv.y);
    vColor = aColor;
    vec4 view = viewMatrix * vec4(aPlace.xyz, 1.0);
    view.xy += (position.xy + vec2(aGlyph.y, 0.0)) * aPlace.w;
    gl_Position = projectionMatrix * view;
  }
`;

// The atlas holds the digit's face in red and face plus outline in green.
const FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  varying vec2 vUv;
  varying vec4 vColor;

  void main() {
    vec2 ink = texture2D(uAtlas, vUv).rg;
    float a = ink.g * vColor.a;
    if (a < 0.01) discard;
    ${premultiplied('mix(vec3(0.02, 0.015, 0.03), vColor.rgb, ink.r)', 'a')}
  }
`;

interface Label {
  text: string;
  x: number;
  y: number;
  z: number;
  drift: number;
  size: number;
  color: Color;
  age: number;
  life: number;
}

function glyphAtlas(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL * GLYPHS.length;
  canvas.height = CELL;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = `900 ${CELL * 0.72}px Cinzel, Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = CELL * 0.17;
  [...GLYPHS].forEach((glyph, i) => {
    const x = (i + 0.5) * CELL;
    ctx.strokeStyle = '#0f0';
    ctx.strokeText(glyph, x, CELL * 0.53);
    ctx.fillStyle = '#ff0';
    ctx.fillText(glyph, x, CELL * 0.53);
  });
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

/** Floating damage numbers and gold gains. */
export class Numbers {
  private readonly atlas = { value: glyphAtlas() };
  private readonly batch = new QuadBatch({
    capacity: CAPACITY,
    attributes: ['aPlace', 'aColor', 'aGlyph'],
    vertex: VERTEX,
    fragment: FRAGMENT,
    uniforms: { uAtlas: this.atlas },
    depthTest: false,
  });
  readonly mesh = this.batch.mesh;
  private readonly labels: Label[] = [];
  private readonly random = new VisualRandom(2, 'numbers');

  constructor() {
    this.mesh.renderOrder = 10;
    // The first atlas may have been drawn before the web font arrived.
    void document.fonts.load('900 46px Cinzel').then(() => {
      this.atlas.value.dispose();
      this.atlas.value = glyphAtlas();
    });
  }

  show(text: string, x: number, y: number, z: number, color: number, size: number): void {
    if (this.labels.length === MAX_LABELS) this.labels.shift();
    this.labels.push({
      text,
      x: x + this.random.range(-0.3, 0.3),
      y,
      z,
      drift: this.random.range(-0.5, 0.5),
      size,
      color: new Color(color),
      age: 0,
      life: 0.75 + size * 0.25,
    });
  }

  update(seconds: number): void {
    this.batch.begin();
    for (let i = this.labels.length - 1; i >= 0; i--) {
      const label = this.labels[i]!;
      label.age += seconds;
      const t = label.age / label.life;
      if (t >= 1) this.labels.splice(i, 1);
      else this.draw(label, t);
    }
    this.batch.end();
  }

  clear(): void {
    this.labels.length = 0;
  }

  private draw(label: Label, t: number): void {
    const { text, color } = label;
    const rise = 1.5 * (1 - (1 - t) ** 2);
    // A quick pop at the start, then steady.
    const size = label.size * (t < 0.12 ? 0.6 + t * 5 : 1.2 - Math.min((t - 0.12) * 1.2, 0.2));
    const opacity = Math.min((1 - t) * 2.5, 1);
    for (let i = 0; i < text.length; i++) {
      const quad = this.batch.next();
      if (quad === -1) return;
      const offset = (i - (text.length - 1) / 2) * GLYPH_ADVANCE;
      this.batch.set(0, quad, label.x + label.drift * t, label.y + rise, label.z, size);
      this.batch.set(1, quad, color.r, color.g, color.b, opacity);
      this.batch.set(2, quad, GLYPHS.indexOf(text[i]!), offset, 0, 0);
    }
  }
}
