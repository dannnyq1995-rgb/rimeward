/** Scans everything that ships for names from other games and for unrecorded asset files. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { FORBIDDEN_NAMES } from './denylist.ts';

const ROOT = join(import.meta.dirname, '../..');
const SHIPPED = ['src', 'public', 'index.html'];
const TEXT = new Set(['.ts', '.css', '.html', '.json', '.svg', '.txt', '.glsl', '.md', '.gltf']);
const NOT_ASSETS = new Set(['.gitkeep', 'manifest.json']);

function listFiles(path: string): string[] {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return [path];
  return readdirSync(path).flatMap((name) => listFiles(join(path, name)));
}

const pattern = new RegExp(`\\b(${FORBIDDEN_NAMES.join('|')})\\b`, 'i');
const licenses = readFileSync(join(ROOT, 'ASSET_LICENSES.md'), 'utf8');
const problems: string[] = [];
const files = SHIPPED.flatMap((entry) => listFiles(join(ROOT, entry)));

for (const file of files) {
  const name = relative(ROOT, file);
  const pathHit = pattern.exec(name);
  if (pathHit) problems.push(`${name}: forbidden name "${pathHit[0]}" in the file path`);

  if (TEXT.has(extname(file))) {
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        const hit = pattern.exec(line);
        if (hit) problems.push(`${name}:${i + 1}: forbidden name "${hit[0]}"`);
      });
  }

  const base = name.split('/').at(-1) ?? '';
  if (name.startsWith('public/') && !NOT_ASSETS.has(base) && !licenses.includes(name)) {
    problems.push(`${name}: not recorded in ASSET_LICENSES.md`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Originality audit clean: ${files.length} files, ${FORBIDDEN_NAMES.length} names.`);
