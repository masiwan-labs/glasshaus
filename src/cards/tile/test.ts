// Test cases for glasshaus-tile-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'light in its own colour', config: { entity: 'light.tv_strip' }, contains: ['TV strip', '35'] },
  { name: 'light in the theme colour', config: { entity: 'light.tv_strip', light_glow: false }, contains: ['TV strip'] },
  { name: 'no entity', config: {}, error: 'entity' },
] satisfies TestCase[];
