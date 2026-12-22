// Info for the glasshaus-calendar-card card (fields described in src/catalog.ts).
// Its place in Home Assistant ("Add card"), its page and its thumbnail on the site come from it.
import type { CardInfo } from '../../types.ts';
export default {
  order: 28, group: 'Home',
  tag: 'glasshaus-calendar-card', className: 'GlasshausCalendarCard',
  name: 'Calendar and tasks',
  summary: 'Upcoming events, bin day and to-do lists',
  description: 'Upcoming events as a list, a week or a month, bin day, and to-do lists you tick with a tap',
  example: `type: custom:glasshaus-calendar-card
view: list                # list, week or month
calendars:                # optional: every calendar when left out
  - calendar.family
  - entity: calendar.waste_collection
    bins: true            # announces bin day the evening before
lists:                    # optional: every to-do list when left out
  - todo.shopping_list`,
  notes: `Without \`calendars\` or \`lists\`, the card shows every calendar and every to-do list of Home Assistant.
\`content: calendar\` or \`content: tasks\` keeps only one of the two.

**Events:** \`view: list\` shows the next ones (\`days\`, \`max_events\`), \`week\` and \`month\` show the days with a dot per calendar: tap a day to see its events.
Tap an event for its place and its notes. Give a calendar its own \`color\` if you like.

**Bin day** is announced the day before and on the day. Events such as "Recycling" or "Poubelle jaune" are recognised by their words;
\`bins: true\` marks a whole calendar as bin collections, and \`bin_day: false\` turns the announcement off.

**To-do lists:** a tap ticks an item, the last line adds one (\`add_items: false\` hides it). Ticked items leave the list; \`show_done: true\` keeps them.
It works with every list of Home Assistant: the shopping list, local lists, Todoist, Google Tasks…`,
  images: [{
    file: 'calendar', caption: 'Calendar and tasks', width: 420,
    tagline: 'What is coming up, bin day, and lists you tick with a tap.',
    config: { type: 'custom:glasshaus-calendar-card', max_events: 4, lists: ['todo.shopping_list'] },
    example: `type: custom:glasshaus-calendar-card
calendars:
  - calendar.family
  - calendar.work
  - calendar.bins
lists:
  - todo.shopping_list`,
  }, {
    file: 'calendar-month', caption: 'Month', width: 420, showcase: false,
    tagline: 'The month, with a dot per calendar.',
    config: { type: 'custom:glasshaus-calendar-card', view: 'month', content: 'calendar' },
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ multi, txt, yes }) => ({
    position: 7,
    init: { title: 'Calendar', calendars: ['calendar.family', 'calendar.work', 'calendar.bins'], lists: ['todo.shopping_list'] },
    fields: [txt('title', 'Title'), txt('view', 'Layout (list, week or month)', { ph: 'list' }), multi('calendars', 'Calendars (all if empty)', ['calendar']), multi('lists', 'To-do lists (all if empty)', ['todo']),
      yes('add_items', 'Add items from the card', true), yes('show_done', 'Show ticked items')],
  }),
  // Fake entities added to the demo for this card: [entity_id, state, attributes]. Their events and items are in demo/demo.js.
  demo: [
    ['calendar.family', 'off', { friendly_name: 'Family' }],
    ['calendar.work', 'off', { friendly_name: 'Work' }],
    ['calendar.bins', 'off', { friendly_name: 'Bins' }],
    ['todo.shopping_list', '3', { friendly_name: 'Shopping list', supported_features: 15 }],
    ['todo.home', '2', { friendly_name: 'At home', icon: 'mdi:home-outline', supported_features: 127 }],
  ],
} satisfies CardInfo;
