// Tableau de bord complet « Maison » — source unique.
// scripts/build-dashboard.mjs en tire dashboard/glass-dashboard.yaml (à coller dans Home Assistant)
// et demo/dashboard.js (pour la démo).
// Remplacez les identifiants d'entités (light.salon_plafond…) par les vôtres.

const BASE = '/maison';
const nav = {
  type: 'custom:glass-nav-card', span: 4, mobile_span: 2,
  items: [
    { icon: 'mdi:home', path: `${BASE}/accueil`, name: 'Accueil' },
    { icon: 'mdi:sofa-outline', path: `${BASE}/salon`, name: 'Salon' },
    { icon: 'mdi:silverware-fork-knife', path: `${BASE}/cuisine`, name: 'Cuisine' },
    { icon: 'mdi:bed-outline', path: `${BASE}/chambre`, name: 'Chambre' },
    { icon: 'mdi:shower-head', path: `${BASE}/salle-de-bain`, name: 'Salle de bain' },
    { icon: 'mdi:pine-tree', path: `${BASE}/exterieur`, name: 'Extérieur' },
    { icon: 'mdi:flash', path: `${BASE}/energie`, name: 'Énergie' },
  ],
};
const roomHeader = (title, temp, hum) => ({
  type: 'custom:glass-header-card', span: 4, mobile_span: 2, title, subtitle: 'Maison', icon: 'mdi:chevron-left',
  home_path: `${BASE}/accueil`,
  badges: [temp && { entity: temp }, hum && { entity: hum }].filter(Boolean),
});
const tile = (entity, extra = {}) => ({ type: 'custom:glass-tile-card', entity, ...extra });
const graph = (entity, extra = {}) => ({ type: 'custom:glass-graph-card', entity, span: 2, ...extra });
const view = (path, title, icon, cards) => ({
  title, path, icon, type: 'panel',
  cards: [{ type: 'custom:glass-layout-card', columns: 4, mobile_columns: 2, cards: [...cards, nav] }],
});

