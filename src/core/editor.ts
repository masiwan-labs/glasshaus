import { LitElement, html, nothing } from 'lit';
import { domainOf } from './utils.ts';
import { language, setLanguage, t } from './i18n.ts';
import { AIR_CLASSES } from './air.ts';
import { thumb } from './thumbs.ts';
import type { CardConfig, Hass, HassArea, HassDevice, HassEntityRegistryEntry } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Visual editor                                                       */
/* ------------------------------------------------------------------ */
/* Each card has a Home Assistant form (ha-form) that covers all its options:
   no need for the YAML editor. Lists (badges, lines, buttons…) use Home Assistant's
   "object" selector: a list of items you add, edit, reorder and delete.
   Smart defaults (see SUGGEST) fill the still-empty fields from the chosen room or device. */
/** A field of the ha-form form */
export type Field = Record<string, any>;
/** A card's visual editor: its form, and the conversions between YAML and form */
export interface EditorDef {
  schema: Field[];
  note?: string;
  cards?: boolean;
  toForm?: (config: CardConfig) => CardConfig;
  fromForm?: (valuesList: CardConfig, legacy: CardConfig) => CardConfig;
  labels?: Record<string, string>;
  /** Layouts offered as thumbnails above the form: a click sets several options at once */
  presets?: Preset[];
}
/** A layout of the card: the options it sets (false or undefined: off / taken away) and its thumbnail (src/core/thumbs.ts) */
export interface Preset { id: string; label: string; config: CardConfig }
export const sel = (name: string, selector: Record<string, any>, extra: Record<string, any> = {}): Field => ({ name, selector, ...extra });
export const E = (name: string, domain?: string | string[], extra: Record<string, any> = {}) => sel(name, { entity: domain ? { domain, ...extra } : { ...extra } });
export const T = (name: string) => sel(name, { text: {} });
export const I = (name: string) => sel(name, { icon: {} });
export const B = (name: string) => sel(name, { boolean: {} });
export const N = (name: string, min: number, max: number, step = 1, unit?: string) => sel(name, { number: { min, max, step, mode: 'box', unit_of_measurement: unit } });
export const G = (fields: Field[]): Field => ({ type: 'grid', name: '', schema: fields });
/* Collapsible section; flatten: its fields stay at the top level of the configuration. expanded: open at first */
export const X = (name: string, title: string, schema: Field[], icon?: string, expanded = false): Field => ({ type: 'expandable', name, title, flatten: true, icon, schema, ...(expanded ? { expanded: true } : {}) });
export const ACTIONS = [G([sel('tap_action', { ui_action: {} }), sel('hold_action', { ui_action: {} })])];
export const SELECT = (options: unknown[], extra: Record<string, any> = {}) => ({ select: { mode: 'dropdown', options, ...extra } });
/* Field of a list item (object selector) */
export const F = (label: string, selector: Record<string, any>, extra: Record<string, any> = {}) => ({ label, selector, ...extra });
export const LIST = (name: string, fields: Record<string, Field>, extra: Record<string, any> = {}) => sel(name, { object: { multiple: true, fields, ...extra } });
export const ACTION_FIELDS = { tap_action: F('Tap action', { ui_action: {} }), hold_action: F('Long press action', { ui_action: {} }) };
/* The card's place in a glasshaus-layout-card grid */
export const SPAN = X('grid', 'Place in the Glasshaus grid', [G([N('span', 1, 6), N('mobile_span', 1, 4), N('row_span', 1, 6)])], 'mdi:view-grid-outline');

