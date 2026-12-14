/* ------------------------------------------------------------------ */
/* Font                                                                */
/* ------------------------------------------------------------------ */
// Manrope is embedded in glasshaus.js (esbuild turns the .woff2 files into data: URLs): the cards never contact
// another server, and look the same without internet. The @font-face rules go in the page's <head>, so the
// cards' shadow roots can use them.
import latin from '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2';
import latinExt from '@fontsource-variable/manrope/files/manrope-latin-ext-wght-normal.woff2';
import { manropeCss } from './font-face.ts';

if (!document.getElementById('glasshaus-font')) {
  const style = document.createElement('style');
  style.id = 'glasshaus-font';
  style.textContent = manropeCss({ latin, latinExt });
  document.head.appendChild(style);
}
