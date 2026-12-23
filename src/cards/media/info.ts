// Info for glasshaus-media-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
/* A drawn landscape, in place of a video's thumbnail */
const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#30476e"/><stop offset=".6" stop-color="#e39a6f"/><stop offset="1" stop-color="#f6cf9a"/></linearGradient></defs><path fill="url(#s)" d="M0 0h640v360H0z"/><circle cx="455" cy="150" r="34" fill="#ffe9c4"/><path fill="#5b6689" d="M0 210 130 95l90 80 110-110 150 135 80-60 80 65v145H0z"/><path fill="#2f4058" d="M0 245q160-50 320-10t320-15v140H0z"/><path fill="#7e8fae" d="M0 285h640v75H0z"/><path fill="#ffe9c4" opacity=".45" d="M425 285h60l25 75H400z"/><path fill="#1f2a3b" d="m150 215 62-45 62 45v65H150z"/><path fill="#f7c873" d="M198 232h28v26h-28z"/></svg>').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/'/g, '%27')}`;
export default {
  order: 40, group: 'Devices',
  tag: 'glasshaus-media-card', className: 'GlassMediaCard',
  name: 'Media',
  summary: 'Media player with artwork and volume',
  description: 'Media player: title, artwork, position, controls, volume. Only the buttons the player knows are shown',
  example: `type: custom:glasshaus-media-card
entity: media_player.living_room_speaker`,
  // Paused for a while: it stays out of the live pill, and its position doesn't move
  demo: [['media_player.projector', 'paused', { friendly_name: 'Projector', device_class: 'tv', app_name: 'YouTube', media_title: 'Building a cabin by the lake, from the first plank to the last', media_artist: 'Slow Living',
    media_duration: 1458, media_position: 512, volume_level: 0.35, is_volume_muted: false, supported_features: 1 | 2 | 4 | 8 | 16 | 32 | 16384, entity_picture: PICTURE }]],
  notes: 'A TV often has two players in Home Assistant: one only knows the open app, the other (Google Cast…) the title of the video. The card, the tile and the details panel read the title and the artwork from the second when both belong to the same device; otherwise, name it in `title_entity`.\n\n`one_line: true` keeps the artwork, the title and play/pause on one line.',
  images: [
    { file: 'media', caption: 'Media', width: 420, gesture: { type: 'tap', x: 0.208, y: 0.756 }, tagline: 'Title, artwork, controls and volume of the player.' },
    {
      file: 'media-video', caption: 'Media · video', width: 420,
      config: { type: 'custom:glasshaus-media-card', entity: 'media_player.projector' },
      tagline: 'For a TV: the picture, the title, the app and one button on a single row. The volume is in the details panel.',
      example: `type: custom:glasshaus-media-card
entity: media_player.projector
media_layout: video   # video, music or auto (video for a TV)`,
    },
  ],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes }) => ({ position: 4, init: { entity: 'media_player.living_room_speaker' }, fields: [
    ent('entity', 'Player', ['media_player']), txt('name', 'Name'), { n: 'media_layout', label: 'Music or video', k: 'select', opts: [['', 'Automatic'], ['music', 'Music'], ['video', 'Video']] }, yes('large_art', 'Large artwork'), yes('one_line', 'One line')] }),
} satisfies CardInfo;
