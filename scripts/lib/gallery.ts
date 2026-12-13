// README card gallery, generated from the info files (src/cards/<name>/info.ts): a mosaic of thumbnails
// (docs/images/thumbnails/, name and tagline in the image), grouped by use ("group" field of the info),
// each linked to the card's page on the site.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import catalog from '../../src/catalog.ts';
import { pageOf, slugDe } from './docs.ts';

const root = new URL('../../', import.meta.url);
const SITE = 'https://glasshaus.masiwan-labs.workers.dev/';
export const START = '<!-- galerie:debut -->';
export const END = '<!-- galerie:fin -->';
const html = (t: string) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const GROUPS = ['Accueil', 'Appareils', 'Mise en place'];

export function gallery(): string {
  const thumbnail = (c) => {
    const link = SITE + pageOf(c.tag);
    const image = `docs/images/thumbnails/${slugDe(c.tag)}.webp`;
    const text = `${c.name} : ${c.description}`;
    return existsSync(new URL(image, root))
      ? `<a href="${link}"><img src="${image}" alt="${html(text)}" title="${html(c.name)}" width="400"></a>`
      : `<a href="${link}"><b>${html(c.name)}</b></a>`;
  };
  const blocs = [...GROUPS, ''].map((g) => {
    const cards = catalog.filter((c) => (c.group || '') === g);
    if (!cards.length) return '';
    return `<h3>${g || 'Et aussi'}</h3>\n<p>\n${cards.map(thumbnail).join('\n')}\n</p>`;
  }).filter(Boolean);
  return `${START}\n<!-- Générée depuis les fiches des cards par « npm run gallery » (et par le workflow « Images du README ») : ne pas modifier à la main. -->\n${blocs.join('\n\n')}\n${END}`;
}

/* Replaces the gallery in the README; returns true if it changed */
export function updateGallery(): boolean {
  const file = new URL('README.md', root);
  const readme = readFileSync(file, 'utf8');
  const startIdx = readme.indexOf(START), endIdx = readme.indexOf(END);
  if (startIdx < 0 || endIdx < startIdx) throw new Error(`README.md : marques de la galerie introuvables (${START} … ${END})`);
  const fresh = readme.slice(0, startIdx) + gallery() + readme.slice(endIdx + END.length);
  if (fresh !== readme) writeFileSync(file, fresh);
  return fresh !== readme;
}
