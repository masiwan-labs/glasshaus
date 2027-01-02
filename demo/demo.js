// Demo outside Home Assistant: fake "hass", fake entities, complete dashboard (dashboard/home.ts and rooms.ts).
(() => {
  // Embedding in the showcase site: ?embed hides the toolbar, ?theme=Dune picks the theme (see src/core/theme-list.ts), ?look=light its light look.
  const params = new URLSearchParams(location.search);
  const embed = params.has('embed');
  if (params.has('test')) document.body.dataset.test = '1';
  /* The made-up house is in Paris: for a visitor, wherever they are, it lives at the time and under the sun of Paris (sky, greeting, forecast,
     solar panels). Not in the scripts (?test), which choose their own moment. */
  const inParis = !params.has('test');
  const RealDate = Date;
  let shift = 0; // from the visitor's clock to the one in Paris
  if (inParis) {
    const t = Math.floor(RealDate.now() / 1000) * 1000;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(t).map((x) => [x.type, Number(x.value)]));
    shift = new RealDate(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
    if (shift) {
      window.Date = class extends RealDate {
        constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + shift); }
        static now() { return RealDate.now() + shift; }
      };
    }
  }
  /* Height of the sun in Paris, in degrees, at a time of the house's clock (usual approximation, right to a fraction of a degree) */
  const sunHeight = (time) => {
    const rad = Math.PI / 180, n = (time - shift) / 86400e3 - 10957.5; // days since 1 January 2000, noon UTC
    const g = (357.528 + 0.9856003 * n) * rad;
    const lon = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, tilt = 23.439 * rad;
    const ra = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon)), dec = Math.asin(Math.sin(tilt) * Math.sin(lon));
    const hour = (280.46062 + 360.98564737 * n + 2.3522) * rad - ra, lat = 48.8566 * rad;
    return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour)) / rad;
  };
  const isUp = (time) => sunHeight(time) > -0.833; // sunrise and sunset: the top of the sun on the horizon
  const solarWatts = (time) => Math.round(Math.max(0, 2800 * Math.sin((sunHeight(time) * Math.PI) / 180)));

  const now = Date.now();
  const S = {};
  const ago = (min) => new Date(now - min * 60e3).toISOString();
  const add = (id, state, attributes = {}, min = 35) => { S[id] = { entity_id: id, state, attributes, last_changed: ago(min) }; };
  const dimmable = { supported_color_modes: ['brightness'] };
  const ct = { supported_color_modes: ['color_temp'], min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500, color_temp_kelvin: 2700 };
  const rgb = { supported_color_modes: ['color_temp', 'hs'], min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500, color_temp_kelvin: 3000 };
  const sensor = (id, v, unit, dc, name) => add(id, String(v), { unit_of_measurement: unit, device_class: dc, friendly_name: name, state_class: 'measurement' });

  add('sun.sun', 'below_horizon', { friendly_name: 'Sun' });
  add('weather.home', 'partlycloudy', { friendly_name: 'Paris', temperature: 6, humidity: 71, wind_speed: 14, wind_speed_unit: 'km/h' });

  // Lights
  add('light.hallway', 'on', { friendly_name: 'Hallway', brightness: 178, ...ct });
  add('light.living_room_ceiling', 'off', { friendly_name: 'Ceiling light', ...ct });
  add('light.living_room_lamp', 'on', { friendly_name: 'Floor lamp', brightness: 200, ...rgb, rgb_color: [255, 190, 120] });
  add('light.tv_strip', 'on', { friendly_name: 'TV strip', brightness: 90, ...rgb, rgb_color: [140, 110, 255] });
  add('light.kitchen', 'off', { friendly_name: 'Kitchen ceiling', ...ct });
  add('light.kitchen_island', 'on', { friendly_name: 'Island', brightness: 230, ...dimmable });
  add('light.bedroom_ceiling', 'off', { friendly_name: 'Bedroom ceiling', ...ct });
  add('light.bedside', 'off', { friendly_name: 'Bedside lamp', ...rgb });
  add('light.bathroom_ceiling', 'off', { friendly_name: 'Ceiling light', ...dimmable });
  add('light.mirror', 'off', { friendly_name: 'Mirror', ...ct });
  add('light.porch', 'on', { friendly_name: 'Porch', brightness: 140, ...dimmable });
  add('light.garden', 'off', { friendly_name: 'Garden', supported_color_modes: ['onoff'] });

  // Openings, security
  add('lock.entrance', 'locked', { friendly_name: 'Front door' });
  add('lock.garage', 'unlocked', { friendly_name: 'Garage door' }, 12);
  add('lock.gate', 'locked', { friendly_name: 'Gate' });
  add('cover.patio_door', 'open', { friendly_name: 'Patio door', current_position: 100 });
  add('cover.bedroom_shutter', 'closed', { friendly_name: 'Bedroom shutter', current_position: 0 });
  add('cover.garage', 'closed', { friendly_name: 'Garage', device_class: 'garage' });
  add('binary_sensor.living_room_motion', 'on', { friendly_name: 'Living room motion', device_class: 'motion' }, 2);
  add('binary_sensor.garden_motion', 'off', { friendly_name: 'Garden', device_class: 'motion' });
  add('binary_sensor.bedroom_window', 'off', { friendly_name: 'Bedroom window', device_class: 'window' });
  add('binary_sensor.kitchen_leak', 'off', { friendly_name: 'Under the sink', device_class: 'moisture' });
  add('binary_sensor.bathroom_leak', 'off', { friendly_name: 'Washing machine', device_class: 'moisture' });
  add('binary_sensor.hallway_smoke', 'off', { friendly_name: 'Smoke detector', device_class: 'smoke' });

  // Climate
  const climate = { hvac_modes: ['off', 'heat', 'auto'], preset_modes: ['comfort', 'eco', 'away', 'boost'], target_temp_step: 0.5, min_temp: 7, max_temp: 30 };
  add('climate.living_room', 'heat', { friendly_name: 'Living room thermostat', hvac_action: 'heating', current_temperature: 20.4, current_humidity: 48, temperature: 21, preset_mode: 'comfort', ...climate });
  // Comfort, eco and away have their own temperature, like on a real thermostat (a cooler bedroom)
  const presetTemperature = (id, preset) => ({ comfort: 21, eco: 18.5, away: 16 })[preset] - (id === 'climate.bedroom' ? { comfort: 2.5, eco: 1.5, away: 0 }[preset] : 0);
  add('climate.bedroom', 'heat', { friendly_name: 'Bedroom heater', hvac_action: 'idle', current_temperature: 19.2, temperature: 18.5, preset_mode: 'comfort', ...climate });
  add('climate.kitchen', 'heat', { friendly_name: 'Kitchen radiator', hvac_action: 'idle', current_temperature: 22.1, temperature: 21, preset_mode: 'comfort', ...climate });
  add('climate.bathroom', 'heat', { friendly_name: 'Bathroom radiator', hvac_action: 'idle', current_temperature: 23.0, temperature: 21, preset_mode: 'comfort', ...climate });
  [['living_room', 21.4, 48], ['kitchen', 22.1, 52], ['bedroom', 19.2, 55], ['bathroom', 23.0, 68]].forEach(([r, t, h]) => {
    sensor(`sensor.${r}_temperature`, t, '°C', 'temperature', 'Temperature');
    sensor(`sensor.${r}_humidity`, h, '%', 'humidity', 'Humidity');
  });
  sensor('sensor.outdoor_temperature', 6.2, '°C', 'temperature', 'Outdoor temperature');
  sensor('sensor.outdoor_humidity', 71, '%', 'humidity', 'Outdoor humidity');
  sensor('sensor.living_room_co2', 640, 'ppm', 'carbon_dioxide', 'Living room CO₂');
  sensor('sensor.bedroom_co2', 820, 'ppm', 'carbon_dioxide', 'Bedroom CO₂');
  sensor('sensor.fridge_temperature', 4.1, '°C', 'temperature', 'Fridge');
  sensor('sensor.garden_soil', 38, '%', 'moisture', 'Garden soil');
  sensor('sensor.rain', 0.4, 'mm', 'precipitation', 'Rain');

  // Devices
  add('fan.living_room', 'off', { friendly_name: 'Fan', percentage: 40, oscillating: false, preset_modes: ['normal', 'nature', 'sleep'], preset_mode: 'normal' });
  add('fan.cooker_hood', 'off', { friendly_name: 'Cooker hood', percentage: 33 });
  add('fan.bathroom_fan', 'off', { friendly_name: 'Extractor fan', percentage: 50 });
  add('switch.coffee_maker', 'on', { friendly_name: 'Coffee maker', device_class: 'outlet' }, 8);
  add('switch.towel_warmer', 'off', { friendly_name: 'Towel warmer' });
  add('switch.air_purifier', 'on', { friendly_name: 'Air purifier' });
  add('switch.sprinklers', 'off', { friendly_name: 'Lawn sprinklers' });
  add('switch.office_outlet', 'on', { friendly_name: 'Office outlet', device_class: 'outlet' });
  add('switch.tv_outlet', 'on', { friendly_name: 'TV outlet', device_class: 'outlet' });
  add('switch.water_heater', 'off', { friendly_name: 'Water heater' });
  add('switch.car_charger', 'on', { friendly_name: 'Car charger' });
  add('sensor.dishwasher', 'Washing · 42 min', { friendly_name: 'Dishwasher' });
  add('sensor.oven', 'Off', { friendly_name: 'Oven' });
  add('event.front_door_bell', new Date(Date.now() - 7200e3).toISOString(), { friendly_name: 'Front door', device_class: 'doorbell', event_type: 'ring' });
  add('timer.pasta', 'active', { friendly_name: 'Pasta timer', duration: '0:09:00', finishes_at: new Date(Date.now() + 272e3).toISOString(), remaining: '0:09:00' });
  add('sensor.washing_machine', 'Done', { friendly_name: 'Washing machine' });
  add('sensor.dryer', 'Drying · 25 min', { friendly_name: 'Dryer' });
  sensor('sensor.hot_water', 58, '°C', 'temperature', 'Hot water tank');
  add('sensor.mailbox', 'Mail received', { friendly_name: 'Mailbox' }, 140);
  add('vacuum.robot', 'docked', { friendly_name: 'Robot vacuum', supported_features: 29244, fan_speed: 'balanced', fan_speed_list: ['quiet', 'balanced', 'turbo', 'max'] });
  sensor('sensor.robot_battery', 86, '%', 'battery', 'Robot vacuum battery');
  sensor('sensor.robot_cleaning_area', 0, 'm²', 'area', 'Robot vacuum cleaned area');
  sensor('sensor.robot_cleaning_time', 0, 'min', 'duration', 'Robot vacuum cleaning time');
  sensor('sensor.robot_cleaning_progress', 0, '%', undefined, 'Robot vacuum progress');
  sensor('sensor.robot_filter_left', 3, '%', undefined, 'Robot vacuum filter');
  sensor('sensor.robot_main_brush_left', 64, '%', undefined, 'Robot vacuum main brush');
  sensor('sensor.robot_side_brush_left', 41, '%', undefined, 'Robot vacuum side brush');
  add('sensor.robot_last_clean_end', new Date(Date.now() - 20 * 3600e3).toISOString(), { friendly_name: 'Robot vacuum last clean', device_class: 'timestamp' });
  add('select.robot_mop_mode', 'standard', { friendly_name: 'Robot vacuum mop mode', options: ['standard', 'deep', 'fast'] });
  /* Its map, as the robot would draw it */
  const MAP = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><g stroke="#fff" stroke-width="3" stroke-linejoin="round"><path fill="#8fb8f0" d="M10 10h130v110H10z"/><path fill="#f2c38b" d="M140 10h90v70h-90z"/><path fill="#a9d8b8" d="M230 10h80v100h-80z"/><path fill="#cdb6ee" d="M140 80h90v110h-90z"/><path fill="#f0a9b4" d="M10 120h130v70H10z"/><path fill="#93d5da" d="M230 110h80v80h-80z"/></g><g stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M140 50v16M140 100v14M230 92v12M230 140v14M140 146v16"/></g><path d="M165 176v-78h50v66h-36v-52h22v38" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" opacity=".85"/><rect x="156" y="180" width="18" height="7" rx="3" fill="#33405c"/><circle cx="201" cy="150" r="8" fill="#fff" stroke="#33405c" stroke-width="3"/></svg>';
  add('image.robot_map', new Date().toISOString(), { friendly_name: 'Robot vacuum map', entity_picture: `data:image/svg+xml,${encodeURIComponent(MAP)}` });
  sensor('sensor.living_room_motion_battery', 12, '%', 'battery', 'Living room motion sensor');
  sensor('sensor.bedroom_handle_battery', 64, '%', 'battery', 'Bedroom window sensor');

  // Media
  add('media_player.living_room_speaker', 'playing', { friendly_name: 'Living room speaker', media_title: 'Lo-fi Beats', media_artist: 'Chill Station', media_duration: 188, media_position: 84, media_position_updated_at: new Date().toISOString(), volume_level: 0.4, is_volume_muted: false, source: 'Spotify', source_list: ['Spotify', 'Radio', 'AirPlay'] });
  add('media_player.living_room_tv', 'off', { friendly_name: 'Living room TV', device_class: 'tv', volume_level: 0.2, source_list: ['TV', 'Netflix', 'YouTube', 'Console'] });
  add('media_player.kitchen_radio', 'paused', { friendly_name: 'Kitchen radio', media_title: 'Morning Show', media_artist: 'City Radio', volume_level: 0.3 });
  add('media_player.bedroom_speaker', 'off', { friendly_name: 'Bedroom speaker', volume_level: 0.15 });

  // Presence, scenes
  add('person.alex', 'home', { friendly_name: 'Alex', source: 'device_tracker.alex_phone' });
  add('person.guest', 'home', { friendly_name: 'Guest' });
  const SCENE_DEVICES = { morning: ['light.living_room_ceiling', 'cover.bedroom_shutter', 'climate.living_room', 'switch.coffee_maker'], evening: ['light.living_room_lamp', 'light.hallway', 'cover.bedroom_shutter'],
    movie: ['light.living_room_lamp', 'light.living_room_ceiling', 'media_player.living_room_tv'], night: ['light.hallway', 'cover.bedroom_shutter', 'lock.entrance'] };
  [['morning', 'Good morning'], ['evening', 'Good evening'], ['movie', 'Movie'], ['night', 'Night'], ['away', 'Away'], ['reading', 'Reading'], ['dinner', 'Dinner'],
    ['all_off', 'All off'], ['reading_in_bed', 'Reading in bed']].forEach(([k, n]) => add(`scene.${k}`, '2026-12-11T18:00:00', { friendly_name: n, entity_id: SCENE_DEVICES[k] }));
  add('script.gentle_wakeup', 'off', { friendly_name: 'Gentle wake-up' });

  // Energy
  sensor('sensor.power', 1240, 'W', 'power', 'Consumption');
  sensor('sensor.solar_power', 0, 'W', 'power', 'Solar production');
  sensor('sensor.energy_today', 8.6, 'kWh', 'energy', 'Today');
  sensor('sensor.solar_today', 3.1, 'kWh', 'energy', 'Produced today');
  sensor('sensor.energy_month', 214, 'kWh', 'energy', 'This month');
  sensor('sensor.cost_today', 1.83, '€', 'monetary', 'Cost today');
  sensor('sensor.self_consumption', 36, '%', null, 'Self-consumption');
  sensor('sensor.home_battery', 62, '%', 'battery', 'Battery');
  sensor('sensor.grid', 1240, 'W', 'power', 'Grid');
  sensor('sensor.car_battery', 78, '%', 'battery', 'Car');
  sensor('sensor.water_today', 186, 'L', 'water', 'Water today');

  // Transport: sensors like those of the "Île-de-France Mobilités" integration (one timestamp sensor per departure).
  // Times follow the clock: the demo "runs" on its own.
  const LINE_CFGS = [
    { base: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel', every: 2.5, shift: 0.7, dest: ['Saint-Denis Pleyel'], platform: '' },
    { base: 'sensor.idfm_gare_de_lyon_marne_la_vallee_chessy', every: 6, shift: 2.2, dest: ['Marne-la-Vallée Chessy', 'Boissy-Saint-Léger'], notes: ['QIKY', 'ZEUS'], platform: 'A', delayed: 0 },
    { base: 'sensor.idfm_gare_de_lyon_diderot_champ_de_mars', every: 9, shift: 4.6, dest: ['Champ de Mars'], platform: '', cancelled: 1 },
  ];
  const transports = () => {
    const m = Date.now() / 60e3;
    LINE_CFGS.forEach((l) => {
      const n0 = Math.ceil((m - l.shift) / l.every);
      for (let i = 0; i < 4; i++) {
        const n = n0 + i;
        const t = (l.shift + n * l.every + (l.delayed === i ? 3 : 0)) * 60e3;
        add(`${l.base}_${i}`, new Date(t).toISOString(), {
          friendly_name: `Departure ${i + 1}`, device_class: 'timestamp', destination: l.dest[n % l.dest.length], direction: l.dest[0],
          at_stop: t - Date.now() < 30e3, platform: l.platform, details: l.notes ? l.notes[n % l.notes.length] : '',
          status: l.delayed === i ? 'delayed' : l.cancelled === i ? 'cancelled' : 'onTime',
        });
      }
    });
  };
  transports();
  const traffic = (on) => add('binary_sensor.idfm_14_gare_de_lyon', on ? 'on' : 'off', {
    friendly_name: 'Metro 14', device_class: 'problem', severity: on ? 3 : 0,
    description: on ? 'Slow traffic between Gare de Lyon and Olympiades due to a technical incident. Expected to resume around 8:30.' : '',
  });
  traffic(false);

  /* Fake rooms, floors and devices (Home Assistant registries), for the setup wizard */
  const floors = { ground: { floor_id: 'ground', name: 'Ground floor', level: 0 }, upstairs: { floor_id: 'upstairs', name: 'Upstairs', level: 1 } };
  const areas = {};
  [['living_room', 'Living room', 'ground'], ['kitchen', 'Kitchen', 'ground'], ['entrance', 'Entrance', 'ground'], ['bedroom', 'Bedroom', 'upstairs'],
    ['bathroom', 'Bathroom', 'upstairs'], ['office', 'Office', 'upstairs'], ['outside', 'Outside', null]]
    .forEach(([area_id, name, floor_id]) => { areas[area_id] = { area_id, name, floor_id, icon: null }; });
  const ROOM_OF = [
    [/living_room|tv_strip|patio_door/, 'living_room'], [/kitchen|coffee|cooker|fridge|oven|dishwasher/, 'kitchen'],
    [/bedroom|bedside|air_purifier/, 'bedroom'], [/bathroom|mirror|towel|washing_machine|dryer|hot_water/, 'bathroom'],
    [/hallway|entrance/, 'entrance'], [/office/, 'office'],
    [/garden|porch|gate|garage|sprinklers|outdoor|rain|mailbox/, 'outside'],
  ];
  const devices = {};
  const registry = () => {
    const entities = {};
    Object.keys(S).forEach((id) => {
      const t = ROOM_OF.find(([re]) => re.test(id));
      const device_id = /^\w+\.robot_/.test(id) ? 'dev_vacuum_robot' : `dev_${id.replace('.', '_')}`; // the robot, its battery, its map…: one device
      devices[device_id] = devices[device_id] || { id: device_id, area_id: t ? t[1] : null, name: S[id].attributes.friendly_name };
      entities[id] = { entity_id: id, device_id, area_id: null, hidden: false, entity_category: /(motion|handle)_battery|\.robot_/.test(id) ? 'diagnostic' : null, ...(/_phone/.test(id) ? { platform: 'mobile_app' } : {}) };
    });
    return entities;
  };
  const entities = registry();
  /* An "Old home" dashboard made with the old Layout card: the wizard offers to convert it */
  const dashboards = [{ id: 'old-home', url_path: 'old-home', title: 'Old home', mode: 'storage' }];

  /* ---------------------------------------------------------------- */
  const toast = (msg) => {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800);
  };
  const set = (id, patch) => {
    const o = S[id];
    S[id] = { ...o, ...patch, attributes: { ...o.attributes, ...(patch.attributes || {}) }, last_changed: patch.state && patch.state !== o.state ? new Date().toISOString() : o.last_changed };
  };

  /* Under the sun of Paris: a clear sky is "sunny" by day and "clear-night" by night, the warmest hour is 5 pm */
  const CLEAR = ['clear-night', 'sunny'];
  const clearAt = (time) => CLEAR[Number(isUp(time))];
  let evening = 6; // temperature the forecast is built around
  /* The next time the sun passes the horizon, upwards or downwards */
  const nextSun = (up) => {
    for (let time = Date.now() + 60e3; time < Date.now() + 2 * 86400e3; time += 60e3) if (isUp(time) === up && isUp(time - 60e3) !== up) return new Date(time).toISOString();
    return undefined;
  };
  set('sun.sun', { attributes: { next_rising: nextSun(true), next_setting: nextSun(false) } });
  const warmth = (time) => { const d = new Date(time); return evening - 1 + 3 * Math.cos(((d.getHours() + d.getMinutes() / 60 - 17) / 12) * Math.PI); };
  const forecast = (type) => {
    const cond = S['weather.home'].state;
    const base = inParis ? evening : S['weather.home'].attributes.temperature;
    if (type === 'hourly') {
      const h = new Date(); h.setMinutes(0, 0, 0);
      const chance = [0, 0, 10, 40, 80, 90, 70, 30, 10];
      return Array.from({ length: 36 }, (_, i) => {
        const time = +h + i * 3600e3, rain = chance[i] || 0;
        return {
          datetime: new Date(time).toISOString(), condition: i < 3 ? (inParis && i && CLEAR.includes(cond) ? clearAt(time) : cond) : rain >= 40 ? 'rainy' : i < 11 ? 'cloudy' : 'partlycloudy',
          temperature: Math.round((inParis ? warmth(i ? time : Date.now()) : base - Math.sin(i / 4.4) * 3) * 10) / 10,
          precipitation_probability: rain, precipitation: rain >= 30 ? Math.round(rain / 5) / 10 : 0, wind_speed: Math.round(15 + 9 * Math.sin(i / 3.2)), wind_bearing: (45 + i * 9) % 360, humidity: 70 + (i % 9),
        };
      });
    }
    const conds = [cond === 'clear-night' ? 'sunny' : cond, 'rainy', 'sunny', 'partlycloudy', 'cloudy', 'snowy', 'sunny'];
    return conds.map((c, i) => ({ datetime: new Date(now + i * 86400e3).toISOString(), condition: c, temperature: base + 2 + (i % 3), templow: base - 4 + (i % 2), precipitation_probability: [20, 90, 0, 10, 30, 70, 0][i] }));
  };
  const fcSubs = new Set();
  const reminders = new Set(); // "Notify me when it's done", asked from the appliances
  const reminderSubs = new Set();

  /* What happens every day in the demo's house, from one hour to another: the Graph card puts it on its curves */
  const DAILY = { 'binary_sensor.bedroom_window': ['on', 11, 11.7], 'climate.bedroom': ['heating', 6, 8.5], 'sensor.washing_machine': ['Washing', 7.2, 8.7], 'sensor.dishwasher': ['Washing', 18.5, 20.5] };
  const daily = (id, start, end) => {
    const [state, from, to] = DAILY[id], climate = id.startsWith('climate.'), off = climate ? 'idle' : id.startsWith('binary') ? 'off' : 'Done';
    const say = (s, t) => ({ s: climate ? 'heat' : s, ...(climate ? { a: { hvac_action: s } } : {}), lu: t / 1000 });
    const pts = [say(off, start)];
    for (const day = new Date(new Date(start).setHours(0, 0, 0, 0)); +day < end; day.setDate(day.getDate() + 1)) [[state, from], [off, to]].forEach(([s, h]) => { const t = +new Date(day).setHours(0, h * 60, 0, 0); if (t > start && t < end) pts.push(say(s, t)); });
    return pts.sort((a, b) => a.lu - b.lu);
  };
  const history = (id, start, end) => {
    const st = S[id];
    const d = id.split('.')[0];
    const n = Math.min(400, Math.round((end - start) / 900e3));
    const step = (end - start) / n;
    if (d === 'binary_sensor' && st.attributes.device_class !== 'motion') return [{ s: st.state, lu: start / 1000 }];
    if (d === 'binary_sensor') {
      const pts = [{ s: 'off', lu: start / 1000 }];
      for (let i = 1; i < 9; i++) { const t = start + ((i * 0.11 + ((i * 7) % 5) * 0.01) * (end - start)); pts.push({ s: 'on', lu: t / 1000 }, { s: 'off', lu: (t + 12 * 60e3) / 1000 }); }
      if (st.state === 'on') pts.push({ s: 'on', lu: (end - 120e3) / 1000 });
      return pts;
    }
    /* Someone's day: work from half past eight to quarter to six, the way there and back */
    if (d === 'person') return [['home', 0], ['not_home', 8.5], [named('Work'), 9.2], ['not_home', 17.5], ['home', 18.2]].map(([s, h]) => ({ s, lu: new Date(end).setHours(Math.floor(h), (h % 1) * 60, 0, 0) / 1000 })).filter((p) => p.lu * 1000 <= end - 600e3);
    if (['switch', 'input_boolean', 'light', 'fan'].includes(d)) {
      const day = (h) => new Date(end).setHours(Math.floor(h), (h % 1) * 60, 0, 0), runs = [[7.2, 7.6], [13, 13.3], [16.5, 16.7]].map((r) => r.map(day)).filter(([, to]) => to < end - 1800e3);
      return [{ s: 'off', lu: start / 1000 }, ...runs.flatMap(([from, to]) => [{ s: 'on', lu: from / 1000 }, { s: 'off', lu: to / 1000 }]), ...(st.state === 'on' ? [{ s: 'on', lu: (Date.parse(st.last_changed)) / 1000 }] : [])];
    }
    /* A heating: comfort, then eco for a while; the room follows slowly, and ends at its temperature of now */
    if (d === 'climate') {
      const a = st.attributes, out = [], evenly = 3 * 3600e3;
      let is = a.current_temperature - 0.4, left = null;
      for (let time = start; time < end; time += 600e3) {
        const before = (end - time) / 3600e3, h = before % 24, asked = a.temperature - (h < 3.5 ? 0 : h < 10 ? 2 : h < 14 ? 0 : h < 21.5 ? 4 : 0);
        let busy = is < asked - 0.1;
        if (end - time < evenly) { left ??= is; is = left + (a.current_temperature - left) * (1 - (end - time) / evenly); busy = a.current_temperature > left && a.hvac_action === 'heating'; } else is += busy ? 0.16 : is > asked - 0.5 ? -0.05 : 0;
        out.push({ s: st.state, lu: time / 1000, a: { current_temperature: Math.round(is * 10) / 10, temperature: asked, hvac_action: st.state === 'off' ? 'off' : busy ? 'heating' : 'idle' } });
      }
      return out;
    }
    const cur = Number(st.state), last = Math.sin(((new Date(end).getHours() + new Date(end).getMinutes() / 60) / 24) * Math.PI * 2 - 2); // the curve ends at the value of now
    return Array.from({ length: n }, (_, i) => {
      const t = start + i * step;
      const hr = new Date(t).getHours() + new Date(t).getMinutes() / 60;
      let v;
      if (id === 'sensor.power' || id === 'sensor.grid') { const k = new Date(t).getDate() % 2; v = 250 + (900 - k * 250) * Math.exp(-((hr - 8 - k * 0.8) ** 2) / 3) + k * 420 * Math.exp(-((hr - 13) ** 2) / 2) + 1300 * Math.exp(-((hr - 19.5) ** 2) / 4) + ((i * 37) % 11) * 15; } // no two days are the same
      else if (id === 'sensor.solar_power') v = inParis ? solarWatts(t) : Math.max(0, 2600 * Math.sin(((hr - 8) / 9) * Math.PI));
      else if (id.includes('co2')) v = cur * (0.75 + 0.35 * Math.exp(-((hr - 3) ** 2) / 8)) + ((i * 13) % 7) * 5;
      else if (id === 'sensor.bedroom_temperature') v = 19.2 + 1.3 / (1 + Math.exp(-(hr - 7.4) * 1.6)) - (hr > 11 ? 1.5 * Math.min(1, (hr - 11) / 0.7) * Math.exp(-Math.max(0, hr - 11.7) / 2.2) : 0) - 1.2 / (1 + Math.exp(-(hr - 21) * 1.1)) - 0.4 * Math.cos((hr / 24) * Math.PI * 2);
      else if (id === 'sensor.rain') v = Math.max(0, Math.sin(hr / 3)) * 0.8;
      else v = cur + (Math.sin((hr / 24) * Math.PI * 2 - 2) - last) * Math.max(0.6, Math.abs(cur) * 0.06) + (((i * 17) % 9) - 4) * 0.02;
      return { s: String(Math.round(v * 10) / 10), lu: t / 1000 };
    });
  };

  /* Calendars: a few events around today, the bins every week. To-do lists: ticked and completed like the real ones */
  const calendarEvents = (id) => {
    const day = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
    const date = (n) => { const d = day(n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const at = (n, h, m = 0) => { const d = day(n); d.setHours(h, m); return d.toISOString(); };
    const timed = (n, h, m, minutes, summary, more = {}) => ({ summary: named(summary), start: { dateTime: at(n, h, m) }, end: { dateTime: new Date(+new Date(at(n, h, m)) + minutes * 60e3).toISOString() }, ...more });
    const whole = (n, days, summary, more = {}) => ({ summary: named(summary), start: { date: date(n) }, end: { date: date(n + days) }, ...more });
    if (id === 'calendar.family') {
      return [timed(0, 18, 30, 60, 'Swimming lesson', { location: 'City pool, 12 River Street', description: 'Towel, goggles and a snack.' }), timed(1, 20, 0, 150, 'Dinner with Sam and Jordan', { location: named('At home') }),
        timed(4, 9, 15, 30, 'Dentist', { location: 'Dr Martin' }), whole(6, 3, 'Weekend by the sea'), timed(12, 14, 0, 120, 'Birthday party'), timed(-3, 10, 0, 60, 'Haircut'), timed(17, 19, 0, 120, 'Concert')];
    }
    if (id === 'calendar.work') return [timed(2, 10, 0, 60, 'Project review'), timed(2, 14, 0, 45, 'Call with the agency'), timed(5, 9, 0, 480, 'Training day'), timed(9, 11, 0, 60, 'Team meeting'), timed(16, 10, 0, 60, 'Project review')];
    return [-13, -6, 1, 8, 15, 22].map((n, i) => whole(n, 1, i % 2 ? 'Paper and glass' : 'Recycling'));
  };
  const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const todoItem = (summary, more = {}) => ({ uid: `item-${summary.toLowerCase().replace(/\W+/g, '-')}`, summary, status: 'needs_action', ...more });
  const TODO = {
    'todo.shopping_list': [todoItem('Milk'), todoItem('Bread'), todoItem('Tomatoes'), todoItem('Coffee', { status: 'completed' })],
    'todo.home': [todoItem('Water the plants', { due: inDays(0) }), todoItem('Replace the hallway bulb', { due: inDays(2) })],
  };
  const todoSubs = new Set();
  const withLists = (connection) => ({
    ...connection,
    subscribeMessage(cb, msg) {
      if (msg.type !== 'todo/item/subscribe') return connection.subscribeMessage(cb, msg);
      const sub = () => cb({ items: (TODO[msg.entity_id] || []).map((x) => ({ ...x })) });
      todoSubs.add(sub); setTimeout(sub, 0);
      return Promise.resolve(() => todoSubs.delete(sub));
    },
  });

  const hass = () => ({
    states: { ...S },
    user: { name: 'Alex', is_admin: true },
    language: params.get('lang') || 'en', // ?lang=fr: the cards in French
    themes: { darkMode: document.body.dataset.dark === '1', themes: Object.fromEntries(Object.entries(window.GLASSHAUS_THEMES || {}).map(([n, modes]) => [n, { modes }])) },
    areas, floors, devices, entities,
    callService(domain, service, data = {}, target = {}) {
      const id = data.entity_id;
      if (Array.isArray(id)) return Promise.all(id.map((entity_id) => this.callService(domain, service, { ...data, entity_id }, target)));
      if (domain === 'todo') {
        const list = target.entity_id || id; const items = TODO[list] || (TODO[list] = []);
        if (service === 'add_item') items.push(todoItem(data.item));
        if (service === 'update_item') items.forEach((x) => { if (x.uid === data.item || x.summary === data.item) x.status = data.status; });
        if (S[list]) set(list, { state: String(items.filter((x) => x.status === 'needs_action').length) });
        todoSubs.forEach((f) => f());
        push();
        return Promise.resolve();
      }
      const st = S[id];
      const d = id ? id.split('.')[0] : domain;
      const a = st ? st.attributes : {};
      if (domain === 'homeassistant' && service === 'toggle' && st) {
        const on = st.state === 'on';
        set(id, { state: on ? 'off' : 'on', attributes: d === 'light' && !on && a.supported_color_modes && a.supported_color_modes[0] !== 'onoff' ? { brightness: a.brightness || 204 } : {} });
      } else if (domain === 'light') {
        if (service === 'turn_off') set(id, { state: 'off' });
        else {
          const p = { state: 'on', attributes: { brightness: a.brightness || 204 } };
          if (data.brightness != null) p.attributes.brightness = data.brightness;
          if (data.brightness_pct != null) p.attributes.brightness = Math.round(data.brightness_pct * 2.55);
          if (data.color_temp_kelvin) Object.assign(p.attributes, { color_temp_kelvin: data.color_temp_kelvin, rgb_color: null });
          if (data.rgb_color) p.attributes.rgb_color = data.rgb_color;
          set(id, p);
        }
      } else if (domain === 'lock') set(id, { state: service === 'lock' ? 'locked' : 'unlocked' });
      else if (domain === 'cover') {
        const pos = service === 'toggle' ? (st.state === 'open' ? 0 : 100) : service === 'open_cover' ? 100 : service === 'close_cover' ? 0 : service === 'set_cover_position' ? data.position : a.current_position;
        clearInterval((window.__mv = window.__mv || {})[id]);
        if (service !== 'stop_cover') {
          // Like a real shutter: the position moves step by step during the motion (~3 s for a full run)
          const from = a.current_position ?? (st.state === 'open' ? 100 : 0);
          const dir = pos > from ? 1 : -1;
          if (pos !== from) {
            set(id, { state: dir > 0 ? 'opening' : 'closing' });
            let cur = from;
            window.__mv[id] = setInterval(() => {
              cur = dir > 0 ? Math.min(pos, cur + 5) : Math.max(pos, cur - 5);
              const done = cur === pos;
              set(id, { state: done ? (pos > 0 ? 'open' : 'closed') : dir > 0 ? 'opening' : 'closing', attributes: a.current_position != null ? { current_position: cur } : {} });
              if (done) clearInterval(window.__mv[id]);
              push();
            }, 150);
          }
        } else set(id, { state: (a.current_position ?? 0) > 0 ? 'open' : 'closed' });
      } else if (domain === 'alarm_control_panel') {
        if (service === 'alarm_disarm' && data.code !== '1234') { toast('The demo’s code is 1234'); return Promise.reject(new Error('Invalid code')); }
        if (service === 'alarm_disarm') set(id, { state: 'disarmed' });
        else {
          set(id, { state: 'arming' });
          setTimeout(() => { if (S[id].state === 'arming') { set(id, { state: service.replace('alarm_arm_', 'armed_') }); push(); } }, 1800);
        }
      } else if (domain === 'climate') {
        if (service === 'set_temperature') set(id, { attributes: { temperature: data.temperature, hvac_action: st.state === 'off' ? 'off' : data.temperature > a.current_temperature ? 'heating' : 'idle' } });
        if (service === 'set_hvac_mode') set(id, { state: data.hvac_mode, attributes: { hvac_action: data.hvac_mode === 'off' ? 'off' : a.temperature > a.current_temperature ? 'heating' : 'idle' } });
        if (service === 'set_preset_mode') {
          const temperature = presetTemperature(id, data.preset_mode) || a.temperature;
          set(id, { attributes: { preset_mode: data.preset_mode, temperature, hvac_action: st.state === 'off' ? 'off' : temperature > a.current_temperature ? 'heating' : 'idle' } });
        }
      } else if (domain === 'fan') {
        if (service === 'set_percentage') set(id, { state: data.percentage > 0 ? 'on' : 'off', attributes: { percentage: data.percentage } });
        if (service === 'oscillate') set(id, { attributes: { oscillating: data.oscillating } });
        if (service === 'set_preset_mode') set(id, { attributes: { preset_mode: data.preset_mode } });
      } else if (domain === 'media_player') {
        if (service === 'media_play_pause') set(id, { state: st.state === 'playing' ? 'paused' : 'playing' });
        if (service === 'volume_set') set(id, { attributes: { volume_level: data.volume_level } });
        if (service === 'volume_mute') set(id, { attributes: { is_volume_muted: data.is_volume_muted } });
        if (service === 'select_source') set(id, { attributes: { source: data.source } });
        if (service === 'turn_on') set(id, { state: 'idle' });
        if (service === 'turn_off') set(id, { state: 'off' });
        if (service === 'media_next_track' || service === 'media_previous_track') {
          const titles = ['Lo-fi Beats', 'Evening Jazz', 'Ambient Rain', 'Piano Focus'];
          const i = titles.indexOf(a.media_title);
          set(id, { state: 'playing', attributes: { media_title: titles[(i + (service === 'media_next_track' ? 1 : 3)) % titles.length] } });
        }
      } else if (domain === 'timer') {
        const left = Math.max(0, st.state === 'active' ? (Date.parse(a.finishes_at) - Date.now()) / 1000 : a.remaining.split(':').reduce((n, x) => n * 60 + Number(x), 0));
        const text = (s) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
        if (service === 'cancel') set(id, { state: 'idle', attributes: { finishes_at: undefined } });
        if (service === 'pause') set(id, { state: 'paused', attributes: { remaining: text(left) } });
        if (service === 'start') set(id, { state: 'active', attributes: { ...(data.duration ? { duration: text(data.duration) } : {}), finishes_at: new Date(Date.now() + (data.duration || left) * 1000).toISOString() } });
      } else if (domain === 'vacuum') {
        if (service === 'locate') toast(`"${a.friendly_name}" is ringing`);
        else if (service === 'set_fan_speed') set(id, { attributes: { fan_speed: data.fan_speed } });
        else set(id, { state: service === 'start' || service === 'clean_area' ? 'cleaning' : service === 'pause' ? 'paused' : 'returning' });
        /* A run already going, so that its surface, time and progress show at once */
        if ((service === 'start' || service === 'clean_area') && st.state !== 'paused') Object.entries({ area: 18, time: 24, progress: 62 }).forEach(([k, v]) => set(`sensor.robot_cleaning_${k}`, { state: String(v) }));
        if (service === 'return_to_base') setTimeout(() => { set(id, { state: 'docked' }); push(); }, 2500);
      } else if (domain === 'select') set(id, { state: data.option });
      else if (domain === 'scene' || domain === 'script') toast(`"${st ? st.attributes.friendly_name : id}" started`);
      else toast(`Service ${domain}.${service}`);
      push();
      return Promise.resolve();
    },
    callApi(method, path) {
      const m = path.match(/^calendars\/(calendar\.\w+)\?start=([^&]+)&end=([^&]+)/);
      if (!m) return Promise.resolve([]);
      const [from, to] = [m[2], m[3]].map((x) => new Date(decodeURIComponent(x)).getTime());
      return Promise.resolve(calendarEvents(m[1]).filter((e) => new Date(e.end.dateTime || `${e.end.date}T00:00`) > from && new Date(e.start.dateTime || `${e.start.date}T00:00`) < to));
    },
    callWS(msg) {
      if (msg.type === 'history/history_during_period') {
        const [from, to] = [msg.start_time, msg.end_time].map((x) => new Date(x).getTime());
        const past = (id) => (!S[id] ? [] : DAILY[id] && (!id.startsWith('climate.') || !msg.no_attributes) ? daily(id, from, to) : history(id, from, to));
        return Promise.resolve(Object.fromEntries(msg.entity_ids.map((id) => [id, past(id)])));
      }
      /* Long-term statistics: calmer days than today, so that something stands out */
      if (msg.type === 'recorder/statistics_during_period' && msg.period === 'hour') {
        const id = msg.statistic_ids[0], rows = [];
        for (let t = new Date(msg.start_time).getTime(); S[id] && t < new Date(msg.end_time).getTime(); t += 3600e3) {
          const hr = new Date(t).getHours(), day = new Date(t).getDate(), wave = 1 + (((day * 7 + hr * 3) % 9) - 4) * 0.08;
          rows.push({ start: t, end: t + 3600e3, mean: /power|grid/.test(id) ? (270 + 480 * Math.exp(-((hr - 8) ** 2) / 4) + 1200 * Math.exp(-((hr - 19.5) ** 2) / 4)) * wave : Number(S[id].state) * (1 + (wave - 1) * 0.08) });
        }
        return Promise.resolve({ [id]: rows });
      }
      /* The rooms of the robot vacuum, linked to areas */
      if (msg.type === 'config/entity_registry/get') {
        const area_mapping = Object.fromEntries(['living_room', 'kitchen', 'entrance', 'bedroom', 'bathroom', 'office'].map((x, i) => [x, [String(16 + i)]]));
        return Promise.resolve({ entity_id: msg.entity_id, options: msg.entity_id === 'vacuum.robot' ? { vacuum: { area_mapping } } : {} });
      }
      if (msg.type === 'glasshaus/reminders/set') {
        reminders[msg.on ? 'add' : 'delete'](msg.entity_id);
        reminderSubs.forEach((cb) => cb({ entities: [...reminders] }));
        toast(msg.on ? `You will be notified: "${msg.message}"` : 'Reminder removed');
        return Promise.resolve(null);
      }
      if (msg.type === 'lovelace/dashboards/list') return Promise.resolve(dashboards);
      if (msg.type === 'lovelace/config') {
        return msg.url_path === 'old-home' ? Promise.resolve(window.GLASSHAUS_LEGACY_DASHBOARD) : Promise.reject({ code: 'config_not_found', message: 'No configuration' });
      }
      if (msg.type === 'lovelace/dashboards/create') {
        const { type, ...d } = msg;
        dashboards.push({ id: d.url_path, ...d });
        return new Promise((ok) => setTimeout(() => ok(d), 700));
      }
      if (msg.type === 'lovelace/config/save') {
        // The demo then shows the generated dashboard, with the chosen theme
        DASH = msg.config;
        const name = msg.config.views[0].theme || 'Glasshaus Midnight';
        return new Promise((ok) => setTimeout(() => { if (window.GLASSHAUS_THEMES[name]) setTimeout(() => applyTheme(name), 900); ok(null); }, 500));
      }
      return Promise.resolve({});
    },
    connection: withLists({
      subscribeMessage(cb, msg) {
        if (msg.type === 'glasshaus/reminders/subscribe') { reminderSubs.add(cb); setTimeout(() => cb({ entities: [...reminders] }), 0); return Promise.resolve(() => reminderSubs.delete(cb)); }
        if (msg.type !== 'weather/subscribe_forecast') return Promise.reject(new Error('unknown_command'));
        const sub = () => cb({ type: msg.forecast_type, forecast: forecast(msg.forecast_type) });
        fcSubs.add(sub); setTimeout(sub, 0);
        return Promise.resolve(() => fcSubs.delete(sub));
      },
    }),
  });

  /* Fake entities specific to some cards ("demo" field of their info file), added by scripts/build-demo.ts */
  (window.GLASSHAUS_DEMO_ENTITIES || []).forEach(([id, stateObj, attributeMap]) => { if (!S[id]) add(id, stateObj, attributeMap); });
  Object.assign(entities, registry()); // …with their room

  /* The house speaks the visitor's language: names of the rooms and devices, titles of the pages (demo/names.js). Not in the tests, which read the English names, unless they ask for it (&names) */
  const nameIn = ['fr', 'de', 'es'].indexOf(params.get('lang'));
  const named = (x) => (nameIn >= 0 && (!params.has('test') || params.has('names')) && window.GLASSHAUS_DEMO_NAMES?.[x]?.[nameIn]) || x;
  Object.keys(S).forEach((id) => { S[id].attributes.friendly_name = named(S[id].attributes.friendly_name); });
  [areas, floors, devices].forEach((list) => Object.values(list).forEach((x) => { x.name = named(x.name); }));
  S['sensor.oven'].state = named(S['sensor.oven'].state);
  if (params.has('calm') || !params.has('test')) TODO['todo.shopping_list'].splice(3, 0, todoItem('Eggs'));
  Object.values(TODO).flat().forEach((x) => { x.summary = named(x.summary); });
  Object.keys(S).filter((id) => id.endsWith('_program')).forEach((id) => { S[id].state = named(S[id].state); });

  /* What a visitor sees: a calm house, everything in order (?calm: in the scripts too). The scripts (tests, images: ?test) and the single card of the
     configurator (?card) keep the busier house above, where every kind of alert can be seen. */
  const calm = params.has('calm') || (!params.has('test') && !params.has('card'));
  if (calm) {
    const drawn = (svg) => `data:image/svg+xml,${encodeURIComponent(svg).replace(/\(/g, '%28').replace(/\)/g, '%29')}`;
    /* A drawn lighthouse, in place of a film poster */
    const film = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#16244d"/><stop offset=".6" stop-color="#3f6c93"/><stop offset="1" stop-color="#e9b27c"/></linearGradient></defs><path fill="url(#a)" d="M0 0h320v180H0z"/><circle cx="92" cy="98" r="24" fill="#ffe0ae"/><path fill="#274466" d="M0 128q80-20 160 0t160-8v60H0z"/><path fill="#fff" opacity=".22" d="M232 62L0 30v46z"/><path fill="#f6efe2" d="M226 62h18l6 70h-30z"/><path fill="#d0694a" d="M224 84h22l1.500 14h-25zM222 110h26l1.500 14h-29z"/><path fill="#1a2747" d="M224 50h22v12h-22zM221 62h28v4h-28zM235 40l12 10h-24z"/><path fill="#ffe9a8" d="M229 52h12v9h-12z"/><path fill="#131d38" d="M176 134q60-16 144-6v52H150z"/></svg>';
    /* A drawn sunset over dunes, in place of an album cover */
    const cover = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#283a72"/><stop offset=".55" stop-color="#d9856c"/><stop offset="1" stop-color="#f7cf95"/></linearGradient></defs><path fill="url(#a)" d="M0 0h300v300H0z"/><circle cx="150" cy="150" r="58" fill="#ffe7bd"/><path fill="#a5566a" d="M0 190q80-45 160-10t140-20v140H0z"/><path fill="#5d3a63" d="M0 225q90-35 170 0t130-10v85H0z"/><path fill="#2a2348" d="M0 262q110-32 300-4v42H0z"/></svg>';
    Object.entries({
      'weather.home': ['clear-night', { temperature: 17, humidity: 58 }], 'sensor.outdoor_temperature': ['17.2'], 'sensor.outdoor_humidity': ['58'], 'sensor.rain': ['0'],
      'lock.garage': ['locked'], 'sensor.office_co2': ['720'], 'sensor.living_room_motion_battery': ['81'], 'sensor.sam_phone_battery_level': ['68'], 'sensor.robot_filter_left': ['58'],
      'light.living_room_lamp': ['on', { brightness: 190, rgb_color: [255, 176, 96] }], 'light.kitchen_island': ['on', { brightness: 210, supported_color_modes: ['hs'], rgb_color: [255, 200, 130] }], 'light.hallway': ['on', { brightness: 90 }],
      'cover.patio_door': ['closed', { current_position: 0 }], 'person.guest': ['not_home'],
      'sensor.pv_power': ['0'], 'sensor.power': ['1120'], 'sensor.grid_power': ['0'], 'sensor.battery_power': ['1120'], 'sensor.home_battery': ['88'],
      'light.tv_strip': ['on', { brightness: 120, rgb_color: [96, 156, 255] }], 'light.bedside': ['on', { brightness: 120, rgb_color: [255, 178, 102] }], 'light.mirror': ['on', { brightness: 190, rgb_color: [255, 226, 190] }], 'switch.towel_warmer': ['on'], 'sensor.bedroom_co2': ['610'],
      'media_player.living_room_tv': ['paused', { media_title: named('The Last Lighthouse'), media_content_type: 'movie', app_name: named('Cinema'), source: named('Cinema'), entity_picture: drawn(film), media_duration: 6480, media_position: 2210, volume_level: 0.3 }],
      'media_player.living_room_speaker': ['playing', { media_title: 'Golden Hour', media_artist: 'Slow Dunes', entity_picture: drawn(cover), media_duration: 254, media_position: 96, media_position_updated_at: new Date().toISOString() }],
    }).forEach(([id, [state, attributes]]) => { if (S[id]) S[id] = { ...S[id], state, attributes: { ...S[id].attributes, ...attributes } }; });
    /* Then a single alert arrives, with its button: one tap and the house is calm again */
    const forgotten = () => {
      if (document.hidden) { document.addEventListener('visibilitychange', () => setTimeout(forgotten, 4000), { once: true }); return; }
      if (S['lock.garage'].state !== 'locked') return;
      S['lock.garage'] = { ...S['lock.garage'], state: 'unlocked', last_changed: ago(11) };
      push();
    };
    if (!params.has('test')) setTimeout(forgotten, 7000);
  }
  /* The sky of the moment, until the visitor picks another one in the settings */
  let skyPicked = false;
  if (calm) evening = 17;
  const followSun = () => {
    const time = Date.now(), height = sunHeight(time), solar = solarWatts(time), degrees = warmth(time);
    if (!skyPicked) {
      set('sun.sun', { state: isUp(time) ? 'above_horizon' : 'below_horizon', attributes: { elevation: Math.round(height * 10) / 10, rising: sunHeight(time + 60e3) > height, next_rising: nextSun(true), next_setting: nextSun(false) } });
      if (CLEAR.includes(S['weather.home'].state)) set('weather.home', { state: clearAt(time) });
    }
    set('weather.home', { attributes: { temperature: Math.round(degrees) } });
    set('sensor.outdoor_temperature', { state: degrees.toFixed(1) });
    if (!calm) return;
    set('sensor.solar_power', { state: String(solar) });
    set('sensor.pv_power', { state: (solar / 1000).toFixed(2) });
    set('sensor.battery_power', { state: String(S['sensor.power'].state - solar) }); // the battery gives what is missing, takes what is left
  };
  /* In the settings: night and weather go together, no "Clear night" in broad daylight */
  const pickSky = (night, cond) => {
    if (inParis) {
      skyPicked = true;
      if (CLEAR.includes(cond)) cond = CLEAR[Number(!night)];
    }
    set('sun.sun', { state: night ? 'below_horizon' : 'above_horizon', attributes: { elevation: undefined } });
    set('weather.home', { state: cond });
    showSky(); push();
  };
  const showSky = () => {
    if (!document.getElementById('cond')) return; // embedded demo (?embed): no settings
    document.getElementById('cond').value = S['weather.home'].state;
    document.getElementById('night').checked = S['sun.sun'].state === 'below_horizon';
  };
  if (inParis) followSun();
  let H = hass();
  /* The live pill at the top (in Home Assistant, src/shell/shell.ts puts it on the dashboards). Not in the embedded demo,
     nor in the documentation's screenshots, which have no toolbar. */
  let pill = null;
  const showPill = () => {
    const bar = document.querySelector('.bar'), view = document.querySelector('.view');
    if (!bar || params.has('card') || !customElements.get('glasshaus-pill')) { if (pill) { pill.remove(); pill = null; view.style.borderTop = ''; } return; }
    if (!pill) { pill = document.createElement('glasshaus-pill'); document.body.append(pill); }
    const r = view.getBoundingClientRect();
    window.Glasshaus.toasts?.follow(H, () => !!pill);
    pill.hass = H; pill.anchor = document.body;
    pill.place({ top: document.body.dataset.bar === 'hidden' ? 44 : bar.getBoundingClientRect().bottom + 8, centre: r.left + r.width / 2, narrow: r.width < 600 });
    view.style.borderTop = `${pill.busy ? 72 : 0}px solid transparent`;
  };
  /* The voice command (src/shell/voice.ts). In the demo nothing listens: the microphone "hears" one sentence after another, in the visitor's language,
     and the fake house does what it says. A written sentence works too, when it speaks of the lights, the shutter or a film. */
  const SAID = {
    en: ['Turn off all the lights', 'The lights are off', 'Is the bedroom shutter closed?', 'Yes, it is closed.', 'No, it is open.', 'Get the living room ready for a film', 'Enjoy the film', "I didn't understand"],
    fr: ['Éteins toutes les lumières', 'Les lumières sont éteintes', 'Le volet de la chambre est-il fermé ?', 'Oui, il est fermé.', 'Non, il est ouvert.', 'Mets le salon en mode film', 'Bon film !', "Je n'ai pas compris"],
    de: ['Schalte alle Lichter aus', 'Die Lichter sind aus', 'Ist der Rollladen im Schlafzimmer zu?', 'Ja, er ist zu.', 'Nein, er ist offen.', 'Mach das Wohnzimmer bereit für einen Film', 'Viel Spaß beim Film', 'Das habe ich nicht verstanden'],
    es: ['Apaga todas las luces', 'Las luces están apagadas', '¿Está cerrada la persiana del dormitorio?', 'Sí, está cerrada.', 'No, está abierta.', 'Prepara el salón para una película', 'Que disfrutes de la película', 'No lo he entendido'],
  };
  const heardNow = { n: 0 };
  const fakeVoice = {
    blocked: () => '',
    ask(h, text, to) {
      const w = SAID[params.get('lang')] || SAID.en;
      const say = (kind, speech, entities = []) => to.reply({ kind, speech, entities, untouched: kind === 'lost', more: false });
      const timer = setTimeout(() => {
        if (/film|movie|pel[ií]cula|cin/i.test(text)) {
          h.callService('light', 'turn_on', { entity_id: 'light.living_room_lamp', brightness: 51 });
          h.callService('light', 'turn_off', { entity_id: 'light.living_room_ceiling' });
          h.callService('media_player', 'turn_on', { entity_id: 'media_player.living_room_tv' });
          say('done', w[6], ['light.living_room_lamp', 'light.living_room_ceiling', 'media_player.living_room_tv']);
        } else if (/shutter|volet|rideau|roll|persiana/i.test(text)) say('answer', S['cover.bedroom_shutter'].state === 'closed' ? w[3] : w[4], ['cover.bedroom_shutter']);
        else if (/light|lumi|licht|luz|luces/i.test(text)) {
          const on = Object.keys(S).filter((id) => id.startsWith('light.') && S[id].state === 'on');
          on.forEach((id) => h.callService('light', 'turn_off', { entity_id: id }));
          say('done', w[1], on);
        } else say('lost', w[7]);
      }, 900);
      return { finish() {}, cancel: () => clearTimeout(timer) };
    },
    listen(h, to) {
      const w = SAID[params.get('lang')] || SAID.en, text = w[[0, 2, 5][heardNow.n++ % 3]];
      let next, done = false;
      const noise = setInterval(() => to.level(0.2 + Math.random() * 0.8), 90);
      const stop = () => { done = true; clearInterval(noise); clearTimeout(end); if (next) next.cancel(); };
      const finish = () => { if (done) return; done = true; clearInterval(noise); clearTimeout(end); to.quiet(); to.heard(text); next = this.ask(h, text, to); };
      const end = setTimeout(finish, 2200);
      return { finish, cancel: stop };
    },
  };
  let mic = null;
  const showVoice = () => {
    const bar = document.querySelector('.bar'), view = document.querySelector('.view');
    if (!bar || params.has('card') || !customElements.get('glasshaus-voice')) { if (mic) { mic.remove(); mic = null; } return; }
    if (!mic) { mic = document.createElement('glasshaus-voice'); mic.voice = fakeVoice; document.body.append(mic); }
    const r = view.getBoundingClientRect();
    mic.hass = H;
    mic.place({ left: r.left, right: r.right });
  };
  const push = () => {
    H = hass();
    renderedEls.forEach((el) => { el.hass = H; });
    fcSubs.forEach((f) => f());
    showPill(); showVoice();
  };

  /* Navigation between views */
  const TEXTS = new Set(['name', 'title', 'heading', 'label', 'subtitle', 'secondary_name']);
  let DASH = nameIn < 0 ? window.GLASSHAUS_DASHBOARD : JSON.parse(JSON.stringify(window.GLASSHAUS_DASHBOARD), (k, v) => (TEXTS.has(k) && typeof v === 'string' ? named(v) : v));
  let renderedEls = []; // cards shown, to keep updated
  const createCard = (cfg) => {
    let el;
    if (cfg.type === 'heading') {
      el = document.createElement('div');
      el.className = 'hd'; el.textContent = cfg.heading || '';
      if (cfg.icon) { const i = document.createElement('ha-icon'); i.setAttribute('icon', cfg.icon); i.style.setProperty('--mdc-icon-size', '18px'); el.prepend(i); }
      return el;
    }
    el = document.createElement(cfg.type.replace(/^custom:/, ''));
    el.setConfig(cfg);
    el.hass = H;
    renderedEls.push(el);
    return el;
  };
  /* Sections view, like Home Assistant: sections side by side, 12-column grid in each section, bar in the footer */
  const renderSections = (v, host) => {
    const view = document.createElement('div');
    view.className = 'sv'; view.style.setProperty('--max', v.max_columns || 4);
    (v.sections || []).forEach((sec) => {
      const div = document.createElement('div');
      div.className = 'sec'; div.style.setProperty('--cs', sec.column_span || 1);
      (sec.cards || []).forEach((cfg) => {
        const el = createCard(cfg);
        const col = (cfg.grid_options && cfg.grid_options.columns) || (el.getGridOptions ? el.getGridOptions().columns : 12);
        el.style.gridColumn = col === 'full' || cfg.type === 'heading' ? '1 / -1' : `span min(${col}, var(--n))`;
        div.appendChild(el);
      });
      view.appendChild(div);
    });
    host.appendChild(view);
    if (v.footer && v.footer.card) {
      const footerPart = document.createElement('div');
      footerPart.className = 'pied';
      footerPart.appendChild(createCard(v.footer.card));
      host.appendChild(footerPart);
    }
  };
  let single = params.has('card') ? { type: '' } : null; // site configurator (?card): a single card to show
  let assistant = params.has('assistant') || window.__glasshausWizard === true; // ?assistant: setup wizard
  const render = () => {
    renderedEls = [];
    if (assistant) {
      const host = document.querySelector('.view');
      host.innerHTML = '';
      const el = document.createElement('glasshaus-setup-card');
      el.setConfig({});
      el.style.cssText = 'max-width:460px;margin:24px auto;padding:0 16px';
      host.appendChild(el);
      el.hass = H;
      renderedEls.push(el);
      document.title = 'Setup wizard · Glasshaus';
      return;
    }
    if (single) {
      const host = document.querySelector('.view');
      host.innerHTML = '';
      if (!single.type) return;
      try {
        const el = document.createElement(single.type.replace(/^custom:/, ''));
        el.setConfig(single);
        host.appendChild(el);
        el.hass = H;
        renderedEls.push(el);
      } catch (err) {
        host.innerHTML = `<p style="padding:16px;opacity:.7">${String(err.message || err).replace(/</g, '&lt;')}</p>`;
      }
      return;
    }
    const path = window.__glasshausDemo.path.split('/').pop();
    const v = DASH.views.find((x) => x.path === path) || DASH.views[0];
    const host = document.querySelector('.view');
    host.innerHTML = '';
    if (v.type === 'sections') renderSections(v, host);
    else v.cards.forEach((cfg) => host.appendChild(createCard(cfg)));
    document.title = `${v.title} · Glasshaus`;
    window.scrollTo(0, 0);
  };
  window.__glasshausDemo = {
    path: '/my-home/home',
    navigate(p) { this.path = p; assistant = false; syncAssistant(); render(); window.dispatchEvent(new CustomEvent('location-changed')); setTimeout(showVoice, 100); /* beside the new bar */ },
    // A card placed outside the views (README screenshots) also receives state changes
    follow(el) { el.hass = H; renderedEls.push(el); },
    // Another house and another dashboard (showcase images): states by entity, then the home view
    show(view, states) {
      Object.entries(states).forEach(([id, [state, attributes]]) => (S[id] ? set(id, { state, attributes }) : add(id, state, attributes)));
      DASH = { ...DASH, views: [view, ...DASH.views.slice(1)] };
      push();
      this.navigate('/my-home/home');
    },
  };

  // Each theme has a light and a dark look; the look stays when the theme changes
  let look = params.get('look') === 'light' ? 'light' : 'dark';
  const applyTheme = (name, asked) => {
    if (asked === 'light' || asked === 'dark') look = asked;
    const root = document.documentElement;
    Object.entries(window.GLASSHAUS_THEMES[name][look]).forEach(([k, v]) => root.style.setProperty(`--${k}`, v));
    document.body.dataset.dark = look === 'dark' ? '1' : '0';
    document.querySelectorAll('[data-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === name)));
    document.querySelectorAll('[data-look]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.look === look)));
    push();
  };

  const syncAssistant = () => { const b = document.getElementById('assistant'); if (b) b.setAttribute('aria-pressed', String(assistant)); };
  document.getElementById('assistant')?.addEventListener('click', () => { assistant = !assistant; syncAssistant(); render(); window.scrollTo(0, 0); });
  syncAssistant();
  document.addEventListener('hass-more-info', (e) => toast('Home Assistant’s advanced dialog would open here'));
  document.querySelectorAll('[data-theme]').forEach((b) => b.addEventListener('click', () => applyTheme(b.dataset.theme)));
  document.querySelectorAll('[data-look]').forEach((b) => b.addEventListener('click', () => {
    applyTheme(document.querySelector('[data-theme][aria-pressed="true"]').dataset.theme, b.dataset.look);
  }));
  const setLayout = (layout) => {
    document.body.dataset.layout = layout;
    document.querySelectorAll('button[data-layout]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.layout === layout)));
  };
  document.querySelectorAll('button[data-layout]').forEach((b) => b.addEventListener('click', () => { setLayout(b.dataset.layout); showPill(); showVoice(); }));
  setLayout(!params.has('test') && innerWidth > 700 ? 'desktop' : 'mobile'); // the layout of the visitor's screen
  showSky();
  document.getElementById('cond').addEventListener('change', (e) => {
    const night = document.getElementById('night').checked;
    pickSky(inParis && CLEAR.includes(e.target.value) ? e.target.value === 'clear-night' : night, e.target.value);
  });
  document.getElementById('leak').addEventListener('change', (e) => { set('binary_sensor.kitchen_leak', { state: e.target.checked ? 'on' : 'off' }); push(); });
  document.getElementById('window').addEventListener('change', (e) => { set('binary_sensor.bedroom_window', { state: e.target.checked ? 'on' : 'off' }); push(); });
  document.getElementById('night').addEventListener('change', (e) => pickSky(e.target.checked, S['weather.home'].state));

  document.getElementById('doorbell').addEventListener('click', () => { set('event.front_door_bell', { state: new Date().toISOString() }); push(); });
  document.getElementById('traffic').addEventListener('change', (e) => { traffic(e.target.checked); push(); });
  setInterval(() => { transports(); if (inParis) { followSun(); showSky(); } push(); }, 15e3);
  setInterval(() => {
    const st = S['timer.pasta'];
    if (st.state === 'active' && Date.parse(st.attributes.finishes_at) <= Date.now()) { set('timer.pasta', { state: 'idle' }); push(); }
    showPill();
  }, 1000);
  window.addEventListener('resize', () => { showPill(); showVoice(); });
  setTimeout(() => { showPill(); showVoice(); });

  if (embed) { document.documentElement.style.scrollbarWidth = 'none'; document.querySelector('.bar')?.remove(); document.getElementById('bar-toggle')?.remove(); }
  // Hide / show the toolbar (remembered for the next visit)
  const bar = document.querySelector('.bar');
  const barToggle = document.getElementById('bar-toggle');
  if (bar && barToggle) {
    const store = { get: () => { try { return localStorage.getItem('glasshaus-demo-bar'); } catch { return null; } },
      set: (v) => { try { localStorage.setItem('glasshaus-demo-bar', v); } catch { /* private browsing */ } } };
    new ResizeObserver(() => document.body.style.setProperty('--bar-h', `${bar.offsetHeight}px`)).observe(bar);
    const showBar = (visible) => {
      document.body.dataset.bar = visible ? 'shown' : 'hidden';
      bar.inert = !visible;
      const label = visible ? 'Hide the settings' : { fr: 'Thèmes et réglages', de: 'Themes und Einstellungen', es: 'Temas y ajustes' }[params.get('lang')] || 'Themes and settings';
      barToggle.querySelector('span').textContent = visible ? '' : label;
      barToggle.setAttribute('aria-expanded', String(visible));
      barToggle.setAttribute('aria-label', label);
      barToggle.title = label;
    };
    showBar(params.has('test') || store.get() === 'shown'); // folded at first: the dashboard comes first
    barToggle.addEventListener('click', () => {
      const visible = document.body.dataset.bar === 'hidden';
      showBar(visible);
      store.set(visible ? 'shown' : 'hidden');
    });
  }
  // The showcase site changes the theme without reloading the demo
  window.addEventListener('message', (e) => {
    const name = e.data && e.data.glasshausTheme;
    if (e.source !== window.parent) return;
    if (window.GLASSHAUS_THEMES[name]) applyTheme(name, e.data.glasshausLook);
    if (e.data && e.data.glasshausCard) { single = e.data.glasshausCard; document.body.dataset.single = '1'; render(); }
  });
  // The site configurator receives the list of fake entities
  if (embed && window.parent !== window) {
    const entities = Object.values(S).map((x) => [x.entity_id, x.attributes.friendly_name || x.entity_id, x.attributes.device_class || '']);
    window.parent.postMessage({ glasshausEntities: entities }, '*');
  }

  render();
  const asked = `Glasshaus ${params.get('theme') || ''}`;
  applyTheme(window.GLASSHAUS_THEMES[asked] ? asked : 'Glasshaus Midnight');
})();
