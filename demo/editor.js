// Simulation of the visual editor outside Home Assistant: a simple imitation of Home Assistant's
// components (ha-form and its selectors, nested-card editor), a fake "hass" with
// its registries (areas, devices, entities), and the cards' real editor (dist/glasshaus.js, built by npm run build).
// Used as a preview and as a test (scripts/smoke-test.ts); the look is only approximate.
(() => {
  const now = Date.now();
  const S = {}; const ENT = {}; const DEV = {};
  const AREAS = {
    salon: { area_id: 'salon', name: 'Salon', icon: 'mdi:sofa-outline' },
    cuisine: { area_id: 'cuisine', name: 'Cuisine', icon: 'mdi:silverware-fork-knife' },
    chambre: { area_id: 'chambre', name: 'Chambre', icon: 'mdi:bed-outline' },
    sdb: { area_id: 'sdb', name: 'Salle de bain', icon: 'mdi:shower' },
    entry: { area_id: 'entree', name: 'Entrée', icon: 'mdi:door' },
    exterieur: { area_id: 'exterieur', name: 'Extérieur', icon: 'mdi:tree-outline' },
  };
  const add = (id, state, attributes = {}, { area, device, min = 30 } = {}) => {
    S[id] = { entity_id: id, state, attributes, last_changed: new Date(now - min * 60e3).toISOString() };
    ENT[id] = { entity_id: id, area_id: device ? null : area || null, device_id: device || null };
    if (device && !DEV[device]) DEV[device] = { id: device, name: device, area_id: area || null };
  };
  const sensor = (id, v, unit, dc, name, o) => add(id, String(v), { unit_of_measurement: unit, device_class: dc, friendly_name: name, state_class: 'measurement' }, o);
  const dim = { supported_color_modes: ['brightness'] };

  add('sun.sun', 'above_horizon', { friendly_name: 'Soleil' });
  add('weather.maison', 'partlycloudy', { friendly_name: 'Paris', temperature: 8, humidity: 70 });
  add('person.masiwan', 'home', { friendly_name: 'Masiwan' });
  // Salon
  add('light.lampe_salon', 'on', { friendly_name: 'Lampadaire', brightness: 200, ...dim }, { area: 'salon' });
  add('light.salon_plafond', 'off', { friendly_name: 'Plafonnier', ...dim }, { area: 'salon' });
  add('media_player.tv_salon', 'playing', { friendly_name: 'TV du salon', media_title: 'Jazz du soir', media_artist: 'Trio Lumière', volume_level: 0.3 }, { area: 'salon' });
  add('fan.salon', 'off', { friendly_name: 'Ventilateur', percentage: 0 }, { area: 'salon' });
  add('cover.baie_vitree', 'open', { friendly_name: 'Baie vitrée', current_position: 100 }, { area: 'salon' });
  add('climate.salon', 'heat', { friendly_name: 'Thermostat', hvac_action: 'heating', current_temperature: 20.4, temperature: 21, target_temp_step: 0.5, hvac_modes: ['off', 'heat'] }, { area: 'salon', device: 'Thermostat salon' });
  sensor('sensor.thermostat_salon_temperature', 21.4, '°C', 'temperature', 'Température', { area: 'salon', device: 'Thermostat salon' });
  sensor('sensor.thermostat_salon_humidite', 48, '%', 'humidity', 'Humidité', { area: 'salon', device: 'Thermostat salon' });
  add('binary_sensor.presence_salon', 'on', { friendly_name: 'Présence salon', device_class: 'occupancy' }, { area: 'salon', min: 2 });
  sensor('sensor.co2_salon', 640, 'ppm', 'carbon_dioxide', 'CO₂ salon', { area: 'salon' });
  add('switch.prise_tv', 'on', { friendly_name: 'Prise TV' }, { area: 'salon', device: 'Prise TV' });
  sensor('sensor.prise_tv_puissance', 86, 'W', 'power', 'Puissance prise TV', { area: 'salon', device: 'Prise TV' });
  sensor('sensor.prise_tv_energie', 1.3, 'kWh', 'energy', 'Énergie prise TV', { area: 'salon', device: 'Prise TV' });
  // Cuisine
  add('light.cuisine', 'off', { friendly_name: 'Plafonnier cuisine', ...dim }, { area: 'cuisine' });
  add('light.ilot', 'on', { friendly_name: 'Îlot', brightness: 230, ...dim }, { area: 'cuisine' });
  add('media_player.cuisine', 'paused', { friendly_name: 'Enceinte cuisine', media_title: 'Podcast du matin' }, { area: 'cuisine' });
  sensor('sensor.temperature_cuisine', 22.1, '°C', 'temperature', 'Température cuisine', { area: 'cuisine' });
  sensor('sensor.humidite_cuisine', 52, '%', 'humidity', 'Humidité cuisine', { area: 'cuisine' });
  add('binary_sensor.fuite_cuisine', 'off', { friendly_name: 'Sous l’évier', device_class: 'moisture' }, { area: 'cuisine' });
  // Chambre
  add('light.chevet', 'off', { friendly_name: 'Chevet', ...dim }, { area: 'chambre' });
  add('cover.volet_chambre', 'closed', { friendly_name: 'Volet chambre', current_position: 0 }, { area: 'chambre' });
  sensor('sensor.temperature_chambre', 19.2, '°C', 'temperature', 'Température chambre', { area: 'chambre', device: 'Capteur chambre' });
  sensor('sensor.humidite_chambre', 55, '%', 'humidity', 'Humidité chambre', { area: 'chambre', device: 'Capteur chambre' });
  sensor('sensor.capteur_chambre_batterie', 14, '%', 'battery', 'Batterie capteur chambre', { area: 'chambre', device: 'Capteur chambre' });
  add('binary_sensor.fenetre_chambre', 'off', { friendly_name: 'Fenêtre chambre', device_class: 'window' }, { area: 'chambre' });
  add('binary_sensor.mouvement_chambre', 'off', { friendly_name: 'Mouvement chambre', device_class: 'motion' }, { area: 'chambre' });
  // Bathroom, entrance, outdoor
  add('light.miroir', 'off', { friendly_name: 'Miroir', ...dim }, { area: 'sdb' });
  add('fan.extracteur', 'on', { friendly_name: 'Extracteur', percentage: 40 }, { area: 'sdb' });
  sensor('sensor.temperature_sdb', 23, '°C', 'temperature', 'Température salle de bain', { area: 'sdb' });
  sensor('sensor.humidite_sdb', 68, '%', 'humidity', 'Humidité salle de bain', { area: 'sdb' });
  add('lock.porte_entree', 'locked', { friendly_name: "Porte d'entrée" }, { area: 'entree' });
  add('light.couloir', 'on', { friendly_name: 'Couloir', brightness: 170, ...dim }, { area: 'entree' });
  add('light.jardin', 'off', { friendly_name: 'Jardin', supported_color_modes: ['onoff'] }, { area: 'exterieur' });
  sensor('sensor.temperature_exterieure', 6.2, '°C', 'temperature', 'Température extérieure', { area: 'exterieur' });
  sensor('sensor.puissance', 1240, 'W', 'power', 'Consommation maison', {});
  sensor('sensor.energie_jour', 7.8, 'kWh', 'energy', 'Énergie du jour', {});
  // Transit (IDFM integration: one device per stop and per line)
  const dep = (base, every, dest, dev) => {
    for (let i = 0; i < 3; i += 1) {
      add(`${base}_${i}`, new Date(now + (1.5 + i * every) * 60e3).toISOString(), { friendly_name: `Départ ${i + 1}`, device_class: 'timestamp', destination: dest, status: 'onTime' }, { device: dev });
    }
  };
  dep('sensor.idfm_gare_de_lyon_saint_denis_pleyel', 2.5, 'Saint-Denis Pleyel', 'Gare de Lyon');
  add('binary_sensor.idfm_14_gare_de_lyon', 'off', { friendly_name: 'Trafic ligne 14', device_class: 'problem' }, { device: 'Gare de Lyon' });
  dep('sensor.idfm_diderot_champ_de_mars', 9, 'Champ de Mars', 'Gare de Lyon - Diderot');
  add('scene.film', 'scening', { friendly_name: 'Soirée film' });
  add('script.reveil_doux', 'off', { friendly_name: 'Réveil doux' });

  const LANG = new URLSearchParams(location.search).get('lang') || 'fr'; // ?lang=en: the editor in English
  const hass = {
    states: S, entities: ENT, devices: DEV, areas: AREAS, user: { name: 'Masiwan' }, language: LANG, locale: { language: LANG }, themes: { darkMode: true },
    callService: () => Promise.resolve(),
    callWS: (msg) => {
      if (msg.type === 'history/history_during_period') {
        const id = msg.entity_ids[0]; const base = Number(S[id] && S[id].state) || 10;
        return Promise.resolve({ [id]: Array.from({ length: 48 }, (_, i) => ({ s: String(Math.max(0, base * (0.6 + 0.4 * Math.sin(i / 4) + Math.random() * 0.2))), readVal: (now - (48 - i) * 30 * 60e3) / 1000 })) });
      }
      return Promise.resolve({});
    },
    connection: {
      subscribeMessage(cb, msg) {
        const conds = ['partlycloudy', 'cloudy', 'rainy', 'sunny', 'partlycloudy', 'sunny', 'cloudy'];
        const step = msg.forecast_type === 'hourly' ? 3600e3 : 86400e3;
        setTimeout(() => cb({ forecast: conds.map((c, i) => ({ datetime: new Date(now + i * step).toISOString(), condition: c, temperature: 8 + Math.round(Math.sin(i) * 3), templow: 3 + i % 3 })) }), 0);
        return Promise.resolve(() => {});
      },
    },
  };
  window.__glasshausEditorHass = hass;

  /* ---------------- Imitation of Home Assistant components ---------------- */
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => { if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v != null && v !== false) el.setAttribute(k, v === true ? '' : v); });
    kids.flat().forEach((k) => k != null && el.append(k.nodeType ? k : document.createTextNode(k)));
    return el;
  };
  const fname = (id) => (S[id] && S[id].attributes.friendly_name ? `${S[id].attributes.friendly_name}` : id || '');
  const entityList = (o = {}) => Object.keys(S).filter((id) => {
    const d = id.split('.')[0];
    if (o.domain && ![].concat(o.domain).includes(d)) return false;
    if (o.device_class && ![].concat(o.device_class).includes(S[id].attributes.device_class)) return false;
    return true;
  }).sort();
  const ACTIONS = [['', 'Par défaut'], ['more-info', 'Afficher les détails'], ['toggle', 'Basculer'], ['navigate', 'Naviguer'], ['perform-action', 'Exécuter une action'], ['url', 'Ouvrir une URL'], ['none', 'Aucune action']];
  const formatValue = (v, selector = {}) => {
    if (v == null || v === '') return '';
    if (selector.entity) return [].concat(v).map(fname).join(', ');
    if (selector.select) { const o = selector.select.options.find((x) => x.value === v); return o ? o.label : v; }
    if (selector.ui_action) return (ACTIONS.find((a) => a[0] === v.action) || [, ''])[1];
    if (selector.boolean) return '';
    return Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? '' : String(v);
  };

  const selectorInput = (selector, value, label, set, required) => {
    const row = (control) => h('label', { class: 'f' }, h('span', { class: 'l' }, label + (required ? ' *' : '')), control);
    const options = (list, cur, empty = '—') => [h('option', { value: '' }, empty), ...list.map(([v, t]) => h('option', { value: v, selected: v === cur }, t))];
    if (selector.entity && selector.entity.multiple) {
      const list = [].concat(value || []);
      return row(h('div', { class: 'multi' },
        ...list.map((id, i) => h('span', { class: 'chip' }, fname(id), h('button', { type: 'button', 'aria-label': 'Retirer', onclick: () => set(list.filter((_, j) => j !== i)) }, '×'))),
        h('select', { onchange: (e) => e.target.value && set([...list, e.target.value]) }, ...options(entityList(selector.entity).filter((id) => !list.includes(id)).map((id) => [id, `${fname(id)} (${id})`]), '', '+ Ajouter une entité'))));
    }
    if (selector.entity) return row(h('select', { onchange: (e) => set(e.target.value) }, ...options(entityList(selector.entity).map((id) => [id, `${fname(id)} (${id})`]), value)));
    if (selector.area) return row(h('select', { onchange: (e) => set(e.target.value) }, ...options(Object.values(AREAS).map((a) => [a.area_id, a.name]), value)));
    if (selector.select) return row(h('select', { onchange: (e) => set(e.target.value) }, ...options(selector.select.options.map((o) => [o.value, o.label]), value)));
    if (selector.boolean) return h('label', { class: 'f sw' }, h('input', { type: 'checkbox', checked: value === true || (value == null && false), onchange: (e) => set(e.target.checked) }), h('span', { class: 'l' }, label));
    if (selector.number) {
      const n = selector.number;
      return row(h('span', { class: 'num' }, h('input', { type: 'number', min: n.min, max: n.max, step: n.step === 'any' ? 'any' : n.step, value: value ?? '', onchange: (e) => set(e.target.value === '' ? undefined : Number(e.target.value)) }), n.unit_of_measurement ? h('em', {}, n.unit_of_measurement) : null));
    }
    if (selector.icon) return row(h('span', { class: 'num' }, h('ha-icon', { icon: value || 'mdi:circle-outline' }), h('input', { value: value || '', placeholder: 'mdi:…', onchange: (e) => set(e.target.value) })));
    if (selector.text && selector.text.multiple) return row(h('input', { value: [].concat(value || []).join(', '), placeholder: 'séparées par des virgules', onchange: (e) => set(e.target.value.split(',').map((x) => x.trim()).filter(Boolean)) }));
    if (selector.text && selector.text.type === 'color') return row(h('span', { class: 'num' }, h('input', { type: 'color', value: value || '#888888', onchange: (e) => set(e.target.value) }), h('input', { value: value || '', placeholder: '#RRGGBB', onchange: (e) => set(e.target.value) })));
    if (selector.text) return row(h('input', { value: value ?? '', onchange: (e) => set(e.target.value) }));
    if (selector.ui_action) {
      const a = value || {};
      const extra = a.action === 'navigate' ? h('input', { value: a.navigation_path || '', placeholder: '/maison/salon', onchange: (e) => set({ ...a, navigation_path: e.target.value }) })
        : a.action === 'url' ? h('input', { value: a.url_path || '', placeholder: 'https://…', onchange: (e) => set({ ...a, url_path: e.target.value }) })
          : a.action === 'perform-action' ? h('input', { value: a.perform_action || '', placeholder: 'light.turn_on', onchange: (e) => set({ ...a, perform_action: e.target.value }) }) : null;
      return row(h('span', { class: 'col' }, h('select', { onchange: (e) => set(e.target.value ? { action: e.target.value } : undefined) }, ...ACTIONS.slice(1).map(([v, t]) => h('option', { value: v, selected: v === a.action }, t)).reduce((acc, o) => [...acc, o], [h('option', { value: '' }, 'Par défaut')])), extra));
    }
    if (selector.object && selector.object.fields) return objectList(selector.object, value, label, set);
    return row(h('textarea', { rows: 3, onchange: (e) => { try { set(JSON.parse(e.target.value)); } catch (err) { /* ignore */ } } }, value ? JSON.stringify(value) : ''));
  };

  /* "object" selector (list of items): each item opens in a sub-form */
  const objectList = (o, value, label, set) => {
    const items = [].concat(value || []);
    const fields = o.fields;
    const schema = Object.entries(fields).map(([name, f]) => ({ name, selector: f.selector, required: f.required }));
    const labelOf = (it) => (o.label_field ? formatValue(it[o.label_field], fields[o.label_field].selector) : Object.keys(fields).map((k) => formatValue(it[k], fields[k].selector)).filter(Boolean).join(' · ')) || '(sans nom)';
    const box = h('div', { class: 'obj' }, h('div', { class: 'l' }, label));
    const edit = (i) => {
      const dlg = h('div', { class: 'dlg' });
      const panel = h('div', { class: 'pan' }, h('h3', {}, i < 0 ? 'Ajouter' : 'Modifier'));
      const form = document.createElement('ha-form');
      let data = i < 0 ? Object.fromEntries(Object.entries(fields).filter(([, f]) => 'default' in f).map(([k, f]) => [k, f.default])) : { ...items[i] };
      form.computeLabel = (s) => fields[s.name] ? fields[s.name].label : s.name;
      form.hass = hass; form.schema = schema; form.data = data;
      form.addEventListener('value-changed', (e) => { e.stopPropagation(); data = e.detail.value; form.data = data; });
      const close = () => dlg.remove();
      panel.append(form, h('div', { class: 'btns' }, h('button', { type: 'button', class: 'ghost', onclick: close }, 'Annuler'), h('button', { type: 'button', class: 'pri', onclick: () => {
        const clean = Object.fromEntries(Object.entries(data).filter(([, x]) => x !== '' && x != null));
        set(i < 0 ? [...items, clean] : items.map((x, j) => (j === i ? clean : x))); close();
      } }, 'Enregistrer')));
      dlg.append(panel);
      document.body.append(dlg);
    };
    items.forEach((it, i) => {
      const desc = o.description_field ? formatValue(it[o.description_field], fields[o.description_field].selector) : '';
      box.append(h('div', { class: 'item' },
        h('span', { class: 'mv' }, h('button', { type: 'button', 'aria-label': 'Monter', disabled: i === 0, onclick: () => { const n = items.slice(); n.splice(i - 1, 0, n.splice(i, 1)[0]); set(n); } }, '↑')),
        h('span', { class: 'tx' }, h('b', {}, labelOf(it)), desc ? h('small', {}, desc) : null),
        h('button', { type: 'button', 'aria-label': 'Modifier', onclick: () => edit(i) }, '✎'),
        h('button', { type: 'button', 'aria-label': 'Supprimer', onclick: () => set(items.filter((_, j) => j !== i)) }, '🗑')));
    });
    box.append(h('button', { type: 'button', class: 'pri add', onclick: () => edit(-1) }, 'Ajouter'));
    return box;
  };

  class HaForm extends HTMLElement {
    set hass(v) { this._hass = v; }
    set schema(v) { this._schema = v; this._r(); }
    set data(v) { this._data = v; this._r(); }
    get data() { return this._data; }
    _r() {
      if (!this._schema || !this._data) return;
      cancelAnimationFrame(this._raf);
      this._raf = requestAnimationFrame(() => {
        const open = [...this.querySelectorAll(':scope details')].map((d) => d.open);
        this.innerHTML = '';
        this.append(...this._items(this._schema, this._data, (next) => this._emit(next)));
        [...this.querySelectorAll(':scope details')].forEach((d, i) => { if (open[i]) d.open = true; });
      });
    }
    _emit(value) { this._data = value; this.dispatchEvent(new CustomEvent('value-changed', { detail: { value }, bubbles: true, composed: true })); }
    _items(schema, data, setAll) {
      return schema.map((s) => {
        const flat = !s.name || s.flatten;
        const sub = flat ? data : (data[s.name] || {});
        const setSub = (v) => setAll(flat ? v : { ...data, [s.name]: v });
        if (s.type === 'grid') return h('div', { class: 'grid' }, ...this._items(s.schema, sub, setSub));
        if (s.type === 'expandable') return h('details', { class: 'exp' }, h('summary', {}, s.icon ? h('ha-icon', { icon: s.icon }) : null, this.computeLabel ? this.computeLabel(s) : s.title), ...this._items(s.schema, sub, setSub));
        const label = this.computeLabel ? this.computeLabel(s) : s.name;
        return selectorInput(s.selector || {}, data[s.name], label, (v) => {
          const next = { ...data };
          if (v === undefined || v === '') delete next[s.name]; else next[s.name] = v;
          setAll(next);
        }, s.required);
      });
    }
  }
  customElements.define('ha-form', HaForm);
  customElements.define('ha-entity-picker', class extends HTMLElement {});

  /* Nested cards editor (imitation of the vertical stack one) */
  const GLASSHAUS_TYPES = [...window.customCards].map((c) => c.type).filter((t) => t !== 'glasshaus-layout-card');
  class StackEditor extends HTMLElement {
    setConfig(c) { this._c = c; this._r(); }
    set hass(v) { this._hass = v; }
    _r() {
      const cards = this._c.cards || [];
      const emit = (next) => this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: { ...this._c, cards: next } }, bubbles: true, composed: true }));
      this.innerHTML = '';
      this.append(h('div', { class: 'obj' }, h('div', { class: 'l' }, `Cards de la grille (${cards.length})`),
        ...cards.map((c, i) => h('div', { class: 'item' }, h('span', { class: 'tx' }, h('b', {}, (window.customCards.find((x) => `custom:${x.type}` === c.type) || { name: c.type }).name), h('small', {}, c.span ? `${c.span} colonne(s)` : '1 colonne')),
          h('button', { type: 'button', 'aria-label': 'Supprimer', onclick: () => emit(cards.filter((_, j) => j !== i)) }, '🗑'))),
        h('select', { onchange: (e) => {
          const t = e.target.value; if (!t) return;
          const cls = customElements.get(t);
          emit([...cards, { type: `custom:${t}`, ...(cls.getStubConfig ? cls.getStubConfig(hass) : {}) }]);
        } }, h('option', { value: '' }, '+ Ajouter une card'), ...GLASSHAUS_TYPES.map((t) => h('option', { value: t }, window.customCards.find((x) => x.type === t).name)))));
    }
  }
  customElements.define('hui-stack-card-editor-demo', StackEditor);
  class VStack extends HTMLElement { static getConfigElement() { return document.createElement('hui-stack-card-editor-demo'); } setConfig() {} }
  customElements.define('hui-vertical-stack-demo', VStack);
  window.loadCardHelpers = async () => ({
    createCardElement: (c) => {
      if (c.type === 'vertical-stack') return new VStack();
      const el = document.createElement(String(c.type).replace(/^custom:/, ''));
      try { el.setConfig(c); } catch (e) { /* ignore */ }
      return el;
    },
  });

  /* ---------------- Page ---------------- */
  const yaml = (v, ind = '') => {
    const scalar = (x) => (typeof x === 'string' ? (/^[\w./#°+-][\w ./#°+:,-]*$/.test(x) && !/^(on|off|yes|no|true|false|\d+)$/i.test(x) && !/: /.test(x) ? x : JSON.stringify(x)) : String(x));
    if (Array.isArray(v)) return v.map((x) => (x && typeof x === 'object' ? `${ind}- ${yaml(x, ind + '  ').trimStart()}` : `${ind}- ${scalar(x)}`)).join('\n');
    return Object.entries(v).map(([k, x]) => (x && typeof x === 'object' ? ((Array.isArray(x) && !x.length) || !Object.keys(x).length ? `${ind}${k}: ${Array.isArray(x) ? '[]' : '{}'}` : `${ind}${k}:\n${yaml(x, Array.isArray(x) ? ind + '  ' : ind + '  ')}`) : `${ind}${k}: ${scalar(x)}`)).join('\n');
  };
  const START = {
    'glasshaus-room-card': { type: 'custom:glasshaus-room-card', name: '', buttons: [] },
    'glasshaus-transport-card': { type: 'custom:glasshaus-transport-card', title: 'Gare de Lyon', walk_minutes: 4, line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0' },
    'glasshaus-layout-card': { type: 'custom:glasshaus-layout-card', columns: 4, mobile_columns: 2, cards: [{ type: 'custom:glasshaus-tile-card', entity: 'light.lampe_salon' }, { type: 'custom:glasshaus-tile-card', entity: 'climate.salon' }] },
  };
  const TYPES = window.customCards;
  const tabs = document.getElementById('types');
  const editorHost = document.getElementById('editor');
  const previewHost = document.getElementById('preview');
  const yamlHost = document.getElementById('yaml');
  let current = null;
  const show = (cfg) => {
    previewHost.innerHTML = '';
    try {
      const el = document.createElement(cfg.type.replace(/^custom:/, ''));
      el.setConfig(cfg);
      previewHost.append(el);
      el.hass = hass;
    } catch (err) { previewHost.append(h('p', { class: 'err' }, String(err.message || err))); }
    yamlHost.textContent = yaml(cfg);
  };
  const open = (type) => {
    current = type;
    [...tabs.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === type));
    const cls = customElements.get(type);
    const cfg = START[type] || { type: `custom:${type}`, ...(cls.getStubConfig ? cls.getStubConfig(hass) : {}) };
    editorHost.innerHTML = '';
    const ed = cls.getConfigElement();
    ed.addEventListener('config-changed', (e) => { if (current === type) { ed.setConfig(e.detail.config); show(e.detail.config); } });
    editorHost.append(ed);
    ed.setConfig(cfg);
    ed.hass = hass;
    show(cfg);
    window.__glasshausEditor = ed;
  };
  TYPES.forEach((c) => tabs.append(h('button', { type: 'button', 'data-type': c.type, onclick: () => open(c.type) }, c.name.replace('Glasshaus · ', ''))));
  Object.entries(window.GLASSHAUS_THEMES['Glasshaus Midnight']).forEach(([k, v]) => document.getElementById('stage').style.setProperty(`--${k}`, v));
  window.__glasshausOpenEditor = open;
  open(new URLSearchParams(location.search).get('card') || 'glasshaus-room-card');
})();
