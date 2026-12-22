/**
 * Structural hash of plain data (objects, arrays, typed arrays, primitives).
 * Object keys are visited in sorted order. Numbers are hashed by their exact bits.
 */
const scratch = new DataView(new ArrayBuffer(8));

class Hasher {
  private a = 0xdeadbeef;
  private b = 0x41c6ce57;

  word(w: number): void {
    this.a = Math.imul(this.a ^ w, 2654435761);
    this.a ^= this.a >>> 15;
    this.b = Math.imul(this.b ^ w, 1597334677);
    this.b ^= this.b >>> 13;
  }

  number(n: number): void {
    scratch.setFloat64(0, n);
    this.word(scratch.getUint32(0));
    this.word(scratch.getUint32(4));
  }

  string(s: string): void {
    this.word(s.length);
    for (let i = 0; i < s.length; i++) this.word(s.charCodeAt(i));
  }

  digest(): string {
    const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
    return hex(this.a) + hex(this.b);
  }
}

function visit(h: Hasher, value: unknown): void {
  if (typeof value === 'number') {
    h.word(1);
    h.number(value);
  } else if (typeof value === 'string') {
    h.word(2);
    h.string(value);
  } else if (typeof value === 'boolean') {
    h.word(value ? 3 : 4);
  } else if (value === null || value === undefined) {
    h.word(5);
  } else if (Array.isArray(value) || ArrayBuffer.isView(value)) {
    const list = value as ArrayLike<unknown>;
    h.word(6);
    h.word(list.length);
    for (let i = 0; i < list.length; i++) visit(h, list[i]);
  } else if (typeof value === 'object') {
    h.word(7);
    const record = value as Record<string, unknown>;
    for (const key of Object.keys(record).sort()) {
      h.string(key);
      visit(h, record[key]);
    }
    h.word(8);
  } else {
    throw new Error(`Simulation state must be plain data, found a ${typeof value}`);
  }
}

export function hashState(value: unknown): string {
  const h = new Hasher();
  visit(h, value);
  return h.digest();
}