export const LABELS: Record<string, string> = {
  entity: 'Entity', name: 'Name', icon: 'Icon', title: 'Title', subtitle: 'Subtitle (replaces the greeting)', home_path: 'Icon link',
  greeting: 'Fixed greeting', label: 'Label above the name', image: 'Device image (URL)', height: 'Height (px)', slider: 'Drag to adjust',
  media_layout: 'media|Layout',
  title_entity: 'Player that gives the title, if this one only shows the app',
  gauge: 'Animated gauge', gauge_max: 'Value of a full gauge (100, or 3000 W for the sun)',
  controls: '+ / − buttons', step: 'Setpoint step (°C)',
  show_hourly: 'Hourly forecast', show_daily: 'Daily forecast', days: 'Number of days', hours: 'Number of hours',
  show_curve: 'Temperature curve', scene: 'Background', compact: 'Compact version', one_line: 'One line', large_art: 'Large artwork',
  area: 'Home Assistant area (fills in the rest)', temperature: 'Temperature sensor', humidity: 'Humidity sensor',
  active_entity: 'Entity that tints the card (presence…)', navigation_path: 'Room view (e.g. /home/living-room)', buttons: 'Quick buttons',
  light_glow: 'The glass takes the colour of the lights that are on', lights: 'Lights to follow (the buttons\' and the area\'s if empty)',
  info: 'Extra info', secondary_entity: 'Secondary entity', secondary_name: 'Secondary name', bars: 'Number of bars',
  graph_height: 'Graph height (px)', graph_style: 'Drawing', orange_from: 'Orange from', red_from: 'Red from', events: 'Devices (found by themselves when empty)', chips: 'Chips', scroll: 'Horizontal scrolling', badges: 'Badges',
  auto: 'Automatic detection', open_minutes: 'Open alert after (min)', battery_threshold: 'Low battery threshold (%)',
  batteries: 'Watch batteries', silent: 'Say when a device no longer answers', air: 'Say when a room needs air', battery_exclude: 'Batteries to ignore', show_empty: 'Show "All is well" when there is no alert',
  empty_message: 'Message when all is well', max: 'Alerts shown before "+ others"', exclude: 'Entities to ignore', alerts: 'Custom alerts',
  tap_action: 'Tap action', hold_action: 'Long press action', floating: 'Floating bar', items: 'Navigation buttons',
  show_alerts: 'Show the alerts in this card', chips_icons: 'Chips as a line of icons (a tap opens the list)',
  summary: 'Show the summary under the greeting', summary_lines: 'Sentences shown before "+ others"', summary_topics: 'Subjects (all if empty; dangers are always told)', summary_calendars: 'Calendars (all if empty)',
  lines: 'Lines', walk_minutes: 'Walking time to the stop', count: 'Departures shown per line',
  span: 'Width (columns)', mobile_span: 'Width on mobile', row_span: 'Height (rows)',
  columns: 'Columns (large screen)', mobile_columns: 'Columns (mobile)', gap: 'Spacing (px)', breakpoint: 'Switch to mobile below (px)',
  max_width: 'Maximum width (px)', padding: 'Padding (CSS, e.g. 16px 16px 110px)',
  sunny: 'Sunny', 'sunny-night': 'Clear night', partlycloudy: 'Partly cloudy', 'partlycloudy-night': 'Cloudy, at night', cloudy: 'Cloudy',
  rainy: 'Rain', pouring: 'Pouring', snowy: 'Snow', fog: 'Fog', lightning: 'Thunderstorm', windy: 'Wind', default: 'Other cases',
};
/* Labels and titles of a schema in the user's language (kept per schema and language) */
const localized = new WeakMap<object, { lang: string; schema: Field[] }>();
const translateDeep = (x: any): any => (Array.isArray(x) ? x.map(translateDeep)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, (k === 'label' || k === 'title') && typeof v === 'string' ? t(v) : translateDeep(v)])) : x);
export const localizeSchema = (schema: Field[]): Field[] => {
  const hit = localized.get(schema);
  if (hit && hit.lang === language()) return hit.schema;
  const out = translateDeep(schema);
  localized.set(schema, { lang: language(), schema: out });
  return out;
};
/* Removes empty fields; "items" (navigation) and "cards" (layout) stay, even empty, because they are required */
export const clean = (o: CardConfig): CardConfig => Object.fromEntries(Object.entries(o).filter(([k, x]) => x !== '' && x !== undefined && x !== null && !(Array.isArray(x) && !x.length && !['items', 'cards'].includes(k))));
export const opts = (pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));
export const MODE_OPTS = opts([['metro', 'Metro'], ['rer', 'RER'], ['transilien', 'Transilien train'], ['tram', 'Tram'], ['bus', 'Bus']]);
export const DOMAIN_OPTS = opts([['light', 'Lights on'], ['person', 'People at home'], ['media_player', 'Media playing'], ['lock', 'Unlocked locks'],
  ['cover', 'Open shutters'], ['switch', 'Outlets on'], ['climate', 'Active heating'], ['fan', 'Fans running'],
  ['binary_sensor', 'Active sensors'], ['vacuum', 'Vacuums running']]);
export const SEV_OPTS = opts([['critical', 'Critical (red)'], ['warning', 'Warning (orange)'], ['info', 'Information (blue)']]);
export const BADGE_COLOR_OPTS = opts([['warn', 'Orange (alert)'], ['ok', 'Green']]);
export const GAUGE_OPTS = opts([['auto', 'Automatic'], ['water', 'gauge|Water'], ['battery', 'gauge|Battery'], ['sun', 'gauge|Sun'], ['none', 'gauge|None']]);
export const GRAPH_OPTS = opts([['auto', 'Automatic'], ['line', 'graph|Curve'], ['levels', 'Curve with levels'], ['compare', 'Today and yesterday'], ['events', 'Curve that explains itself'], ['usual', 'Compared with usual'], ['bars', 'graph|Bars']]);
export const MEDIA_LAYOUT_OPTS = opts([['auto', 'Automatic (video for a TV)'], ['music', 'media|Music'], ['video', 'media|Video']]);
export const SCENE_OPTS = opts([['sky', 'scene|Sky'], ['mountains', 'scene|Mountains'], ['house', 'scene|Glass house'], ['sea', 'scene|Seaside'], ['forest', 'scene|Forest'], ['city', 'scene|City']]);
export const WEATHER_IMAGES = ['sunny', 'sunny-night', 'partlycloudy', 'partlycloudy-night', 'cloudy', 'rainy', 'pouring', 'snowy', 'fog', 'lightning', 'windy', 'default'];
export const BUTTON_DOMAINS = ['light', 'fan', 'media_player', 'cover', 'switch', 'lock', 'climate', 'vacuum', 'input_boolean', 'scene', 'script'];

/* Simple lists ⇄ object lists: "light.x" becomes { entity: light.x } in the form,
   and turns back into a plain string if it has no other setting (shorter YAML). */
