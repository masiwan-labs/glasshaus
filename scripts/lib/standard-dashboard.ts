// A dashboard as people make them with Home Assistant's own cards (its first page) and with a few Mushroom ones beside them (its
// second page), on the devices of the "demo" integration: converted by test-convert.ts (without a browser) and by real-ha.ts (from the Glasshaus panel).
const go = (path: string) => ({ action: 'navigate', navigation_path: path });

export const standardDashboard = (url: string) => ({
  title: 'House',
  views: [
    { title: 'Home', path: 'home', icon: 'mdi:home', cards: [
      { type: 'weather-forecast', entity: 'weather.demo_weather_south', forecast_type: 'daily' },
      { type: 'entities', title: 'Lights', show_header_toggle: true, entities: [
        { entity: 'light.ceiling_lights', name: 'Ceiling' }, { entity: 'light.bed_light', name: 'Bed' }, 'light.kitchen_lights',
        { entity: 'switch.decorative_lights', name: 'Garland', icon: 'mdi:string-lights' },
      ] },
      { type: 'glance', title: 'Climate', entities: [
        { entity: 'sensor.outside_temperature', name: 'Outside' }, { entity: 'sensor.outside_humidity', name: 'Humidity' }, 'cover.living_room_window', 'fan.living_room_fan',
      ] },
      { type: 'horizontal-stack', cards: [
        { type: 'button', name: 'Good night', icon: 'mdi:weather-night', tap_action: { action: 'perform-action', perform_action: 'light.turn_off', target: { entity_id: 'all' } } },
        { type: 'button', name: 'More', icon: 'mdi:dots-horizontal', tap_action: go(`/${url}/more`) },
      ] },
      { type: 'thermostat', entity: 'climate.heatpump' },
      { type: 'media-control', entity: 'media_player.walkman' },
      { type: 'alarm-panel', entity: 'alarm_control_panel.security', states: ['arm_home', 'arm_away'] },
      { type: 'sensor', entity: 'sensor.outside_temperature', name: 'Outside', graph: 'line' },
    ] },
    { title: 'More', path: 'more', icon: 'mdi:tune', type: 'sections', max_columns: 2, sections: [
      { type: 'grid', cards: [{ type: 'heading', heading: 'Living room' },
        { type: 'tile', entity: 'light.ceiling_lights', features: [{ type: 'light-brightness' }] },
        { type: 'custom:mushroom-cover-card', entity: 'cover.living_room_window', name: 'Blinds' },
        { type: 'tile', entity: 'lock.front_door' },
        { type: 'tile', entity: 'person.alex' }] },
      { type: 'grid', cards: [{ type: 'heading', heading: 'Settings' },
        { type: 'entities', entities: ['number.volume', 'select.speed', { type: 'section', label: 'Links' }, { type: 'weblink', name: 'Home Assistant', url: 'https://www.home-assistant.io' }, { type: 'attribute', entity: 'sun.sun', attribute: 'elevation', name: 'Sun' }] },
        { type: 'markdown', content: 'A note of mine' }] },
    ] },
    { title: 'Map', path: 'map', type: 'panel', cards: [{ type: 'map', entities: ['zone.home'] }] },
  ],
});
