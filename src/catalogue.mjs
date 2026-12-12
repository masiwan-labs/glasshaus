// Catalogue des cards : LA source de vérité de la documentation.
//
// Tout ce qui décrit les cards est généré à partir d'ici (npm run build) :
//   - la liste des cards proposées dans Home Assistant (« Ajouter une carte »), dans dist/glass-cards.js ;
//   - le tableau des cards, la galerie et les exemples du README ;
//   - une page par card dans docs/cards/, avec le tableau de ses options tiré de son éditeur visuel ;
//   - la galerie et le nombre de cards du site vitrine ;
//   - la liste des captures de la galerie (npm run images).
// Les options, elles, viennent de l'éditeur visuel de chaque card (src/socle/editeur.js, ou « static get editeur »).
// « npm test » vérifie que ce catalogue, le code, la documentation et le site restent d'accord.
//
// Champs d'une card :
//   tag, classe, source       balise, classe JavaScript et fichier où elle est définie
//   nom                       nom affiché (« Glass · <nom> » dans Home Assistant)
//   resume                    une ligne, dans la liste « Ajouter une carte » de Home Assistant
//   description               une phrase plus complète, pour le README et la page de la card
//   exemple                   YAML d'exemple (README, page de la card, site)
//   notes                     facultatif : texte Markdown en plus sur la page de la card
//   images                    captures de la galerie (README et site), dans docs/images/cards/<fichier>.png :
//                             { fichier, legende, accroche (texte du site), largeur (px de la capture),
//                               config (configuration capturée : complète si elle a un « type », sinon ajoutée à
//                               la première card de ce type du tableau de bord), exemple (YAML du site), etroit }
//   apercu: false             pas d'aperçu dans la liste de Home Assistant
//   raccourci                 nom d'une liste dont un seul élément peut s'écrire directement dans la card (lines)

