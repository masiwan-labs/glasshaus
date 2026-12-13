import { LitElement, html, nothing } from 'lit';
import { domainOf } from './outils.ts';
import type { CardConfig, Hass, HassArea, HassDevice, HassEntityRegistryEntry } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Éditeur visuel                                                      */
/* ------------------------------------------------------------------ */
/* Chaque card a un formulaire Home Assistant (ha-form) qui couvre toutes ses options :
   plus besoin de l'éditeur YAML. Les listes (badges, lignes, boutons…) utilisent le
   sélecteur « objet » de Home Assistant : une liste d'éléments qu'on ajoute, modifie,
   réordonne et supprime. Les valeurs par défaut intelligentes (voir SUGGEST) remplissent
   les champs encore vides à partir de la pièce ou de l'appareil choisi. */
/** Un champ du formulaire ha-form */
export type Champ = Record<string, any>;
/** L'éditeur visuel d'une card : son formulaire, et les conversions entre YAML et formulaire */
export interface Editeur {
  schema: Champ[];
  note?: string;
  cards?: boolean;
  toForm?: (config: CardConfig) => CardConfig;
  fromForm?: (valeurs: CardConfig, ancien: CardConfig) => CardConfig;
  libelles?: Record<string, string>;
}
export const sel = (name: string, selector: Record<string, any>, extra: Record<string, any> = {}): Champ => ({ name, selector, ...extra });
export const E = (name: string, domain?: string | string[], extra: Record<string, any> = {}) => sel(name, { entity: domain ? { domain, ...extra } : { ...extra } });
export const T = (name: string) => sel(name, { text: {} });
export const I = (name: string) => sel(name, { icon: {} });
export const B = (name: string) => sel(name, { boolean: {} });
export const N = (name: string, min: number, max: number, step = 1, unit?: string) => sel(name, { number: { min, max, step, mode: 'box', unit_of_measurement: unit } });
export const G = (fields: Champ[]): Champ => ({ type: 'grid', name: '', schema: fields });
/* Section repliable ; flatten : ses champs restent au premier niveau de la configuration */
export const X = (name: string, title: string, schema: Champ[], icon?: string): Champ => ({ type: 'expandable', name, title, flatten: true, icon, schema });
export const ACTIONS = [G([sel('tap_action', { ui_action: {} }), sel('hold_action', { ui_action: {} })])];
export const SELECT = (options: unknown[], extra: Record<string, any> = {}) => ({ select: { mode: 'dropdown', options, ...extra } });
/* Champ d'un élément de liste (sélecteur objet) */
export const F = (label: string, selector: Record<string, any>, extra: Record<string, any> = {}) => ({ label, selector, ...extra });
export const LIST = (name: string, fields: Record<string, Champ>, extra: Record<string, any> = {}) => sel(name, { object: { multiple: true, fields, ...extra } });
export const ACTION_FIELDS = { tap_action: F('Action au toucher', { ui_action: {} }), hold_action: F("Action à l'appui long", { ui_action: {} }) };
/* Place de la card dans une grille glasshaus-layout-card */
export const SPAN = X('grille', 'Place dans la grille Glasshaus', [G([N('span', 1, 6), N('mobile_span', 1, 4), N('row_span', 1, 6)])], 'mdi:view-grid-outline');

