// Test cases for glasshaus-header-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'title alone', config: { title: 'My home' }, contains: ['My home'] },
  { name: 'with its chips', config: { title: 'My home', chips: [{ domain: 'light' }, { domain: 'person' }] }, contains: ['My home', 'Lights', 'Presence'] },
  { name: 'with the summary of the day', config: { title: 'My home', summary: true, summary_lines: 6 }, contains: ['My home', 'open'] },
  { name: 'the summary, one subject and one line', config: { title: 'My home', summary: true, summary_lines: 1, summary_topics: ['security'] }, contains: ['My home'] },
  { name: 'all in one card', config: { title: 'My home', summary: true, show_alerts: true, chips_icons: true, chips: [{ domain: 'light' }, { domain: 'person' }, { entity: 'sensor.power' }, { icon: 'mdi:movie-open', name: 'Movie night', tap_action: { action: 'none' } }] }, contains: ['Good', 'outside'], draws: ['glasshaus-alerts-card[inside]:not([hidden])', '.stats button[aria-expanded]', '.stats div.press', '.sum', '.sum em'], hides: ['.line'] },
  { name: 'alerts and icons, without the summary', config: { title: 'My home', show_alerts: true, batteries: false, silent: false, air: false, chips_icons: true, chips: [{ domain: 'light' }] }, contains: ['Good'], draws: ['glasshaus-alerts-card[inside]:not([hidden])', '.stats'], hides: ['.sum'] },
  { name: 'all in one card, the badges become lines', config: { title: 'My home', greeting: 'The cabin', summary: true, show_alerts: true, chips_icons: true, badges: [{ entity: 'sensor.outdoor_temperature' }, { domain: 'lock' }] }, contains: ['The cabin', '° outside', 'Locks'], draws: ['[data-rule=badge]'], hides: ['.badges', '.stats'] },
  { name: 'alerts in the card, chips with their names', config: { title: 'My home', show_alerts: true, chips: [{ domain: 'light' }] }, contains: ['Good', 'Lights'], hides: ['.stats'] },
] satisfies TestCase[];
