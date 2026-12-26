// Test cases for glasshaus-chips-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'summaries', config: { chips: [{ domain: 'light' }, { domain: 'person' }] }, contains: ['Lights', 'Presence'] },
  { name: 'a button', config: { chips: [{ icon: 'mdi:movie-open', name: 'Movie night', tap_action: { action: 'navigate', navigation_path: '/my-home/energy' } }] }, contains: ['Movie night'], excludes: ['None'] },
  { name: 'no list', config: {}, error: 'chips' },
] satisfies TestCase[];