export const LABELS: Record<string, string> = {
  entity: 'Entité', name: 'Nom', icon: 'Icône', title: 'Titre', subtitle: 'Sous-titre (remplace la salutation)', home_path: "Lien de l'icône",
  greeting: 'Salutation fixe', label: 'Libellé au-dessus du nom', image: "Image d'appareil (URL)", height: 'Hauteur (px)', slider: 'Glisser pour régler',
  controls: 'Boutons + / −', step: 'Pas de la consigne (°C)',
  show_hourly: 'Prévisions horaires', show_daily: 'Prévisions sur plusieurs jours', days: 'Nombre de jours', hours: 'Nombre d’heures',
  show_curve: 'Courbe de température', compact: 'Version compacte', large_art: 'Grande pochette',
  area: 'Pièce Home Assistant (remplit le reste)', temperature: 'Capteur de température', humidity: "Capteur d'humidité",
  active_entity: 'Entité qui teinte la carte (présence…)', navigation_path: 'Vue de la pièce (ex. /maison/salon)', buttons: 'Boutons rapides',
  info: 'Infos supplémentaires', secondary_entity: 'Entité secondaire', secondary_name: 'Nom secondaire', bars: 'Nombre de barres',
  graph_height: 'Hauteur du graphique (px)', chips: 'Pastilles', scroll: 'Défilement horizontal', badges: 'Badges',
  auto: 'Détection automatique', open_minutes: 'Alerte ouverture après (min)', battery_threshold: 'Seuil batterie faible (%)',
  batteries: 'Surveiller les batteries', battery_exclude: 'Batteries à ignorer', show_empty: 'Afficher « Tout va bien » sans alerte',
  empty_message: 'Message quand tout va bien', max: 'Alertes visibles avant « + autres »', exclude: 'Entités à ignorer', alerts: 'Alertes personnalisées',
  tap_action: 'Action au toucher', hold_action: "Action à l'appui long", floating: 'Barre flottante', items: 'Boutons de navigation',
  lines: 'Lignes', walk_minutes: "Temps de marche jusqu'à l'arrêt", count: 'Départs affichés par ligne',
  span: 'Largeur (colonnes)', mobile_span: 'Largeur sur mobile', row_span: 'Hauteur (rangées)',
  columns: 'Colonnes (grand écran)', mobile_columns: 'Colonnes (mobile)', gap: 'Espacement (px)', breakpoint: 'Passage en mobile sous (px)',
  max_width: 'Largeur maximale (px)', padding: 'Marges (CSS, ex. 16px 16px 110px)',
  sunny: 'Ensoleillé', 'sunny-night': 'Nuit claire', partlycloudy: 'Partiellement nuageux', 'partlycloudy-night': 'Nuageux, la nuit', cloudy: 'Nuageux',
  rainy: 'Pluie', pouring: 'Averses', snowy: 'Neige', fog: 'Brouillard', lightning: 'Orage', windy: 'Vent', default: 'Autres cas',
};
/* Retire les champs vides ; « items » (navigation) et « cards » (mise en page) restent, même vides, car ils sont obligatoires */
export const clean = (o: CardConfig): CardConfig => Object.fromEntries(Object.entries(o).filter(([k, x]) => x !== '' && x !== undefined && x !== null && !(Array.isArray(x) && !x.length && !['items', 'cards'].includes(k))));
export const opts = (pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));
export const MODE_OPTS = opts([['metro', 'Métro'], ['rer', 'RER'], ['transilien', 'Train Transilien'], ['tram', 'Tram'], ['bus', 'Bus']]);
export const DOMAIN_OPTS = opts([['light', 'Lumières allumées'], ['person', 'Personnes présentes'], ['media_player', 'Médias en lecture'], ['lock', 'Serrures ouvertes'],
  ['cover', 'Volets ouverts'], ['switch', 'Prises allumées'], ['climate', 'Chauffages actifs'], ['fan', 'Ventilateurs en marche'],
  ['binary_sensor', 'Capteurs actifs'], ['vacuum', 'Aspirateurs en marche']]);
export const SEV_OPTS = opts([['critical', 'Critique (rouge)'], ['warning', 'Attention (orange)'], ['info', 'Information (bleu)']]);
export const BADGE_COLOR_OPTS = opts([['warn', 'Orange (alerte)'], ['ok', 'Vert']]);
export const WEATHER_IMAGES = ['sunny', 'sunny-night', 'partlycloudy', 'partlycloudy-night', 'cloudy', 'rainy', 'pouring', 'snowy', 'fog', 'lightning', 'windy', 'default'];
export const BUTTON_DOMAINS = ['light', 'fan', 'media_player', 'cover', 'switch', 'lock', 'climate', 'vacuum', 'input_boolean', 'scene', 'script'];

/* Listes simples ⇄ listes d'objets : « light.x » devient { entity: light.x } dans le formulaire,
   et redevient une simple chaîne s'il n'a aucun autre réglage (YAML plus court). */
export const asObjects = (list: unknown[] | undefined): any[] => (list || []).map((x) => (typeof x === 'string' ? { entity: x } : x));
export const asCompact = (list: any[] | undefined): unknown[] => (list || []).map((x) => (x && Object.keys(x).length === 1 && x.entity ? x.entity : x));

