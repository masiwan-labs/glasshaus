  /* ------------------------------------------------------------------ */
  /* Éditeur visuel                                                      */
  /* ------------------------------------------------------------------ */
  const E = (name, domain, extra = {}) => ({ name, selector: { entity: domain ? { domain, ...extra } : { ...extra } } });
  const T = (name) => ({ name, selector: { text: {} } });
  const I = (name) => ({ name, selector: { icon: {} } });
  const B = (name) => ({ name, selector: { boolean: {} } });
  const N = (name, min, max, step = 1, unit) => ({ name, selector: { number: { min, max, step, mode: 'box', unit_of_measurement: unit } } });
  const G = (fields) => ({ type: 'grid', name: '', schema: fields });
  const ACTIONS = { name: 'tap_action', selector: { ui_action: {} } };

  const LABELS = {
    entity: 'Entité', name: 'Nom', icon: 'Icône', title: 'Titre', subtitle: 'Sous-titre (remplace la salutation)', home_path: "Lien de l'icône",
    label: 'Libellé au-dessus du nom', image: "Image d'appareil (URL)", height: 'Hauteur (px)', slider: 'Glisser pour régler', controls: 'Boutons + / −',
    show_hourly: 'Prévisions horaires', show_daily: 'Prévisions sur plusieurs jours', days: 'Nombre de jours', hours: 'Nombre d’heures',
    show_curve: 'Courbe de température', compact: 'Version compacte', large_art: 'Grande pochette',
    temperature: 'Capteur de température', humidity: "Capteur d'humidité", active_entity: 'Entité qui teinte la carte (présence…)',
    navigation_path: 'Vue de la pièce (ex. /maison/salon)', buttons: 'Boutons rapides', info: 'Infos supplémentaires',
    scenes: 'Scènes et scripts', secondary_entity: 'Entité secondaire', secondary_name: 'Nom secondaire', bars: 'Nombre de barres',
    graph_height: 'Hauteur du graphique (px)', domains: 'Résumés par type', temps: 'Températures (plage min–max)', entities: 'Entités',
    scroll: 'Défilement horizontal', auto: 'Détection automatique', open_minutes: 'Alerte ouverture après (min)', battery_threshold: 'Seuil batterie faible (%)',
    batteries: 'Surveiller les batteries', show_empty: 'Afficher « Tout va bien » sans alerte', max: 'Alertes visibles avant « + autres »', exclude: 'Entités à ignorer',
    tap_action: 'Action au toucher', hold_action: "Action à l'appui long", floating: 'Barre flottante',
    line: 'Ligne (14, A, T3a, 91…)', mode: 'Type de transport', stop: 'Arrêt (affiché)', direction: 'Direction (sinon celle du capteur)',
    traffic: 'Capteur de perturbations (facultatif)', walk_minutes: "Temps de marche jusqu'à l'arrêt", count: 'Départs affichés par ligne', color: 'Couleur de la ligne (#RRGGBB)',
  };
  const MODE_OPTS = [['metro', 'Métro'], ['rer', 'RER'], ['transilien', 'Train Transilien'], ['tram', 'Tram'], ['bus', 'Bus']].map(([value, label]) => ({ value, label }));
  const DOMAIN_OPTS = [['light', 'Lumières allumées'], ['person', 'Personnes présentes'], ['media_player', 'Médias en lecture'], ['lock', 'Serrures ouvertes'],
    ['cover', 'Volets ouverts'], ['switch', 'Prises allumées'], ['climate', 'Chauffages actifs'], ['fan', 'Ventilateurs en marche']].map(([value, label]) => ({ value, label }));

  /* Listes simples ⇄ listes d'objets : on garde les réglages (icônes…) des éléments déjà présents. */
  const idsOf = (list) => (list || []).map((x) => (typeof x === 'string' ? x : x.entity)).filter(Boolean);
  const mergeList = (old, ids) => ids.map((id) => (old || []).find((x) => (typeof x === 'string' ? x : x.entity) === id) || id);

  const EDITORS = {
    'glass-header-card': { schema: [G([T('title'), T('subtitle')]), G([I('icon'), T('home_path')])], note: 'Badges : à régler dans l’éditeur YAML.' },
    'glass-weather-card': { schema: [E('entity', 'weather'), G([T('name'), N('height', 150, 600, 10, 'px')]), G([B('show_hourly'), B('show_curve'), B('show_daily'), B('compact')]), G([N('hours', 2, 12), N('days', 1, 7)])] },
    'glass-media-card': { schema: [E('entity', 'media_player'), G([T('name'), I('icon')]), B('large_art')] },
    'glass-tile-card': { schema: [E('entity'), G([T('name'), I('icon')]), G([T('label'), N('height', 90, 300, 5, 'px')]), T('image'), G([B('slider'), B('controls')]), ACTIONS] },
    'glass-room-card': {
      schema: [G([T('name'), I('icon')]), G([E('temperature', 'sensor'), E('humidity', 'sensor')]), E('active_entity'), T('navigation_path'),
        { name: 'buttons', selector: { entity: { multiple: true } } }, { name: 'info', selector: { entity: { multiple: true } } }],
      toForm: (c) => ({ ...c, buttons: idsOf(c.buttons), info: [].concat(c.info || []) }),
      fromForm: (v, old) => ({ ...v, buttons: mergeList(old.buttons, v.buttons || []) }),
    },
    'glass-scenes-card': {
      schema: [T('title'), { name: 'scenes', selector: { entity: { multiple: true, domain: ['scene', 'script', 'button', 'input_button'] } } }],
      toForm: (c) => ({ ...c, scenes: idsOf(c.scenes) }),
      fromForm: (v, old) => ({ ...v, scenes: mergeList(old.scenes, v.scenes || []) }),
    },
    'glass-graph-card': { schema: [E('entity', 'sensor'), G([T('name'), I('icon')]), G([E('secondary_entity', 'sensor'), T('secondary_name')]), G([N('hours', 1, 168, 1, 'h'), N('bars', 6, 96), N('graph_height', 30, 200, 5, 'px')])] },
    'glass-chips-card': {
      schema: [{ name: 'domains', selector: { select: { multiple: true, mode: 'list', options: DOMAIN_OPTS } } },
        { name: 'temps', selector: { entity: { multiple: true, domain: 'sensor', device_class: 'temperature' } } },
        { name: 'entities', selector: { entity: { multiple: true } } }, B('scroll')],
      toForm: (c) => ({ scroll: c.scroll, domains: (c.chips || []).filter((x) => x.domain).map((x) => x.domain),
        temps: [].concat(...(c.chips || []).filter((x) => x.temperature).map((x) => [].concat(x.temperature))), entities: (c.chips || []).filter((x) => x.entity).map((x) => x.entity) }),
      fromForm: (v, old) => {
        const prev = old.chips || [];
        const tChip = prev.find((x) => x.temperature);
        const chips = [];
        if ((v.temps || []).length) chips.push({ ...(tChip || {}), temperature: v.temps });
        (v.domains || []).forEach((d) => chips.push(prev.find((x) => x.domain === d) || { domain: d }));
        (v.entities || []).forEach((e) => chips.push(prev.find((x) => x.entity === e) || { entity: e }));
        const { domains, temps, entities, ...rest } = v;
        return { ...rest, chips };
      },
    },
    'glass-alerts-card': { schema: [G([B('auto'), B('batteries')]), G([N('open_minutes', 0, 240, 1, 'min'), N('battery_threshold', 5, 50, 5, '%')]), G([B('show_empty'), N('max', 1, 10)]), { name: 'exclude', selector: { entity: { multiple: true } } }],
      note: 'Alertes personnalisées : à ajouter dans l’éditeur YAML (voir README).' },
    'glass-transport-card': {
      schema: [T('title'), G([T('line'), { name: 'mode', selector: { select: { mode: 'dropdown', options: MODE_OPTS } } }]),
        E('entity', 'sensor'), G([T('stop'), T('direction')]), E('traffic', 'binary_sensor'), G([N('walk_minutes', 0, 30, 1, 'min'), N('count', 1, 5)]), T('color')],
      /* Carte à plusieurs lignes (« lines: ») : seuls les réglages communs restent dans le formulaire */
      schemaFor: (c) => (c.lines ? [T('title'), G([N('walk_minutes', 0, 30, 1, 'min'), N('count', 1, 5)])] : null),
      note: 'Choisissez le premier capteur de la ligne (…_0) : les suivants sont trouvés tout seuls. Plusieurs lignes dans une même carte : éditeur YAML (voir README).',
    },
    'glass-nav-card': { schema: [B('floating')], note: 'Les boutons de navigation se règlent dans l’éditeur YAML.' },
  };

  let formLoaded = null;
  const loadHaForm = () => {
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

  class GlassCardEditor extends HTMLElement {
    setConfig(config) { this._config = config; this._draw(); }
    set hass(h) { this._hass = h; if (this._form) this._form.hass = h; else this._draw(); }
    async _draw() {
      if (!this._config || !this._hass) return;
      const def = EDITORS[this.cardType] || { schema: [] };
      if (!this._form) {
        await loadHaForm();
        if (!customElements.get('ha-form')) { this.innerHTML = '<p>Éditeur visuel indisponible : utilisez l’éditeur YAML.</p>'; return; }
        this.innerHTML = '';
        if (def.note) {
          const p = document.createElement('p');
          p.style.cssText = 'margin:0 0 12px;opacity:.7;font-size:13px';
          p.textContent = def.note;
          this.appendChild(p);
        }
        this._form = document.createElement('ha-form');
        this._form.computeLabel = (s) => LABELS[s.name] || s.name;
        this._form.addEventListener('value-changed', (ev) => {
          ev.stopPropagation();
          const v = ev.detail.value;
          let next = def.fromForm ? def.fromForm(v, this._config) : { ...this._config, ...v };
          next = Object.fromEntries(Object.entries({ type: this._config.type, ...next }).filter(([, x]) => x !== '' && x !== undefined && x !== null));
          this._config = next;
          this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: next }, bubbles: true, composed: true }));
        });
        this.appendChild(this._form);
      }
      this._form.hass = this._hass;
      this._form.schema = (def.schemaFor && def.schemaFor(this._config)) || def.schema;
      this._form.data = def.toForm ? def.toForm(this._config) : this._config;
    }
  }
  customElements.get('glass-card-editor') || customElements.define('glass-card-editor', GlassCardEditor);

