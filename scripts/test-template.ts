// Checks that `npm run new-card` still works, on a copy of the project:
// the created card builds, renders, passes its tests and the consistency check, and has its editor; `--remove` puts everything back.
// Useful when the template, the catalog, the site configurator or the demo change.
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const source = new URL('../', import.meta.url).pathname;
const copyDir = mkdtempSync(join(tmpdir(), 'glasshaus-template-'));
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: source, encoding: 'utf8' }).split('\n').filter(Boolean);
for (const f of files) cpSync(join(source, f), join(copyDir, f), { recursive: true });
symlinkSync(join(source, 'node_modules'), join(copyDir, 'node_modules'), 'dir');
const before = Object.fromEntries(files.map((f) => [f, readFileSync(join(copyDir, f))]));

const start = (script, args = [], env = {}) => execFileSync(process.execPath, [join(copyDir, 'scripts', script), ...args],
  { cwd: copyDir, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, ...env }, encoding: 'utf8' });
let ok = false;
try {
  start('new-card.ts', ['template-trial', '--name', "Bob's trial", '--description', 'Card created by the template test', '--domain', 'switch']);
  start('check.ts');
  start('check-consistency.ts');
  start('build-site.ts');
  const r = start('test-cards.ts', [], { CARDS_TO_TEST: 'glasshaus-template-trial-card', REPORT: '', SCREENSHOTS: '' });
  start('new-card.ts', ['--remove', 'template-trial']);
  const changes = files.filter((f) => !readFileSync(join(copyDir, f)).equals(before[f]));
  if (changes.length) throw new Error(`"--remove" did not put everything back: ${changes.join(', ')}`);
  console.log(`✓ Template: card created, built and tested (${r.trim().replace(/^✓ /, '')}), then removed without a trace`);
  ok = true;
} catch (e) {
  console.error(`✗ "new card" template: ${e.message.split('\n')[0]}`);
} finally {
  rmSync(copyDir, { recursive: true, force: true });
}
process.exit(ok ? 0 : 1);
