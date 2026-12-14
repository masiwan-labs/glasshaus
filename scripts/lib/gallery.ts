// README card gallery, generated from the info files (src/cards/<name>/info.ts): a centred mosaic of thumbnails
// (docs/images/thumbnails/, name and tagline in the image), grouped by use ("group" field of the info),
// each linked to the card's page on the site. 260 px wide: three per row on a computer, one per row on a phone. Written in README.md (English) and README.fr.md (French).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import catalog from '../../src/catalog.ts';
import { pageOf, slugDe } from './docs.ts';
import { fr } from './docs-fr.ts';

const root = new URL('../../', import.meta.url);
const SITE = 'https://glasshaus.masiwan-labs.workers.dev/';
export const START = '<!-- gallery:start -->';
export const END = '<!-- gallery:end -->';
export const READMES = { en: 'README.md', fr: 'README.fr.md' } as const;
const html = (t: string) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const GROUPS = ['Home', 'Devices', 'Setup'];
const RAW = 'https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/';

export function gallery(lang: keyof typeof READMES = 'en'): string {
  const tr = (s: string) => (lang === 'fr' ? fr(s) : s);
  const thumbnail = (c) => {
    const link = SITE + (lang === 'fr' ? 'fr/' : '') + pageOf(c.tag);
    const image = `docs/images/thumbnails/${lang === 'fr' ? 'fr/' : ''}${slugDe(c.tag)}.webp`;
    const text = `${tr(c.name)}: ${tr(c.description)}`;
    return existsSync(new URL(image, root))
      // Absolute address: the Marketplace shows the README outside GitHub, where relative paths don't resolve
      ? `<a href="${link}"><img src="${RAW}${image}" alt="${html(text)}" title="${html(tr(c.name))}" width="260"></a>`
      : `<a href="${link}"><b>${html(tr(c.name))}</b></a>`;
  };
  const blocks = [...GROUPS, ''].map((g) => {
    const cards = catalog.filter((c) => (c.group || '') === g);
    if (!cards.length) return '';
    return `<h3 align="center">${tr(g || 'And also')}</h3>\n<p align="center">\n${cards.map(thumbnail).join('\n')}\n</p>`;
  }).filter(Boolean);
  return `${START}\n<!-- Generated from the card info files by "npm run gallery" (and by the "README images" workflow): do not edit by hand. -->\n${blocks.join('\n\n')}\n${END}`;
}

/* Replaces the gallery in both READMEs; returns true if one changed */
export function updateGallery(): boolean {
  let changed = false;
  for (const [lang, name] of Object.entries(READMES)) {
    const file = new URL(name, root);
    const readme = readFileSync(file, 'utf8');
    const startIdx = readme.indexOf(START), endIdx = readme.indexOf(END);
    if (startIdx < 0 || endIdx < startIdx) throw new Error(`${name}: gallery markers not found (${START} … ${END})`);
    const fresh = readme.slice(0, startIdx) + gallery(lang as keyof typeof READMES) + readme.slice(endIdx + END.length);
    if (fresh !== readme) { writeFileSync(file, fresh); changed = true; }
  }
  return changed;
}
