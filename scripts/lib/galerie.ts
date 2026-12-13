// Galerie des cards du README, générée depuis les fiches (src/cards/<nom>/fiche.ts) : nom, description, YAML dépliable,
// animation (docs/images/anim/, Midnight ou Frost selon le thème GitHub du visiteur, capture fixe sinon)
// et lien vers la page de la card sur le site. Deux cards par ligne.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import catalogue from '../../src/catalogue.ts';
import { pageDe } from './docs.ts';

const racine = new URL('../../', import.meta.url);
const SITE = 'https://ha-glass-cards.masiwan-aitahmed.workers.dev/';
export const DEBUT = '<!-- galerie:debut -->';
export const FIN = '<!-- galerie:fin -->';
const html = (t: string) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function galerie(): string {
  const existe = (f: string) => existsSync(new URL(f, racine));
  const cases = catalogue.map((c) => {
    const lien = SITE + pageDe(c.tag);
    const i = (c.images || []).find((x) => existe(`docs/images/cards/${x.fichier}.png`));
    let visuel = '';
    if (i) {
      // Animation Midnight pour un GitHub en mode sombre, Frost en mode clair ; capture fixe sinon
      const anim = (t: string) => `docs/images/anim/${i.fichier}-${t}.webp`;
      const sources = ['midnight', 'frost'].every((t) => existe(anim(t)))
        ? `<source media="(prefers-color-scheme: dark)" srcset="${anim('midnight')}"><source media="(prefers-color-scheme: light)" srcset="${anim('frost')}">` : '';
      visuel = `<a href="${lien}"><picture>${sources}<img src="docs/images/cards/${i.fichier}.png" alt="Card ${html(c.nom)}" width="${(i.largeur || 420) + 40}"></picture></a><br>`;
    }
    const yaml = (i && i.exemple) || c.exemple;
    const details = yaml ? `\n<details><summary>Voir le YAML</summary>\n\n\`\`\`yaml\n${yaml.trim()}\n\`\`\`\n\n</details>\n` : '';
    return `<td width="50%" valign="top">\n\n${visuel}<a href="${lien}"><b>${html(c.nom)}</b></a> : ${html(c.description)}\n${details}\n</td>`;
  });
  const lignes = [];
  for (let k = 0; k < cases.length; k += 2) lignes.push(`<tr>\n${cases.slice(k, k + 2).join('\n')}\n</tr>`);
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
