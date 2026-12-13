// Galerie des cards du README, générée depuis les fiches (src/cards/<nom>/fiche.ts) : une mosaïque de vignettes
// (docs/images/vignettes/, nom et accroche dans l'image), groupées par usage (champ « groupe » de la fiche),
// chacune liée à la page de la card sur le site.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import catalogue from '../../src/catalogue.ts';
import { pageDe, slugDe } from './docs.ts';

const racine = new URL('../../', import.meta.url);
const SITE = 'https://ha-glass-cards.masiwan-aitahmed.workers.dev/';
export const DEBUT = '<!-- galerie:debut -->';
export const FIN = '<!-- galerie:fin -->';
const html = (t: string) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const GROUPES = ['Accueil', 'Appareils', 'Se déplacer', 'Mise en place'];

export function galerie(): string {
  const vignette = (c) => {
    const lien = SITE + pageDe(c.tag);
    const image = `docs/images/vignettes/${slugDe(c.tag)}.webp`;
    const texte = `${c.nom} : ${c.description}`;
    return existsSync(new URL(image, racine))
      ? `<a href="${lien}"><img src="${image}" alt="${html(texte)}" title="${html(c.nom)}" width="400"></a>`
      : `<a href="${lien}"><b>${html(c.nom)}</b></a>`;
  };
  const blocs = [...GROUPES, ''].map((g) => {
    const cards = catalogue.filter((c) => (c.groupe || '') === g);
    if (!cards.length) return '';
    return `<h3>${g || 'Et aussi'}</h3>\n<p>\n${cards.map(vignette).join('\n')}\n</p>`;
  }).filter(Boolean);
  return `${DEBUT}\n<!-- Générée depuis les fiches des cards par « npm run galerie » (et par le workflow « Images du README ») : ne pas modifier à la main. -->\n${blocs.join('\n\n')}\n${FIN}`;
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
