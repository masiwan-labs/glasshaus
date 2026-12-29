// French version of the card info texts (src/cards/<name>/info.ts), for the French README and site.
// Key: the English text of the info file, value: its French translation. `npm run consistency` checks that
// every description, caption, tagline, note and configurator label of an info file has its entry here.
// Card names come from the cards' own dictionary (src/core/i18n-fr.ts).
import { FR } from '../../src/core/i18n-fr.ts';

export const DOCS_FR: Record<string, string> = {
  // Card groups (info "group" field)
  "Home": "Accueil",
  "Devices": "Appareils",
  "Setup": "Mise en place",
  "And also": "Et aussi",
  "Open alert after (min)": "Alerte ouverture après (min)",
  "Low battery threshold (%)": "Seuil batterie faible (%)",
  "Automatic detection": "Détection automatique",
  "Say when a device no longer answers": "Signaler un appareil qui ne répond plus",
  "Watch batteries": "Surveiller les batteries",
  "\"All good\" when there is no alert": "« Tout va bien » sans alerte",
  "Visible alerts": "Alertes visibles",
  "Alert banner: leaks, smoke, doors left open, unlocked locks, low batteries, devices that no longer answer, your own rules": "Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, appareils qui ne répondent plus, règles perso",
  "**A room that needs air** is an alert too, when a CO₂, particle or VOC sensor says so (see the Air quality card); `air: false` turns it off.\n\n**Low batteries** and **devices that no longer answer** (for an hour at least) take one line each, however many there are; a tap opens the *Check-up* tab of the Glasshaus panel, which names them all. Phones, robots and cars are left out: they charge. `batteries: false` and `silent: false` turn them off.\n\nThe button of a custom alert is written `action: { label, action, … }` in YAML; the visual editor shows it as two fields (label and action).\n\n**Why it matters now**: with the summary of the day on the same page (Header card), an open window or an unlocked door says why: \"It is raining\", \"Nobody is home\", \"The heating is on\".\n\n`one_line: true` gathers the alerts on one line, which a tap unfolds. A critical alert (leak, smoke) keeps its own words on that line.": "**Une pièce à aérer** est aussi une alerte, quand un capteur de CO₂, de particules ou de COV le dit (voir la card Qualité de l'air) ; `air: false` la désactive.\n\n**Les batteries faibles** et **les appareils qui ne répondent plus** (depuis une heure au moins) tiennent sur une ligne chacun, quel que soit leur nombre ; un appui ouvre l'onglet *Bilan* du panneau Glasshaus, qui les nomme tous. Les téléphones, les robots et les voitures n'y sont pas : ils se rechargent. `batteries: false` et `silent: false` les désactivent.\n\nLe bouton d’une alerte personnalisée s’écrit `action: { label, action, … }` en YAML ; l’éditeur visuel le présente en deux champs (libellé et action).\n\n**Pourquoi maintenant** : avec le résumé du jour sur la même page (card En-tête), une fenêtre ouverte ou une porte déverrouillée dit pourquoi : « Il pleut », « Personne à la maison », « Le chauffage est allumé ».\n\n`one_line: true` réunit les alertes sur une ligne, qui se déplie d’un toucher. Une alerte critique (fuite, fumée) y garde son propre texte.",
  "Alerts": "Alertes",
  "Leaks, smoke, doors left open, low batteries, your own rules.": "Fuites, fumée, ouvertures oubliées, batteries faibles, règles perso.",
  "Summaries by type": "Résumés par type",
  "Lights on": "Lumières allumées",
  "People at home": "Personnes présentes",
  "Media playing": "Médias en lecture",
  "Unlocked locks": "Serrures ouvertes",
  "Open shutters": "Volets ouverts",
  "Outlets on": "Prises allumées",
  "Heating on": "Chauffages actifs",
  "Fans running": "Ventilateurs en marche",
  "Temperatures (min–max range)": "Températures (plage min–max)",
  "Horizontal scrolling": "Défilement horizontal",
  "Summary chips (lights on, presence, temperatures…)": "Pastilles de résumé (lumières allumées, présence, températures…)",
  "Chips": "Pastilles",
  "Everything at a glance: lights on, presence, temperatures.": "Résumé en un coup d’œil : lumières allumées, présence, températures.",
  "Sensor": "Capteur",
  "Name": "Nom",
  "Secondary sensor": "Capteur secondaire",
  "Secondary name": "Nom secondaire",
  "Hours of history": "Heures d’historique",
  "Number of bars": "Nombre de barres",
  "Value and bar history (consumption, temperature…)": "Valeur + historique en barres (consommation, température…)",
  "In the visual editor, a power sensor suggests the energy sensor of the same device, and the other way round.": "Dans l’éditeur visuel, un capteur de puissance propose l’énergie du même appareil, et inversement.",
  "Graph": "Graphique",
  "A value and its bar history: consumption, temperature…": "Une valeur et son historique en barres : consommation, température…",
  "Title": "Titre",
  "Subtitle (replaces the greeting)": "Sous-titre (remplace la salutation)",
  "Icon": "Icône",
  "Greeting that follows the time of day, summary of the day, title, alert badges": "Salutation selon l'heure, résumé du jour, titre, badges d'alerte",
  "Header": "En-tête",
  "Greeting for the time of day, title and alert badges.": "Salutation selon l’heure, titre et badges d’alerte.",
  "Responsive grid: 2 columns on mobile, 4 on a large screen": "Grille responsive : 2 colonnes sur mobile, 4 sur grand écran",
  "For a full view, prefer a Home Assistant sections view (the kind the setup wizard creates): each card can be moved and edited right there. Layout is still handy to group a few cards in one block.": "Pour une vue complète, préférez une vue en sections de Home Assistant (celle que crée l’assistant) : chaque card s’y déplace et se modifie directement. La Mise en page reste utile pour regrouper quelques cards dans un bloc.",
  "Layout": "Mise en page",
  "A grid of cards: 2 columns on mobile, 4 on a large screen.": "Une grille de cards : 2 colonnes sur mobile, 4 sur grand écran.",
  "Player": "Lecteur",
  "Large artwork": "Grande pochette",
  "A TV often has two players in Home Assistant: one only knows the open app, the other (Google Cast…) the title of the video. The card, the tile and the details panel read the title and the artwork from the second when both belong to the same device; otherwise, name it in `title_entity`.\n\n`one_line: true` keeps the artwork, the title and play/pause on one line.":
    "Une TV a souvent deux lecteurs dans Home Assistant : l’un ne connaît que l’application ouverte, l’autre (Google Cast…) le titre de la vidéo. La card, la tuile et le panneau de détails lisent le titre et l’image sur le second quand les deux appartiennent au même appareil ; sinon, indique-le dans `title_entity`.\n\n`one_line: true` garde la pochette, le titre et lecture/pause sur une ligne.",
  "Media player: title, artwork, position, controls, volume. Only the buttons the player knows are shown": "Lecteur multimédia : titre, pochette, position, commandes, volume. Seuls les boutons que le lecteur connaît sont affichés",
  "Media · video": "Média · vidéo",
  "For a TV: the picture, the title, the app and one button on a single row. The volume is in the details panel.": "Pour une TV : l’image, le titre, l’application et un seul bouton sur une ligne. Le volume est dans le panneau de détails.",
  "Music or video": "Musique ou vidéo",
  "Music": "Musique",
  "Video": "Vidéo",
  "Automatic": "Automatique",
  "Media": "Média",
  "Title, artwork, controls and volume of the player.": "Titre, pochette, commandes et volume du lecteur.",
  "Floating navigation bar between views": "Barre de navigation flottante entre les vues",
  "In a sections view, put it in the view footer (*Add footer*) with `floating: false`: it stays visible at the bottom of the screen, like in the dashboards created by the setup wizard.": "Dans une vue en sections, placez-la dans le pied de page de la vue (*Ajouter un pied de page*) avec `floating: false` : elle reste visible en bas de l’écran, comme dans les tableaux de bord créés par l’assistant.",
  "A floating bar to move from one view to another.": "Barre flottante pour passer d’une vue à l’autre.",
  "Temperature sensor": "Capteur de température",
  "Humidity sensor": "Capteur d'humidité",
  "Entity that tints the card": "Entité qui teinte la carte",
  "Room view": "Vue de la pièce",
  "Quick buttons": "Boutons rapides",
  "Room: temperature, humidity and quick buttons, on a glass that takes the colour of the lights that are on": "Pièce : température, humidité et boutons rapides, sur un verre qui prend la couleur des lampes allumées",
  "In the visual editor, picking the Home Assistant area (`area`) fills in the name, icon, temperature and humidity sensors, presence and buttons.\nThe glass takes the real colour of the lights that are on, as strongly as they are bright: those of the buttons and of the area, or the ones in `lights`. `light_glow: false` turns it off. Presence (`active_entity`) then shows as a dot on the icon.": "Dans l’éditeur visuel, choisir la pièce Home Assistant (`area`) remplit le nom, l’icône, les capteurs de température et d’humidité, la présence et les boutons.\nLe verre prend la vraie couleur des lampes allumées, d’autant plus fort qu’elles éclairent : celles des boutons et de la pièce, ou celles de `lights`. `light_glow: false` désactive cet effet. La présence (`active_entity`) s’affiche alors par un point sur l’icône.",
  "Room": "Pièce",
  "Temperature, humidity and quick buttons, on a glass lit by the room’s lights.": "Température, humidité et boutons rapides, sur un verre éclairé par les lampes de la pièce.",
  "Glass coloured by the lights": "Verre coloré par les lampes",
  "Setup wizard: detects rooms and devices, then creates a complete dashboard (home page + one page per room)": "Assistant de démarrage : détecte pièces et appareils, puis crée un tableau de bord complet (accueil + une page par pièce)",
  "Add it to any dashboard: three steps (rooms, name, summary), no YAML to write. Each page it creates is a sections view: in edit mode, drag the cards to move them and tap them to edit them. A dashboard made with the old Layout card can be converted from the first screen (**Convert** button). [Try the wizard](/demo/?assistant) on a made-up home.": "Ajoutez-la sur n’importe quel tableau de bord : trois étapes (pièces, nom, récapitulatif), sans écrire de YAML. Chaque page créée est une vue en sections : en mode modification, on glisse les cards pour les déplacer et on les touche pour les modifier. Un tableau de bord fait avec l’ancienne Mise en page se convertit depuis le premier écran (bouton **Convertir**). [Essayer l’assistant](/demo/?assistant) sur une maison fictive.",
  "Setup wizard": "Assistant de démarrage",
  "Builds the whole dashboard from your rooms, without YAML.": "Crée tout le tableau de bord depuis vos pièces, sans YAML.",
  "Entity": "Entité",
  "Label above the name": "Libellé au-dessus du nom",
  "Height (px)": "Hauteur (px)",
  "Slide to adjust": "Glisser pour régler",
  "+ / − buttons": "Boutons + / −",
  "Tile for a light, lock, thermostat, shutter, outlet, sensor… A light that is on lights up its tile with its own colour (`light_glow: false` turns it off). A humidity, battery or solar power sensor shows its level on the glass: rippling water, a battery that fills up, a sun that turns with the production (`gauge: none` turns it off). The edge of a thermostat glows softly while it heats or cools.": "Tuile pour lumière, serrure, thermostat, volet, prise, capteur… Une lampe allumée illumine sa tuile avec sa propre couleur (`light_glow: false` désactive cet effet). Un capteur d’humidité, de batterie ou de production solaire montre son niveau sur le verre : une eau qui ondule, une batterie qui se remplit, un soleil qui tourne avec la production (`gauge: none` désactive cet effet). Le contour d’un thermostat s’éclaire doucement quand il chauffe ou refroidit.",
  "Tile · light": "Tuile · lumière",
  "Light, lock, shutter, outlet, sensor: tap it, slide it.": "Lumière, serrure, volet, prise, capteur : on touche, on glisse.",
  "Tile · thermostat": "Tuile · thermostat",
  "Tile · gauge": "Tuile · jauge",
  "Humidity as water, a battery that fills up, a sun for solar power.": "L’humidité en eau, une batterie qui se remplit, un soleil pour la production.",
  "Target temperature with + and −, heating status.": "Consigne réglable avec + et −, état du chauffage.",
  "Line": "Ligne",
  "Line sensor (…_0)": "Capteur de la ligne (…_0)",
  "Kind of transport": "Type de transport",
  "Guessed": "Deviné",
  "Metro": "Métro",
  "Transilien train": "Train Transilien",
  "Disruption sensor": "Capteur de perturbations",
  "Walking time (min)": "Temps de marche (min)",
  "Departures per line": "Départs par ligne",
  "Colour (#RRGGBB)": "Couleur (#RRGGBB)",
  "Next metro, RER, train, tram and bus departures (Île-de-France Mobilités), disruptions, walking time": "Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche",
  "Only one line? Its options can also go straight into the card (`line`, `entity`…),\nwhich is what the visual editor offers. One direction with several terminuses: `exclude_destinations: [Pontoise, Montigny]`\nhides the departures to those destinations (`destinations` does the opposite: keeps only those). Tapping a line expands the next departures and the disruption message.\nSetting up the data source: [installation guide, section 7](docs/INSTALLATION.md).": "Une seule ligne ? Les options de la ligne peuvent aussi se mettre directement dans la carte (`line`, `entity`…),\nc'est ce que propose l'éditeur visuel. Un seul sens avec plusieurs terminus : `exclude_destinations: [Pontoise, Montigny]`\ncache les départs vers ces destinations (`destinations` fait l'inverse : garde seulement celles-ci). Toucher une ligne déplie les départs suivants et le message de perturbation.\nInstaller la source des données : [guide d'installation, section 7](docs/INSTALLATION.md).",
  "Transport": "Transports",
  "Next metro, RER, train, tram and bus departures in Île-de-France, disruptions and walking time.": "Prochains départs métro, RER, train, tram et bus en Île-de-France, perturbations et temps de marche.",
  "Weather entity": "Entité météo",
  "Number of hours": "Nombre d’heures",
  "Number of days": "Nombre de jours",
  "Hourly forecast": "Prévisions horaires",
  "Temperature curve": "Courbe de température",
  "Forecast for several days": "Prévisions sur plusieurs jours",
  "Compact version": "Version compacte",
  "One line": "Une ligne",
  "Background": "Fond",
  "Sky": "Ciel",
  "Mountains": "Montagnes",
  "Glass house": "Maison de verre",
  "Seaside": "Bord de mer",
  "Forest": "Forêt",
  "City": "Ville",
  "Illustrated weather (six backgrounds that change with the weather and the time of day), forecasts": "Météo illustrée (six fonds qui changent selon le temps et l'heure), prévisions",
  "Weather": "Météo",
  "Six drawn backgrounds (`scene`): `sky` (the default), `mountains`, `house` (a glass house that lights up in the evening and in the rain), `sea`, `forest` and `city`.\nEach one follows the weather, from fog to snow, and the sun: dawn, day, dusk and night. Your own photos (`images`) come first.\n\n`compact: true` keeps the weather in two lines, or a single one on a wide card: the current weather, then the next hours.\nWith `show_hourly: false`, the next days take their place (`show_daily: true`), or nothing at all.":
    "Six fonds dessinés (`scene`) : `sky` (ciel, par défaut), `mountains` (montagnes), `house` (une maison de verre qui s'allume le soir et sous la pluie), `sea` (bord de mer), `forest` (forêt) et `city` (ville).\nChacun suit le temps, du brouillard à la neige, et le soleil : aube, jour, crépuscule et nuit. Vos propres photos (`images`) passent avant.\n\n`compact: true` fait tenir la météo sur deux lignes, ou une seule sur une card large : le temps actuel, puis les prochaines heures.\nAvec `show_hourly: false`, les prochains jours prennent leur place (`show_daily: true`), ou rien du tout.",
  "Six backgrounds that change with the weather and the time of day, plus the forecast.": "Six fonds qui changent avec le temps et l’heure, et les prévisions.",
  // Energy flow card
  "Live power between solar panels, grid, battery and home, with slowly flowing dots and self-sufficiency": "La puissance en direct entre panneaux solaires, réseau, batterie et maison, avec des points qui circulent lentement et l'autonomie",
  "Signs follow Home Assistant's energy dashboard. Your inverter counts the other way round? `invert_grid: true` or `invert_battery: true`.\nOne sensor per direction? Use `grid_import` / `grid_export` and `battery_discharge` / `battery_charge` instead of `grid` and `battery`.\nWithout solar or battery, their bubble and lines disappear. Flows under 10 W are ignored (`idle_below`).\nTapping a bubble opens the details panel of its sensor, with its history.": "Les signes suivent le tableau de bord Énergie de Home Assistant. Votre onduleur compte dans l'autre sens ? `invert_grid: true` ou `invert_battery: true`.\nUn capteur par sens ? Utilisez `grid_import` / `grid_export` et `battery_discharge` / `battery_charge` à la place de `grid` et `battery`.\nSans solaire ou sans batterie, leur bulle et leurs lignes disparaissent. Les flux sous 10 W sont ignorés (`idle_below`).\nUn appui sur une bulle ouvre le panneau de détails de son capteur, avec son historique.",
  "Solar, grid, battery and home, with the power flowing slowly between them.": "Solaire, réseau, batterie et maison, avec l'énergie qui circule lentement entre eux.",
  "Grid power": "Puissance réseau",
  "Battery power": "Puissance batterie",
  "Home consumption": "Consommation de la maison",
  // calendar card
  "Upcoming events, bin day and to-do lists":
    "Événements à venir, jour des poubelles et listes de tâches",
  "Upcoming events as a list, a week or a month, bin day, and to-do lists you tick with a tap":
    "Les événements à venir en liste, semaine ou mois, le jour des poubelles, et des listes de tâches à cocher d'un toucher",
  "What is coming up, bin day, and lists you tick with a tap.":
    "Ce qui arrive, le jour des poubelles, et des listes à cocher d'un toucher.",
  "The month, with a dot per calendar.":
    "Le mois, avec un point par calendrier.",
  "**The summary of the day** (`summary: true`) tells under the greeting what matters now, a sentence per line: \"It is raining, and the bedroom window is open\", \"The washing machine finished 20 min ago\", \"Bins to take out tonight\". No artificial intelligence and no key: some forty fixed rules look at your devices, the forecast, your calendars and your to-do lists.\n\nThe most important comes first: dangers (in red), what to do now (in orange), what is planned today, then what is good to know. `summary_lines` sentences show (2 by default), *+3* opens the others. Tap a sentence to open the device it is about. When there is nothing to say: \"All is quiet at home\".\n\n`summary_topics` keeps only some subjects: `weather`, `security`, `comfort`, `appliances`, `calendar`, `transport`, `upkeep`. Dangers are always told. `summary_calendars` keeps only some calendars. It never says the same thing as the rest of the page: when an Alerts card shows the open window, that alert gives the reason (\"It is raining\") and the summary leaves it out; a machine at work is left to the live pill. With an alert in the house, it never says that all is quiet.":
    "**Le résumé du jour** (`summary: true`) dit sous la salutation ce qui compte maintenant, une phrase par ligne : « Il pleut, et la fenêtre de la chambre est ouverte », « Le lave-linge a fini il y a 20 min », « Poubelles à sortir ce soir ». Ni intelligence artificielle ni clé : une quarantaine de règles fixes regardent vos appareils, les prévisions, vos agendas et vos listes de tâches.\n\nLe plus important vient en premier : les dangers (en rouge), ce qu'il faut faire maintenant (en orange), ce qui est prévu aujourd'hui, puis ce qui est bon à savoir. `summary_lines` phrases s'affichent (2 par défaut), *+3* ouvre les autres. Touchez une phrase pour ouvrir l'appareil concerné. Quand il n'y a rien à dire : « Tout est calme à la maison ».\n\n`summary_topics` ne garde que certains sujets : `weather` (météo), `security` (sécurité), `comfort` (confort), `appliances` (machines), `calendar` (agenda), `transport` (transports), `upkeep` (entretien). Les dangers sont toujours annoncés. `summary_calendars` ne garde que certains agendas. Il ne répète jamais le reste de la page : quand une card Alertes montre la fenêtre ouverte, c'est l'alerte qui donne la raison (« Il pleut ») et le résumé se tait ; une machine en marche est laissée à la pilule « en cours ». Avec une alerte dans la maison, il ne dit jamais que tout est calme.",
  "Without `calendars` or `lists`, the card shows every calendar and every to-do list of Home Assistant.\n`content: calendar` or `content: tasks` keeps only one of the two.\n\n**Events:** `view: list` shows the next ones (`days`, `max_events`), `week` and `month` show the days with a dot per calendar: tap a day to see its events.\nTap an event for its place and its notes. Give a calendar its own `color` if you like.\n\n**Bin day** is announced the day before and on the day. Events such as \"Recycling\" or \"Poubelle jaune\" are recognised by their words;\n`bins: true` marks a whole calendar as bin collections, and `bin_day: false` turns the announcement off.\n\n**To-do lists:** a tap ticks an item, the last line adds one (`add_items: false` hides it). Ticked items leave the list; `show_done: true` keeps them.\nIt works with every list of Home Assistant: the shopping list, local lists, Todoist, Google Tasks…":
    "Sans `calendars` ni `lists`, la card affiche tous les calendriers et toutes les listes de tâches de Home Assistant.\n`content: calendar` ou `content: tasks` ne garde que l'un des deux.\n\n**Événements :** `view: list` montre les prochains (`days`, `max_events`), `week` et `month` montrent les jours avec un point par calendrier : touchez un jour pour voir ses événements.\nTouchez un événement pour son lieu et ses notes. Donnez à un calendrier sa propre couleur avec `color` si vous voulez.\n\n**Le jour des poubelles** est annoncé la veille et le jour même. Les événements comme « Recycling » ou « Poubelle jaune » sont reconnus à leurs mots ;\n`bins: true` marque tout un calendrier comme celui des poubelles, et `bin_day: false` coupe l'annonce.\n\n**Listes de tâches :** un toucher coche un élément, la dernière ligne en ajoute un (`add_items: false` la masque). Les éléments cochés quittent la liste ; `show_done: true` les garde.\nÇa marche avec toutes les listes de Home Assistant : la liste de courses, les listes locales, Todoist, Google Tasks…",

  // heating card
  "One mode for the whole house, and each room's temperature.":
    "Un mode pour toute la maison, et la température de chaque pièce.",
  "Without `thermostats`, the card shows every thermostat of Home Assistant that can heat, named after its room.\n\n**Comfort, Eco and Away** act on all of them. A thermostat that has the mode among its presets is put in it, with the temperature it is set to.\nThe others get the card's temperature: 20°, 18° and 16° unless you change `comfort`, `eco` and `away`. Set on one thermostat of the list,\nthey give that room its own temperature, even if it has presets. A mode is lit when every thermostat that is on is in it.\nTapping a mode also turns back on the thermostats that are off. An air conditioner that is cooling never receives these temperatures.\n\n**Turn everything off** turns off all the thermostats; the button then turns them back on as they were (heating, on their schedule…).\n`all_off: false` removes it.\n\n`compact: true` keeps only the modes, without the rooms. Tapping a room opens its details panel.":
    "Sans `thermostats`, la card affiche tous les thermostats de Home Assistant qui savent chauffer, avec le nom de leur pièce.\n\n**Confort, Éco et Absent** agissent sur tous. Un thermostat qui a ce mode dans ses préréglages y passe, avec la température qui y est réglée.\nLes autres reçoivent la température de la card : 20°, 18° et 16°, sauf si vous changez `comfort`, `eco` et `away`. Réglées sur un thermostat de la liste,\nelles donnent à cette pièce sa propre température, même s'il a des préréglages. Un mode est allumé quand tous les thermostats en marche y sont.\nToucher un mode rallume aussi les thermostats éteints. Un climatiseur en train de refroidir ne reçoit jamais ces températures.\n\n**Tout éteindre** éteint tous les thermostats ; le bouton les rallume ensuite comme ils étaient (en chauffe, sur leur programme…).\n`all_off: false` l'enlève.\n\n`compact: true` ne garde que les modes, sans les pièces. Toucher une pièce ouvre son panneau de détails.",

  // air quality card
  "The air of each room, and what to do about it: open the window, close it, turn on the purifier":
    "L'air de chaque pièce, et quoi faire : ouvrir la fenêtre, la fermer, allumer le purificateur",
  "The air of each room, and when to open the windows.":
    "L'air de chaque pièce, et quand ouvrir les fenêtres.",
  "Without `rooms`, the card shows every room that has a CO₂, particle (PM2.5, PM10), VOC, NO₂, radon or carbon monoxide sensor,\nwith its humidity. Without any of these sensors, it goes by humidity alone.\n\n**The advice** comes first, one line for all the rooms it concerns:\n\n- *Open the window* when the air is stale (CO₂ from 1000 ppm, VOC, NO₂, radon), dusty or damp, with how long: 5 minutes in the cold, 10 otherwise.\n- *5 minutes at most*, or *close the window*, when the air outside is polluted. A damp room is only aired if the air outside would dry it.\n- *Turn on the air purifier*, with its button, for particles in a room that has one.\n- *You can close the window* once the air is good again and it is cold or very hot outside.\n\n**The four levels** (good, fair, poor, bad) follow the World Health Organization for particles, NO₂ and carbon monoxide.\nThe air outside comes from your outdoor sensors or an air quality integration, its temperature and humidity from the weather.\n\n**Alerts:** the Alerts card repeats the advice, and a glass notification shows it on every open screen (*Glasshaus › Home Assistant › Glass notifications*).\nHumidity alone never alerts: every shower would. The card is no substitute for a carbon monoxide alarm.\n\n`details: true` shows every measure with its scale. Tapping a room opens the history of its worst measure.":
    "Sans `rooms`, la card affiche chaque pièce qui a un capteur de CO₂, de particules (PM2.5, PM10), de COV, de NO₂, de radon ou de monoxyde de carbone,\navec son humidité. Sans aucun de ces capteurs, elle se fie à l'humidité seule.\n\n**Les conseils** viennent en premier, une ligne pour toutes les pièces concernées :\n\n- *Ouvrez la fenêtre* quand l'air est confiné (CO₂ à partir de 1000 ppm, COV, NO₂, radon), poussiéreux ou humide, avec la durée : 5 minutes par temps froid, 10 sinon.\n- *5 minutes au plus*, ou *fermez la fenêtre*, quand l'air dehors est pollué. Une pièce humide n'est aérée que si l'air extérieur peut la sécher.\n- *Allumez le purificateur d'air*, avec son bouton, pour les particules dans une pièce qui en a un.\n- *Vous pouvez fermer la fenêtre* une fois l'air redevenu bon, s'il fait froid ou très chaud dehors.\n\n**Les quatre niveaux** (bon, moyen, mauvais, très mauvais) suivent l'Organisation mondiale de la santé pour les particules, le NO₂ et le monoxyde de carbone.\nL'air extérieur vient de vos capteurs dehors ou d'une intégration de qualité de l'air, sa température et son humidité de la météo.\n\n**Alertes :** la card Alertes reprend les conseils, et une notification en verre les affiche sur tous les écrans ouverts (*Glasshaus › Home Assistant › Notifications en verre*).\nL'humidité seule n'alerte jamais : chaque douche le ferait. La card ne remplace pas un détecteur de monoxyde de carbone.\n\n`details: true` affiche toutes les mesures avec leur échelle. Toucher une pièce ouvre l'historique de sa plus mauvaise mesure.",

  // people card
  "Who is home: presence, zone, time since arriving and phone battery": "Qui est à la maison : présence, zone, depuis quand et batterie du téléphone",
  "Who is home: zone, time there and phone battery": "Qui est à la maison : zone, depuis quand et batterie du téléphone",
  "Without `entities`, the card shows every person of Home Assistant. The phone battery is found automatically\nwhen the person is tracked by their phone (Companion app): its battery sensor on the same device, and the charging state next to it.\n`distance` takes a sensor from the [Proximity](https://www.home-assistant.io/integrations/proximity/) integration and\nadds \"12 km · heading home\" when the person is away. `compact: true` puts the avatars side by side, handy for a wall tablet.\nTapping someone opens their details panel. Pictures come from the person's profile in Home Assistant; without one, their initial is shown.":
    "Sans `entities`, la card affiche toutes les personnes de Home Assistant. La batterie du téléphone est trouvée automatiquement\nquand la personne est suivie par son téléphone (application Companion) : son capteur de batterie sur le même appareil, et l'état de charge à côté.\n`distance` prend un capteur de l'intégration [Proximity](https://www.home-assistant.io/integrations/proximity/) et\najoute « 12 km · en route vers la maison » quand la personne est absente. `compact: true` met les avatars côte à côte, pratique pour une tablette murale.\nToucher quelqu'un ouvre son panneau de détails. Les photos viennent du profil de la personne dans Home Assistant ; sans photo, son initiale s'affiche.",
  "Who is home at a glance: zone, time there, phone battery and distance.": "Qui est à la maison en un coup d'œil : zone, depuis quand, batterie du téléphone et distance.",

  // appliances card
  "Washing machine, dryer, dishwasher: time left and a reminder when done":
    "Lave-linge, sèche-linge, lave-vaisselle : temps restant et rappel quand c'est fini",
  "Washing machine, dryer and dishwasher: time left, program, and a notification when it is done":
    "Lave-linge, sèche-linge et lave-vaisselle : temps restant, programme, et une notification quand c'est fini",
  "Time left, program, and a notification when the machine is done.":
    "Temps restant, programme, et une notification quand la machine a fini.",
  "Without `appliances`, the card finds the washing machines, dryers and dishwashers of the house from the names of your devices,\nin English or in French. It works with connected appliances (Home Connect, Miele, LG, SmartThings, Whirlpool…): their state is enough,\n`remaining`, `program` and `progress` are found on the same device or can be set by hand.\n\n**On a simple smart plug**, pick the plug's power sensor: the machine runs above `threshold` and is done once it stayed below for `off_minutes`.\nAfter two cycles, the time left is estimated from the usual length of the last ones.\n\n**The bell** (\"Notify me when it's done\") asks Home Assistant to send one notification, for this cycle only, to the phones of the person who\ntapped it (Companion app), even with the page closed. Without a phone, it becomes a Home Assistant notification. It is not there for someone who already\nhears of every machine (Glasshaus panel, For me, Alerts on your phone).\n\n`hide_idle: true` only shows the machines that are running or just finished, `compact: true` puts them side by side,\n`one_line: true` keeps the machines that are running or done on one line, with their time left, and `image` replaces the drawing with your own picture.":
    "Sans `appliances`, la card trouve les lave-linge, sèche-linge et lave-vaisselle de la maison d'après le nom de vos appareils,\nen français ou en anglais. Elle marche avec les appareils connectés (Home Connect, Miele, LG, SmartThings, Whirlpool…) : leur état suffit,\n`remaining`, `program` et `progress` sont trouvés sur le même appareil ou se règlent à la main.\n\n**Sur une simple prise connectée**, choisissez le capteur de puissance de la prise : la machine est en marche au-dessus de `threshold` et a fini quand elle reste en dessous pendant `off_minutes`.\nAprès deux cycles, le temps restant est estimé d'après la durée habituelle des derniers.\n\n**La cloche** (« Préviens-moi quand c'est fini ») demande à Home Assistant d'envoyer une seule notification, pour ce cycle, sur les téléphones de la personne qui\nl'a touchée (application Companion), même page fermée. Sans téléphone, c'est une notification dans Home Assistant. Elle n'apparaît pas pour une personne\ndéjà prévenue de toutes les machines (panneau Glasshaus, Pour moi, Alertes sur votre téléphone).\n\n`hide_idle: true` ne montre que les machines en marche ou qui viennent de finir, `compact: true` les met côte à côte,\n`one_line: true` garde sur une ligne les machines en marche ou qui ont fini, avec leur temps restant, et `image` remplace le dessin par votre propre image.",

  // vacuum card
  "Robot vacuum: state, battery, and a tap to clean one room":
    "Aspirateur robot : état, batterie, et une pièce nettoyée d'un appui",
  "Robot vacuum: what it is doing, its battery, and a tap on a room to clean only that one":
    "Aspirateur robot : ce qu'il fait, sa batterie, et un appui sur une pièce pour ne nettoyer qu'elle",
  "State, battery, and a tap to clean just the kitchen.":
    "État, batterie, et un appui pour ne nettoyer que la cuisine.",
  "**Rooms.** The card shows the areas linked to the robot, whatever its brand: open the robot in Home Assistant, then its settings,\nand match the rooms of its map with your areas. It needs an integration that supports cleaning by area (`vacuum.clean_area`).\nTap a room to clean only that one. Press and hold a room, or tap *Several*, to pick more than one and clean them together.\n\n**A robot without this link** still has its state, battery and commands. If it has scripts or buttons for its rooms, give each room a `tap_action`:\n\n```yaml\nrooms:\n  - name: Kitchen\n    icon: mdi:silverware-fork-knife\n    tap_action:\n      action: perform-action\n      perform_action: script.clean_kitchen\n```\n\n**The room being cleaned** is highlighted when the robot has a \"current room\" sensor (found on the same device, or set with `current_room`).\nOtherwise, the card highlights the rooms asked from the same page.\n\n**The map** is folded: its button opens it in the card, and a tap on it shows it full screen. It is there to look at: rooms are cleaned with their buttons.\nIt is found on the robot's device (an image, or a camera with \"map\" in its name), or set with `map`.\n\n**During a cleaning**, the card says the surface done and the time spent, with a thin bar when the robot gives a percentage.\n\n**Care** shows up only when something needs you: an empty or full tank, a full dust bin, a filter or a brush to replace (under 5 %, or no time left).\nThe robot's details panel has the rest: suction, mop settings, last cleaning and wear of each part. Each of these appears only if the robot provides it.\n\nThe battery is the ring around the robot. `compact: true` keeps it all in two lines. `show_rooms`, `show_map` and `show_care: false` hide what you don't want.":
    "**Les pièces.** La card affiche les pièces liées au robot, quelle que soit sa marque : ouvrez le robot dans Home Assistant, puis ses paramètres,\net associez les pièces de son plan aux vôtres. Il faut une intégration qui sait nettoyer par pièce (`vacuum.clean_area`).\nTouchez une pièce pour ne nettoyer qu'elle. Appui long sur une pièce, ou *Plusieurs*, pour en choisir plusieurs et les nettoyer ensemble.\n\n**Un robot sans ce lien** garde son état, sa batterie et ses commandes. S'il a des scripts ou des boutons pour ses pièces, donnez à chaque pièce un `tap_action` :\n\n```yaml\nrooms:\n  - name: Cuisine\n    icon: mdi:silverware-fork-knife\n    tap_action:\n      action: perform-action\n      perform_action: script.nettoyer_cuisine\n```\n\n**La pièce en cours** est mise en avant quand le robot a un capteur « pièce actuelle » (trouvé sur le même appareil, ou réglé avec `current_room`).\nSinon, la card met en avant les pièces demandées depuis la même page.\n\n**Le plan** est replié : son bouton l'ouvre dans la card, et un appui dessus l'affiche en grand. Il sert à regarder : les pièces se nettoient avec leurs boutons.\nIl est trouvé sur l'appareil du robot (une image, ou une caméra dont le nom contient « map »), ou réglé avec `map`.\n\n**Pendant un nettoyage**, la card indique la surface faite et le temps passé, avec une fine barre quand le robot donne un pourcentage.\n\n**L'entretien** n'apparaît que si quelque chose vous attend : un bac vide ou plein, un bac à poussière plein, un filtre ou une brosse à changer (moins de 5 %, ou plus de temps restant).\nLa fenêtre de détail du robot contient le reste : aspiration, réglages de la serpillière, dernier nettoyage et usure de chaque pièce. Chaque information n'apparaît que si le robot la fournit.\n\nLa batterie est l'anneau autour du robot. `compact: true` fait tenir le tout en deux lignes. `show_rooms`, `show_map` et `show_care: false` masquent ce dont vous ne voulez pas.",

  // security card
  "The alarm in one tap, and what is still open.": "L'alarme en un appui, et ce qui est encore ouvert.",
  "Without `entities`, the card shows every door, window, lock and garage of Home Assistant. What is open comes first, with a button to lock or close it;\nwhat is closed is summed up in one line that unfolds with a tap (`show_all: true` always shows it).\n\n**The alarm.** Only the modes your alarm knows are offered. If it needs a code, the card shows a keypad, or a text field for a code with letters;\na default code saved in the alarm's settings in Home Assistant is used without typing it; turning the alarm off then asks for a confirmation. When a door or a window is still open, the card says so before turning the alarm on.\nWithout an alarm, the card shows only the doors, windows and locks.\n\n**Safety.** The card locks and closes, but never unlocks or opens: tap a lock to open its details panel. A sensor that no longer answers is shown, so that \"Everything is closed\" is always true.\n\n`compact: true` keeps only the alarm and the summary.":
    "Sans `entities`, la card affiche toutes les portes, fenêtres, serrures et garages de Home Assistant. Ce qui est ouvert vient en premier, avec un bouton pour verrouiller ou fermer ;\nce qui est fermé tient en une ligne, dépliée d'un appui (`show_all: true` l'affiche toujours).\n\n**L'alarme.** Seuls les modes que votre alarme connaît sont proposés. S'il faut un code, la card montre un clavier, ou un champ de texte pour un code avec des lettres ;\nun code par défaut enregistré dans les paramètres de l'alarme de Home Assistant est utilisé sans avoir à le taper ; arrêter l'alarme demande alors une confirmation. Quand une porte ou une fenêtre est encore ouverte, la card le dit avant d'activer l'alarme.\nSans alarme, la card montre seulement les portes, fenêtres et serrures.\n\n**Prudence.** La card verrouille et ferme, mais ne déverrouille et n'ouvre jamais : touchez une serrure pour ouvrir son détail. Un capteur qui ne répond plus est affiché, pour que « Tout est fermé » soit toujours vrai.\n\n`compact: true` ne garde que l'alarme et le résumé.",
};

/* French text of an info text (falls back to the cards' dictionary, then to the English text) */
export const fr = (text: string): string => DOCS_FR[text] ?? FR[text] ?? text;
