// Info for glasshaus-header-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 10, group: 'Home',
  tag: 'glasshaus-header-card', className: 'GlassHeaderCard',
  name: 'Header',
  summary: 'Greeting, title and alert badges',
  description: 'Greeting that follows the time of day, summary of the day, title, alert badges',
  example: `type: custom:glasshaus-header-card
title: My home
summary: true               # what matters now, a sentence per line
badges:
  - domain: lock            # number of unlocked locks (hidden when 0)
    icon: mdi:lock-open-variant
chips:                      # optional: status chips, beside the title when there is room
  - domain: light
  - domain: person`,
  notes: '**The summary of the day** (`summary: true`) tells under the greeting what matters now, a sentence per line: "It is raining, and the bedroom window is open", "The washing machine finished 20 min ago", "Bins to take out tonight". No artificial intelligence and no key: some forty fixed rules look at your devices, the forecast, your calendars and your to-do lists.\n\nThe most important comes first: dangers (in red), what to do now (in orange), what is planned today, then what is good to know. `summary_lines` sentences show (2 by default), *+3* opens the others. Tap a sentence to open the device it is about. When there is nothing to say: "All is quiet at home".\n\n`summary_topics` keeps only some subjects: `weather`, `security`, `comfort`, `appliances`, `calendar`, `transport`, `upkeep`. Dangers are always told. `summary_calendars` keeps only some calendars. It never says the same thing as the rest of the page: when an Alerts card shows the open window, that alert gives the reason ("It is raining") and the summary leaves it out; a machine at work is left to the live pill. With an alert in the house, it never says that all is quiet.',
  images: [{ file: 'header', caption: 'Header', width: 400, tagline: 'Greeting for the time of day, title and alert badges.' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ txt, yes, num }) => ({ position: 9, init: { title: 'My home', summary: true }, fields: [
    txt('title', 'Title'), txt('subtitle', 'Subtitle (replaces the greeting)', { full: true }), txt('icon', 'Icon', { ph: 'mdi:home' }),
    yes('summary', 'Show the summary under the greeting'), num('summary_lines', 'Sentences shown before "+ others"', 1, 6)] }),
} satisfies CardInfo;
