// Test cases for __TAG__, created by `npm run new-card`.
// scripts/test-cards.ts renders each case in the demo, in the 3 themes, and checks:
// no JavaScript error, a non-empty render, and the presence of the "contains" texts.
// "error": the configuration must be rejected with a message containing this text.
// Available entities: the fake entities of demo/demo.js, and those of the info's "demo" field.
// TODO: one case per important option of the card.
import type { TestCase } from '../../types.ts';

export default [
  { name: 'entité de la démo', config: { entity: '__ENTITY__' }, contains: [__ENTITY_NAME__] },
  { name: 'nom et icône personnalisés', config: { entity: '__ENTITY__', name: 'Mon appareil', icon: 'mdi:star' }, contains: ['Mon appareil'] },
  { name: 'entité introuvable', config: { entity: '__DOMAIN__.inexistante' }, contains: ['introuvable'] },
  { name: 'sans entité', config: {}, error: 'entité' },
] satisfies TestCase[];
