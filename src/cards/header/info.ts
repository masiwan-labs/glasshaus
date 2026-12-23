// Info for glasshaus-header-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 10, group: 'Home',
  tag: 'glasshaus-header-card', className: 'GlassHeaderCard',
  name: 'Header',
  summary: 'Greeting, title and alert badges',
  description: 'Greeting that follows the time of day, title, alert badges',
  example: `type: custom:glasshaus-header-card
title: My home
badges:
  - domain: lock            # number of unlocked locks (hidden when 0)
    icon: mdi:lock-open-variant
chips:                      # optional: status chips, beside the title when there is room
  - domain: light
  - domain: person`,
  images: [{ file: 'header', caption: 'Header', width: 400, tagline: 'Greeting for the time of day, title and alert badges.' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ txt }) => ({ position: 9, init: { title: 'My home' }, fields: [
    txt('title', 'Title'), txt('subtitle', 'Subtitle (replaces the greeting)', { full: true }), txt('icon', 'Icon', { ph: 'mdi:home' })] }),
} satisfies CardInfo;
