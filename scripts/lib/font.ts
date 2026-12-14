// The Manrope font for the pages that the image scripts draw (buttons, header image, film), embedded as data: URLs:
// no request to an outside server, same @font-face rules as the cards (src/core/font-face.ts).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { MANROPE_FILES, manropeCss } from '../../src/core/font-face.ts';

const require = createRequire(import.meta.url);
const dataUrl = (f: string) => `data:font/woff2;base64,${readFileSync(require.resolve(`@fontsource-variable/manrope/files/${f}`)).toString('base64')}`;

/* A <style> element to put in the page's <head> */
export const manropeStyle = () => `<style>${manropeCss({ latin: dataUrl(MANROPE_FILES.latin), latinExt: dataUrl(MANROPE_FILES.latinExt) })}</style>`;
