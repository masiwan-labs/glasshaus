// Test cases for glasshaus-header-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'title alone', config: { title: 'My home' }, contains: ['My home'] },
  { name: 'with its chips', config: { title: 'My home', chips: [{ domain: 'light' }, { domain: 'person' }] }, contains: ['My home', 'Lights', 'Presence'] },
  { name: 'with the summary of the day', config: { title: 'My home', summary: true, summary_lines: 6 }, contains: ['My home', 'open'] },
  { name: 'the summary, one subject and one line', config: { title: 'My home', summary: true, summary_lines: 1, summary_topics: ['security'] }, contains: ['My home'] },
] satisfies TestCase[];
