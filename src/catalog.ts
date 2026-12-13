// Card catalog: THE source of truth for the documentation.
//
// There is no central list: each card lives in its own folder, src/cards/<name>/, with
//   - its code: the folder's .ts files (TypeScript), bundled into glasshaus.js;
//   - its info: info.ts (the fields below);
//   - optionally, its test cases: test.ts (run by npm test).
// This module finds the folders by itself at build time: adding a card means adding a folder,
// without touching any shared file. Two pull requests that each add a card therefore don't conflict.
//
// Everything that describes the cards is generated from their info (npm run build and npm run site):
//   - the list of cards offered in Home Assistant ("Add card"), in glasshaus.js;
//   - one page per card on the site, with the table of its options taken from its visual editor;
//   - the gallery, the configurator and the card count of the showcase site;
//   - the card's own fake entities in the demo;
//   - the list of gallery screenshots (npm run images).
// Options come from each card's visual editor (src/core/editor.ts, or `static get editor`).
// `npm test` checks that the info files, the code, the documentation and the site stay in agreement.
//
// Info fields:
//   tag, className            the card's tag and class (`export class <className>` in one of the folder's .ts files)
//   order                     position in the lists (README, site, Home Assistant): smallest first;
//                             without an order, the card comes after the others, alphabetically
//   group                     README gallery group: Home, Devices, Setup
//   name                      displayed name ("Glasshaus · <name>" in Home Assistant)
//   summary                   one line, in Home Assistant's "Add card" list
//   description               a fuller sentence, for the card's page
//   example                   example YAML (card page, site)
//   notes                     optional: extra Markdown text on the card's page
//   images                    site gallery screenshots, in docs/images/cards/<file>.png:
//                             { file, caption, tagline (site text), width (screenshot px),
//                               config (captured configuration: complete if it has a "type", otherwise added to
//                               the first card of that type in the dashboard), example (site YAML), narrow,
//                               gesture (README animation: { type: 'drag' | 'tap', x, y }) }
//   preview: false            no preview in Home Assistant's list
//   shortcut                  name of a list whose single item can be written directly in the card (lines)
//   configurator              optional: ({ ent, txt, yes, num, multi }) => ({ position, init, fields, toConfig })
//                             settings offered by the site's configurator (see site/configurator.js)
//   demo                      optional: fake entities added to the demo for this card,
//                             [[entity_id, state, attributes], …]
// The fields are described by the CardInfo type (src/types.ts): a typo is reported by `npm run types`.
import { existsSync, readdirSync } from 'node:fs';
import type { CardInfo } from './types.ts';

/** A card's info, completed with what the catalog finds in the card's folder */
export interface CatalogEntry extends CardInfo {
  /** The card's folder (src/cards/<name>) */
  folder: string;
  /** Its code files, relative to src/ (cards/<name>/<file>.ts) */
  modules: string[];
  /** Its test cases (src/cards/<name>/test.ts), if any */
  test: string | null;
}

const cardsFolder = new URL('./cards/', import.meta.url);
/** Files of a card folder that are not the card's code */
export const NOT_CODE = ['info.ts', 'test.ts'];

const infos: CatalogEntry[] = [];
for (const name of readdirSync(cardsFolder, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const folder = new URL(`${name}/`, cardsFolder);
  if (!existsSync(new URL('info.ts', folder))) throw new Error(`src/cards/${name}/ has no info.ts (see src/catalog.ts)`);
  const info: CardInfo = (await import(new URL('info.ts', folder).href)).default;
  const code = readdirSync(folder).filter((f) => f.endsWith('.ts') && !NOT_CODE.includes(f)).sort();
  infos.push({
    ...info,
    folder: `src/cards/${name}`,
    modules: code.map((f) => `cards/${name}/${f}`),
    test: existsSync(new URL('test.ts', folder)) ? `src/cards/${name}/test.ts` : null,
  });
}

const rank = (c: CardInfo) => (typeof c.order === 'number' ? c.order : Infinity);
infos.sort((a, b) => rank(a) - rank(b) || a.tag.localeCompare(b.tag));

export default infos;
