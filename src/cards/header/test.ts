// Test cases for glasshaus-header-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'title alone', config: { title: 'My home' }, contains: ['My home'] },
  { name: 'with its chips', config: { title: 'My home', chips: [{ domain: 'light' }, { domain: 'person' }] }, contains: ['My home', 'Lights', 'Presence'] },
] satisfies TestCase[];