export const asObjects = (list: unknown[] | undefined): any[] => (list || []).map((x) => (typeof x === 'string' ? { entity: x } : x));
export const asCompact = (list: any[] | undefined): unknown[] => (list || []).map((x) => (x && Object.keys(x).length === 1 && x.entity ? x.entity : x));

/* ------------------------------------------------------------------ */
/* Smart defaults                                                      */
/* ------------------------------------------------------------------ */
/* Home Assistant registries (hass.entities, hass.devices, hass.areas): room and device of each entity. */
export const reg = (hass: Hass, id: string): HassEntityRegistryEntry => (hass.entities && hass.entities[id]) || {};
export const areaOf = (hass: Hass, id: string): string | null => { const e = reg(hass, id); return e.area_id || (e.device_id && hass.devices && hass.devices[e.device_id] || {} as HassDevice).area_id || null; };
export const deviceOf = (hass: Hass, id: string): string | null => reg(hass, id).device_id || null;
export const visible = (hass: Hass, id: string): boolean => { const e = reg(hass, id); return !e.hidden && !e.entity_category; };
export const dcOf = (hass: Hass, id: string): string => (hass.states[id] && hass.states[id].attributes.device_class) || '';
export const find = (hass: Hass, test: (id: string) => boolean): string[] => Object.keys(hass.states).filter((id) => visible(hass, id) && test(id));
export const inArea = (hass: Hass, area: string) => (id: string) => areaOf(hass, id) === area;
export const onDevice = (hass: Hass, dev: string | null) => (id: string) => !!dev && deviceOf(hass, id) === dev;
export const sensorOf = (dc: string) => (hass: Hass, id: string) => domainOf(id) === 'sensor' && dcOf(hass, id) === dc;

/** Smart defaults: (hass, new form values, old ones) => completed values */
export const SUGGEST: Record<string, (hass: Hass, next: CardConfig, old: CardConfig) => CardConfig> = {
  /* Room: choosing the Home Assistant area fills in name, icon, sensors, presence and buttons */
  'glasshaus-room-card': (hass, next, old) => {
    if (!next.area || next.area === old.area) return next;
    const area: Partial<HassArea> = (hass.areas || {})[next.area] || {};
    const here = inArea(hass, next.area);
    const first = (test) => find(hass, (id) => here(id) && test(id))[0];
    const out = { ...next };
    if (!out.name && area.name) out.name = area.name;
    if (!out.icon && area.icon) out.icon = area.icon;
    if (!out.temperature) out.temperature = (area.temperature_entity_id) || first((id) => sensorOf('temperature')(hass, id));
    if (!out.humidity) out.humidity = (area.humidity_entity_id) || first((id) => sensorOf('humidity')(hass, id));
    if (!out.active_entity) out.active_entity = first((id) => domainOf(id) === 'binary_sensor' && ['occupancy', 'presence', 'motion'].includes(dcOf(hass, id)));
    if (!(out.buttons || []).length) {
      const rank = (id) => ['light', 'media_player', 'fan', 'cover', 'climate', 'switch'].indexOf(domainOf(id));
      out.buttons = find(hass, (id) => here(id) && rank(id) >= 0).sort((a, b) => rank(a) - rank(b)).slice(0, 4).map((entity) => ({ entity }));
    }
    return out;
  },
  /* Tile: the name of the device's room becomes the label ("Living room") */
  'glasshaus-tile-card': (hass, next, old) => {
    if (!next.entity || next.entity === old.entity || next.label) return next;
    const area = (hass.areas || {})[areaOf(hass, next.entity)];
    return area ? { ...next, label: area.name } : next;
  },
  /* Graph: a power sensor suggests the same device's energy, and vice versa */
  'glasshaus-graph-card': (hass, next, old) => {
    if (!next.entity || next.entity === old.entity || next.secondary_entity) return next;
    const want = { power: 'energy', energy: 'power', temperature: 'humidity', humidity: 'temperature' }[dcOf(hass, next.entity)];
    if (!want) return next;
    const dev = deviceOf(hass, next.entity);
    const same = find(hass, (id) => id !== next.entity && onDevice(hass, dev)(id) && sensorOf(want)(hass, id))[0]
      || (want === 'energy' ? find(hass, (id) => sensorOf('energy')(hass, id))[0] : null);
    return same ? { ...next, secondary_entity: same } : next;
  },
  /* Transit: for each line, the disruption sensor and the stop name come from the same IDFM device */
  'glasshaus-transport-card': (hass, next, old) => {
    const before = old.lines || [];
    const lines = (next.lines || []).map((l, i) => {
      if (!l.entity || (before[i] && before[i].entity === l.entity)) return l;
      const out = { ...l };
      const dev = deviceOf(hass, l.entity);
      if (!out.traffic) out.traffic = find(hass, (id) => domainOf(id) === 'binary_sensor' && onDevice(hass, dev)(id))[0];
      if (!out.stop && dev && hass.devices && hass.devices[dev]) out.stop = hass.devices[dev].name_by_user || hass.devices[dev].name;
      return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
    });
    return { ...next, lines };
  },
};