export default [
  {
    tag: 'glass-header-card', classe: 'GlassHeaderCard', source: 'src/cards/header.js',
    nom: 'En-tête',
    resume: "Salutation, titre et badges d'alerte",
    description: "Salutation selon l'heure, titre, badges d'alerte",
    exemple: `type: custom:glass-header-card
title: Maison
badges:
  - domain: lock            # nombre de serrures déverrouillées (masqué si 0)
    icon: mdi:lock-open-variant`,
    images: [{ fichier: 'header', legende: 'En-tête', largeur: 400, accroche: 'Salutation selon l’heure, titre et badges d’alerte.' }],
  },
  {
    tag: 'glass-chips-card', classe: 'GlassChipsCard', source: 'src/cards/chips.js',
    nom: 'Pastilles',
    resume: 'Résumés rapides : lumières allumées, présence, climat…',
    description: 'Pastilles de résumé (lumières allumées, présence, températures…)',
    exemple: `type: custom:glass-chips-card
chips:
  - temperature: [sensor.temperature_salon, sensor.temperature_chambre]
  - domain: light
  - domain: person
  - entity: sensor.puissance`,
    images: [{ fichier: 'chips', legende: 'Pastilles', largeur: 420, accroche: 'Résumé en un coup d’œil : lumières allumées, présence, températures.' }],
  },
  {
    tag: 'glass-weather-card', classe: 'GlassWeatherCard', source: 'src/cards/weather.js',
    nom: 'Météo',
    resume: 'Météo illustrée avec prévisions horaires et journalières',
    description: "Météo illustrée (paysage qui change selon le temps et l'heure), prévisions",
    exemple: `type: custom:glass-weather-card
entity: weather.maison
show_daily: true        # prévisions sur plusieurs jours (masquées sur petit écran)
days: 3
images:                 # optionnel : vos propres photos par condition
  sunny: /local/meteo/soleil.jpg
  sunny-night: /local/meteo/nuit.jpg`,
    images: [{
      fichier: 'weather', legende: 'Météo', largeur: 420, accroche: 'Un paysage qui change avec le temps et l’heure, et les prévisions.',
      exemple: `type: custom:glass-weather-card
entity: weather.maison
show_daily: true
days: 3`,
    }],
  },
  {
    tag: 'glass-media-card', classe: 'GlassMediaCard', source: 'src/cards/media.js',
    nom: 'Média',
    resume: 'Lecteur multimédia avec pochette et volume',
    description: 'Lecteur multimédia : titre, pochette, commandes, volume',
    exemple: `type: custom:glass-media-card
entity: media_player.salon`,
    images: [{ fichier: 'media', legende: 'Média', largeur: 420, accroche: 'Titre, pochette, commandes et volume du lecteur.' }],
  },
  {
    tag: 'glass-tile-card', classe: 'GlassTileCard', source: 'src/cards/tile.js',
    nom: 'Tuile',
    resume: 'Lumière, serrure, thermostat, volet, prise ou capteur',
    description: 'Tuile pour lumière, serrure, thermostat, volet, prise, capteur…',
    exemple: `type: custom:glass-tile-card
entity: climate.salon      # + et − pour régler la consigne
image: /local/appareils/thermostat.png   # optionnel : visuel d'appareil`,
    images: [
      {
        fichier: 'tile', legende: 'Tuile · lumière', largeur: 200, etroit: true,
        config: { type: 'custom:glass-tile-card', entity: 'light.lampe_salon', icon: 'mdi:floor-lamp-outline' },
        accroche: 'Lumière, serrure, volet, prise, capteur : on touche, on glisse.',
        exemple: `type: custom:glass-tile-card
entity: light.lampe_salon`,
      },
      {
        fichier: 'tile-thermostat', legende: 'Tuile · thermostat', largeur: 200, etroit: true,
        config: { type: 'custom:glass-tile-card', entity: 'climate.salon' },
        accroche: 'Consigne réglable avec + et −, état du chauffage.',
        exemple: `type: custom:glass-tile-card
entity: climate.salon
image: /local/appareils/thermostat.png   # optionnel`,
      },
    ],
  },
  {
    tag: 'glass-room-card', classe: 'GlassRoomCard', source: 'src/cards/room.js',
    nom: 'Pièce',
    resume: 'Pièce avec température, humidité et boutons rapides',
    description: 'Pièce : température, humidité et boutons rapides',
    exemple: `type: custom:glass-room-card
name: Salon
icon: mdi:sofa-outline
temperature: sensor.temperature_salon
humidity: sensor.humidite_salon
active_entity: binary_sensor.mouvement_salon   # teinte la carte quand c'est actif
navigation_path: /maison/salon
buttons:
  - entity: light.lampe_salon
    icon: mdi:floor-lamp-outline
  - media_player.tv_salon
  - fan.salon`,
    notes: 'Dans l’éditeur visuel, choisir la pièce Home Assistant (`area`) remplit le nom, l’icône, les capteurs de température et d’humidité, la présence et les boutons.',
    images: [{
      fichier: 'room', legende: 'Pièce', largeur: 420, accroche: 'Température, humidité et boutons rapides d’une pièce.',
      exemple: `type: custom:glass-room-card
name: Salon
icon: mdi:sofa-outline
temperature: sensor.temperature_salon
humidity: sensor.humidite_salon
navigation_path: /maison/salon
buttons:
  - light.lampe_salon
  - media_player.tv_salon
  - fan.salon`,
    }],
  },
  {
    tag: 'glass-scenes-card', classe: 'GlassScenesCard', source: 'src/cards/scenes.js',
    nom: 'Scènes',
    resume: 'Raccourcis de scènes et scripts',
    description: 'Raccourcis vers des scènes ou scripts',
    exemple: `type: custom:glass-scenes-card
scenes:
  - entity: scene.bonjour
    icon: mdi:weather-sunset-up
  - scene.film`,
    images: [{ fichier: 'scenes', legende: 'Scènes', largeur: 420, vitrine: false }],
  },
  {
    tag: 'glass-graph-card', classe: 'GlassGraphCard', source: 'src/cards/graph.js',
    nom: 'Graphique',
    resume: 'Valeur et historique en barres (énergie, température…)',
    description: 'Valeur + historique en barres (consommation, température…)',
    exemple: `type: custom:glass-graph-card
entity: sensor.puissance
secondary_entity: sensor.energie_jour
hours: 24`,
    notes: 'Dans l’éditeur visuel, un capteur de puissance propose l’énergie du même appareil, et inversement.',
    images: [{ fichier: 'graph', legende: 'Graphique', largeur: 420, accroche: 'Une valeur et son historique en barres : consommation, température…' }],
  },
  {
    tag: 'glass-alerts-card', classe: 'GlassAlertsCard', source: 'src/cards/alerts.js',
    nom: 'Alertes',
    resume: "Bandeau d'alertes : fuites, fumée, portes ouvertes, batteries faibles…",
    description: "Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, règles perso",
    exemple: `type: custom:glass-alerts-card
open_minutes: 10          # porte/fenêtre ouverte ou serrure déverrouillée depuis 10 min
battery_threshold: 20     # batteries sous 20 %
exclude: [binary_sensor.porte_cave]
alerts:                   # règles personnalisées
  - entity: binary_sensor.fenetre_chambre
    state: "on"
    condition_entity: climate.chambre
    condition_state: heat
    message: Fenêtre ouverte, chauffage allumé
    action:
      label: Couper
      action: perform-action
      perform_action: climate.set_hvac_mode
      target: { entity_id: climate.chambre }
      data: { hvac_mode: "off" }`,
    notes: 'Le bouton d’une alerte personnalisée s’écrit `action: { label, action, … }` en YAML ; l’éditeur visuel le présente en deux champs (libellé et action).',
    images: [{
      fichier: 'alerts', legende: 'Alertes', largeur: 420, accroche: 'Fuites, fumée, ouvertures oubliées, batteries faibles, règles perso.',
      exemple: `type: custom:glass-alerts-card
open_minutes: 10
battery_threshold: 20
alerts:
  - entity: binary_sensor.fenetre_chambre
    state: "on"
    message: Fenêtre ouverte, chauffage allumé`,
    }],
  },
  {
    tag: 'glass-transport-card', classe: 'GlassTransportCard', source: 'src/cards/transport.js',
    nom: 'Transports',
    raccourci: 'lines',
    resume: 'Prochains départs : métro, RER, train, tram et bus (Île-de-France Mobilités)',
    description: 'Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche',
    exemple: `type: custom:glass-transport-card     # données : intégration « Ile de france Mobilite » (voir docs/INSTALLATION.md)
title: Gare de Lyon
walk_minutes: 4         # facultatif : temps de marche, « Partir dans 2 min » et départs « trop tard » grisés
lines:
  - line: "14"          # couleur et forme du badge trouvées toutes seules (métro, RER, Transilien)
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0   # le premier capteur suffit : _1, _2… sont trouvés
    traffic: binary_sensor.idfm_14_gare_de_lyon             # facultatif : perturbations
  - line: "87"
    mode: bus           # metro, rer, transilien, tram ou bus (deviné si absent)
    color: "#00A88F"    # facultatif, utile pour les trams et bus
    entity: sensor.idfm_gare_de_lyon_diderot_champ_de_mars_0`,
    notes: `Une seule ligne ? Les options de la ligne peuvent aussi se mettre directement dans la carte (\`line\`, \`entity\`…),
c'est ce que propose l'éditeur visuel. Toucher une ligne déplie les départs suivants et le message de perturbation.
Installer la source des données : [guide d'installation, section 7](../INSTALLATION.md).`,
    images: [{
      fichier: 'transport', legende: 'Transports', largeur: 420,
      accroche: 'Prochains départs métro, RER, train, tram et bus en Île-de-France, perturbations et temps de marche.',
      exemple: `type: custom:glass-transport-card
title: Gare de Lyon
walk_minutes: 4
lines:
  - line: "14"
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0`,
    }],
  },
  {
    tag: 'glass-nav-card', classe: 'GlassNavCard', source: 'src/cards/nav.js',
    nom: 'Navigation',
    resume: 'Barre de navigation flottante entre les vues',
    description: 'Barre de navigation flottante entre les vues',
    exemple: `type: custom:glass-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }`,
    images: [{ fichier: 'nav', legende: 'Navigation', largeur: 420, config: { floating: false }, accroche: 'Barre flottante pour passer d’une vue à l’autre.' }],
  },
  {
    tag: 'glass-setup-card', classe: 'GlassSetupCard', source: 'src/assistant/assistant.js',
    nom: 'Assistant de démarrage',
    resume: 'Détecte tes pièces et appareils, puis crée un tableau de bord complet en quelques clics',
    description: 'Assistant de démarrage : détecte pièces et appareils, puis crée un tableau de bord complet (accueil + une page par pièce)',
    exemple: `type: custom:glass-setup-card
title: Maison       # nom proposé pour le tableau de bord
url_path: maison    # adresse proposée
theme: Glass Midnight`,
    notes: 'Ajoutez-la sur n’importe quel tableau de bord : trois étapes (pièces, style, récapitulatif), sans écrire de YAML. Démo hors Home Assistant : `demo/index.html?assistant`.',
    images: [],
  },
  {
    tag: 'glass-layout-card', classe: 'GlassLayoutCard', source: 'src/cards/layout.js',
    nom: 'Mise en page',
    resume: 'Grille responsive (mobile / desktop) pour composer une vue complète',
    description: 'Grille responsive : 2 colonnes sur mobile, 4 sur grand écran',
    apercu: false,
    exemple: `type: custom:glass-layout-card
columns: 4          # grand écran
mobile_columns: 2
cards:
  - type: custom:glass-header-card
    title: Maison
    span: 4         # largeur dans la grille, réglable dans chaque card Glass
    mobile_span: 2`,
    images: [],
  },
];
