// The text of a GitHub release, from docs/releases/<version>.md: its relative links and images
// become fixed addresses, so an old release keeps its own images: links to the version's tag, images to the current commit
// (the notes come after the tag, often with new images).
// Run: node scripts/release-notes.ts 0.9.0 (prints the text; used by .github/scripts/publish-release-notes.sh)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';

const version = (process.argv[2] || '').replace(/^v/, '');
if (!/^\d+\.\d+\.\d+$/.test(version)) { console.error('Usage: node scripts/release-notes.ts <x.y.z>'); process.exit(1); }

const REPO = 'masiwan-labs/glasshaus';
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim();
const inRepo = (target: string) => posix.join('docs/releases', target);
const relative = (target: string) => !/^([a-z]+:|#|\/)/i.test(target);
const page = (target: string) => `https://github.com/${REPO}/blob/v${version}/${inRepo(target)}`;
const image = (target: string) => `https://raw.githubusercontent.com/${REPO}/${commit}/${inRepo(target)}`;

const text = readFileSync(new URL(`../docs/releases/${version}.md`, import.meta.url), 'utf8');
process.stdout.write(text.split(/(```[\s\S]*?```)/).map((part, i) => (i % 2 ? part : part // code blocks stay as they are
  .replace(/\bsrc="([^"]+)"/g, (all, t) => (relative(t) ? `src="${image(t)}"` : all))
  .replace(/\bhref="([^"]+)"/g, (all, t) => (relative(t) ? `href="${page(t)}"` : all))
  .replace(/(!?)\[([^\]]*)\]\(([^)\s]+)\)/g, (all, bang, label, t) => (relative(t) ? `${bang}[${label}](${(bang ? image : page)(t)})` : all)))).join(''));
