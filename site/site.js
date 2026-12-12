// Site vitrine Glass Cards : galerie, thème de la démo intégrée, copie du YAML, apparition au défilement.
{
  const CARDS = [
    { nom: 'En-tête', tag: 'glass-header-card', img: 'header', texte: 'Salutation selon l’heure, titre et badges d’alerte.',
      yaml: `type: custom:glass-header-card
title: Maison
badges:
  - domain: lock
    icon: mdi:lock-open-variant` },
    { nom: 'Pastilles', tag: 'glass-chips-card', img: 'chips', texte: 'Résumé en un coup d’œil : lumières allumées, présence, températures.',
      yaml: `type: custom:glass-chips-card
chips:
  - temperature: [sensor.temperature_salon, sensor.temperature_chambre]
  - domain: light
  - domain: person
  - entity: sensor.puissance` },
    { nom: 'Météo', tag: 'glass-weather-card', img: 'weather', texte: 'Un paysage qui change avec le temps et l’heure, et les prévisions.',
      yaml: `type: custom:glass-weather-card
entity: weather.maison
show_daily: true
days: 3` },
    { nom: 'Média', tag: 'glass-media-card', img: 'media', texte: 'Titre, pochette, commandes et volume du lecteur.',
      yaml: `type: custom:glass-media-card
entity: media_player.salon` },
    { nom: 'Tuile · lumière', tag: 'glass-tile-card', img: 'tile', etroit: true, texte: 'Lumière, serrure, volet, prise, capteur : on touche, on glisse.',
      yaml: `type: custom:glass-tile-card
entity: light.lampe_salon` },
    { nom: 'Tuile · thermostat', tag: 'glass-tile-card', img: 'tile-thermostat', etroit: true, texte: 'Consigne réglable avec + et −, état du chauffage.',
      yaml: `type: custom:glass-tile-card
entity: climate.salon
image: /local/appareils/thermostat.png   # optionnel` },
    { nom: 'Pièce', tag: 'glass-room-card', img: 'room', texte: 'Température, humidité et boutons rapides d’une pièce.',
      yaml: `type: custom:glass-room-card
name: Salon
icon: mdi:sofa-outline
temperature: sensor.temperature_salon
humidity: sensor.humidite_salon
navigation_path: /maison/salon
buttons:
  - light.lampe_salon
  - media_player.tv_salon
  - fan.salon` },
    { nom: 'Graphique', tag: 'glass-graph-card', img: 'graph', texte: 'Une valeur et son historique en barres : consommation, température…',
      yaml: `type: custom:glass-graph-card
entity: sensor.puissance
secondary_entity: sensor.energie_jour
hours: 24` },
    { nom: 'Alertes', tag: 'glass-alerts-card', img: 'alerts', texte: 'Fuites, fumée, ouvertures oubliées, batteries faibles, règles perso.',
      yaml: `type: custom:glass-alerts-card
open_minutes: 10
battery_threshold: 20
alerts:
  - entity: binary_sensor.fenetre_chambre
    state: "on"
    message: Fenêtre ouverte, chauffage allumé` },
    { nom: 'Transports', tag: 'glass-transport-card', img: 'transport', texte: 'Prochains départs métro, RER, train, tram et bus en Île-de-France, perturbations et temps de marche.',
      yaml: `type: custom:glass-transport-card
title: Gare de Lyon
walk_minutes: 4
lines:
  - line: "14"
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0` },
    { nom: 'Navigation', tag: 'glass-nav-card', img: 'nav', texte: 'Barre flottante pour passer d’une vue à l’autre.',
      yaml: `type: custom:glass-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }` },
  ];

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icone = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${window.ICONES[n] || ''}"/></svg>`;
  const bloc = (code) => `<div class="code"><button type="button" class="copier" aria-label="Copier">${icone('copy')}</button><pre><code>${esc(code)}</code></pre></div>`;

  document.getElementById('galerie').innerHTML = CARDS.map((c, i) => `
    <article class="carte verre-panneau anime">
      <div class="visuel${c.etroit ? ' etroit' : ''}"><img src="images/cards/${c.img}.png" alt="${esc(c.nom)}" loading="lazy"></div>
      <header><h3>${esc(c.nom)}</h3><code>${c.tag}</code></header>
      <p>${esc(c.texte)}</p>
      <button type="button" class="bascule" aria-expanded="false" aria-controls="yaml-${i}">YAML</button>
      <div id="yaml-${i}" hidden>${bloc(c.yaml)}</div>
    </article>`).join('');

  // Icônes déclarées dans le HTML
  document.querySelectorAll('i[data-i]').forEach((el) => { el.outerHTML = el.className ? `<span class="${el.className}">${icone(el.dataset.i)}</span>` : icone(el.dataset.i); });

  // Afficher ou masquer le YAML, copier
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.bascule');
    if (b) {
      const ouvert = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', String(!ouvert));
      document.getElementById(b.getAttribute('aria-controls')).hidden = ouvert;
      return;
    }
    const c = e.target.closest('.copier');
    if (c) {
      try {
        await navigator.clipboard.writeText(c.parentElement.querySelector('code').textContent);
        c.innerHTML = icone('check');
        setTimeout(() => { c.innerHTML = icone('copy'); }, 1500);
      } catch { /* presse-papiers refusé : rien à faire */ }
    }
  });

  // Thème de la démo intégrée (sans la recharger) et teinte du fond
  const frame = document.getElementById('demo');
  document.querySelectorAll('.choix button').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.theme;
    document.querySelectorAll('.choix button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    document.body.dataset.themeDemo = t;
    document.querySelectorAll('iframe').forEach((f) => f.contentWindow?.postMessage({ glassTheme: `Glass ${t}` }, '*'));
  }));

  // Démo à la taille d'un vrai téléphone : 390 px de large, mise à l'échelle du cadre
  const ecran = frame.parentElement;
  const ajuster = new ResizeObserver(() => {
    const k = ecran.clientWidth / 390;
    frame.style.setProperty('--echelle', k);
    frame.style.height = `${ecran.clientHeight / k}px`;
  });
  ajuster.observe(ecran);

  /* ---------------- Configurateur ---------------- */
  // Réglages proposés pour chaque card (mêmes noms d'options que l'éditeur visuel de Home Assistant)
  const ent = (n, label, dom, extra = {}) => ({ n, label, k: 'entity', dom, ...extra });
  const txt = (n, label, extra = {}) => ({ n, label, k: 'text', ...extra });
  const oui = (n, label, def = false) => ({ n, label, k: 'bool', def });
  const nb = (n, label, min, max, extra = {}) => ({ n, label, k: 'num', min, max, ...extra });
  const multi = (n, label, dom, extra = {}) => ({ n, label, k: 'multi', dom, plein: true, ...extra });
  const DOMAINES = [['light', 'Lumières allumées'], ['person', 'Personnes présentes'], ['media_player', 'Médias en lecture'], ['lock', 'Serrures ouvertes'],
    ['cover', 'Volets ouverts'], ['switch', 'Prises allumées'], ['climate', 'Chauffages actifs'], ['fan', 'Ventilateurs en marche']];
  const CONF = [
    { type: 'glass-tile-card', nom: 'Tuile', init: { entity: 'light.lampe_salon' }, champs: [
      ent('entity', 'Entité', ['light', 'climate', 'cover', 'lock', 'fan', 'switch', 'media_player', 'sensor', 'binary_sensor'], { plein: true }),
      txt('name', 'Nom'), txt('icon', 'Icône', { ph: 'mdi:lamp' }), txt('label', 'Libellé au-dessus du nom'), nb('height', 'Hauteur (px)', 90, 300, { step: 5 }),
      oui('slider', 'Glisser pour régler', true), oui('controls', 'Boutons + / −', true)] },
    { type: 'glass-room-card', nom: 'Pièce', init: { name: 'Salon', icon: 'mdi:sofa-outline', temperature: 'sensor.temperature_salon', humidity: 'sensor.humidite_salon',
      active_entity: 'binary_sensor.mouvement_salon', buttons: ['light.lampe_salon', 'media_player.tv_salon', 'fan.salon'] }, champs: [
      txt('name', 'Nom'), txt('icon', 'Icône', { ph: 'mdi:sofa-outline' }),
      ent('temperature', 'Capteur de température', ['sensor'], { dc: 'temperature' }), ent('humidity', "Capteur d'humidité", ['sensor'], { dc: 'humidity' }),
      ent('active_entity', 'Entité qui teinte la carte', ['binary_sensor']), txt('navigation_path', 'Vue de la pièce', { ph: '/maison/salon' }),
      multi('buttons', 'Boutons rapides', ['light', 'fan', 'media_player', 'cover', 'switch', 'lock'])] },
    { type: 'glass-weather-card', nom: 'Météo', init: { entity: 'weather.maison' }, champs: [
      ent('entity', 'Entité météo', ['weather']), txt('name', 'Nom'),
      nb('hours', 'Nombre d’heures', 2, 12), nb('days', 'Nombre de jours', 1, 7),
      oui('show_hourly', 'Prévisions horaires', true), oui('show_curve', 'Courbe de température', true),
      oui('show_daily', 'Prévisions sur plusieurs jours'), oui('compact', 'Version compacte')] },
    { type: 'glass-media-card', nom: 'Média', init: { entity: 'media_player.salon' }, champs: [
      ent('entity', 'Lecteur', ['media_player']), txt('name', 'Nom'), oui('large_art', 'Grande pochette')] },
    { type: 'glass-graph-card', nom: 'Graphique', init: { entity: 'sensor.puissance', secondary_entity: 'sensor.energie_jour' }, champs: [
      ent('entity', 'Capteur', ['sensor']), txt('name', 'Nom'), ent('secondary_entity', 'Capteur secondaire', ['sensor']), txt('secondary_name', 'Nom secondaire'),
      nb('hours', 'Heures d’historique', 1, 168), nb('bars', 'Nombre de barres', 6, 96)] },
    { type: 'glass-chips-card', nom: 'Pastilles', init: { domains: ['light', 'person', 'media_player'], temps: ['sensor.temperature_salon', 'sensor.temperature_chambre'] },
      champs: [
        { n: 'domains', label: 'Résumés par type', k: 'checks', opts: DOMAINES, plein: true },
        multi('temps', 'Températures (plage min–max)', ['sensor'], { dc: 'temperature' }), oui('scroll', 'Défilement horizontal')],
      vers: (v) => {
        const chips = [];
        if (v.temps?.length) chips.push({ temperature: v.temps });
        (v.domains || []).forEach((d) => chips.push({ domain: d }));
        return { chips, scroll: v.scroll };
      } },
    { type: 'glass-alerts-card', nom: 'Alertes', init: { show_empty: true }, champs: [
      nb('open_minutes', 'Alerte ouverture après (min)', 0, 240), nb('battery_threshold', 'Seuil batterie faible (%)', 5, 50, { step: 5 }),
      oui('auto', 'Détection automatique', true), oui('batteries', 'Surveiller les batteries', true),
      oui('show_empty', '« Tout va bien » sans alerte'), nb('max', 'Alertes visibles', 1, 10)] },
    { type: 'glass-transport-card', nom: 'Transports', init: { title: 'Gare de Lyon', line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', walk_minutes: 4 }, champs: [
      txt('title', 'Titre'), txt('line', 'Ligne', { ph: '14, A, T3a, 91…' }),
      ent('entity', 'Capteur de la ligne (…_0)', ['sensor'], { filtre: /^sensor\.idfm.*_0$/, plein: true }),
      { n: 'mode', label: 'Type de transport', k: 'select', opts: [['', 'Deviné'], ['metro', 'Métro'], ['rer', 'RER'], ['transilien', 'Train Transilien'], ['tram', 'Tram'], ['bus', 'Bus']] },
      ent('traffic', 'Capteur de perturbations', ['binary_sensor'], { filtre: /idfm/ }),
      nb('walk_minutes', 'Temps de marche (min)', 0, 30), nb('count', 'Départs par ligne', 1, 5), txt('color', 'Couleur (#RRGGBB)', { ph: '#00A88F' })] },
    { type: 'glass-header-card', nom: 'En-tête', init: { title: 'Maison' }, champs: [
      txt('title', 'Titre'), txt('subtitle', 'Sous-titre (remplace la salutation)', { plein: true }), txt('icon', 'Icône', { ph: 'mdi:home' })] },
  ];

  let entites = [];
  let actif = CONF[0];
  const valeurs = {};
  CONF.forEach((c) => { valeurs[c.type] = structuredClone(c.init); });
  const apercu = document.getElementById('apercu');
  const form = document.getElementById('champs');
  const sortie = document.querySelector('#yaml-config code');

  // YAML simple : valeurs, listes et listes d'objets à une clé
  const scal = (v) => {
    if (typeof v !== 'string') return String(v);
    return /^$|^[\d.+-]|^(on|off|yes|no|true|false|null)$|[:#{}[\],&*!|>'"%@`]/i.test(v) && !/^[a-z_]+\.[a-z0-9_]+$/.test(v) && !/^(mdi|custom):[a-z0-9-]+$/.test(v) && !/^\/[\w/-]*$/.test(v)
      ? JSON.stringify(v) : v;
  };
  const enYaml = (cfg) => Object.entries(cfg).map(([k, v]) => {
    if (!Array.isArray(v)) return `${k}: ${scal(v)}`;
    return `${k}:\n` + v.map((x) => {
      if (typeof x !== 'object') return `  - ${scal(x)}`;
      return Object.entries(x).map(([a, b], i) => `${i ? '    ' : '  - '}${a}: ${Array.isArray(b) ? `[${b.map(scal).join(', ')}]` : scal(b)}`).join('\n');
    }).join('\n');
  }).join('\n');

  const config = () => {
    const v = valeurs[actif.type];
    const brut = actif.vers ? actif.vers(v) : v;
    const cfg = { type: `custom:${actif.type}` };
    actif.champs.forEach((f) => { if (f.k === 'bool' && !actif.vers) { if (v[f.n] !== undefined && v[f.n] !== f.def) cfg[f.n] = v[f.n]; } });
    Object.entries(brut).forEach(([k, x]) => {
      const f = actif.champs.find((c) => c.n === k);
      if (f && f.k === 'bool' && !actif.vers) return;
      if (k === 'scroll' && !x) return;
      if (x === '' || x === undefined || x === null || (Array.isArray(x) && !x.length)) return;
      cfg[k] = x;
    });
    return cfg;
  };

  const mettreAJour = () => {
    const cfg = config();
    sortie.textContent = enYaml(cfg);
    apercu.contentWindow?.postMessage({ glassCard: cfg }, '*');
  };

  const options = (f) => entites.filter(([id, , dc]) => f.dom.includes(id.split('.')[0]) && (!f.dc || dc === f.dc) && (!f.filtre || f.filtre.test(id)));
  const champHtml = (f) => {
    const v = valeurs[actif.type][f.n];
    const cls = `champ${f.plein ? ' plein' : ''}`;
    const id = `f-${f.n}`;
    if (f.k === 'bool') return `<label class="${cls} interrupteur"><input type="checkbox" id="${id}" data-n="${f.n}" ${(v ?? f.def) ? 'checked' : ''}>${esc(f.label)}</label>`;
    if (f.k === 'text') return `<label class="${cls}">${esc(f.label)}<input type="text" id="${id}" data-n="${f.n}" value="${esc(v ?? '')}" placeholder="${esc(f.ph || '')}"></label>`;
    if (f.k === 'num') return `<label class="${cls}">${esc(f.label)}<input type="number" inputmode="numeric" id="${id}" data-n="${f.n}" min="${f.min}" max="${f.max}" step="${f.step || 1}" value="${v ?? ''}" placeholder="par défaut"></label>`;
    if (f.k === 'select') return `<label class="${cls}">${esc(f.label)}<select id="${id}" data-n="${f.n}">${f.opts.map(([o, l]) => `<option value="${o}" ${o === (v || '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    if (f.k === 'entity') return `<label class="${cls}">${esc(f.label)}<select id="${id}" data-n="${f.n}"><option value="">—</option>${options(f).map(([e, nom]) => `<option value="${esc(e)}" ${e === v ? 'selected' : ''}>${esc(e)} · ${esc(nom)}</option>`).join('')}</select></label>`;
    const liste = f.k === 'checks' ? f.opts : options(f).map(([e, nom]) => [e, nom, e]);
    return `<div class="${cls}" role="group" aria-label="${esc(f.label)}">${esc(f.label)}<div class="liste">${liste.map(([val, nom, petit]) =>
      `<label><input type="checkbox" data-m="${f.n}" value="${esc(val)}" ${(v || []).includes(val) ? 'checked' : ''}>${esc(nom)}${petit ? `<small>${esc(petit)}</small>` : ''}</label>`).join('')}</div></div>`;
  };

  const dessiner = () => {
    document.getElementById('types').innerHTML = CONF.map((c) => `<button type="button" data-type="${c.type}" aria-pressed="${c === actif}">${esc(c.nom)}</button>`).join('');
    form.innerHTML = actif.champs.map(champHtml).join('');
    mettreAJour();
  };

  document.getElementById('types').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-type]');
    if (!b) return;
    actif = CONF.find((c) => c.type === b.dataset.type);
    dessiner();
  });
  form.addEventListener('input', (e) => {
    const t = e.target;
    const v = valeurs[actif.type];
    if (t.dataset.m) {
      v[t.dataset.m] = [...form.querySelectorAll(`input[data-m="${t.dataset.m}"]:checked`)].map((x) => x.value);
    } else if (t.dataset.n) {
      v[t.dataset.n] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? undefined : Number(t.value)) : t.value.trim();
    }
    mettreAJour();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  document.getElementById('reinit').addEventListener('click', () => { valeurs[actif.type] = structuredClone(actif.init); dessiner(); });

  // La démo de l'aperçu envoie ses fausses entités quand elle est prête
  window.addEventListener('message', (e) => {
    if (e.source !== apercu.contentWindow || !e.data?.glassEntities) return;
    entites = e.data.glassEntities.sort((a, b) => a[1].localeCompare(b[1], 'fr'));
    apercu.contentWindow.postMessage({ glassTheme: `Glass ${document.body.dataset.themeDemo}` }, '*');
    dessiner();
  });
  dessiner();

  // Aperçu : la démo garde la largeur d'un téléphone (430 px au plus), réduite si la place manque
  const cadre = apercu.parentElement;
  const ajusterApercu = new ResizeObserver(() => {
    const k = Math.min(1, cadre.clientWidth / 390);
    apercu.style.transform = k < 1 ? `scale(${k})` : '';
    apercu.style.width = k < 1 ? '390px' : '100%';
    apercu.style.height = `${cadre.clientHeight / k}px`;
  });
  ajusterApercu.observe(cadre);

  // Apparition douce au défilement
  const vus = new IntersectionObserver((entrees) => entrees.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('vu'); vus.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.anime').forEach((el) => vus.observe(el));
}
