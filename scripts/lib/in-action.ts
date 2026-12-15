// README "In action" section: the phone animation and the desktop view side by side, at exactly the same height.
// GitHub drops CSS, so the only lever is each image's width in % of the text column. Equal heights then
// depend on the images' proportions, and the desktop view's height follows the home view's content
// (it grew from 1241 to 1315 px when cards were added, and the two images stopped lining up).
// So the widths are computed from the real image sizes, and rewritten by `npm run gallery` (hence by the
// "README images" workflow) each time the images change. check-consistency.ts checks them (check 11).
import { readFileSync, writeFileSync } from 'node:fs';
import { READMES } from './gallery.ts';

const root = new URL('../../', import.meta.url);
const PHONE = { en: 'demo-interactions.webp', fr: 'demo-interactions-fr.webp' } as const;
const DESKTOP = 'preview-desktop.png';
/* Room taken by both images together, in % of the column: the rest is for the space between them,
   so they stay on one line down to a phone's width */
const TOTAL = 97;

/* Width and height read from the file header (PNG, or WebP whether simple, lossless or extended/animated) */
export function imageSize(path: string): { width: number; height: number } {
  const b = readFileSync(new URL(`docs/images/${path}`, root));
  if (b.toString('latin1', 1, 4) === 'PNG') return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const chunk = b.toString('latin1', 12, 16);
    if (chunk === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (chunk === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
    }
    if (chunk === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  }
  throw new Error(`docs/images/${path}: unknown image format`);
}

/* Widths (in %) that give both images the same height: width / aspect ratio is the same for both */
export function inActionWidths(lang: keyof typeof READMES): { phone: string; desktop: string } {
  const ratio = (p: string) => { const s = imageSize(p); return s.width / s.height; };
  const rp = ratio(PHONE[lang]), rd = ratio(DESKTOP);
  const phone = Math.round((TOTAL * rp) / (rp + rd) * 100) / 100;
  return { phone: `${phone}%`, desktop: `${Math.round((TOTAL - phone) * 100) / 100}%` };
}

/* The <img> tags of the section and their current widths */
const tag = (file: string) => new RegExp(`(<img src="[^"]*/${file.replace('.', '\\.')}"[^>]*?\\swidth=")([^"]*)(")`);
export function currentWidths(readme: string, lang: keyof typeof READMES): { phone?: string; desktop?: string } {
  return { phone: readme.match(tag(PHONE[lang]))?.[2], desktop: readme.match(tag(DESKTOP))?.[2] };
}

/* Rewrites the widths in both READMEs; returns true if one changed */
export function updateInAction(): boolean {
  let changed = false;
  for (const [lang, name] of Object.entries(READMES) as [keyof typeof READMES, string][]) {
    const file = new URL(name, root);
    const readme = readFileSync(file, 'utf8');
    const w = inActionWidths(lang);
    if (!currentWidths(readme, lang).phone || !currentWidths(readme, lang).desktop) throw new Error(`${name}: the "In action" images (${PHONE[lang]}, ${DESKTOP}) with a width="…%" are gone`);
    const fresh = readme.replace(tag(PHONE[lang]), `$1${w.phone}$3`).replace(tag(DESKTOP), `$1${w.desktop}$3`);
    if (fresh !== readme) { writeFileSync(file, fresh); changed = true; }
  }
  return changed;
}