/* ------------------------------------------------------------------ */
/* Valeurs par défaut intelligentes                                     */
/* ------------------------------------------------------------------ */
/* Registres de Home Assistant (hass.entities, hass.devices, hass.areas) : pièce et appareil de chaque entité. */
export const reg = (hass: Hass, id: string): HassEntityRegistryEntry => (hass.entities && hass.entities[id]) || {};
export const areaOf = (hass: Hass, id: string): string | null => { const e = reg(hass, id); return e.area_id || (e.device_id && hass.devices && hass.devices[e.device_id] || {} as HassDevice).area_id || null; };
export const deviceOf = (hass: Hass, id: string): string | null => reg(hass, id).device_id || null;
export const visible = (hass: Hass, id: string): boolean => { const e = reg(hass, id); return !e.hidden && !e.entity_category; };
export const dcOf = (hass: Hass, id: string): string => (hass.states[id] && hass.states[id].attributes.device_class) || '';
export const find = (hass: Hass, test: (id: string) => boolean): string[] => Object.keys(hass.states).filter((id) => visible(hass, id) && test(id));
export const inArea = (hass: Hass, area: string) => (id: string) => areaOf(hass, id) === area;
export const onDevice = (hass: Hass, dev: string | null) => (id: string) => !!dev && deviceOf(hass, id) === dev;
export const sensorOf = (dc: string) => (hass: Hass, id: string) => domainOf(id) === 'sensor' && dcOf(hass, id) === dc;

