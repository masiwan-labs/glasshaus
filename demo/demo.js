// Demo outside Home Assistant: fake "hass", fake entities, complete dashboard (dashboard/dashboard.ts).
(() => {
  // Embedding in the showcase site: ?embed hides the toolbar, ?theme=Frost (or Midnight, Pastel) picks the theme.
  const params = new URLSearchParams(location.search);
  const embed = params.has('embed');
  const now = Date.now();
  const S = {};
  const ago = (min) => new Date(now - min * 60e3).toISOString();
  const add = (id, state, attributes = {}, min = 35) => { S[id] = { entity_id: id, state, attributes, last_changed: ago(min) }; };
  const dimmable = { supported_color_modes: ['brightness'] };
  const ct = { supported_color_modes: ['color_temp'], min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500, color_temp_kelvin: 2700 };
  const rgb = { supported_color_modes: ['color_temp', 'hs'], min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500, color_temp_kelvin: 3000 };
  const sensor = (id, v, unit, dc, name) => add(id, String(v), { unit_of_measurement: unit, device_class: dc, friendly_name: name, state_class: 'measurement' });

  add('sun.sun', 'below_horizon', { friendly_name: 'Soleil' });
  add('weather.maison', 'partlycloudy', { friendly_name: 'Paris', temperature: 6, humidity: 71, wind_speed: 14, wind_speed_unit: 'km/h' });

  // Lights
  add('light.couloir', 'on', { friendly_name: 'Couloir', brightness: 178, ...ct });
  add('light.salon_plafond', 'off', { friendly_name: 'Plafonnier', ...ct });
  add('light.lampe_salon', 'on', { friendly_name: 'Lampadaire', brightness: 200, ...rgb, rgb_color: [255, 190, 120] });
  add('light.ruban_tv', 'on', { friendly_name: 'Ruban TV', brightness: 90, ...rgb, rgb_color: [140, 110, 255] });
  add('light.cuisine', 'off', { friendly_name: 'Plafonnier cuisine', ...ct });
  add('light.ilot', 'on', { friendly_name: 'Îlot', brightness: 230, ...dimmable });
  add('light.chambre_plafond', 'off', { friendly_name: 'Plafonnier chambre', ...ct });
  add('light.chevet', 'off', { friendly_name: 'Chevet', ...rgb });
  add('light.sdb_plafond', 'off', { friendly_name: 'Plafonnier', ...dimmable });
  add('light.miroir', 'off', { friendly_name: 'Miroir', ...ct });
  add('light.facade', 'on', { friendly_name: 'Façade', brightness: 140, ...dimmable });
  add('light.jardin', 'off', { friendly_name: 'Jardin', supported_color_modes: ['onoff'] });

  // Openings, security
  add('lock.porte_entree', 'locked', { friendly_name: "Porte d'entrée" });
  add('lock.garage', 'unlocked', { friendly_name: 'Porte du garage' }, 12);
  add('lock.portail', 'locked', { friendly_name: 'Portail' });
  add('cover.baie_vitree', 'open', { friendly_name: 'Baie vitrée', current_position: 100 });
  add('cover.volet_chambre', 'closed', { friendly_name: 'Volet chambre', current_position: 0 });
  add('cover.garage', 'closed', { friendly_name: 'Garage', device_class: 'garage' });
  add('binary_sensor.mouvement_salon', 'on', { friendly_name: 'Mouvement salon', device_class: 'motion' }, 2);
  add('binary_sensor.mouvement_jardin', 'off', { friendly_name: 'Jardin', device_class: 'motion' });
  add('binary_sensor.fenetre_chambre', 'off', { friendly_name: 'Fenêtre chambre', device_class: 'window' });
  add('binary_sensor.fuite_cuisine', 'off', { friendly_name: 'Sous l’évier', device_class: 'moisture' });
  add('binary_sensor.fuite_sdb', 'off', { friendly_name: 'Lave-linge', device_class: 'moisture' });
  add('binary_sensor.fumee_couloir', 'off', { friendly_name: 'Détecteur de fumée', device_class: 'smoke' });

  // Climat
  const climate = { hvac_modes: ['off', 'heat', 'auto'], preset_modes: ['comfort', 'eco', 'away', 'boost'], target_temp_step: 0.5, min_temp: 7, max_temp: 30 };
  add('climate.salon', 'heat', { friendly_name: 'Thermostat salon', hvac_action: 'heating', current_temperature: 20.4, current_humidity: 48, temperature: 21, preset_mode: 'comfort', ...climate });
  add('climate.chambre', 'heat', { friendly_name: 'Radiateur chambre', hvac_action: 'idle', current_temperature: 19.2, temperature: 18.5, preset_mode: 'eco', ...climate });
  [['salon', 21.4, 48], ['cuisine', 22.1, 52], ['chambre', 19.2, 55], ['sdb', 23.0, 68]].forEach(([r, t, h]) => {
    sensor(`sensor.temperature_${r}`, t, '°C', 'temperature', 'Température');
    sensor(`sensor.humidite_${r}`, h, '%', 'humidity', 'Humidité');
  });
  sensor('sensor.temperature_exterieure', 6.2, '°C', 'temperature', 'Température extérieure');
  sensor('sensor.humidite_exterieure', 71, '%', 'humidity', 'Humidité extérieure');
  sensor('sensor.co2_salon', 640, 'ppm', 'carbon_dioxide', 'CO₂ salon');
  sensor('sensor.co2_chambre', 820, 'ppm', 'carbon_dioxide', 'CO₂ chambre');
  sensor('sensor.temperature_frigo', 4.1, '°C', 'temperature', 'Réfrigérateur');
  sensor('sensor.pluie', 0.4, 'mm', 'precipitation', 'Pluie');

  // Appareils
  add('fan.salon', 'off', { friendly_name: 'Ventilateur', percentage: 40, oscillating: false, preset_modes: ['normal', 'nature', 'sleep'], preset_mode: 'normal' });
  add('fan.hotte', 'off', { friendly_name: 'Hotte', percentage: 33 });
  add('fan.extracteur', 'off', { friendly_name: 'Extracteur', percentage: 50 });
  add('switch.cafetiere', 'on', { friendly_name: 'Cafetière', device_class: 'outlet' }, 8);
  add('switch.seche_serviettes', 'off', { friendly_name: 'Sèche-serviettes' });
  add('switch.purificateur', 'on', { friendly_name: 'Purificateur' });
  add('switch.arrosage', 'off', { friendly_name: 'Arrosage pelouse' });
  add('switch.prise_bureau', 'on', { friendly_name: 'Prise bureau', device_class: 'outlet' });
  add('switch.prise_tv', 'on', { friendly_name: 'Prise TV', device_class: 'outlet' });
  add('switch.chauffe_eau', 'off', { friendly_name: 'Chauffe-eau' });
  add('switch.borne_recharge', 'on', { friendly_name: 'Borne de recharge' });
  add('sensor.lave_vaisselle', 'Lavage · 42 min', { friendly_name: 'Lave-vaisselle' });
  add('sensor.four', 'Éteint', { friendly_name: 'Four' });
  add('sensor.machine_a_laver', 'Terminé', { friendly_name: 'Lave-linge' });
  add('sensor.seche_linge', 'Séchage · 25 min', { friendly_name: 'Sèche-linge' });
  sensor('sensor.eau_chaude', 58, '°C', 'temperature', 'Ballon eau chaude');
  add('sensor.boite_aux_lettres', 'Courrier reçu', { friendly_name: 'Boîte aux lettres' }, 140);
  add('vacuum.robot', 'docked', { friendly_name: 'Robot aspirateur', battery_level: 100 });
  sensor('sensor.batterie_detecteur_salon', 12, '%', 'battery', 'Détecteur de mouvement salon');
  sensor('sensor.batterie_poignee_chambre', 64, '%', 'battery', 'Capteur fenêtre chambre');

  // Media
  add('media_player.salon', 'playing', { friendly_name: 'Enceinte salon', media_title: 'Lo-fi Beats', media_artist: 'Chill Station', volume_level: 0.4, is_volume_muted: false, source: 'Spotify', source_list: ['Spotify', 'Radio France', 'AirPlay'] });
  add('media_player.tv_salon', 'off', { friendly_name: 'TV salon', device_class: 'tv', volume_level: 0.2, source_list: ['TF1', 'Netflix', 'YouTube', 'Console'] });
  add('media_player.cuisine', 'paused', { friendly_name: 'Radio cuisine', media_title: 'Le 7/9', media_artist: 'France Inter', volume_level: 0.3 });
  add('media_player.chambre', 'off', { friendly_name: 'Enceinte chambre', volume_level: 0.15 });

  // Presence, scenes
  add('person.masiwan', 'home', { friendly_name: 'Masiwan' });
  add('person.invite', 'home', { friendly_name: 'Invité' });
  [['bonjour', 'Bonjour'], ['bonsoir', 'Bonsoir'], ['film', 'Film'], ['nuit', 'Nuit'], ['absent', 'Absent'], ['lecture', 'Lecture'], ['diner', 'Dîner'],
    ['salon_off', 'Tout éteindre'], ['lecture_lit', 'Lecture au lit']].forEach(([k, n]) => add(`scene.${k}`, '2026-12-11T18:00:00', { friendly_name: n }));
  add('script.reveil_doux', 'off', { friendly_name: 'Réveil doux' });

  // Energy
  sensor('sensor.puissance', 1240, 'W', 'power', 'Consommation');
  sensor('sensor.production_solaire', 0, 'W', 'power', 'Production solaire');
  sensor('sensor.energie_jour', 8.6, 'kWh', 'energy', "Aujourd'hui");
  sensor('sensor.production_jour', 3.1, 'kWh', 'energy', 'Production du jour');
  sensor('sensor.energie_mois', 214, 'kWh', 'energy', 'Ce mois-ci');
  sensor('sensor.cout_jour', 1.83, '€', 'monetary', 'Coût du jour');
  sensor('sensor.autoconsommation', 36, '%', null, 'Autoconsommation');
  sensor('sensor.batterie_maison', 62, '%', 'battery', 'Batterie');
  sensor('sensor.reseau', 1240, 'W', 'power', 'Réseau');
  sensor('sensor.voiture_charge', 78, '%', 'battery', 'Voiture');
  sensor('sensor.eau_jour', 186, 'L', 'water', 'Eau du jour');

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
          friendly_name: `Départ ${i + 1}`, device_class: 'timestamp', destination: l.dest[n % l.dest.length], direction: l.dest[0],
          at_stop: t - Date.now() < 30e3, platform: l.platform, details: l.notes ? l.notes[n % l.notes.length] : '',
          status: l.delayed === i ? 'delayed' : l.cancelled === i ? 'cancelled' : 'onTime',
        });
      }
    });
  };
  transports();
  const traffic = (on) => add('binary_sensor.idfm_14_gare_de_lyon', on ? 'on' : 'off', {
    friendly_name: 'Métro 14', device_class: 'problem', severity: on ? 3 : 0,
    description: on ? 'Trafic ralenti entre Gare de Lyon et Olympiades en raison d’un incident technique. Reprise estimée vers 8 h 30.' : '',
  });
  traffic(false);

  /* Fake rooms, floors and devices (Home Assistant registries), for the setup wizard */
  const floors = { rdc: { floor_id: 'rdc', name: 'Rez-de-chaussée', level: 0 }, floorName: { floor_id: 'etage', name: 'Étage', level: 1 } };
  const areas = {};
  [['salon', 'Salon', 'rdc'], ['cuisine', 'Cuisine', 'rdc'], ['entree', 'Entrée', 'rdc'], ['chambre', 'Chambre', 'etage'],
    ['salle_de_bain', 'Salle de bain', 'etage'], ['bureau', 'Bureau', 'etage'], ['exterieur', 'Extérieur', null]]
    .forEach(([area_id, name, floor_id]) => { areas[area_id] = { area_id, name, floor_id, icon: null }; });
  const ROOM_OF = [
    [/salon|tv_salon|baie_vitree|ruban/, 'salon'], [/cuisine|ilot|cafetiere|hotte|frigo|four|lave_vaisselle/, 'cuisine'],
    [/chambre|chevet|purificateur/, 'chambre'], [/sdb|miroir|extracteur|seche_serviettes|machine_a_laver|seche_linge|eau_chaude/, 'salle_de_bain'],
    [/couloir|porte_entree|fumee/, 'entree'], [/bureau/, 'bureau'],
    [/jardin|facade|portail|garage|arrosage|exterieure|pluie|boite/, 'exterieur'],
  ];
  const devices = {};
  const registry = () => {
    const entities = {};
    Object.keys(S).forEach((id) => {
      const t = ROOM_OF.find(([re]) => re.test(id));
      const device_id = `dev_${id.replace('.', '_')}`;
      devices[device_id] = { id: device_id, area_id: t ? t[1] : null, name: S[id].attributes.friendly_name };
      entities[id] = { entity_id: id, device_id, area_id: null, hidden: false, entity_category: /batterie_(detecteur|poignee)/.test(id) ? 'diagnostic' : null };
    });
    return entities;
  };
  const entities = registry();
  /* A "Ma maison" dashboard made with the old Layout card: the wizard offers to convert it */
  const dashboards = [{ id: 'ma-maison', url_path: 'ma-maison', title: 'Ma maison', mode: 'storage' }];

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

  const forecast = (type) => {
    const cond = S['weather.maison'].state;
    const base = S['weather.maison'].attributes.temperature;
    if (type === 'hourly') {
      const h = new Date(); h.setMinutes(0, 0, 0);
      return Array.from({ length: 12 }, (_, i) => ({
        datetime: new Date(+h + i * 2 * 3600e3).toISOString(), condition: i < 2 ? cond : i < 5 ? 'cloudy' : 'partlycloudy',
        temperature: Math.round(base - Math.sin(i / 2.2) * 3),
      }));
    }
    const conds = [cond, 'rainy', 'sunny', 'partlycloudy', 'cloudy', 'snowy', 'sunny'];
    return conds.map((c, i) => ({ datetime: new Date(now + i * 86400e3).toISOString(), condition: c, temperature: base + 2 + (i % 3), templow: base - 4 + (i % 2) }));
  };
  const fcSubs = new Set();

  const history = (id, start, end) => {
    const st = S[id];
    const d = id.split('.')[0];
    const n = Math.min(400, Math.round((end - start) / 900e3));
    const step = (end - start) / n;
    if (d === 'binary_sensor' && st.attributes.device_class !== 'motion') return [{ s: st.state, readVal: start / 1000 }];
    if (d === 'binary_sensor') {
      const pts = [{ s: 'off', readVal: start / 1000 }];
      for (let i = 1; i < 9; i++) { const t = start + ((i * 0.11 + ((i * 7) % 5) * 0.01) * (end - start)); pts.push({ s: 'on', readVal: t / 1000 }, { s: 'off', readVal: (t + 12 * 60e3) / 1000 }); }
      if (st.state === 'on') pts.push({ s: 'on', readVal: (end - 120e3) / 1000 });
      return pts;
    }
    const cur = d === 'climate' ? st.attributes.current_temperature : Number(st.state);
    return Array.from({ length: n }, (_, i) => {
      const t = start + i * step;
      const hr = new Date(t).getHours() + new Date(t).getMinutes() / 60;
      let v;
      if (id === 'sensor.puissance' || id === 'sensor.reseau') v = 250 + 900 * Math.exp(-((hr - 8) ** 2) / 3) + 1300 * Math.exp(-((hr - 19.5) ** 2) / 4) + ((i * 37) % 11) * 15;
      else if (id === 'sensor.production_solaire') v = Math.max(0, 2600 * Math.sin(((hr - 8) / 9) * Math.PI));
      else if (id.includes('co2')) v = cur * (0.75 + 0.35 * Math.exp(-((hr - 3) ** 2) / 8)) + ((i * 13) % 7) * 5;
      else if (id === 'sensor.pluie') v = Math.max(0, Math.sin(hr / 3)) * 0.8;
      else v = cur + Math.sin((hr / 24) * Math.PI * 2 - 2) * Math.max(0.6, Math.abs(cur) * 0.06) + (((i * 17) % 9) - 4) * 0.05;
      return { s: String(Math.round(v * 10) / 10), readVal: t / 1000 };
    });
  };

  const hass = () => ({
    states: { ...S },
    user: { name: embed ? 'Alex' : 'Masiwan', is_admin: true },
    language: params.get('lang') || 'fr', // ?lang=en: the cards in English
    themes: { darkMode: document.body.dataset.dark === '1', themes: window.GLASSHAUS_THEMES ? { ...window.GLASSHAUS_THEMES, 'Glasshaus Auto': {} } : {} },
    areas, floors, devices, entities,
    callService(domain, service, data = {}) {
      const id = data.entity_id;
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
      } else if (domain === 'climate') {
        if (service === 'set_temperature') set(id, { attributes: { temperature: data.temperature, hvac_action: st.state === 'off' ? 'off' : data.temperature > a.current_temperature ? 'heating' : 'idle' } });
        if (service === 'set_hvac_mode') set(id, { state: data.hvac_mode, attributes: { hvac_action: data.hvac_mode === 'off' ? 'off' : a.temperature > a.current_temperature ? 'heating' : 'idle' } });
        if (service === 'set_preset_mode') set(id, { attributes: { preset_mode: data.preset_mode } });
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
          const titles = ['Lo-fi Beats', 'Jazz du soir', 'Ambient Rain', 'Piano Focus'];
          const i = titles.indexOf(a.media_title);
          set(id, { state: 'playing', attributes: { media_title: titles[(i + (service === 'media_next_track' ? 1 : 3)) % titles.length] } });
        }
      } else if (domain === 'vacuum') {
        set(id, { state: service === 'start' ? 'cleaning' : service === 'pause' ? 'paused' : 'returning' });
        if (service === 'return_to_base') setTimeout(() => { set(id, { state: 'docked' }); push(); }, 2500);
      } else if (domain === 'scene' || domain === 'script') toast(`« ${st ? st.attributes.friendly_name : id} » lancé`);
      else toast(`Service ${domain}.${service}`);
      push();
      return Promise.resolve();
    },
    callWS(msg) {
      if (msg.type === 'history/history_during_period') {
        const id = msg.entity_ids[0];
        return Promise.resolve({ [id]: S[id] ? history(id, new Date(msg.start_time).getTime(), new Date(msg.end_time).getTime()) : [] });
      }
      if (msg.type === 'lovelace/dashboards/list') return Promise.resolve(dashboards);
      if (msg.type === 'lovelace/config') {
        return msg.url_path === 'ma-maison' ? Promise.resolve(window.GLASSHAUS_LEGACY_DASHBOARD) : Promise.reject({ code: 'config_not_found', message: 'Aucune configuration' });
      }
      if (msg.type === 'lovelace/dashboards/create') {
        const { type, ...d } = msg;
        dashboards.push({ id: d.url_path, ...d });
        return new Promise((ok) => setTimeout(() => ok(d), 700));
      }
      if (msg.type === 'lovelace/config/save') {
        // The demo then shows the generated dashboard, with the chosen theme
        DASH = msg.config;
        const th = msg.config.views[0].theme || 'Glasshaus Midnight';
        const name = th === 'Glasshaus Auto' ? (S['sun.sun'].state === 'below_horizon' ? 'Glasshaus Midnight' : 'Glasshaus Frost') : th;
        return new Promise((ok) => setTimeout(() => { if (window.GLASSHAUS_THEMES[name]) setTimeout(() => applyTheme(name), 900); ok(null); }, 500));
      }
      return Promise.resolve({});
    },
    connection: {
      subscribeMessage(cb, msg) {
        const sub = () => cb({ type: msg.forecast_type, forecast: forecast(msg.forecast_type) });
        fcSubs.add(sub); setTimeout(sub, 0);
        return Promise.resolve(() => fcSubs.delete(sub));
      },
    },
  });

  /* Fake entities specific to some cards ("demo" field of their info file), added by scripts/build-demo.ts */
  (window.GLASSHAUS_DEMO_ENTITIES || []).forEach(([id, stateObj, attributeMap]) => { if (!S[id]) add(id, stateObj, attributeMap); });
  let H = hass();
  const push = () => {
    H = hass();
    renderedEls.forEach((el) => { el.hass = H; });
    fcSubs.forEach((f) => f());
  };

  /* Navigation between views */
  let DASH = window.GLASSHAUS_DASHBOARD;
  let renderedEls = []; // cards shown, to keep updated
  const createCard = (cfg) => {
    let el;
    if (cfg.type === 'heading') {
      el = document.createElement('div');
      el.className = 'hd'; el.textContent = cfg.heading || '';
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
    view.className = 'sv';
    (v.sections || []).forEach((sec) => {
      const div = document.createElement('div');
      div.className = 'sec'; div.dataset.cs = String(sec.column_span || 1);
      (sec.cards || []).forEach((cfg) => {
        const el = createCard(cfg);
        const col = (cfg.grid_options && cfg.grid_options.columns) || (el.getGridOptions ? el.getGridOptions().columns : 12);
        el.style.gridColumn = `span ${col === 'full' ? 12 : col}`;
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
      document.title = 'Assistant de démarrage · Glasshaus';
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
    path: '/maison/accueil',
    navigate(p) { this.path = p; assistant = false; syncAssistant(); render(); window.dispatchEvent(new CustomEvent('location-changed')); },
    // A card placed outside the views (README screenshots) also receives state changes
    follow(el) { el.hass = H; renderedEls.push(el); },
  };

  const applyTheme = (name) => {
    const vars = window.GLASSHAUS_THEMES[name];
    const root = document.documentElement;
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(`--${k}`, v));
    document.body.dataset.dark = name === 'Glasshaus Midnight' ? '1' : '0';
    document.querySelectorAll('[data-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === name)));
    push();
  };

  const syncAssistant = () => { const b = document.getElementById('assistant'); if (b) b.setAttribute('aria-pressed', String(assistant)); };
  document.getElementById('assistant')?.addEventListener('click', () => { assistant = !assistant; syncAssistant(); render(); window.scrollTo(0, 0); });
  syncAssistant();
  document.addEventListener('hass-more-info', (e) => toast('Ici s’ouvrirait la fenêtre avancée de Home Assistant'));
  document.querySelectorAll('[data-theme]').forEach((b) => b.addEventListener('click', () => applyTheme(b.dataset.theme)));
  document.querySelectorAll('[data-layout]').forEach((b) => b.addEventListener('click', () => {
    document.body.dataset.layout = b.dataset.layout;
    document.querySelectorAll('[data-layout]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  document.getElementById('cond').addEventListener('change', (e) => { set('weather.maison', { state: e.target.value }); push(); });
  document.getElementById('leak').addEventListener('change', (e) => { set('binary_sensor.fuite_cuisine', { state: e.target.checked ? 'on' : 'off' }); push(); });
  document.getElementById('window').addEventListener('change', (e) => { set('binary_sensor.fenetre_chambre', { state: e.target.checked ? 'on' : 'off' }); push(); });
  document.getElementById('night').addEventListener('change', (e) => { set('sun.sun', { state: e.target.checked ? 'below_horizon' : 'above_horizon' }); push(); });

  document.getElementById('trafic').addEventListener('change', (e) => { traffic(e.target.checked); push(); });
  setInterval(() => { transports(); push(); }, 15e3);

  if (embed) document.querySelector('.bar')?.remove();
  // The showcase site changes the theme without reloading the demo
  window.addEventListener('message', (e) => {
    const name = e.data && e.data.glasshausTheme;
    if (e.source !== window.parent) return;
    if (window.GLASSHAUS_THEMES[name]) applyTheme(name);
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
