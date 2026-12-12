// Configurateur du site vitrine : les réglages proposés pour chaque card.
// Mêmes noms d'options que l'éditeur visuel de Home Assistant : « npm test » (scripts/check-coherence.mjs) vérifie
// que chaque réglage existe bien dans l'éditeur de la card, et que chaque card citée existe.
{
  const ent = (n, label, dom, extra = {}) => ({ n, label, k: 'entity', dom, ...extra });
  const txt = (n, label, extra = {}) => ({ n, label, k: 'text', ...extra });
  const oui = (n, label, def = false) => ({ n, label, k: 'bool', def });
  const nb = (n, label, min, max, extra = {}) => ({ n, label, k: 'num', min, max, ...extra });
  const multi = (n, label, dom, extra = {}) => ({ n, label, k: 'multi', dom, plein: true, ...extra });
  const DOMAINES = [['light', 'Lumières allumées'], ['person', 'Personnes présentes'], ['media_player', 'Médias en lecture'], ['lock', 'Serrures ouvertes'],
    ['cover', 'Volets ouverts'], ['switch', 'Prises allumées'], ['climate', 'Chauffages actifs'], ['fan', 'Ventilateurs en marche']];
  window.GLASS_CONFIGURATEUR = [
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
}
