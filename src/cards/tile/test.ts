// Test cases for glasshaus-tile-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'light in its own colour', config: { entity: 'light.tv_strip' }, contains: ['TV strip', '35'] },
  { name: 'light in the theme colour', config: { entity: 'light.tv_strip', light_glow: false }, contains: ['TV strip'] },
  { name: 'humidity as water', config: { entity: 'sensor.bathroom_humidity' }, contains: ['Humidity', '%'] },
  { name: 'battery', config: { entity: 'sensor.home_battery' }, contains: ['62'] },
  { name: 'low battery', config: { entity: 'sensor.living_room_motion_battery' }, contains: ['12'] },
  { name: 'solar power', config: { entity: 'sensor.pv_power' }, contains: ['3.2'] },
  { name: 'no sun at night', config: { entity: 'sensor.solar_power' }, contains: ['0'] },
  { name: 'gauge turned off', config: { entity: 'sensor.home_battery', gauge: 'none' }, contains: ['62'] },
  { name: 'gauge picked by hand', config: { entity: 'sensor.water_today', gauge: 'water', gauge_max: 400 }, contains: ['186'] },
  { name: 'title of the video on a TV', config: { entity: 'media_player.my_tv' }, contains: ['YouTube', 'My TV', 'Building a tiny house'], states: [
    ['media_player.my_tv', 'on', { friendly_name: 'My TV', device_class: 'tv', app_name: 'YouTube' }, 'tv'],
    ['media_player.my_tv_cast', 'playing', { friendly_name: 'My TV Cast', app_name: 'YouTube', media_title: 'Building a tiny house' }, 'tv']] },
  { name: 'paused player', config: { entity: 'media_player.kitchen_radio' }, contains: ['Paused'], excludes: ['Morning Show'] },
  { name: 'low tile keeps its value', config: { entity: 'light.tv_strip', height: 100 }, contains: ['TV strip', '35'] },
  { name: 'low tile in a third of a row', config: { entity: 'light.tv_strip', height: 100, grid_options: { columns: 4 } }, contains: ['TV strip', '35'] },
  { name: 'title on a low tile', config: { entity: 'media_player.kitchen_radio', height: 100 }, contains: ['Lo-fi Radio'], states: [
    ['media_player.kitchen_radio', 'playing', { friendly_name: 'Kitchen radio', media_title: 'Lo-fi Radio' }]] },
  { name: 'no entity', config: {}, error: 'entity' },
] satisfies TestCase[];