/* Suggestions in Home Assistant's card picker ("Community") when an entity is chosen */
/** A card suggestion for an entity */
export interface Suggestion { label?: string; config: CardConfig }
export const suggestCard = (hass: Hass, id: string): Suggestion | Suggestion[] | null => {
  const d = domainOf(id); const dc = dcOf(hass, id);
  if (d === 'weather') return { config: { type: 'custom:glasshaus-weather-card', entity: id } };
  if (d === 'media_player') return [{ label: t('Player'), config: { type: 'custom:glasshaus-media-card', entity: id } }, { label: t('Tile'), config: { type: 'custom:glasshaus-tile-card', entity: id } }];
  if (d === 'vacuum') return [{ label: t('Robot vacuum'), config: { type: 'custom:glasshaus-vacuum-card', entity: id } }, { label: t('Tile'), config: { type: 'custom:glasshaus-tile-card', entity: id } }];
  if (d === 'sensor' && AIR_CLASSES.includes(dc) && dc !== 'humidity') return [{ label: t('Air quality'), config: { type: 'custom:glasshaus-air-quality-card' } }, { label: t('Tile'), config: { type: 'custom:glasshaus-tile-card', entity: id } }];
  if (['light', 'switch', 'fan', 'cover', 'lock', 'climate', 'input_boolean'].includes(d)) return { config: { type: 'custom:glasshaus-tile-card', entity: id } };
  if (d === 'sensor' && /^sensor\.idfm_.*_\d+$/.test(id)) return { config: { type: 'custom:glasshaus-transport-card', lines: [{ entity: id }] } };
  if (d === 'sensor' && ['power', 'energy', 'temperature', 'humidity', 'carbon_dioxide', 'water', 'gas'].includes(dc)) {
    return [{ label: t('Graph'), config: { type: 'custom:glasshaus-graph-card', entity: id } }, { label: t('Tile'), config: { type: 'custom:glasshaus-tile-card', entity: id } }];
  }
  if (d === 'sensor' || d === 'binary_sensor') return { config: { type: 'custom:glasshaus-tile-card', entity: id } };
  return null;
};

/* ------------------------------------------------------------------ */
/* Formulaires                                                         */
/* ------------------------------------------------------------------ */
/* The chips card, and the header that carries its own chips */
const CHIPS = LIST('chips', {
  domain: F('Summary by type', SELECT(DOMAIN_OPTS)),
  temperature: F('Temperatures (min–max range)', { entity: { multiple: true, domain: 'sensor', device_class: 'temperature' } }),
  entity: F('Or an entity', { entity: {} }),
  name: F('Name', { text: {} }),
  icon: F('Icon', { icon: {} }),
  none_label: F('Text when there are none', { text: {} }),
  ...ACTION_FIELDS,
});
/* Your own alerts, in the Alerts card and in the Header card that shows the alerts */
const OWN_ALERTS = LIST('alerts', {
    entity: F('Watched entity', { entity: {} }, { required: true }),
    state: F('Triggering state (e.g. on, open)', { text: {} }),
    above: F('Or value above', { number: { mode: 'box', step: 'any' } }),
    below: F('Or value below', { number: { mode: 'box', step: 'any' } }),
    for_minutes: F('For at least (min)', { number: { min: 0, max: 1440, mode: 'box', unit_of_measurement: 'min' } }),
    condition_entity: F('Only if this entity…', { entity: {} }),
    condition_state: F('…is in this state', { text: {} }),
    message: F('Message', { text: {} }),
    secondary: F('Secondary text', { text: {} }),
    severity: F('Severity', SELECT(SEV_OPTS), { default: 'warning' }),
    icon: F('Icon', { icon: {} }),
    action_label: F('Button: label (e.g. Turn off)', { text: {} }),
    action_run: F('Button: action', { ui_action: {} }),
  }, { label_field: 'message', description_field: 'entity' });
