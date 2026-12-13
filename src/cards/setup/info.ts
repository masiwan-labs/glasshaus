// Info for glasshaus-setup-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 110, group: 'Setup',
  tag: 'glasshaus-setup-card', className: 'GlassSetupCard',
  name: 'Setup wizard',
  summary: 'Detects your rooms and devices, then builds a complete dashboard in a few clicks',
  description: 'Setup wizard: detects rooms and devices, then creates a complete dashboard (home page + one page per room)',
  example: `type: custom:glasshaus-setup-card
title: My home      # suggested dashboard name
url_path: my-home   # suggested address
theme: Glasshaus Midnight`,
  notes: 'Add it to any dashboard: three steps (rooms, style, summary), no YAML to write. Each page it creates is a sections view: in edit mode, drag the cards to move them and tap them to edit them. A dashboard made with the old Layout card can be converted from the first screen (**Convert** button). [Try the wizard](/demo/?assistant) on a made-up home.',
  images: [{ file: 'setup', caption: 'Setup wizard', width: 420, showcase: false,
    tagline: 'Builds the whole dashboard from your rooms, without YAML.', config: { type: 'custom:glasshaus-setup-card' } }],
} satisfies CardInfo;
