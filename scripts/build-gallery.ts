// Updates the README card gallery from the cards' info, and the widths of the "In action" images
// from their sizes so both keep the same height (no browser, instant).
// Also run by `npm run images`, hence by the "README images" workflow after each merge.
import catalog from '../src/catalog.ts';
import { updateGallery } from './lib/gallery.ts';
import { updateInAction } from './lib/in-action.ts';

const change = updateGallery();
console.log(`README gallery: ${catalog.length} cards, ${change ? 'updated' : 'already up to date'}`);
console.log(`README "In action" images: ${updateInAction() ? 'widths updated' : 'already the same height'}`);
