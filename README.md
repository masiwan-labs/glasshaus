<div align="center">

# Glass Cards pour Home Assistant

**Des cards au style « verre dépoli » : élégantes, minimalistes, prêtes à l'emploi.**<br>
Un seul fichier JavaScript, sans dépendance, trois thèmes assortis et un tableau de bord complet.

![Version](https://img.shields.io/badge/version-0.1.0-7cc4ff) <!-- x-release-please-version -->
[![Vérifications](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/actions/workflows/ci.yml/badge.svg)](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/actions/workflows/ci.yml)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-cards-41bdf5?logo=homeassistant&logoColor=white)
![Sans dépendance](https://img.shields.io/badge/d%C3%A9pendances-aucune-success)

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev"><img alt="Découvrir le site" src="https://img.shields.io/badge/D%C3%A9couvrir%20le%20site-f4f6fb?style=for-the-badge"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/"><img alt="Essayer la démo en ligne" src="https://img.shields.io/badge/%E2%96%B6%20Essayer%20la%20d%C3%A9mo%20en%20ligne-0d1322?style=for-the-badge"></a>

<img src="docs/images/apercu-themes.png" alt="L'accueil sur téléphone dans les thèmes Midnight, Frost et Pastel" width="100%">

</div>

## En action

<table>
<tr>
<td width="34%" align="center"><img src="docs/images/demo-interactions.gif" alt="Glisser pour régler une lumière, puis appui long pour ouvrir son panneau de détails" width="300"></td>
<td>

**Glisser pour régler** : sur une lumière, un volet, un ventilateur ou une enceinte, le doigt glisse sur la tuile
pour régler l'intensité, la position, la vitesse ou le volume.

**Appui long** : un panneau de détails glass adapté à l'appareil s'ouvre, avec variateur et couleurs pour une lumière,
consigne et modes pour un thermostat, position pour un volet, historique pour un capteur.

**Micro-animations discrètes** : halo doux sur ce qui est allumé, ventilateur qui tourne, volet dont le tablier
suit la position, pluie et nuages dans la météo. Rien de voyant.

[**▶ Essayer la démo en ligne**](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/) : fausses données, trois thèmes, tout réagit au toucher.

</td>
</tr>
</table>

**Sur grand écran**, la même vue passe à quatre colonnes :

<img src="docs/images/apercu-desktop.png" alt="Le tableau de bord sur ordinateur" width="100%">

## Les thèmes

| Thème | Ambiance |
|---|---|
| **Glass Midnight** | verre sombre sur fond nuit bleu et ambre |
| **Glass Frost** | verre blanc dépoli, lumineux |
| **Glass Pastel** | fond lavande, boutons ronds sombres |
| **Glass Auto** | Frost en mode clair, Midnight en mode sombre |

## Installation

1. Télécharger `glass-cards.js` depuis la [dernière release](../../releases/latest) (ou `dist/glass-cards.js`) et le copier dans le dossier `/config/www/` de Home Assistant.
2. *Paramètres › Tableaux de bord › ⋮ › Ressources › Ajouter* : URL `/local/glass-cards.js`, type **Module JavaScript**.
3. Copier `themes/glass-themes.yaml` dans `/config/themes/`, puis ajouter dans `configuration.yaml` :
   ```yaml
   frontend:
     themes: !include_dir_merge_named themes
   ```
4. Redémarrer Home Assistant, puis choisir le thème dans *Profil › Thème*.
5. Le plus simple ensuite : ajouter la card **Glass · Assistant de démarrage** sur n'importe quel tableau de bord. Elle détecte vos pièces et appareils et crée un tableau de bord complet en trois étapes, sans écrire de YAML.

## Les cards

<!-- généré:tableau-cards : bloc écrit par « npm run build » depuis src/catalogue.mjs, ne pas modifier à la main -->
| Card | Rôle |
|---|---|
| [`glass-header-card`](docs/cards/header.md) | Salutation selon l'heure, titre, badges d'alerte |
| [`glass-chips-card`](docs/cards/chips.md) | Pastilles de résumé (lumières allumées, présence, températures…) |
| [`glass-weather-card`](docs/cards/weather.md) | Météo illustrée (paysage qui change selon le temps et l'heure), prévisions |
| [`glass-media-card`](docs/cards/media.md) | Lecteur multimédia : titre, pochette, commandes, volume |
| [`glass-tile-card`](docs/cards/tile.md) | Tuile pour lumière, serrure, thermostat, volet, prise, capteur… |
| [`glass-room-card`](docs/cards/room.md) | Pièce : température, humidité et boutons rapides |
| [`glass-graph-card`](docs/cards/graph.md) | Valeur + historique en barres (consommation, température…) |
| [`glass-alerts-card`](docs/cards/alerts.md) | Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, règles perso |
| [`glass-transport-card`](docs/cards/transport.md) | Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche |
| [`glass-nav-card`](docs/cards/nav.md) | Barre de navigation flottante entre les vues |
| [`glass-setup-card`](docs/cards/setup.md) | Assistant de démarrage : détecte pièces et appareils, puis crée un tableau de bord complet (accueil + une page par pièce) |
| [`glass-layout-card`](docs/cards/layout.md) | Grille responsive : 2 colonnes sur mobile, 4 sur grand écran |
<!-- /généré:tableau-cards -->

### Galerie

<!-- généré:galerie : bloc écrit par « npm run build » depuis src/catalogue.mjs, ne pas modifier à la main -->
<table>
<tr><td align="center" width="50%"><img src="docs/images/cards/header.png" alt="En-tête" width="380"><br><sub>En-tête</sub></td><td align="center" width="50%"><img src="docs/images/cards/chips.png" alt="Pastilles" width="380"><br><sub>Pastilles</sub></td></tr>
<tr><td align="center" width="50%"><img src="docs/images/cards/weather.png" alt="Météo" width="380"><br><sub>Météo</sub></td><td align="center" width="50%"><img src="docs/images/cards/media.png" alt="Média" width="380"><br><sub>Média</sub></td></tr>
<tr><td align="center" width="50%"><img src="docs/images/cards/tile.png" alt="Tuile · lumière" width="380"><br><sub>Tuile · lumière</sub></td><td align="center" width="50%"><img src="docs/images/cards/tile-thermostat.png" alt="Tuile · thermostat" width="380"><br><sub>Tuile · thermostat</sub></td></tr>
<tr><td align="center" width="50%"><img src="docs/images/cards/room.png" alt="Pièce" width="380"><br><sub>Pièce</sub></td><td align="center" width="50%"><img src="docs/images/cards/graph.png" alt="Graphique" width="380"><br><sub>Graphique</sub></td></tr>
<tr><td align="center" width="50%"><img src="docs/images/cards/alerts.png" alt="Alertes" width="380"><br><sub>Alertes</sub></td><td align="center" width="50%"><img src="docs/images/cards/transport.png" alt="Transports" width="380"><br><sub>Transports</sub></td></tr>
<tr><td align="center" colspan="2"><img src="docs/images/cards/nav.png" alt="Navigation" width="380"><br><sub>Navigation</sub></td></tr>
</table>
<!-- /généré:galerie -->

<!-- généré:tableau-de-bord : bloc écrit par « npm run build » depuis src/catalogue.mjs, ne pas modifier à la main -->
**Tableau de bord complet prêt à l'emploi** : `dashboard/glass-dashboard.yaml` (7 vues, 88 cards).
<!-- /généré:tableau-de-bord -->
Guide pas à pas : [docs/INSTALLATION.md](docs/INSTALLATION.md).

Partout : un appui court agit (allumer, verrouiller…), un appui long ouvre un **panneau de détails glass**
adapté à l'appareil : variateur et couleur pour une lumière, consigne et modes pour un thermostat,
position pour un volet, lecteur complet, historique pour un capteur, prévisions pour la météo.
`hold_action: { action: native-more-info }` ouvre plutôt la fenêtre standard de Home Assistant.

**Glisser pour régler** : sur une tuile de lumière, de volet, de ventilateur ou d'enceinte, glissez le doigt
horizontalement pour régler l'intensité, la position, la vitesse ou le volume (`slider: false` pour désactiver).

**Micro-animations discrètes** : halo doux autour de ce qui est allumé, icône qui s'allume en douceur,
ventilateur qui tourne selon sa vitesse, volet dessiné dont le tablier suit la position, « clic » de serrure,
pluie, neige, nuages et étoiles animés dans la météo, égaliseur pendant la lecture, apparition des cards en fondu.
Tout est coupé si l'appareil est réglé sur « réduire les animations ».

**Éditeur visuel** : dans Home Assistant, *Modifier le tableau de bord › Ajouter une carte › Glass · …*
ouvre un formulaire qui couvre **toutes** les options, listes comprises (badges, pastilles, boutons d'une pièce,
lignes de transport, alertes personnalisées, boutons de navigation, cards d'une mise en page) : plus besoin du YAML.
Il propose aussi des valeurs par défaut : choisir la pièce Home Assistant d'une card Pièce remplit son nom, son icône,
ses capteurs de température et d'humidité, sa présence et ses boutons ; un capteur de puissance propose l'énergie
du même appareil ; une ligne IDFM trouve son capteur de perturbations. Les cards Glass sont aussi proposées
dans « Ajouter une carte » quand on part d'une entité. Simulation hors Home Assistant : `demo/glass-cards-editeur.html`.
`tap_action` et `hold_action` acceptent les actions habituelles de Home Assistant
(`toggle`, `more-info`, `navigate`, `perform-action`, `url`, `none`).

### Exemples

<!-- généré:exemples : bloc écrit par « npm run build » depuis src/catalogue.mjs, ne pas modifier à la main -->
```yaml
type: custom:glass-header-card
title: Maison
badges:
  - domain: lock            # nombre de serrures déverrouillées (masqué si 0)
    icon: mdi:lock-open-variant
```

```yaml
type: custom:glass-chips-card
chips:
  - temperature: [sensor.temperature_salon, sensor.temperature_chambre]
  - domain: light
  - domain: person
  - entity: sensor.puissance
```

```yaml
type: custom:glass-weather-card
entity: weather.maison
show_daily: true        # prévisions sur plusieurs jours (masquées sur petit écran)
days: 3
images:                 # optionnel : vos propres photos par condition
  sunny: /local/meteo/soleil.jpg
  sunny-night: /local/meteo/nuit.jpg
```

```yaml
type: custom:glass-media-card
entity: media_player.salon
```

```yaml
type: custom:glass-tile-card
entity: climate.salon      # + et − pour régler la consigne
image: /local/appareils/thermostat.png   # optionnel : visuel d'appareil
```

```yaml
type: custom:glass-room-card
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
  - fan.salon
```
Dans l’éditeur visuel, choisir la pièce Home Assistant (`area`) remplit le nom, l’icône, les capteurs de température et d’humidité, la présence et les boutons.

```yaml
type: custom:glass-graph-card
entity: sensor.puissance
secondary_entity: sensor.energie_jour
hours: 24
```
Dans l’éditeur visuel, un capteur de puissance propose l’énergie du même appareil, et inversement.

```yaml
type: custom:glass-alerts-card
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
      data: { hvac_mode: "off" }
```
Le bouton d’une alerte personnalisée s’écrit `action: { label, action, … }` en YAML ; l’éditeur visuel le présente en deux champs (libellé et action).

```yaml
type: custom:glass-transport-card     # données : intégration « Ile de france Mobilite » (voir docs/INSTALLATION.md)
title: Gare de Lyon
walk_minutes: 4         # facultatif : temps de marche, « Partir dans 2 min » et départs « trop tard » grisés
lines:
  - line: "14"          # couleur et forme du badge trouvées toutes seules (métro, RER, Transilien)
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0   # le premier capteur suffit : _1, _2… sont trouvés
    traffic: binary_sensor.idfm_14_gare_de_lyon             # facultatif : perturbations
  - line: "87"
    mode: bus           # metro, rer, transilien, tram ou bus (deviné si absent)
    color: "#00A88F"    # facultatif, utile pour les trams et bus
    entity: sensor.idfm_gare_de_lyon_diderot_champ_de_mars_0
```
Une seule ligne ? Les options de la ligne peuvent aussi se mettre directement dans la carte (`line`, `entity`…),
c'est ce que propose l'éditeur visuel. Toucher une ligne déplie les départs suivants et le message de perturbation.
Installer la source des données : [guide d'installation, section 7](docs/INSTALLATION.md).

```yaml
type: custom:glass-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }
```

```yaml
type: custom:glass-setup-card
title: Maison       # nom proposé pour le tableau de bord
url_path: maison    # adresse proposée
theme: Glass Midnight
```
Ajoutez-la sur n’importe quel tableau de bord : trois étapes (pièces, style, récapitulatif), sans écrire de YAML. Démo hors Home Assistant : `demo/index.html?assistant`.

```yaml
type: custom:glass-layout-card
columns: 4          # grand écran
mobile_columns: 2
cards:
  - type: custom:glass-header-card
    title: Maison
    span: 4         # largeur dans la grille, réglable dans chaque card Glass
    mobile_span: 2
```
<!-- /généré:exemples -->

## Démo sans Home Assistant

[En ligne](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/), ou en ouvrant `demo/glass-cards-demo.html` dans un navigateur (aussi joint à chaque release) : fausses données,
trois thèmes, affichage mobile ou desktop, et toutes les cards réagissent au toucher.
[L'assistant de démarrage](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/?assistant) s'essaie aussi en ligne, sur une maison fictive.

## Site vitrine

[Le site](https://ha-glass-cards.masiwan-aitahmed.workers.dev) présente la bibliothèque : démo en direct dans un téléphone,
galerie des cards avec leur YAML, et un **configurateur** qui compose une card réglage par réglage, avec aperçu en direct
et YAML prêt à copier. Il est construit par `npm run site` (dossier `_site/`, sources dans `site/`) et publié
automatiquement sur Cloudflare à chaque fusion dans `main` ; chaque PR reçoit sa propre adresse d'aperçu.

## Contribuer

Les idées et corrections sont les bienvenues : signalez un bug ou proposez une idée dans les
[issues](../../issues/new/choose). Pour modifier le code, le guide [CONTRIBUTING.md](CONTRIBUTING.md)
explique tout le circuit, de la branche à la release, et le style à respecter.

Le code des cards est dans `src/` (un fichier par card), leur liste et leur documentation dans `src/catalogue.mjs` :
le tableau des cards, la galerie et les exemples ci-dessus, ainsi que les pages de [docs/cards](docs/cards/), en sont générés. `npm run build` les assemble dans
`dist/glass-cards.js`, puis régénère les thèmes, le tableau de bord YAML et la démo ; `npm test` vérifie le tout, et `npm run images` régénère les images de ce README.
Pour ajouter une card, `npm run nouvelle-card` crée d'un coup son fichier, son éditeur visuel, sa place dans la démo,
le configurateur du site et ses tests (détails dans [CONTRIBUTING.md](CONTRIBUTING.md)).