export default {
  title: 'Maison',
  views: [
    view('accueil', 'Accueil', 'mdi:home', [
      { type: 'custom:glass-header-card', span: 4, mobile_span: 2, title: 'Maison', home_path: `${BASE}/accueil`,
        badges: [{ domain: 'lock', icon: 'mdi:lock-open-variant' }, { domain: 'binary_sensor', entities: ['binary_sensor.fuite_cuisine', 'binary_sensor.fuite_sdb', 'binary_sensor.fumee_couloir'], icon: 'mdi:alert' }] },
      { type: 'custom:glass-alerts-card', span: 4, mobile_span: 2, open_minutes: 10, battery_threshold: 20,
        alerts: [{ entity: 'binary_sensor.fenetre_chambre', state: 'on', condition_entity: 'climate.chambre', condition_state: 'heat', severity: 'warning',
          icon: 'mdi:radiator-off', message: 'Fenêtre de la chambre ouverte, chauffage allumé',
          action: { label: 'Couper', action: 'perform-action', perform_action: 'climate.set_hvac_mode', target: { entity_id: 'climate.chambre' }, data: { hvac_mode: 'off' } } }] },
      { type: 'custom:glass-chips-card', span: 4, mobile_span: 2, chips: [
        { name: 'Climat', temperature: ['sensor.temperature_salon', 'sensor.temperature_cuisine', 'sensor.temperature_chambre', 'sensor.temperature_sdb'] },
        { domain: 'light', tap_action: { action: 'navigate', navigation_path: `${BASE}/salon` } },
        { domain: 'person' }, { domain: 'media_player' }, { domain: 'cover', name: 'Volets' },
      ] },
      { type: 'custom:glass-weather-card', entity: 'weather.maison', span: 2, row_span: 2, show_daily: true, days: 3 },
      { type: 'custom:glass-media-card', entity: 'media_player.salon', span: 2 },
      { type: 'custom:glass-transport-card', span: 2, title: 'Gare de Lyon', walk_minutes: 4, lines: [
        { line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', traffic: 'binary_sensor.idfm_14_gare_de_lyon' },
        { line: 'A', entity: 'sensor.idfm_gare_de_lyon_marne_la_vallee_chessy_0' },
        { line: '87', entity: 'sensor.idfm_gare_de_lyon_diderot_champ_de_mars_0', stop: 'Diderot' }] },
      tile('lock.porte_entree'),
      tile('climate.salon'),
      tile('light.couloir'),
      tile('vacuum.robot'),
      { type: 'custom:glass-room-card', name: 'Salon', icon: 'mdi:sofa-outline', temperature: 'sensor.temperature_salon', humidity: 'sensor.humidite_salon',
        active_entity: 'binary_sensor.mouvement_salon', navigation_path: `${BASE}/salon`,
        buttons: [{ entity: 'light.salon_plafond', icon: 'mdi:ceiling-light-outline' }, { entity: 'light.lampe_salon', icon: 'mdi:floor-lamp-outline' }, 'media_player.tv_salon', 'cover.baie_vitree'] },
      { type: 'custom:glass-room-card', name: 'Cuisine', icon: 'mdi:silverware-fork-knife', temperature: 'sensor.temperature_cuisine', humidity: 'sensor.humidite_cuisine',
        navigation_path: `${BASE}/cuisine`, buttons: ['light.cuisine', { entity: 'light.ilot', icon: 'mdi:light-recessed' }, { entity: 'switch.cafetiere', icon: 'mdi:coffee-maker-outline' }] },
      { type: 'custom:glass-room-card', name: 'Chambre', icon: 'mdi:bed-outline', temperature: 'sensor.temperature_chambre', humidity: 'sensor.humidite_chambre',
        info: ['binary_sensor.fenetre_chambre'], navigation_path: `${BASE}/chambre`, buttons: [{ entity: 'light.chevet', icon: 'mdi:lamp-outline' }, 'light.chambre_plafond', 'cover.volet_chambre'] },
      { type: 'custom:glass-room-card', name: 'Salle de bain', icon: 'mdi:shower-head', temperature: 'sensor.temperature_sdb', humidity: 'sensor.humidite_sdb',
        navigation_path: `${BASE}/salle-de-bain`, buttons: [{ entity: 'light.miroir', icon: 'mdi:mirror' }, 'fan.extracteur', { entity: 'switch.seche_serviettes', icon: 'mdi:radiator' }] },
      graph('sensor.puissance', { name: 'Consommation', secondary_entity: 'sensor.energie_jour', secondary_name: "Aujourd'hui", icon: 'mdi:flash',
        tap_action: { action: 'navigate', navigation_path: `${BASE}/energie` } }),
      { type: 'custom:glass-scenes-card', span: 2, scenes: [
        { entity: 'scene.bonjour', icon: 'mdi:weather-sunset-up' }, { entity: 'scene.bonsoir', icon: 'mdi:weather-sunset-down' },
        { entity: 'scene.film', icon: 'mdi:movie-open-outline' }, { entity: 'scene.nuit', icon: 'mdi:weather-night' }, { entity: 'scene.absent', icon: 'mdi:exit-run' }] },
    ]),

    view('salon', 'Salon', 'mdi:sofa-outline', [
      roomHeader('Salon', 'sensor.temperature_salon', 'sensor.humidite_salon'),
      { type: 'custom:glass-chips-card', span: 4, mobile_span: 2, chips: [
        { domain: 'light', entities: ['light.salon_plafond', 'light.lampe_salon', 'light.ruban_tv'] },
        { entity: 'binary_sensor.mouvement_salon', name: 'Présence' }, { entity: 'sensor.co2_salon', name: 'Air' }] },
      { type: 'custom:glass-media-card', entity: 'media_player.salon', span: 2 },
      { type: 'custom:glass-media-card', entity: 'media_player.tv_salon', span: 2, icon: 'mdi:television' },
      tile('light.salon_plafond', { icon: 'mdi:ceiling-light-outline' }),
      tile('light.lampe_salon', { icon: 'mdi:floor-lamp-outline' }),
      tile('light.ruban_tv', { icon: 'mdi:led-strip-variant' }),
      tile('cover.baie_vitree'),
      tile('climate.salon'),
      tile('fan.salon'),
      graph('sensor.temperature_salon', { name: 'Température', icon: 'mdi:thermometer', secondary_entity: 'sensor.humidite_salon', secondary_name: 'Humidité' }),
      { type: 'custom:glass-scenes-card', span: 4, mobile_span: 2, title: 'Ambiances', scenes: [
        { entity: 'scene.film', icon: 'mdi:movie-open-outline' }, { entity: 'scene.lecture', icon: 'mdi:book-open-variant' }, { entity: 'scene.diner', icon: 'mdi:candle' }, { entity: 'scene.salon_off', icon: 'mdi:power' }] },
    ]),

    view('cuisine', 'Cuisine', 'mdi:silverware-fork-knife', [
      roomHeader('Cuisine', 'sensor.temperature_cuisine', 'sensor.humidite_cuisine'),
      tile('light.cuisine', { icon: 'mdi:ceiling-light-outline' }),
      tile('light.ilot', { icon: 'mdi:light-recessed' }),
      tile('switch.cafetiere', { icon: 'mdi:coffee-maker-outline' }),
      tile('fan.hotte', { icon: 'mdi:air-filter' }),
      tile('sensor.lave_vaisselle', { icon: 'mdi:dishwasher', label: 'Lave-vaisselle' }),
      tile('sensor.four', { icon: 'mdi:stove', label: 'Four' }),
      tile('sensor.temperature_frigo', { icon: 'mdi:fridge-outline', label: 'Réfrigérateur' }),
      tile('binary_sensor.fuite_cuisine', { label: "Fuite d'eau" }),
      graph('sensor.temperature_cuisine', { name: 'Température', icon: 'mdi:thermometer', secondary_entity: 'sensor.humidite_cuisine', secondary_name: 'Humidité' }),
      { type: 'custom:glass-media-card', entity: 'media_player.cuisine', span: 2 },
    ]),

    view('chambre', 'Chambre', 'mdi:bed-outline', [
      roomHeader('Chambre', 'sensor.temperature_chambre', 'sensor.humidite_chambre'),
      tile('light.chambre_plafond', { icon: 'mdi:ceiling-light-outline' }),
      tile('light.chevet', { icon: 'mdi:lamp-outline' }),
      tile('cover.volet_chambre'),
      tile('climate.chambre'),
      tile('binary_sensor.fenetre_chambre', { label: 'Fenêtre' }),
      tile('sensor.co2_chambre', { label: "Qualité de l'air" }),
      tile('switch.purificateur', { icon: 'mdi:air-purifier' }),
      tile('media_player.chambre'),
      graph('sensor.co2_chambre', { name: 'CO₂ (24 h)', icon: 'mdi:molecule-co2' }),
      { type: 'custom:glass-scenes-card', span: 2, title: 'Routines', scenes: [
        { entity: 'scene.nuit', icon: 'mdi:weather-night' }, { entity: 'script.reveil_doux', icon: 'mdi:alarm' }, { entity: 'scene.lecture_lit', icon: 'mdi:book-open-variant' }] },
    ]),

    view('salle-de-bain', 'Salle de bain', 'mdi:shower-head', [
      roomHeader('Salle de bain', 'sensor.temperature_sdb', 'sensor.humidite_sdb'),
      tile('light.sdb_plafond', { icon: 'mdi:ceiling-light-outline' }),
      tile('light.miroir', { icon: 'mdi:mirror' }),
      tile('fan.extracteur', { icon: 'mdi:fan' }),
      tile('switch.seche_serviettes', { icon: 'mdi:radiator' }),
      tile('sensor.machine_a_laver', { icon: 'mdi:washing-machine', label: 'Lave-linge' }),
      tile('sensor.seche_linge', { icon: 'mdi:tumble-dryer', label: 'Sèche-linge' }),
      tile('binary_sensor.fuite_sdb', { label: "Fuite d'eau" }),
      tile('sensor.eau_chaude', { icon: 'mdi:water-boiler', label: 'Ballon eau chaude' }),
      graph('sensor.humidite_sdb', { name: 'Humidité (24 h)', icon: 'mdi:water-percent', span: 4, mobile_span: 2 }),
    ]),

    view('exterieur', 'Extérieur', 'mdi:pine-tree', [
      roomHeader('Extérieur', 'sensor.temperature_exterieure', 'sensor.humidite_exterieure'),
      { type: 'custom:glass-weather-card', entity: 'weather.maison', span: 4, mobile_span: 2, show_daily: true, days: 5, hours: 8 },
      tile('lock.portail', { icon: 'mdi:gate', label: 'Portail' }),
      tile('cover.garage'),
      tile('lock.garage'),
      tile('light.facade', { icon: 'mdi:wall-sconce-flat-outline' }),
      tile('light.jardin', { icon: 'mdi:outdoor-lamp' }),
      tile('switch.arrosage', { icon: 'mdi:sprinkler-variant', label: 'Arrosage' }),
      tile('binary_sensor.mouvement_jardin', { label: 'Détecteur' }),
      tile('sensor.boite_aux_lettres', { icon: 'mdi:mailbox-outline', label: 'Boîte aux lettres' }),
      graph('sensor.temperature_exterieure', { name: 'Température extérieure', icon: 'mdi:thermometer' }),
      graph('sensor.pluie', { name: 'Pluie (24 h)', icon: 'mdi:weather-pouring' }),
    ]),

    view('energie', 'Énergie', 'mdi:flash', [
      { ...roomHeader('Énergie'), badges: [{ entity: 'sensor.puissance' }] },
      { type: 'custom:glass-chips-card', span: 4, mobile_span: 2, chips: [
        { entity: 'sensor.energie_jour', name: "Aujourd'hui", icon: 'mdi:lightning-bolt' }, { entity: 'sensor.cout_jour', name: 'Coût du jour', icon: 'mdi:currency-eur' },
        { entity: 'sensor.energie_mois', name: 'Ce mois-ci', icon: 'mdi:calendar-month-outline' }, { entity: 'sensor.autoconsommation', name: 'Autoconsommation', icon: 'mdi:solar-power' }] },
      graph('sensor.puissance', { name: 'Consommation', icon: 'mdi:home-lightning-bolt-outline', secondary_entity: 'sensor.energie_jour', secondary_name: "Aujourd'hui", graph_height: 90 }),
      graph('sensor.production_solaire', { name: 'Production solaire', icon: 'mdi:solar-power-variant', secondary_entity: 'sensor.production_jour', secondary_name: "Aujourd'hui", graph_height: 90 }),
      tile('sensor.batterie_maison', { icon: 'mdi:home-battery-outline', label: 'Batterie' }),
      tile('sensor.reseau', { icon: 'mdi:transmission-tower', label: 'Réseau' }),
      tile('sensor.voiture_charge', { icon: 'mdi:ev-station', label: 'Voiture' }),
      tile('sensor.eau_jour', { icon: 'mdi:water', label: 'Consommation' }),
      tile('switch.prise_bureau', { icon: 'mdi:power-socket-eu' }),
      tile('switch.prise_tv', { icon: 'mdi:power-socket-eu' }),
      tile('switch.chauffe_eau', { icon: 'mdi:water-boiler' }),
      tile('switch.borne_recharge', { icon: 'mdi:ev-plug-type2' }),
    ]),
  ],
};
