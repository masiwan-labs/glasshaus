// Test cases for glasshaus-media-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

/* The same TV twice: its brand's player knows the open app, the Google Cast one the video */
const tv = (state: string, castDevice: string): TestCase['states'] => [
  ['media_player.my_tv', state, { friendly_name: 'My TV', device_class: 'tv', app_name: 'YouTube', media_title: 'YouTube', volume_level: 0.3 }, 'tv'],
  ['media_player.my_tv_cast', 'playing', { friendly_name: 'My TV Cast', app_name: 'YouTube', media_title: 'Building a tiny house' }, castDevice],
];

export default [
  { name: 'title read on the other player of the TV', config: { entity: 'media_player.my_tv' }, states: tv('on', 'tv'), contains: ['My TV · YouTube', 'Building a tiny house', '30'] },
  { name: 'title read on the chosen player', config: { entity: 'media_player.my_tv', title_entity: 'media_player.my_tv_cast' }, states: tv('on', 'cast'), contains: ['Building a tiny house'] },
  { name: 'no link between the players', config: { entity: 'media_player.my_tv' }, states: tv('on', 'cast'), contains: ['YouTube'], excludes: ['Building'] },
  { name: 'TV turned off', config: { entity: 'media_player.my_tv' }, states: tv('off', 'tv'), excludes: ['Building'] },
  { name: 'no entity', config: {}, error: 'entity' },
] satisfies TestCase[];
