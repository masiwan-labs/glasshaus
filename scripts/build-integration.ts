// Assembles the Home Assistant integration (custom_components/glasshaus/) and its release archive, dist/glasshaus.zip.
// The Python files are committed; the cards (dist/glasshaus.js) and the themes are copied next to them here,
// never committed. HACS downloads dist/glasshaus.zip from the release and unpacks it into custom_components/glasshaus/.
// Run after build-cards.ts and build-themes.ts (npm run build does it in that order).
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const integration = new URL('custom_components/glasshaus/', root);
const zip = new URL('dist/glasshaus.zip', root).pathname;

const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const manifest = JSON.parse(readFileSync(new URL('manifest.json', integration), 'utf8'));
if (manifest.version !== pkg.version) {
  console.error(`custom_components/glasshaus/manifest.json says ${manifest.version}, package.json ${pkg.version}: they must match`);
  process.exit(1);
}

for (const dir of ['frontend/', 'themes/']) {
  rmSync(new URL(dir, integration), { recursive: true, force: true });
  mkdirSync(new URL(dir, integration), { recursive: true });
}
cpSync(new URL('dist/glasshaus.js', root), new URL('frontend/glasshaus.js', integration));
cpSync(new URL('themes/glasshaus-themes.yaml', root), new URL('themes/glasshaus-themes.yaml', integration));

// The archive holds the integration's files at its root (manifest.json first level), as HACS expects with zip_release.
rmSync(zip, { force: true });
execFileSync('zip', ['-q', '-r', '-X', zip, '.', '-x', '*__pycache__*', '*.pyc'], { cwd: integration.pathname, stdio: 'inherit' });
console.log(`dist/glasshaus.zip: integration ${manifest.version} with the cards and the themes`);
