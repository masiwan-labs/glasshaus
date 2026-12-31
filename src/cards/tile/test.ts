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
  { name: 'lock that no longer answers', config: { entity: 'lock.shed' }, contains: ['Unavailable'], draws: ['.gone ha-icon[icon="mdi:lock"]'], hides: ['.ic.heat', '.fill'], states: [['lock.shed', 'unavailable', { friendly_name: 'Shed' }]] },
  { name: 'lock that has not said anything yet', config: { entity: 'lock.shed' }, draws: ['ha-icon[icon="mdi:lock-question"]'], hides: ['.gone', '.ic.heat', '.fill'], states: [['lock.shed', 'unknown', { friendly_name: 'Shed' }]] },
  { name: 'unlocked lock', config: { entity: 'lock.shed' }, draws: ['ha-icon[icon="mdi:lock-open-variant"]', '.ic.heat'], hides: ['.gone'], states: [['lock.shed', 'unlocked', { friendly_name: 'Shed' }]] },
  { name: 'thermostat that no longer answers', config: { entity: 'climate.attic' }, contains: ['Attic', 'Unavailable'], draws: ['.gone'], hides: ['.ic.heat', '.cap', '.air.on'], states: [['climate.attic', 'unavailable', { friendly_name: 'Attic' }]] },
  { name: 'thermostat that heats', config: { entity: 'climate.attic' }, contains: ['Attic', 'Heating · now 18.5°', '21°'], draws: ['.air.on:not(.cold)', '.cap #dn', '.cap #up'], hides: ['.fill'], states: [['climate.attic', 'heat', { friendly_name: 'Attic', temperature: 21, current_temperature: 18.5, hvac_action: 'heating' }]] },
  { name: 'air conditioner that cools, low tile', config: { entity: 'climate.attic', height: 100 }, contains: ['Attic', '26.5°', '24°'], draws: ['.air.on.cold', '.low .cap'], states: [['climate.attic', 'cool', { friendly_name: 'Attic', temperature: 24, current_temperature: 26.5, hvac_action: 'cooling' }]] },
  { name: 'thermostat that waits', config: { entity: 'climate.attic' }, draws: ['.air', '.cap'], hides: ['.air.on'], states: [['climate.attic', 'heat', { friendly_name: 'Attic', temperature: 19, current_temperature: 20, hvac_action: 'idle' }]] },
  { name: 'thermostat without its buttons', config: { entity: 'climate.attic', controls: false }, contains: ['Attic', '21°'], hides: ['.cap'], draws: ['.air.on'], states: [['climate.attic', 'heat', { friendly_name: 'Attic', temperature: 21, current_temperature: 18.5, hvac_action: 'heating' }]] },
  { name: 'thermostat that is off', config: { entity: 'climate.attic' }, contains: ['Off'], hides: ['.cap', '.air.on'], states: [['climate.attic', 'off', { friendly_name: 'Attic', current_temperature: 18.5 }]] },
  { name: 'shutter that no longer answers', config: { entity: 'cover.attic' }, contains: ['Unavailable'], draws: ['.gone .shut'], states: [['cover.attic', 'unavailable', { friendly_name: 'Attic' }]] },
  { name: 'button never pressed', config: { entity: 'button.bell' }, hides: ['.gone'], states: [['button.bell', 'unknown', { friendly_name: 'Bell' }]] },
  { name: 'no word for what the icon shows', config: { entity: 'light.tv_strip' }, excludes: ['Light'], draws: ['ha-icon[icon="mdi:led-strip-variant"]'] },
  { name: 'label asked for', config: { entity: 'light.tv_strip', label: 'Living room' }, contains: ['Living room', 'TV strip'] },
  { name: 'motion is no alarm', config: { entity: 'binary_sensor.hall' }, contains: ['Motion'], draws: ['.ic.cool'], hides: ['.fill', '.ic.heat'], states: [['binary_sensor.hall', 'on', { friendly_name: 'Hall', device_class: 'motion' }]] },
  { name: 'an open door keeps its colour', config: { entity: 'binary_sensor.hall' }, draws: ['.ic.heat', '.fill'], states: [['binary_sensor.hall', 'on', { friendly_name: 'Hall', device_class: 'door' }]] },
  { name: 'no entity', config: {}, error: 'entity' },
] satisfies TestCase[];
