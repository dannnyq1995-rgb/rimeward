/** npm run check: runs all pre-commit checks at the same time and reports them in order. */
import { spawn } from 'node:child_process';

const CHECKS = ['typecheck', 'lint', 'test', 'sim:smoke', 'audit'];

function run(script: string): Promise<{ script: string; code: number; output: string }> {
  return new Promise((resolve) => {
    const child = spawn('npm', ['run', '--silent', script], { stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('error', (error) => resolve({ script, code: 1, output: String(error) }));
    child.on('close', (code) => resolve({ script, code: code ?? 1, output }));
  });
}

const results = await Promise.all(CHECKS.map(run));
for (const { script, code, output } of results) {
  console.log(`\n${code === 0 ? 'PASS' : 'FAIL'}  ${script}\n${output.trimEnd()}`);
}
const failed = results.filter((r) => r.code !== 0).map((r) => r.script);
console.log(failed.length === 0 ? '\nAll checks passed.' : `\nFailed: ${failed.join(', ')}`);
process.exit(failed.length === 0 ? 0 : 1);
