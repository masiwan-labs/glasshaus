// Met à jour la galerie des cards du README depuis les fiches des cards (sans navigateur, instantané).
// Lancé aussi par « npm run images », donc par le workflow « Images du README » après chaque fusion.
import catalogue from '../src/catalogue.ts';
import { mettreAJourGalerie } from './lib/galerie.ts';

const change = mettreAJourGalerie();
console.log(`Galerie du README : ${catalogue.length} cards, ${change ? 'mise à jour' : 'déjà à jour'}`);
