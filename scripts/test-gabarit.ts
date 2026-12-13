// Vérifie que « npm run nouvelle-card » marche toujours, sur une copie du projet :
// la card créée se construit, s'affiche, passe ses tests et la vérification de cohérence, et a son éditeur ; « --retirer » remet tout comme avant.
// Utile quand le gabarit, le catalogue, le configurateur du site ou la démo changent.
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const source = new URL('../', import.meta.url).pathname;
const copie = mkdtempSync(join(tmpdir(), 'glasshaus-gabarit-'));
const fichiers = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: source, encoding: 'utf8' }).split('\n').filter(Boolean);
for (const f of fichiers) cpSync(join(source, f), join(copie, f), { recursive: true });
symlinkSync(join(source, 'node_modules'), join(copie, 'node_modules'), 'dir');
const avant = Object.fromEntries(fichiers.map((f) => [f, readFileSync(join(copie, f))]));

const lancer = (script, args = [], env = {}) => execFileSync(process.execPath, [join(copie, 'scripts', script), ...args],
  { cwd: copie, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, ...env }, encoding: 'utf8' });
let ok = false;
try {
  lancer('nouvelle-card.ts', ['essai-gabarit', '--nom', "L'essai", '--description', 'Card créée par le test du gabarit', '--domaine', 'switch']);
  lancer('check.ts');
  lancer('check-coherence.ts');
  lancer('build-site.ts');
  const r = lancer('test-cards.ts', [], { CARTES: 'glasshaus-essai-gabarit-card', RAPPORT: '', CAPTURES: '' });
  lancer('nouvelle-card.ts', ['--retirer', 'essai-gabarit']);
  const changes = fichiers.filter((f) => !readFileSync(join(copie, f)).equals(avant[f]));
  if (changes.length) throw new Error(`« --retirer » n'a pas tout remis comme avant : ${changes.join(', ')}`);
  console.log(`✓ Gabarit : card créée, construite et testée (${r.trim().replace(/^✓ /, '')}), puis retirée sans trace`);
  ok = true;
} catch (e) {
  console.error(`✗ Gabarit « nouvelle card » : ${e.message.split('\n')[0]}`);
} finally {
  rmSync(copie, { recursive: true, force: true });
}
process.exit(ok ? 0 : 1);
