// Test cases for glasshaus-media-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

/* The same TV twice: its brand's player knows the open app, the Google Cast one the video */
const tv = (state: string, castDevice: string): TestCase['states'] => [
  ['media_player.my_tv', state, { friendly_name: 'My TV', device_class: 'tv', app_name: 'YouTube', media_title: 'YouTube', volume_level: 0.3 }, 'tv'],
  ['media_player.my_tv_cast', 'playing', { friendly_name: 'My TV Cast', app_name: 'YouTube', media_title: 'Building a tiny house' }, castDevice],
];

export default [
  { name: 'title read on the other player of the TV', config: { entity: 'media_player.my_tv' }, states: tv('on', 'tv'), contains: ['My TV', 'YouTube', 'Building a tiny house'] },
  { name: 'title read on the chosen player', config: { entity: 'media_player.my_tv', title_entity: 'media_player.my_tv_cast' }, states: tv('on', 'cast'), contains: ['Building a tiny house'] },
  { name: 'no link between the players', config: { entity: 'media_player.my_tv' }, states: tv('on', 'cast'), contains: ['YouTube'], excludes: ['Building'] },
  { name: 'TV turned off', config: { entity: 'media_player.my_tv' }, states: tv('off', 'tv'), contains: ['My TV', 'Off'], excludes: ['Building'], draws: ['.one'], hides: ['.glow', '.disc', '#play'] },
  { name: 'speaker turned off, that can be turned on', config: { entity: 'media_player.den' }, states: [['media_player.den', 'off', { friendly_name: 'Den', supported_features: 128 | 16384 }]], contains: ['Den', 'Off'], draws: ['.one #on'] },
  { name: 'video over its picture', config: { entity: 'media_player.projector' }, contains: ['Building a cabin', 'YouTube', 'Projector'], excludes: ['8:32', '35'] },
  { name: 'same player as music', config: { entity: 'media_player.projector', media_layout: 'music' }, contains: ['Building a cabin', '8:32', '-15:46', '35'], draws: ['.beam#vol[role=slider]'] },
  { name: 'live stream without a position', config: { entity: 'media_player.kitchen_radio' }, contains: ['Morning Show'], excludes: [':'] },
  { name: 'only what the player can do', config: { entity: 'media_player.my_tv' }, states: [
    ['media_player.my_tv', 'playing', { friendly_name: 'My TV', device_class: 'tv', media_title: 'News', supported_features: 1 | 8 | 1024 }, 'tv']], contains: ['News'], excludes: ['%'] },
  { name: 'one line', config: { entity: 'media_player.projector', one_line: true }, contains: ['Building a cabin', 'Projector · YouTube'], excludes: ['8:32', '%'] },
  { name: 'app given by its identifier', config: { entity: 'media_player.my_tv' }, states: [
    ['media_player.my_tv', 'on', { friendly_name: 'My TV', device_class: 'tv', app_name: 'com.netflix.ninja' }, 'tv']], contains: ['Netflix'], excludes: ['ninja', 'Nothing'] },
  { name: 'home screen of the TV', config: { entity: 'media_player.my_tv' }, states: [
    ['media_player.my_tv', 'on', { friendly_name: 'My TV', device_class: 'tv', app_name: 'com.google.android.apps.tv.launcherx' }, 'tv']], contains: ['Nothing playing'], excludes: ['launcher'] },
  { name: 'no entity', config: {}, error: 'entity' },
] satisfies TestCase[];
