// Updates the README card gallery from the cards' info (no browser, instant).
// Also run by `npm run images`, hence by the "README images" workflow after each merge.
import catalog from '../src/catalog.ts';
import { updateGallery } from './lib/gallery.ts';

const change = updateGallery();
console.log(`README gallery: ${catalog.length} cards, ${change ? 'updated' : 'already up to date'}`);