/** Valeurs par défaut intelligentes : (hass, nouvelles valeurs du formulaire, anciennes) => valeurs complétées */
export const SUGGEST: Record<string, (hass: Hass, next: CardConfig, old: CardConfig) => CardConfig> = {
  /* Pièce : choisir la pièce Home Assistant remplit nom, icône, capteurs, présence et boutons */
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
  /* Tuile : le nom de la pièce de l'appareil devient le libellé (« Salon ») */
  'glasshaus-tile-card': (hass, next, old) => {
    if (!next.entity || next.entity === old.entity || next.label) return next;
    const area = (hass.areas || {})[areaOf(hass, next.entity)];
    return area ? { ...next, label: area.name } : next;
  },
  /* Graphique : un capteur de puissance propose l'énergie du même appareil, et inversement */
  'glasshaus-graph-card': (hass, next, old) => {
    if (!next.entity || next.entity === old.entity || next.secondary_entity) return next;
    const want = { power: 'energy', energy: 'power', temperature: 'humidity', humidity: 'temperature' }[dcOf(hass, next.entity)];
    if (!want) return next;
    const dev = deviceOf(hass, next.entity);
    const same = find(hass, (id) => id !== next.entity && onDevice(hass, dev)(id) && sensorOf(want)(hass, id))[0]
      || (want === 'energy' ? find(hass, (id) => sensorOf('energy')(hass, id))[0] : null);
    return same ? { ...next, secondary_entity: same } : next;
  },
  /* Transports : pour chaque ligne, le capteur de perturbations et le nom de l'arrêt viennent du même appareil IDFM */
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

/* Propositions dans le sélecteur de cards de Home Assistant (« Communauté ») quand on choisit une entité */
/** Une proposition de card pour une entité */
export interface Suggestion { label?: string; config: CardConfig }
export const suggestCard = (hass: Hass, id: string): Suggestion | Suggestion[] | null => {
  const d = domainOf(id); const dc = dcOf(hass, id);
  if (d === 'weather') return { config: { type: 'custom:glasshaus-weather-card', entity: id } };
  if (d === 'media_player') return [{ label: 'Lecteur', config: { type: 'custom:glasshaus-media-card', entity: id } }, { label: 'Tuile', config: { type: 'custom:glasshaus-tile-card', entity: id } }];
  if (['light', 'switch', 'fan', 'cover', 'lock', 'climate', 'vacuum', 'input_boolean'].includes(d)) return { config: { type: 'custom:glasshaus-tile-card', entity: id } };
  if (d === 'sensor' && /^sensor\.idfm_.*_\d+$/.test(id)) return { config: { type: 'custom:glasshaus-transport-card', lines: [{ entity: id }] } };
  if (d === 'sensor' && ['power', 'energy', 'temperature', 'humidity', 'carbon_dioxide', 'water', 'gas'].includes(dc)) {
    return [{ label: 'Graphique', config: { type: 'custom:glasshaus-graph-card', entity: id } }, { label: 'Tuile', config: { type: 'custom:glasshaus-tile-card', entity: id } }];
  }
  if (d === 'sensor' || d === 'binary_sensor') return { config: { type: 'custom:glasshaus-tile-card', entity: id } };
  return null;
};

/* ------------------------------------------------------------------ */
/* Formulaires                                                         */
/* ------------------------------------------------------------------ */
export const EDITORS: Record<string, Editeur> = {
  'glasshaus-header-card': {
    schema: [G([T('title'), I('icon')]), G([T('subtitle'), T('name')]), T('home_path'),
      LIST('badges', {
        domain: F('Compter un type (ou choisir une entité)', SELECT(DOMAIN_OPTS)),
        entity: F('Entité', { entity: {} }),
        icon: F('Icône', { icon: {} }),
        color: F('Couleur du compteur', SELECT(BADGE_COLOR_OPTS)),
        show_state: F("Afficher l'état de l'entité", { boolean: {} }, { default: true }),
        hide_if_zero: F('Masquer à zéro', { boolean: {} }, { default: true }),
        ...ACTION_FIELDS,
      }),
      X('actions', 'Action au toucher', [sel('tap_action', { ui_action: {} })], 'mdi:gesture-tap'), SPAN],
  },
  'glasshaus-weather-card': {
    schema: [E('entity', 'weather'), G([T('name'), N('height', 150, 600, 10, 'px')]), G([B('show_hourly'), B('show_curve'), B('show_daily'), B('compact')]),
      G([N('hours', 2, 12), N('days', 1, 7)]),
      { type: 'expandable', name: 'images', title: 'Vos propres photos par météo (URL, ex. /local/meteo/soleil.jpg)', icon: 'mdi:image-outline', schema: [G(WEATHER_IMAGES.map(T))] },
      X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
    fromForm: (v) => ({ ...v, images: v.images && Object.keys(v.images).filter((k) => v.images[k]).length ? Object.fromEntries(Object.entries(v.images).filter(([, x]) => x)) : undefined }),
  },
  'glasshaus-media-card': { schema: [E('entity', 'media_player'), G([T('name'), I('icon')]), B('large_art'), X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN] },
  'glasshaus-tile-card': {
    schema: [E('entity'), G([T('name'), I('icon')]), G([T('label'), N('height', 90, 300, 5, 'px')]), T('image'), G([B('slider'), B('controls')]), N('step', 0.1, 2, 0.1, '°C'),
      X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
  },
  'glasshaus-room-card': {
    schema: [sel('area', { area: {} }), G([T('name'), I('icon')]),
      G([E('temperature', 'sensor', { device_class: 'temperature' }), E('humidity', 'sensor', { device_class: 'humidity' })]),
      E('active_entity', 'binary_sensor'), T('navigation_path'),
      LIST('buttons', {
        entity: F('Appareil', { entity: { domain: BUTTON_DOMAINS } }, { required: true }),
        name: F('Nom', { text: {} }),
        icon: F('Icône', { icon: {} }),
        ...ACTION_FIELDS,
      }, { label_field: 'entity', description_field: 'name' }),
      sel('info', { entity: { multiple: true } }),
      X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
    toForm: (c) => ({ ...c, buttons: asObjects(c.buttons), info: [].concat(c.info || []) }),
    fromForm: (v) => ({ ...v, buttons: asCompact(v.buttons) }),
  },
  'glasshaus-graph-card': {
    schema: [E('entity', 'sensor'), G([T('name'), I('icon')]), G([E('secondary_entity', 'sensor'), T('secondary_name')]),
      G([N('hours', 1, 168, 1, 'h'), N('bars', 6, 96), N('graph_height', 30, 200, 5, 'px')]), X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
  },
  'glasshaus-chips-card': {
    schema: [
      LIST('chips', {
        domain: F('Résumé par type', SELECT(DOMAIN_OPTS)),
        temperature: F('Températures (plage min–max)', { entity: { multiple: true, domain: 'sensor', device_class: 'temperature' } }),
        entity: F('Ou une entité', { entity: {} }),
        name: F('Nom', { text: {} }),
        icon: F('Icône', { icon: {} }),
        none_label: F('Texte quand il y en a zéro', { text: {} }),
        ...ACTION_FIELDS,
      }),
      B('scroll'), SPAN],
  },
  'glasshaus-alerts-card': {
    schema: [G([B('auto'), B('batteries')]), G([N('open_minutes', 0, 240, 1, 'min'), N('battery_threshold', 5, 50, 5, '%')]),
      G([B('show_empty'), N('max', 1, 10)]), T('empty_message'),
      sel('exclude', { entity: { multiple: true } }),
      sel('battery_exclude', { entity: { multiple: true, domain: 'sensor', device_class: 'battery' } }),
      LIST('alerts', {
        entity: F('Entité surveillée', { entity: {} }, { required: true }),
        state: F('État qui déclenche (ex. on, open)', { text: {} }),
        above: F('Ou valeur au-dessus de', { number: { mode: 'box', step: 'any' } }),
        below: F('Ou valeur en dessous de', { number: { mode: 'box', step: 'any' } }),
        for_minutes: F('Depuis au moins (min)', { number: { min: 0, max: 1440, mode: 'box', unit_of_measurement: 'min' } }),
        condition_entity: F('Seulement si cette entité…', { entity: {} }),
        condition_state: F('…est dans cet état', { text: {} }),
        message: F('Message', { text: {} }),
        secondary: F('Texte secondaire', { text: {} }),
        severity: F('Gravité', SELECT(SEV_OPTS), { default: 'warning' }),
        icon: F('Icône', { icon: {} }),
        action_label: F('Bouton : libellé (ex. Couper)', { text: {} }),
        action_run: F('Bouton : action', { ui_action: {} }),
      }, { label_field: 'message', description_field: 'entity' }), SPAN],
    /* « action: { label, action, … } » de la card ⇄ deux champs du formulaire */
    toForm: (c) => ({ ...c, alerts: (c.alerts || []).map(({ action, ...r }) => (action ? { ...r, action_label: action.label, action_run: (({ label, ...a }) => a)(action) } : r)) }),
    fromForm: (v) => ({ ...v, alerts: (v.alerts || []).map(({ action_label, action_run, ...r }) => (action_run && action_run.action ? { ...r, action: clean({ label: action_label, ...action_run }) } : r)) }),
  },
  'glasshaus-transport-card': {
    schema: [T('title'), G([N('walk_minutes', 0, 30, 1, 'min'), N('count', 1, 5)]),
      LIST('lines', {
        entity: F('Capteur IDFM de la ligne (le premier, …_0)', { entity: { domain: 'sensor' } }, { required: true }),
        line: F('Ligne (14, A, T3a, 91…)', { text: {} }),
        mode: F('Type de transport (deviné si vide)', SELECT(MODE_OPTS)),
        stop: F('Arrêt (affiché)', { text: {} }),
        direction: F('Direction (sinon celle du capteur)', { text: {} }),
        destinations: F('Garder seulement ces destinations', { text: { multiple: true } }),
        exclude_destinations: F('Cacher ces destinations', { text: { multiple: true } }),
        traffic: F('Capteur de perturbations', { entity: { domain: 'binary_sensor' } }),
        color: F('Couleur de la ligne', { text: { type: 'color' } }),
        ...ACTION_FIELDS,
      }, { label_field: 'line', description_field: 'entity' }), SPAN],
    /* Une seule ligne écrite directement dans la carte (line, entity…) devient une liste d'une ligne */
    toForm: (c) => {
      if (c.lines) return c;
      const { type, title, walk_minutes, count, span, mobile_span, row_span, ...line } = c;
      return { type, title, walk_minutes, count, span, mobile_span, row_span, lines: line.entity || line.entities ? [line] : [] };
    },
    note: 'Choisissez le premier capteur de chaque ligne (…_0) : les suivants sont trouvés tout seuls, ainsi que le capteur de perturbations et le nom de l’arrêt quand ils viennent du même appareil.',
  },
  'glasshaus-nav-card': {
    schema: [B('floating'),
      LIST('items', {
        name: F('Nom', { text: {} }),
        icon: F('Icône', { icon: {} }, { required: true }),
        path: F('Vue (ex. /maison/salon)', { text: {} }),
        entity: F('Entité liée (facultatif)', { entity: {} }),
        tap_action: ACTION_FIELDS.tap_action,
        hold_action: ACTION_FIELDS.hold_action,
      }, { label_field: 'name', description_field: 'path' })],
  },
  'glasshaus-layout-card': {
    schema: [G([N('columns', 1, 8), N('mobile_columns', 1, 4)]), G([N('gap', 0, 40, 1, 'px'), N('breakpoint', 320, 1600, 10, 'px')]),
      G([N('max_width', 480, 2400, 10, 'px'), T('padding')])],
    cards: true,
    note: 'Ajoutez les cards de la grille ci-dessous. Leur largeur se règle dans chaque card Glasshaus, section « Place dans la grille Glasshaus ».',
  },
};

/* Valeurs par défaut des cards : affichées dans le formulaire (interrupteurs cochés, nombres remplis),
   mais retirées du YAML tant qu'elles ne sont pas modifiées. */
export const DEFAULTS: Record<string, CardConfig> = {
  'glasshaus-weather-card': { show_hourly: true, show_curve: true, hours: 6, days: 3 },
  'glasshaus-tile-card': { slider: true, controls: true, height: 150 },
  'glasshaus-graph-card': { hours: 24, bars: 24 },
  'glasshaus-alerts-card': { auto: true, batteries: true, open_minutes: 10, battery_threshold: 20, max: 3 },
  'glasshaus-transport-card': { count: 3 },
  'glasshaus-nav-card': { floating: true },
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
/* Éditeur de cards imbriquées de Home Assistant (celui de la pile verticale), pour glasshaus-layout-card */
export const loadStackEditor = async () => {
  try {
    const helpers = await window.loadCardHelpers();
    const stack = await helpers.createCardElement({ type: 'vertical-stack', cards: [] });
    return stack && stack.constructor.getConfigElement ? await stack.constructor.getConfigElement() : null;
  } catch (e) { return null; }
};

/* L'éditeur visuel de toutes les cards : le formulaire ha-form de Home Assistant, rempli depuis EDITORS.
   Il s'affiche dans la page (pas de shadow DOM), comme les éditeurs des cards de Home Assistant. */
export class GlassCardEditor extends LitElement {
  declare _config: CardConfig;
  declare _hass: Hass;
  /** ha-form est chargé (null : pas encore ; false : indisponible, l'éditeur YAML reste possible) */
  declare _pret: boolean | null;
  declare _chargement: boolean;
  /** Éditeur de cards imbriquées de Home Assistant (celui de la pile verticale), élément de HA non typé */
  declare _stack: any;
  declare _stackCards: unknown[];
  /** Balise de la card éditée (glasshaus-tile-card…) */
  declare cardType: string;
  constructor() { super(); this._pret = null; }
  protected createRenderRoot() { return this; }
  setConfig(config: CardConfig) {
    this._config = config;
    if (this._stack && this._stackCards !== config.cards) { this._stackCards = config.cards; this._stack.setConfig({ type: 'vertical-stack', cards: config.cards || [] }); }
    this._charger();
    this.requestUpdate();
  }
  /* Un nouvel état de Home Assistant ne redessine pas le formulaire : il lui est seulement transmis */
  set hass(h: Hass) {
    const premier = !this._hass;
    this._hass = h;
    if (this._stack) this._stack.hass = h;
    const form = this.querySelector('ha-form') as (HTMLElement & { hass: Hass }) | null;
    if (form) form.hass = h;
    this._charger();
    if (premier) this.requestUpdate();
  }
  get _def(): Editeur { return EDITORS[this.cardType] || { schema: [] }; }
  _emit(next: CardConfig) {
    this._config = next;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: next }, bubbles: true, composed: true }));
  }
  /* Charge ha-form (et l'éditeur de cards imbriquées pour la mise en page), une seule fois */
  async _charger() {
    if (!this._config || !this._hass || this._chargement || this._pret !== null) return;
    this._chargement = true;
    await loadHaForm();
    if (!customElements.get('ha-form')) { this._pret = false; this.requestUpdate(); return; }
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
    this._pret = true;
    this.requestUpdate();
  }
  _valeur(ev: CustomEvent) {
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
    if (!this._config || !this._hass || this._pret === null) return nothing;
    if (this._pret === false) return html`<p>Éditeur visuel indisponible : utilisez l’éditeur YAML.</p>`;
    const def = this._def;
    return html`${def.note ? html`<p style="margin:0 0 12px;opacity:.7;font-size:13px">${def.note}</p>` : nothing}<ha-form .hass=${this._hass} .schema=${def.schema} .data=${this._formData()}
      .computeLabel=${(s: Champ) => s.title || LABELS[s.name] || s.name} @value-changed=${this._valeur}></ha-form>${this._stack || nothing}`;
  }
  _formData() {
    const def: Partial<Editeur> = EDITORS[this.cardType] || {};
    return withDefaults(this.cardType, def.toForm ? def.toForm(this._config) : this._config);
  }
}
customElements.get('glasshaus-card-editor') || customElements.define('glasshaus-card-editor', GlassCardEditor);

declare global {
  interface HTMLElementTagNameMap { 'glasshaus-card-editor': GlassCardEditor }
}
