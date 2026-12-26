// A dashboard as people make them with Mushroom, on the devices of Home Assistant's "demo" integration:
// converted by test-mushroom.ts (without a browser) and by real-ha.ts (from the Glasshaus panel).
const m = (kind: string, more: Record<string, any> = {}) => ({ type: `custom:mushroom-${kind}-card`, ...more });
const go = (path: string) => ({ action: 'navigate', navigation_path: path });
const row = (...cards: Record<string, any>[]) => ({ type: 'horizontal-stack', cards });
const stack = (...cards: Record<string, any>[]) => ({ type: 'vertical-stack', cards });

export const mushroomDashboard = (url: string) => ({
  title: 'House',
  views: [
    { title: 'Home', path: 'home', icon: 'mdi:home', theme: 'Mushroom Shadow', cards: [
      stack(
        m('title', { title: 'Good {{ "morning" if now().hour < 12 else "evening" }}, {{ user }}', subtitle: 'Welcome home' }),
        m('chips', { alignment: 'center', chips: [
          { type: 'menu' },
          { type: 'weather', entity: 'weather.demo_weather_south', show_temperature: true },
          { type: 'template', icon: 'mdi:lightbulb-group', content: "{{ states.light | selectattr('state', 'eq', 'on') | list | count }}", tap_action: go(`/${url}/lights`) },
          { type: 'template', icon: 'mdi:thermometer', content: "{{ states('sensor.outside_temperature') | round(1) }} °C" },
          { type: 'entity', entity: 'lock.front_door' },
          { type: 'action', icon: 'mdi:weather-night', tap_action: { action: 'perform-action', perform_action: 'light.turn_off', target: { entity_id: 'all' } } },
        ] }),
        { type: 'weather-forecast', entity: 'weather.demo_weather_south', forecast_type: 'daily' },
      ),
      stack(
        m('title', { title: 'Rooms' }),
        { type: 'grid', columns: 2, square: false, cards: [
          m('template', { primary: 'Living room', icon: 'mdi:sofa', icon_color: 'orange', layout: 'vertical', secondary: "{{ states('sensor.outside_temperature') }} °C · {{ states('sensor.outside_humidity') }} %", tap_action: go(`/${url}/living`) }),
          m('template', { primary: 'Kitchen', icon: 'mdi:silverware-fork-knife', icon_color: "{{ 'amber' if is_state('light.kitchen_lights', 'on') else 'grey' }}", secondary: "{{ 'Lights on' if is_state('light.kitchen_lights', 'on') else 'All off' }}", tap_action: go(`/${url}/lights`) }),
        ] },
      ),
      stack(
        m('title', { title: 'Comfort' }),
        m('climate', { entity: 'climate.heatpump', show_temperature_control: true, collapsible_controls: true }),
        row(m('cover', { entity: 'cover.living_room_window', name: 'Blinds', show_position_control: true }), m('fan', { entity: 'fan.living_room_fan', icon_animation: true })),
      ),
      stack(
        m('title', { title: 'Family and security' }),
        row(m('person', { entity: 'person.alex' }), m('lock', { entity: 'lock.front_door', layout: 'horizontal' })),
        m('alarm-control-panel', { entity: 'alarm_control_panel.security', states: ['armed_home', 'armed_away'] }),
      ),
      stack(
        m('title', { title: 'Media' }),
        m('media-player', { entity: 'media_player.walkman', use_media_info: true, media_controls: ['previous', 'play_pause_stop', 'next'], volume_controls: ['volume_set'] }),
        m('vacuum', { entity: 'vacuum.demo_vacuum_0_ground_floor', commands: ['start_pause', 'return_home'] }),
      ),
    ] },
    { title: 'Lights', path: 'lights', icon: 'mdi:lightbulb', cards: [
      m('title', { title: 'Lights' }),
      row(m('light', { entity: 'light.ceiling_lights', name: 'Ceiling', show_brightness_control: true, use_light_color: true }), m('light', { entity: 'light.bed_light', name: 'Bed', double_tap_action: { action: 'more-info' } })),
      row(m('light', { entity: 'light.kitchen_lights', name: 'Kitchen', show_brightness_control: true }), m('light', { entity: 'light.office_rgbw_lights', name: 'Office' })),
      m('entity', { entity: 'switch.decorative_lights', name: 'Garland', icon: 'mdi:string-lights' }),
    ] },
    { title: 'Living room', path: 'living', icon: 'mdi:sofa', type: 'sections', max_columns: 2, sections: [
      { type: 'grid', cards: [{ type: 'heading', heading: 'Lights' }, m('light', { entity: 'light.ceiling_lights', grid_options: { columns: 6, rows: 1 } }), m('cover', { entity: 'cover.living_room_window', grid_options: { columns: 6, rows: 1 } })] },
      { type: 'grid', visibility: [{ condition: 'user', users: ['someone'] }], cards: [m('number', { entity: 'number.volume' }), m('select', { entity: 'select.speed' })] },
      { type: 'grid', cards: [m('template', { primary: '{% if is_state("lock.front_door", "locked") and now().hour > 20 %}All quiet{% else %}Someone is up{% endif %}', icon: 'mdi:shield-home' }),
        { type: 'conditional', conditions: [{ entity: 'lock.front_door', state: 'unlocked' }], card: m('lock', { entity: 'lock.front_door' }) }] },
    ] },
  ],
});
