// Info for glasshaus-header-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 10, group: 'Home',
  tag: 'glasshaus-header-card', className: 'GlassHeaderCard',
  name: 'Header',
  summary: 'Greeting, alerts, summary of the day',
  description: 'The top of your home page in one low card: the greeting, the most important thing now and the day in two sentences; a tap unfolds the alerts, the whole day and the house in figures',
  example: `type: custom:glasshaus-header-card
title: My home
summary: true               # what matters now, a sentence per line
show_alerts: true           # the alerts, with their buttons
chips_icons: true           # the chips as icons with their number: a tap opens the list
badges:
  - domain: lock            # number of unlocked locks (hidden when 0)
    icon: mdi:lock-open-variant
chips:                      # optional: without chips_icons, status chips beside or under the title
  - domain: light
  - domain: person`,
  notes: '**All in one card**: a low glass capsule with the greeting, the most important thing now (an alert, or else a sentence of the summary), then two sentences of the summary. *+3* says how many more wait inside, and the round button counts the alerts. Tap the capsule and it unfolds: the alerts with their buttons, the day, then the house in figures. `show_alerts: true` brings the alerts into this card; no Alerts card is then needed on the page. `chips_icons: true` turns the chips into icons with their number. Tap one: the list behind it unfolds in the card (the lights on, who is home, the temperature of each room), and a tap on a line opens the device. A chip with its own `tap_action` keeps it. Pick *All in one card* at the top of the visual editor to set the three at once.\n\nThe greeting is then the title of the card, and `title` does not show: write your own words in `subtitle`. The badges become lines of the summary, and the weather outside comes first, unless a Weather card is on the page. A tap on the greeting goes to `home_path` from the other pages.\n\nWith the alerts, the options `open_minutes`, `battery_threshold`, `batteries`, `silent`, `air`, `exclude`, `battery_exclude` and your own rules in `alerts` work as in the Alerts card.\n\n**The summary of the day** (`summary: true`) tells under the greeting what matters now, a sentence per line: "It is raining, and the bedroom window is open", "The washing machine finished 20 min ago", "Bins to take out tonight". No artificial intelligence and no key: some forty fixed rules look at your devices, the forecast, your calendars and your to-do lists.\n\nThe most important comes first: dangers (in red), what to do now (in orange), what is planned today, then what is good to know. `summary_lines` sentences show (2 by default, 3 in the unfolded capsule; never more than 2 in the folded one), *+3* opens the others. Tap a sentence to open the device it is about. When there is nothing to say: "All is quiet at home".\n\n`summary_topics` keeps only some subjects: `weather`, `security`, `comfort`, `appliances`, `calendar`, `transport`, `upkeep`. Dangers are always told. `summary_calendars` keeps only some calendars. It never says the same thing as the rest of the page: when an Alerts card shows the open window, that alert gives the reason ("It is raining") and the summary leaves it out; a machine at work is left to the live pill. With an alert in the house, it never says that all is quiet.',
  images: [{ file: 'header', caption: 'Header', width: 400, config: { type: 'custom:glasshaus-header-card', title: 'My home', summary: true, show_alerts: true, batteries: false, air: false, chips_icons: true, chips: [{ name: 'Climate', temperature: ['sensor.living_room_temperature', 'sensor.kitchen_temperature', 'sensor.bedroom_temperature'] }, { domain: 'light' }, { domain: 'person' }, { domain: 'media_player' }, { domain: 'cover' }] }, tagline: 'One line for what matters now; a tap opens the alerts, the day and the house.' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ txt, yes, num }) => ({ position: 9, init: { title: 'My home', summary: true, show_alerts: true, chips_icons: true, chips: [{ domain: 'light' }, { domain: 'person' }, { domain: 'media_player' }] }, fields: [
    txt('title', 'Title'), txt('subtitle', 'Subtitle (replaces the greeting)', { full: true }), txt('icon', 'Icon', { ph: 'mdi:home' }),
    yes('show_alerts', 'Show the alerts in this card'), yes('chips_icons', 'Chips as icons (a tap opens the list)'), yes('summary', 'Show the summary under the greeting'), num('summary_lines', 'Sentences shown before "+ others"', 1, 6)] }),
} satisfies CardInfo;
