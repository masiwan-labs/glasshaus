// Galerie des cards du README, générée depuis les fiches (src/cards/<nom>/fiche.ts) : nom, description,
// première capture (docs/images/cards/) et lien vers la page de la card sur le site. Deux cards par ligne.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import catalogue from '../../src/catalogue.ts';
import { pageDe } from './docs.ts';

const racine = new URL('../../', import.meta.url);
const SITE = 'https://ha-glass-cards.masiwan-aitahmed.workers.dev/';
export const DEBUT = '<!-- galerie:debut -->';
export const FIN = '<!-- galerie:fin -->';
const html = (t: string) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function galerie(): string {
  const cases = catalogue.map((c) => {
    const lien = SITE + pageDe(c.tag);
    const image = (c.images || []).map((i) => i.fichier).find((f) => existsSync(new URL(`docs/images/cards/${f}.png`, racine)));
    const img = image ? `<a href="${lien}"><img src="docs/images/cards/${image}.png" alt="Card ${html(c.nom)}" width="100%"></a><br>` : '';
    return `<td width="50%" valign="top">${img}<a href="${lien}"><b>${html(c.nom)}</b></a> : ${html(c.description)}</td>`;
  });
  const lignes = [];
  for (let i = 0; i < cases.length; i += 2) lignes.push(`<tr>\n${cases.slice(i, i + 2).join('\n')}\n</tr>`);
  return `${DEBUT}\n<!-- Générée depuis les fiches des cards par « npm run galerie » (et par le workflow « Images du README ») : ne pas modifier à la main. -->\n<table>\n${lignes.join('\n')}\n</table>\n${FIN}`;
}

/* Remplace la galerie dans le README ; renvoie true si elle a changé */
export function mettreAJourGalerie(): boolean {
  const fichier = new URL('README.md', racine);
  const readme = readFileSync(fichier, 'utf8');
  const debut = readme.indexOf(DEBUT), fin = readme.indexOf(FIN);
  if (debut < 0 || fin < debut) throw new Error(`README.md : marques de la galerie introuvables (${DEBUT} … ${FIN})`);
  const neuf = readme.slice(0, debut) + galerie() + readme.slice(fin + FIN.length);
  if (neuf !== readme) writeFileSync(fichier, neuf);
  return neuf !== readme;
}
