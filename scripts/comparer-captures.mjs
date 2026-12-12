// Avant/après : compare les captures du vrai Home Assistant d'une PR avec celles de main.
// Lancer : node scripts/comparer-captures.mjs <captures de main> <captures de la PR> <dossier de sortie>
// Pour chaque capture qui a changé, écrit une image « avant | après » (zones changées voilées de rouge) dans le dossier de sortie,
// et comparaison.json : { changees: [{ fichier, image, part }], nouvelles: [...], identiques }.
// Petites différences ignorées (heure affichée, lecture en cours) : moins de 0,4 % de l'image.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [reference, pr, sortie] = process.argv.slice(2);
if (!sortie) { console.error('Usage : node scripts/comparer-captures.mjs <main> <pr> <sortie>'); process.exit(1); }
mkdirSync(sortie, { recursive: true });
const lireListe = (d) => (existsSync(join(d, 'captures.json')) ? JSON.parse(readFileSync(join(d, 'captures.json'), 'utf8')).captures : []);
const avant = new Map(lireListe(reference).map((c) => [c.fichier, c]));
const apres = lireListe(pr);
const SEUIL = 0.004;

// Exécuté dans la page : compare deux images, dessine « avant | après » et entoure les zones changées
async function comparer({ a, b }) {
  const charger = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const [ia, ib] = await Promise.all([charger(a), charger(b)]);
  const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
  const pixels = (img) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
  const pa = pixels(ia), pb = pixels(ib);
  const CASE = 24, cw = Math.ceil(w / CASE), ch = Math.ceil(h / CASE), cases = new Uint32Array(cw * ch);
  let differents = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]) > 60) { differents++; cases[Math.floor(y / CASE) * cw + Math.floor(x / CASE)]++; }
  }
  const part = differents / (w * h);
  if (part < 0.004) return { part };
  const ech = Math.min(1, 900 / w), marge = 24, entete = 46;
  const c = new OffscreenCanvas(Math.round(w * ech) * 2 + marge * 3, Math.round(h * ech) + entete + marge);
  const x = c.getContext('2d');
  x.fillStyle = '#16181d'; x.fillRect(0, 0, c.width, c.height);
  x.font = '600 22px system-ui, sans-serif'; x.fillStyle = '#c9ced8';
  x.fillText('Avant (main)', marge, 31); x.fillText('Après (cette PR)', marge * 2 + Math.round(w * ech), 31);
  x.drawImage(ia, marge, entete, Math.round(ia.width * ech), Math.round(ia.height * ech));
  const ox = marge * 2 + Math.round(w * ech);
  x.drawImage(ib, ox, entete, Math.round(ib.width * ech), Math.round(ib.height * ech));
  x.fillStyle = 'rgba(255,45,85,.22)'; // zones changées, en léger voile rouge sur « après »
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    if (cases[j * cw + i] > CASE * CASE * 0.04) x.fillRect(ox + i * CASE * ech, entete + j * CASE * ech, CASE * ech + 0.5, CASE * ech + 0.5);
  }
  const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.82 });
  const octets = new Uint8Array(await blob.arrayBuffer());
  let bin = ''; for (let i = 0; i < octets.length; i += 0x8000) bin += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return { part, image: btoa(bin) };
}

const navigateur = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await navigateur.newPage();
const resultat = { changees: [], nouvelles: [], identiques: 0, reference: avant.size > 0 };
const url = (d, f) => `data:image/jpeg;base64,${readFileSync(join(d, f)).toString('base64')}`;
for (const c of apres) {
  if (!avant.has(c.fichier) || !existsSync(join(reference, c.fichier))) { resultat.nouvelles.push(c); continue; }
  const r = await page.evaluate(comparer, { a: url(reference, c.fichier), b: url(pr, c.fichier) });
  if (!r.image) { resultat.identiques++; continue; }
  const image = `avant-apres-${c.fichier}`;
  writeFileSync(join(sortie, image), Buffer.from(r.image, 'base64'));
  resultat.changees.push({ ...c, image, part: Math.round(r.part * 1000) / 10 });
}
await navigateur.close();
writeFileSync(join(sortie, 'comparaison.json'), JSON.stringify(resultat, null, 1));
console.log(`Avant/après : ${resultat.changees.length} captures changées, ${resultat.identiques} identiques, ${resultat.nouvelles.length} nouvelles`);
