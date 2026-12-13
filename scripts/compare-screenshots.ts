// Before/after: compares a PR's real Home Assistant screenshots with main's.
// Run: node scripts/compare-screenshots.ts <main screenshots> <PR screenshots> <output folder>
// For each screenshot that changed, writes a "before | after" image (changed areas veiled in red) in the output folder,
// and comparison.json: { changed: [{ file, image, part }], added: [...], identical }.
// Small differences are ignored (displayed time, media playing): less than 0.4% of the image.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [reference, pr, output] = process.argv.slice(2);
if (!output) { console.error('Usage: node scripts/compare-screenshots.ts <main> <pr> <output>'); process.exit(1); }
mkdirSync(output, { recursive: true });
const readList = (d) => (existsSync(join(d, 'screenshots.json')) ? JSON.parse(readFileSync(join(d, 'screenshots.json'), 'utf8')).screenshots : []);
const before = new Map(readList(reference).map((c) => [c.file, c]));
const after = readList(pr);
const THRESHOLD = 0.004;

// Run in the page: compares two images, draws "before | after" and outlines the changed areas
async function compare({ a, b }) {
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const [ia, ib] = await Promise.all([load(a), load(b)]);
  const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
  const pixels = (img) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
  const pa = pixels(ia), pb = pixels(ib);
  const CASE = 24, cw = Math.ceil(w / CASE), ch = Math.ceil(h / CASE), cases = new Uint32Array(cw * ch);
  let different = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]) > 60) { different++; cases[Math.floor(y / CASE) * cw + Math.floor(x / CASE)]++; }
  }
  const part = different / (w * h);
  if (part < 0.004) return { part };
  const failed = Math.min(1, 900 / w), margin = 24, header = 46;
  const c = new OffscreenCanvas(Math.round(w * failed) * 2 + margin * 3, Math.round(h * failed) + header + margin);
  const x = c.getContext('2d');
  x.fillStyle = '#16181d'; x.fillRect(0, 0, c.width, c.height);
  x.font = '600 22px system-ui, sans-serif'; x.fillStyle = '#c9ced8';
  x.fillText('Before (main)', margin, 31); x.fillText('After (this PR)', margin * 2 + Math.round(w * failed), 31);
  x.drawImage(ia, margin, header, Math.round(ia.width * failed), Math.round(ia.height * failed));
  const ox = margin * 2 + Math.round(w * failed);
  x.drawImage(ib, ox, header, Math.round(ib.width * failed), Math.round(ib.height * failed));
  x.fillStyle = 'rgba(255,45,85,.22)'; // changed areas, as a light red veil on "after"
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    if (cases[j * cw + i] > CASE * CASE * 0.04) x.fillRect(ox + i * CASE * failed, header + j * CASE * failed, CASE * failed + 0.5, CASE * failed + 0.5);
  }
  const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.82 });
  const octets = new Uint8Array(await blob.arrayBuffer());
  let bin = ''; for (let i = 0; i < octets.length; i += 0x8000) bin += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return { part, image: btoa(bin) };
}

const chrome = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await chrome.newPage();
const result = { changed: [], added: [], identical: 0, reference: before.size > 0 };
const url = (d, f) => `data:image/jpeg;base64,${readFileSync(join(d, f)).toString('base64')}`;
for (const c of after) {
  if (!before.has(c.file) || !existsSync(join(reference, c.file))) { result.added.push(c); continue; }
  const r = await page.evaluate(compare, { a: url(reference, c.file), b: url(pr, c.file) });
  if (!r.image) { result.identical++; continue; }
  const image = `before-after-${c.file}`;
  writeFileSync(join(output, image), Buffer.from(r.image, 'base64'));
  result.changed.push({ ...c, image, part: Math.round(r.part * 1000) / 10 });
}
await chrome.close();
writeFileSync(join(output, 'comparison.json'), JSON.stringify(result, null, 1));
console.log(`Before/after: ${result.changed.length} screenshots changed, ${result.identical} identical, ${result.added.length} new`);
