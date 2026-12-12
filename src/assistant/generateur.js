  /* ------------------------------------------------------------------ */
  /* Assistant de démarrage : détection des pièces et génération         */
  /* ------------------------------------------------------------------ */
  /* Lit les pièces (areas), appareils et entités de Home Assistant, puis
     compose un tableau de bord complet avec les cards Glass. Fonctions pures :
     elles ne touchent ni au DOM ni à Home Assistant. */

  const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const slug = (s) => sansAccent(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'piece';

  /* Icône devinée d'après le nom de la pièce, quand Home Assistant n'en donne pas */
  const ICONES_PIECE = [
    [/salon|sejour|living|lounge/, 'mdi:sofa-outline'],
    [/cuisine|kitchen/, 'mdi:silverware-fork-knife'],
    [/salle a manger|dining/, 'mdi:table-chair'],
    [/salle de bain|sdb|bain|douche|bath|shower/, 'mdi:shower-head'],
    [/toilette|wc/, 'mdi:toilet'],
    [/enfant|bebe|kid|nursery/, 'mdi:teddy-bear'],
    [/chambre|bedroom|dortoir/, 'mdi:bed-outline'],
    [/bureau|office|study/, 'mdi:desk'],
    [/garage/, 'mdi:garage-variant'],
    [/jardin|exterieur|terrasse|balcon|cour|garden|outdoor|patio/, 'mdi:pine-tree'],
    [/entree|couloir|hall|palier|escalier|entrance|hallway/, 'mdi:door'],
    [/buanderie|cellier|laundry/, 'mdi:washing-machine'],
    [/cave|grenier|sous-sol|basement|attic/, 'mdi:stairs-down'],
    [/dressing/, 'mdi:hanger'],
  ];
  const iconePiece = (nom) => {
    const n = sansAccent(nom).toLowerCase();
    const t = ICONES_PIECE.find(([re]) => re.test(n));
    return t ? t[1] : 'mdi:home-outline';
  };

  /* Ce qui mérite une place sur le tableau de bord, par domaine */
  const DOMAINES_UTILES = new Set(['light', 'switch', 'fan', 'cover', 'climate', 'media_player', 'lock', 'vacuum', 'binary_sensor', 'sensor', 'humidifier', 'water_heater']);
  const BIN_UTILES = new Set(['door', 'window', 'garage_door', 'opening', 'motion', 'occupancy', 'presence', 'moisture', 'smoke', 'gas', 'carbon_monoxide']);
  const SENS_UTILES = new Set(['temperature', 'humidity', 'co2', 'carbon_dioxide', 'pm25']);
  const ORDRE_TUILES = ['light', 'cover', 'climate', 'fan', 'humidifier', 'switch', 'lock', 'vacuum', 'water_heater', 'binary_sensor', 'sensor'];

  /* Regroupe les entités par pièce. Renvoie { pieces: [...], sansPiece, total } */
  const detecterPieces = (hass) => {
    const areas = hass.areas || {};
    const devices = hass.devices || {};
    const entities = hass.entities || {};
    const floors = hass.floors || {};
    const pieces = new Map();
    const nouvelle = (id, a) => ({
      id, nom: a ? a.name : 'Autres appareils', icone: (a && a.icon) || (a ? iconePiece(a.name) : 'mdi:devices'),
      etage: a && a.floor_id && floors[a.floor_id] ? floors[a.floor_id] : null,
      lumieres: [], volets: [], climat: [], ventilation: [], medias: [], prises: [], serrures: [], aspirateurs: [], capteurs: [],
      temperature: null, humidite: null, mouvement: null, autres: [],
    });
    Object.values(areas).forEach((a) => pieces.set(a.area_id, nouvelle(a.area_id, a)));
    const sansPiece = nouvelle('_autres', null);
    let total = 0;

    Object.keys(hass.states).sort().forEach((id) => {
      const st = hass.states[id];
      const d = domainOf(id);
      if (!DOMAINES_UTILES.has(d)) return;
      const e = entities[id];
      if (e && (e.hidden || e.entity_category)) return;
      const dc = st.attributes.device_class;
      if (d === 'binary_sensor' && !BIN_UTILES.has(dc)) return;
      if (d === 'sensor' && !SENS_UTILES.has(dc)) return;
      const areaId = e && (e.area_id || (e.device_id && devices[e.device_id] && devices[e.device_id].area_id));
      const p = (areaId && pieces.get(areaId)) || sansPiece;
      total += 1;
      if (d === 'sensor' && (dc === 'temperature' || dc === 'humidity')) { (p[dc === 'temperature' ? '_temps' : '_hums'] ||= []).push(id); return; }
      if (d === 'binary_sensor' && ['motion', 'occupancy', 'presence'].includes(dc) && !p.mouvement) p.mouvement = id;
      ({
        light: p.lumieres, cover: p.volets, climate: p.climat, humidifier: p.climat, water_heater: p.climat, fan: p.ventilation,
        media_player: p.medias, switch: p.prises, lock: p.serrures, vacuum: p.aspirateurs,
      }[d] || p.capteurs).push(id);
    });

    /* Température et humidité de la pièce : on préfère un capteur d'ambiance (valeur plausible, nom « température ») à celui d'un appareil (frigo, ballon…) */
    const ambiance = (id, min, max) => {
      const v = Number(hass.states[id].state);
      return (Number.isFinite(v) && v >= min && v <= max ? 2 : 0) + (/temp|humid|ambian|climat/.test(id) ? 1 : 0);
    };
    [...pieces.values(), sansPiece].forEach((p) => {
      [['_temps', 'temperature', 5, 35], ['_hums', 'humidite', 10, 95]].forEach(([k, cible, min, max]) => {
        const ids = (p[k] || []).sort((a, b) => ambiance(b, min, max) - ambiance(a, min, max));
        if (ids.length) { [p[cible]] = ids; p.autres.push(...ids.slice(1)); }
        delete p[k];
      });
    });

    const liste = [...pieces.values()].sort((a, b) => ((a.etage && a.etage.level) ?? 99) - ((b.etage && b.etage.level) ?? 99) || a.nom.localeCompare(b.nom, 'fr'));
    return { pieces: liste, sansPiece, total };
  };

  const nbAppareils = (p) => p.lumieres.length + p.volets.length + p.climat.length + p.ventilation.length + p.medias.length + p.prises.length
    + p.serrures.length + p.aspirateurs.length + p.capteurs.length + (p.temperature ? 1 : 0) + (p.humidite ? 1 : 0) + p.autres.length;

  /* Résumé court d'une pièce : « 3 lumières · 2 volets · 1 média » */
  const resumePiece = (p) => {
    const pl = (n, un, plusieurs) => (n ? `${n} ${n > 1 ? plusieurs : un}` : '');
    return [pl(p.lumieres.length, 'lumière', 'lumières'), pl(p.volets.length, 'volet', 'volets'), pl(p.climat.length, 'thermostat', 'thermostats'),
      pl(p.medias.length, 'média', 'médias'), pl(p.prises.length, 'prise', 'prises'), pl(p.serrures.length, 'serrure', 'serrures'), pl(p.aspirateurs.length, 'aspirateur', 'aspirateurs'),
      pl(p.capteurs.length + (p.temperature ? 1 : 0) + (p.humidite ? 1 : 0) + p.autres.length, 'capteur', 'capteurs')].filter(Boolean).slice(0, 3).join(' · ') || 'Aucun appareil';
  };

  /* Compose le tableau de bord. choix = { titre, url, theme, pieces: [ids dans l'ordre] } */
  const genererTableau = (hass, choix) => {
    const { pieces: toutes, sansPiece } = detecterPieces(hass);
    const index = new Map([...toutes, sansPiece].map((p) => [p.id, p]));
    const pieces = (choix.pieces || []).map((id) => index.get(id)).filter((p) => p && nbAppareils(p));
    const base = `/${choix.url}`;
    const theme = choix.theme || 'Glass Auto';
    const etats = Object.keys(hass.states);
    const deDomaine = (d) => etats.filter((id) => domainOf(id) === d).sort();
    const chemins = new Set(['accueil']);
    pieces.forEach((p) => { let s = slug(p.nom); while (chemins.has(s)) s += '-2'; chemins.add(s); p.chemin = s; });

    const nav = {
      type: 'custom:glass-nav-card', span: 4, mobile_span: 2,
      items: [{ icon: 'mdi:home', path: `${base}/accueil`, name: 'Accueil' }, ...pieces.map((p) => ({ icon: p.icone, path: `${base}/${p.chemin}`, name: p.nom }))],
    };
    const vue = (path, title, icon, cards) => ({
      title, path, icon, type: 'panel', theme,
      cards: [{ type: 'custom:glass-layout-card', columns: 4, mobile_columns: 2, cards: [...cards, nav] }],
    });
    const tuile = (entity) => ({ type: 'custom:glass-tile-card', entity });

    /* Accueil */
    const temps = pieces.map((p) => p.temperature).filter(Boolean);
    const verrous = deDomaine('lock');
    const accueil = [
      { type: 'custom:glass-header-card', span: 4, mobile_span: 2, title: choix.titre || 'Maison', home_path: `${base}/accueil`,
        badges: verrous.length ? [{ domain: 'lock', icon: 'mdi:lock-open-variant' }] : [] },
      { type: 'custom:glass-alerts-card', span: 4, mobile_span: 2, auto: true },
    ];
    const chips = [];
    if (temps.length) chips.push({ name: 'Climat', temperature: temps });
    [['light'], ['person'], ['media_player'], ['cover', 'Volets']].forEach(([d, name]) => {
      if (deDomaine(d).length) chips.push(name ? { domain: d, name } : { domain: d });
    });
    if (chips.length) accueil.push({ type: 'custom:glass-chips-card', span: 4, mobile_span: 2, chips });
    const meteo = deDomaine('weather')[0];
    if (meteo) accueil.push({ type: 'custom:glass-weather-card', entity: meteo, span: 2, row_span: 2, show_daily: true, days: 3 });
    const medias = pieces.flatMap((p) => p.medias);
    if (medias.length) accueil.push({ type: 'custom:glass-media-card', entity: medias[0], span: 2 });
    verrous.slice(0, 2).forEach((id) => accueil.push(tuile(id)));
    pieces.forEach((p) => {
      const boutons = [...p.lumieres, ...p.volets, ...p.ventilation, ...p.medias, ...p.prises].slice(0, 4);
      const carte = { type: 'custom:glass-room-card', name: p.nom, icon: p.icone, navigation_path: `${base}/${p.chemin}`, buttons: boutons };
      if (p.temperature) carte.temperature = p.temperature;
      if (p.humidite) carte.humidity = p.humidite;
      if (p.mouvement) carte.active_entity = p.mouvement;
      accueil.push(carte);
    });
    const puissance = etats.find((id) => domainOf(id) === 'sensor' && hass.states[id].attributes.device_class === 'power');
    if (puissance) accueil.push({ type: 'custom:glass-graph-card', entity: puissance, name: 'Consommation', icon: 'mdi:flash', span: 2 });

    /* Une vue par pièce */
    const vues = pieces.map((p) => {
      const cards = [{
        type: 'custom:glass-header-card', span: 4, mobile_span: 2, title: p.nom, subtitle: choix.titre || 'Maison', icon: 'mdi:chevron-left',
        home_path: `${base}/accueil`, badges: [p.temperature && { entity: p.temperature }, p.humidite && { entity: p.humidite }].filter(Boolean),
      }];
      p.medias.forEach((id) => cards.push({ type: 'custom:glass-media-card', entity: id, span: 2 }));
      const parDomaine = [...p.lumieres, ...p.volets, ...p.climat, ...p.ventilation, ...p.prises, ...p.serrures, ...p.aspirateurs, ...p.capteurs, ...p.autres]
        .sort((a, b) => ORDRE_TUILES.indexOf(domainOf(a)) - ORDRE_TUILES.indexOf(domainOf(b)));
      parDomaine.forEach((id) => cards.push(tuile(id)));
      if (p.temperature) {
        const g = { type: 'custom:glass-graph-card', entity: p.temperature, name: 'Température', icon: 'mdi:thermometer', span: 2 };
        if (p.humidite) Object.assign(g, { secondary_entity: p.humidite, secondary_name: 'Humidité' });
        cards.push(g);
      }
      return vue(p.chemin, p.nom, p.icone, cards);
    });

    return { title: choix.titre || 'Maison', views: [vue('accueil', 'Accueil', 'mdi:home', accueil), ...vues] };
  };

  /* YAML minimal (sans dépendance) pour la copie manuelle */
  const versYaml = (v, ind = '') => {
    const scal = (x) => (typeof x === 'string' ? (/^[\w./-]+$/.test(x) && !/^(true|false|null|yes|no|on|off|\d.*)$/i.test(x) ? x : JSON.stringify(x)) : String(x));
    if (Array.isArray(v)) {
      if (!v.length) return ' []';
      return v.map((x) => (x && typeof x === 'object' ? `\n${ind}- ${versYaml(x, `${ind}  `).trimStart()}` : `\n${ind}- ${scal(x)}`)).join('');
    }
    if (v && typeof v === 'object') {
      if (!Object.keys(v).length) return ' {}';
      return Object.entries(v).map(([k, x]) => (x && typeof x === 'object' ? `\n${ind}${k}:${versYaml(x, `${ind}  `)}` : `\n${ind}${k}: ${scal(x)}`)).join('');
    }
    return ` ${scal(v)}`;
  };
  const tableauEnYaml = (config) => `${versYaml(config).trimStart()}\n`;

