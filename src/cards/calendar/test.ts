// Test cases for glasshaus-calendar-card (see scripts/test-cards.ts). The demo's events and items are in demo/demo.js.
import type { TestCase } from '../../types.ts';

export default [
  { name: 'everything (no list)', config: {}, contains: ['Calendar', 'Dinner with Sam and Jordan', 'Bins out tonight', 'Shopping list', 'Milk', 'At home', '1 ticked item'] },
  { name: 'week', config: { view: 'week', content: 'calendar' }, contains: ['Today'] },
  { name: 'month', config: { view: 'month', content: 'calendar', calendars: ['calendar.family', 'calendar.bins'] }, contains: ['Today', '15'] },
  { name: 'tasks only', config: { content: 'tasks', lists: ['todo.home'] }, contains: ['Water the plants', 'Today', 'Replace the hallway bulb'] },
  { name: 'ticked items shown, no adding', config: { content: 'tasks', lists: ['todo.shopping_list'], show_done: true, add_items: false }, contains: ['Coffee', 'Bread'] },
  { name: 'few events, own names and colours', config: { title: 'Family', max_events: 2, days: 3, bin_day: false, calendars: [{ entity: 'calendar.family', name: 'Us', color: '#57b894' }], lists: [{ entity: 'todo.shopping_list', name: 'To buy' }], max_items: 2 }, contains: ['Family', 'To buy', '+ 1 more'] },
  { name: 'nothing planned', config: { content: 'calendar', calendars: ['calendar.missing'] }, contains: ['Nothing planned'] },
  { name: 'calendars not a list', config: { calendars: 'calendar.family' }, error: 'list' },
  { name: 'list without entity', config: { lists: [{ name: 'Nothing' }] }, error: 'entity' },
  { name: 'unknown view', config: { view: 'year' }, error: 'view' },
] satisfies TestCase[];
