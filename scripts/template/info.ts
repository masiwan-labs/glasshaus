// Info for the __TAG__ card, created by `npm run new-card` (fields described in src/catalog.ts).
// Its place in Home Assistant ("Add card"), its page and its thumbnail on the site come from it.
import type { CardInfo } from '../../types.ts';
export default {
  // Position in the lists: without an "order", the card comes after the others, alphabetically
  tag: '__TAG__', className: '__CLASS__',
  name: __NAME_Q__,
  summary: __DESCRIPTION_Q__,
  description: __DESCRIPTION_Q__,
  example: `type: custom:__TAG__
entity: __ENTITY__`,
  // TODO: a site gallery screenshot (npm run images), for example
  // [{ file: '__SLUG__', caption: __NAME_Q__, width: 420, tagline: 'One sentence for the site.' }]
  images: [],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt }) => ({
    init: { entity: '__ENTITY__' },
    fields: [ent('entity', 'Entity', ['__DOMAIN__'], { full: true }), txt('name', 'Name'), txt('icon', 'Icon', { ph: 'mdi:star' })],
  }),__DEMO__
} satisfies CardInfo;