const alertsToForm = (list) => (list || []).map(({ action, ...r }) => (action ? { ...r, action_label: action.label, action_run: (({ label, ...a }) => a)(action) } : r));
const alertsFromForm = (list) => (list || []).map(({ action_label, action_run, ...r }) => (action_run && action_run.action ? { ...r, action: clean({ label: action_label, ...action_run }) } : r));
/* The summary of the day under the greeting: its subjects (src/core/summary.ts) */
export const TOPIC_OPTS = opts([['weather', 'Weather'], ['security', 'Doors, windows, alarm and absence'], ['comfort', 'Heating, heat and air'], ['appliances', 'Machines, robot vacuum and solar'], ['calendar', 'Calendar, bins and tasks'], ['transport', 'topic|Traffic'], ['upkeep', 'Batteries, silent devices and updates']]);
export const EDITORS: Record<string, EditorDef> = {
  'glasshaus-header-card': {
    presets: [
      { id: 'header-one', label: 'All in one card', config: { summary: true, show_alerts: true, chips_icons: true } },
      { id: 'header-simple', label: 'Title and chips', config: { summary: false, show_alerts: false, chips_icons: false } },
    ],
    schema: [G([T('title'), I('icon')]), G([T('subtitle'), T('name')]), T('home_path'),
      LIST('badges', {
        domain: F('Count a type (or pick an entity)', SELECT(DOMAIN_OPTS)),
        entity: F('Entity', { entity: {} }),
        icon: F('Icon', { icon: {} }),
        color: F('Counter colour', SELECT(BADGE_COLOR_OPTS)),
        show_state: F("Show the entity's state", { boolean: {} }, { default: true }),
        hide_if_zero: F('Hide at zero', { boolean: {} }, { default: true }),
        ...ACTION_FIELDS,
      }),
      CHIPS, B('chips_icons'),
      X('header_alerts', 'Alerts', [B('show_alerts'), G([N('open_minutes', 0, 240, 1, 'min'), N('battery_threshold', 5, 50, 5, '%')]), G([B('batteries'), B('silent'), B('air')]), sel('exclude', { entity: { multiple: true } }), sel('battery_exclude', { entity: { multiple: true, domain: ['sensor', 'binary_sensor'], device_class: 'battery' } }), OWN_ALERTS], 'mdi:alert-outline', true),
      X('daily_summary', 'Summary of the day', [G([B('summary'), N('summary_lines', 1, 6)]), sel('summary_topics', SELECT(TOPIC_OPTS, { multiple: true })), sel('summary_calendars', { entity: { multiple: true, domain: 'calendar' } })], 'mdi:text-box-check-outline', true),
      X('actions', 'Tap action', [sel('tap_action', { ui_action: {} })], 'mdi:gesture-tap'), SPAN],
    /* "greeting" is the older name of "subtitle": the editor turns it into the new one */
    toForm: ({ greeting, ...c }) => ({ ...c, ...(greeting && !c.subtitle ? { subtitle: greeting } : {}), alerts: alertsToForm(c.alerts) }),
    fromForm: (v) => ({ ...v, alerts: alertsFromForm(v.alerts) }),
  },
  'glasshaus-weather-card': {
    presets: [
      { id: 'weather-full', label: 'Full', config: { show_hourly: true, show_curve: true, show_daily: true, compact: false } },
      { id: 'weather-today', label: 'layout|Today', config: { show_hourly: true, show_curve: true, show_daily: false, compact: false } },
      { id: 'weather-week', label: 'Week', config: { show_hourly: false, show_curve: false, show_daily: true, days: 7, compact: false } },
      { id: 'weather-compact', label: 'Compact', config: { show_hourly: true, show_daily: false, compact: true } },
      { id: 'weather-line', label: 'One line', config: { show_hourly: false, show_daily: false, compact: true } },
    ],
    schema: [E('entity', 'weather'), sel('scene', SELECT(SCENE_OPTS)),
      X('forecast', 'Forecast', [G([B('show_hourly'), B('show_curve'), B('show_daily'), B('compact')]), G([N('hours', 2, 12), N('days', 1, 7)])], 'mdi:weather-partly-cloudy', true),
      X('content', 'Name and size', [G([T('name'), N('height', 150, 600, 10, 'px')])], 'mdi:text-short'),
      { type: 'expandable', name: 'images', title: 'Your own photos per weather (URL, e.g. /local/weather/sunny.jpg)', icon: 'mdi:image-outline', schema: [G(WEATHER_IMAGES.map(T))] },
      X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
    fromForm: (v) => ({ ...v, images: v.images && Object.keys(v.images).filter((k) => v.images[k]).length ? Object.fromEntries(Object.entries(v.images).filter(([, x]) => x)) : undefined }),
  },
  'glasshaus-media-card': {
    presets: [
      { id: 'media-standard', label: 'Standard', config: { media_layout: 'auto', large_art: false, one_line: false } },
      { id: 'media-large', label: 'Large artwork', config: { media_layout: 'music', large_art: true, one_line: false } },
      { id: 'media-video', label: 'media|Video', config: { media_layout: 'video', large_art: false, one_line: false } },
      { id: 'media-line', label: 'One line', config: { media_layout: 'auto', large_art: false, one_line: true } },
    ],
    schema: [E('entity', 'media_player'), X('content', 'Name and icon', [G([T('name'), I('icon')]), sel('media_layout', SELECT(MEDIA_LAYOUT_OPTS)), G([B('large_art'), B('one_line')])], 'mdi:text-short', true), X('player', 'Media player', [E('title_entity', 'media_player')], 'mdi:television-play'), X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
  },
  'glasshaus-tile-card': {
    presets: [
      { id: 'tile-standard', label: 'Standard', config: { height: 150, slider: true, controls: true } },
      { id: 'tile-compact', label: 'Compact', config: { height: 100, slider: true, controls: true } },
      { id: 'tile-tall', label: 'Tall', config: { height: 220, slider: true, controls: true } },
      { id: 'tile-button', label: 'Button', config: { height: 110, slider: false, controls: false } },
    ],
    schema: [E('entity'),
      X('content', 'Name and icon', [G([T('name'), I('icon')]), T('label')], 'mdi:text-short', true),
      X('look', 'Look and controls', [G([N('height', 90, 300, 5, 'px'), N('step', 0.1, 2, 0.1, '°C')]), G([B('slider'), B('controls')]), B('light_glow'), T('image')], 'mdi:tune-variant'),
      X('gauges', 'Gauge (sensors)', [G([sel('gauge', SELECT(GAUGE_OPTS)), N('gauge_max', 1, 100000, 1)])], 'mdi:gauge'),
      X('player', 'Media player', [E('title_entity', 'media_player')], 'mdi:television-play'),
      X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
  },
  'glasshaus-room-card': {
    schema: [sel('area', { area: {} }),
      X('content', 'Name, icon and link', [G([T('name'), I('icon')]), T('navigation_path')], 'mdi:text-short', true),
      X('sensors', 'Sensors and presence', [G([E('temperature', 'sensor', { device_class: 'temperature' }), E('humidity', 'sensor', { device_class: 'humidity' })]),
        E('active_entity', 'binary_sensor'), sel('info', { entity: { multiple: true } })], 'mdi:thermometer'),
      X('glow', 'Light on the glass', [B('light_glow'), sel('lights', { entity: { domain: 'light', multiple: true } })], 'mdi:lightbulb-on-outline'),
      LIST('buttons', {
        entity: F('Device', { entity: { domain: BUTTON_DOMAINS } }, { required: true }),
        name: F('Name', { text: {} }),
        icon: F('Icon', { icon: {} }),
        ...ACTION_FIELDS,
      }, { label_field: 'entity', description_field: 'name' }),
      X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
    toForm: (c) => ({ ...c, buttons: asObjects(c.buttons), info: [].concat(c.info || []) }),
    fromForm: (v) => ({ ...v, buttons: asCompact(v.buttons) }),
  },
  'glasshaus-graph-card': {
    schema: [E('entity', 'sensor'), G([T('name'), I('icon')]), G([E('secondary_entity', 'sensor'), T('secondary_name')]),
      G([sel('graph_style', SELECT(GRAPH_OPTS)), N('hours', 1, 168, 1, 'h'), N('bars', 6, 96), N('graph_height', 30, 200, 5, 'px')]),
      X('levels', 'Levels (curve with levels)', [G([sel('orange_from', { number: { mode: 'box', step: 'any' } }), sel('red_from', { number: { mode: 'box', step: 'any' } })])], 'mdi:traffic-light-outline'),
      X('events', 'What can explain the curve (curve that explains itself)', [sel('events', { entity: { multiple: true, filter: [{ domain: ['binary_sensor', 'climate', 'switch', 'light', 'fan', 'cover', 'sensor'] }] } })], 'mdi:map-marker-question-outline'), X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
  },
  'glasshaus-chips-card': {
    schema: [
      CHIPS,
      B('scroll'), SPAN],
  },
  'glasshaus-alerts-card': {
    presets: [
      { id: 'alerts-list', label: 'List', config: { one_line: false } },
      { id: 'alerts-line', label: 'One line', config: { one_line: true } },
    ],
    schema: [B('one_line'), G([B('auto'), B('batteries'), B('silent'), B('air')]), G([N('open_minutes', 0, 240, 1, 'min'), N('battery_threshold', 5, 50, 5, '%')]),
      G([B('show_empty'), N('max', 1, 10)]), T('empty_message'),
      sel('exclude', { entity: { multiple: true } }),
      sel('battery_exclude', { entity: { multiple: true, domain: ['sensor', 'binary_sensor'], device_class: 'battery' } }),
      OWN_ALERTS, SPAN],
    /* The card's "action: { label, action, … }" ⇄ two form fields */
    toForm: (c) => ({ ...c, alerts: alertsToForm(c.alerts) }),
    fromForm: (v) => ({ ...v, alerts: alertsFromForm(v.alerts) }),
  },
  'glasshaus-transport-card': {
    schema: [T('title'), G([N('walk_minutes', 0, 30, 1, 'min'), N('count', 1, 5)]),
      LIST('lines', {
        entity: F('IDFM sensor of the line (the first one, …_0)', { entity: { domain: 'sensor' } }, { required: true }),
        line: F('Line (14, A, T3a, 91…)', { text: {} }),
        mode: F('Transport type (guessed if empty)', SELECT(MODE_OPTS)),
        stop: F('Stop (shown)', { text: {} }),
        direction: F("Direction (otherwise the sensor's)", { text: {} }),
        destinations: F('Keep only these destinations', { text: { multiple: true } }),
        exclude_destinations: F('Hide these destinations', { text: { multiple: true } }),
        traffic: F('Disruption sensor', { entity: { domain: 'binary_sensor' } }),
        color: F('Line colour', { text: { type: 'color' } }),
        ...ACTION_FIELDS,
      }, { label_field: 'line', description_field: 'entity' }), SPAN],
    /* A single line written directly in the card (line, entity…) becomes a one-line list */
    toForm: (c) => {
      if (c.lines) return c;
      const { type, title, walk_minutes, count, span, mobile_span, row_span, ...line } = c;
      return { type, title, walk_minutes, count, span, mobile_span, row_span, lines: line.entity || line.entities ? [line] : [] };
    },
    note: 'Pick the first sensor of each line (…_0): the next ones are found automatically, as are the disruption sensor and the stop name when they come from the same device.',
  },
  'glasshaus-nav-card': {
    presets: [
      { id: 'nav-floating', label: 'Floating', config: { floating: true } },
      { id: 'nav-docked', label: 'layout|Docked', config: { floating: false } },
    ],
    schema: [B('floating'),
      LIST('items', {
        name: F('Name', { text: {} }),
        icon: F('Icon', { icon: {} }, { required: true }),
        path: F('View (e.g. /home/living-room)', { text: {} }),
        entity: F('Linked entity (optional)', { entity: {} }),
        tap_action: ACTION_FIELDS.tap_action,
        hold_action: ACTION_FIELDS.hold_action,
      }, { label_field: 'name', description_field: 'path' })],
  },
  'glasshaus-layout-card': {
    schema: [G([N('columns', 1, 8), N('mobile_columns', 1, 4)]), G([N('gap', 0, 40, 1, 'px'), N('breakpoint', 320, 1600, 10, 'px')]),
      G([N('max_width', 480, 2400, 10, 'px'), T('padding')])],
    cards: true,
    note: 'Add the grid\'s cards below. Their width is set in each Glasshaus card, in the "Place in the Glasshaus grid" section.',
  },
};

/* Card defaults: shown in the form (switches ticked, numbers filled in),
   but removed from the YAML as long as they are not changed. */
export const DEFAULTS: Record<string, CardConfig> = {
  'glasshaus-header-card': { batteries: true, silent: true, air: true, open_minutes: 10, battery_threshold: 20, summary_lines: 2 },
  'glasshaus-weather-card': { scene: 'sky', show_hourly: true, show_curve: true, hours: 6, days: 3 },
  'glasshaus-tile-card': { slider: true, controls: true, light_glow: true, height: 150, gauge: 'auto' },
  'glasshaus-room-card': { light_glow: true },
  'glasshaus-graph-card': { hours: 24, graph_style: 'auto' },
  'glasshaus-alerts-card': { auto: true, batteries: true, silent: true, air: true, open_minutes: 10, battery_threshold: 20, max: 3 },
  'glasshaus-transport-card': { count: 3 },
  'glasshaus-nav-card': { floating: true },
  'glasshaus-calendar-card': { view: 'list', content: 'all', days: 7, max_events: 6, max_items: 6, bin_day: true, add_items: true },
  'glasshaus-heating-card': { all_off: true },
  'glasshaus-air-quality-card': { show_outside: true },
  'glasshaus-energy-flow-card': { show_self_sufficiency: true },
  'glasshaus-appliances-card': { notify: true },
  'glasshaus-vacuum-card': { show_rooms: true, show_map: true, show_care: true },
  'glasshaus-layout-card': { columns: 4, mobile_columns: 2, gap: 14, breakpoint: 760, max_width: 1240 },
};
export const withDefaults = (type: string, c: CardConfig): CardConfig => ({ ...(DEFAULTS[type] || {}), ...c });
export const withoutDefaults = (type: string, c: CardConfig): CardConfig => Object.fromEntries(Object.entries(c).filter(([k, x]) => !(DEFAULTS[type] && k in DEFAULTS[type] && DEFAULTS[type][k] === x)));

export let formLoaded: Promise<void> | null = null;
export const loadHaForm = () => {
  if (customElements.get('ha-form') && customElements.get('ha-entity-picker')) return Promise.resolve();
  if (!formLoaded) {
    formLoaded = (async () => {
      try {
        const helpers = await window.loadCardHelpers();
        const card = await helpers.createCardElement({ type: 'tile', entity: 'sun.sun' });
        if (card && card.constructor.getConfigElement) await card.constructor.getConfigElement();
      } catch (e) { /* ignore */ }
    })();
  }
  return formLoaded;
};
/* Home Assistant's nested-card editor (the vertical stack one), for glasshaus-layout-card */
export const loadStackEditor = async () => {
  try {
    const helpers = await window.loadCardHelpers();
    const stack = await helpers.createCardElement({ type: 'vertical-stack', cards: [] });
    return stack && stack.constructor.getConfigElement ? await stack.constructor.getConfigElement() : null;
  } catch (e) { return null; }
};

/* The visual editor of every card: Home Assistant's ha-form, filled from EDITORS.
   It renders in the page (no shadow DOM), like the editors of Home Assistant's own cards. */
export class GlassCardEditor extends LitElement {
  declare _config: CardConfig;
  declare _hass: Hass;
  /** ha-form is loaded (null: not yet; false: unavailable, the YAML editor is still possible) */
  declare _ready: boolean | null;
  declare _loading: boolean;
  /** Home Assistant's nested-card editor (the vertical stack one), an untyped HA element */
  declare _stack: any;
  declare _stackCards: unknown[];
  /** Tag of the edited card (glasshaus-tile-card…) */
  declare cardType: string;
  constructor() { super(); this._ready = null; }
  protected createRenderRoot() { return this; }
  setConfig(config: CardConfig) {
    this._config = config;
    if (this._stack && this._stackCards !== config.cards) { this._stackCards = config.cards; this._stack.setConfig({ type: 'vertical-stack', cards: config.cards || [] }); }
    this._load();
    this.requestUpdate();
  }
  /* A new Home Assistant state doesn't redraw the form: it is only passed on to it */
  set hass(h: Hass) {
    const first = !this._hass;
    this._hass = h;
    setLanguage(h);
    if (this._stack) this._stack.hass = h;
    const form = this.querySelector('ha-form') as (HTMLElement & { hass: Hass }) | null;
    if (form) form.hass = h;
    this._load();
    if (first) this.requestUpdate();
  }
  get _def(): EditorDef { return EDITORS[this.cardType] || { schema: [] }; }
  _emit(next: CardConfig) {
    this._config = next;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: next }, bubbles: true, composed: true }));
  }
  /* Loads ha-form (and the nested-card editor for the layout), only once */
  async _load() {
    if (!this._config || !this._hass || this._loading || this._ready !== null) return;
    this._loading = true;
    await loadHaForm();
    if (!customElements.get('ha-form')) { this._ready = false; this.requestUpdate(); return; }
    if (this._def.cards) {
      const stack = await loadStackEditor();
      if (stack) {
        stack.style.cssText = 'display:block;margin-top:16px';
        stack.hass = this._hass;
        this._stackCards = this._config.cards;
        stack.setConfig({ type: 'vertical-stack', cards: this._config.cards || [] });
        stack.addEventListener('config-changed', (ev: CustomEvent) => {
          ev.stopPropagation();
          this._stackCards = ev.detail.config.cards || [];
          this._emit({ ...this._config, cards: this._stackCards });
        });
        this._stack = stack;
      }
    }
    this._ready = true;
    this.requestUpdate();
  }
  _value(ev: CustomEvent) {
    ev.stopPropagation();
    const def = this._def;
    const v = ev.detail.value;
    const old = this._formData();
    const suggested = SUGGEST[this.cardType] ? SUGGEST[this.cardType](this._hass, v, old) : v;
    const next = def.fromForm ? def.fromForm(suggested, old) : { ...suggested };
    if (def.cards) next.cards = this._config.cards || [];
    this._emit(clean(withoutDefaults(this.cardType, { type: this._config.type, ...next })));
    this.requestUpdate();
  }
  protected render() {
    if (!this._config || !this._hass || this._ready === null) return nothing;
    if (this._ready === false) return html`<p>${t('Visual editor unavailable: use the YAML editor.')}</p>`;
    const def = this._def;
    return html`${def.presets ? this._presets(def.presets) : nothing}${def.note ? html`<p style="margin:0 0 12px;opacity:.7;font-size:13px">${t(def.note)}</p>` : nothing}<ha-form .hass=${this._hass} .schema=${localizeSchema(def.schema)} .data=${this._formData()}
      .computeLabel=${(s: Field) => s.title || (LABELS[s.name] ? t(LABELS[s.name]) : s.name)} @value-changed=${this._value}></ha-form>${this._stack || nothing}`;
  }
  /* Layout picker: one thumbnail per layout; the current one is the layout whose options all match */
  _presets(presets: Preset[]) {
    const now = this._formData();
    const off = (x: unknown) => (x === false || x === undefined || x === null || x === '' ? null : x);
    const isOn = (p: Preset) => Object.entries(p.config).every(([k, v]) => off(now[k]) === off(v));
    return html`<style>
      glasshaus-card-editor .gh-layouts { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; margin: 0 0 16px; }
      glasshaus-card-editor .gh-layout { all: unset; box-sizing: border-box; cursor: pointer; display: grid; justify-items: center; gap: 4px; padding: 8px 6px 6px; border-radius: 14px;
        border: 1px solid var(--divider-color, rgba(127, 127, 127, .3)); color: var(--secondary-text-color); font: 500 12px/1.2 var(--ha-font-family-body, inherit); text-align: center; }
      glasshaus-card-editor .gh-layout:hover { border-color: var(--primary-color); }
      glasshaus-card-editor .gh-layout:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
      glasshaus-card-editor .gh-layout[aria-pressed="true"] { border: 2px solid var(--primary-color); padding: 7px 5px 5px; color: var(--primary-text-color);
        background: color-mix(in srgb, var(--primary-color) 10%, transparent); }
      glasshaus-card-editor .gh-layout svg { width: 100%; max-width: 96px; height: auto; color: inherit; }
      glasshaus-card-editor .gh-layout .c { fill: currentColor; fill-opacity: .1; stroke: currentColor; stroke-opacity: .35; }
      glasshaus-card-editor .gh-layout .t { fill: currentColor; fill-opacity: .4; }
      glasshaus-card-editor .gh-layout .a { fill: var(--primary-color); }
      glasshaus-card-editor .gh-layout .l { fill: none; stroke: var(--primary-color); stroke-width: 2; stroke-linecap: round; }
      glasshaus-card-editor .gh-layouts-title { margin: 0 0 8px; font: 500 14px/1.3 var(--ha-font-family-body, inherit); color: var(--primary-text-color); }
    </style>
    <p class="gh-layouts-title">${t('Layout')}</p>
    <div class="gh-layouts" role="group" aria-label=${t('Layout')}>${presets.map((p) => html`
      <button type="button" class="gh-layout" aria-pressed=${String(isOn(p))} @click=${() => this._applyPreset(p)}>${thumb(p.id)}<span>${t(p.label)}</span></button>`)}</div>`;
  }
  _applyPreset(p: Preset) {
    const defaults = DEFAULTS[this.cardType] || {};
    const next: CardConfig = { ...this._config };
    for (const [k, v] of Object.entries(p.config)) {
      /* Off without a default: simply left out of the YAML */
      if (v === undefined || (v === false && !(k in defaults))) delete next[k]; else next[k] = v;
    }
    this._emit(clean(withoutDefaults(this.cardType, next)));
    this.requestUpdate();
  }
  _formData() {
    const def: Partial<EditorDef> = EDITORS[this.cardType] || {};
    return withDefaults(this.cardType, def.toForm ? def.toForm(this._config) : this._config);
  }
}
customElements.get('glasshaus-card-editor') || customElements.define('glasshaus-card-editor', GlassCardEditor);

declare global {
  interface HTMLElementTagNameMap { 'glasshaus-card-editor': GlassCardEditor }
}
