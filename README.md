<div align="center">

# Glass Cards pour Home Assistant

**Des cards au style « verre dépoli » : élégantes, minimalistes, prêtes à l'emploi.**<br>
Un seul fichier JavaScript, sans dépendance, trois thèmes assortis et un tableau de bord complet.

![Version](https://img.shields.io/badge/version-0.2.0) <!-- x-release-please-version -->
[![Vérifications](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/actions/workflows/verifications.yml/badge.svg)](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/actions/workflows/verifications.yml)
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

- **Appui court** : agit (allumer, verrouiller…).
- **Glisser** sur une tuile : règle l'intensité, la position, la vitesse ou le volume (`slider: false` pour désactiver).
- **Appui long** : panneau de détails glass adapté à l'appareil (variateur et couleurs, consigne et modes, position, historique…).
  `hold_action: { action: native-more-info }` ouvre plutôt la fenêtre de Home Assistant.
- **Micro-animations discrètes** : halo sur ce qui est allumé, ventilateur qui tourne, météo animée.
  Coupées si l'appareil demande de réduire les animations.

[**▶ Essayer la démo en ligne**](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/)

</td>
</tr>
</table>

Sur grand écran, la même vue passe à quatre colonnes :

<img src="docs/images/apercu-desktop.png" alt="Le tableau de bord sur ordinateur" width="100%">

## Thèmes

| Thème | Ambiance |
|---|---|
| **Glass Midnight** | verre sombre sur fond nuit bleu et ambre |
| **Glass Frost** | verre blanc dépoli, lumineux |
| **Glass Pastel** | fond lavande, boutons ronds sombres |
| **Glass Auto** | Frost en mode clair, Midnight en mode sombre |

## Installation

1. Copier `glass-cards.js` (dans *Assets* de la [dernière release](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/releases/latest)) dans `/config/www/`.
2. *Paramètres › Tableaux de bord › ⋮ › Ressources › Ajouter* : `/local/glass-cards.js`, **Module JavaScript**.
3. Copier `glass-themes.yaml` (même release) dans `/config/themes/`, et dans `configuration.yaml` :
   ```yaml
   frontend:
     themes: !include_dir_merge_named themes
   ```
4. Redémarrer, puis choisir le thème dans *Profil › Thème*.
5. Ajouter la card **Glass · Assistant de démarrage** : elle crée un tableau de bord complet à partir de vos pièces et appareils, sans YAML.

Le [guide d'installation](docs/INSTALLATION.md) détaille chaque étape, le tableau de bord d'exemple et les mises à jour.

## Les cards

Les cards s'animent dans le thème de votre GitHub (Midnight en sombre, Frost en clair). Touchez-en une pour voir sa page : toutes les options et le configurateur.

<!-- galerie:debut -->
<!-- Générée depuis les fiches des cards par « npm run galerie » (et par le workflow « Images du README ») : ne pas modifier à la main. -->
<table>
<tr>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/header/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/header-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/header-frost.webp"><img src="docs/images/cards/header.png" alt="Card En-tête" width="440"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/header/"><b>En-tête</b></a> : Salutation selon l'heure, titre, badges d'alerte

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-header-card
title: Maison
badges:
  - domain: lock            # nombre de serrures déverrouillées (masqué si 0)
    icon: mdi:lock-open-variant
```

</details>

</td>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/chips/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/chips-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/chips-frost.webp"><img src="docs/images/cards/chips.png" alt="Card Pastilles" width="460"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/chips/"><b>Pastilles</b></a> : Pastilles de résumé (lumières allumées, présence, températures…)

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-chips-card
chips:
  - temperature: [sensor.temperature_salon, sensor.temperature_chambre]
  - domain: light
  - domain: person
  - entity: sensor.puissance
```

</details>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/weather/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/weather-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/weather-frost.webp"><img src="docs/images/cards/weather.png" alt="Card Météo" width="460"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/weather/"><b>Météo</b></a> : Météo illustrée (paysage qui change selon le temps et l'heure), prévisions

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-weather-card
entity: weather.maison
show_daily: true
days: 3
```

</details>

</td>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/media/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/media-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/media-frost.webp"><img src="docs/images/cards/media.png" alt="Card Média" width="460"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/media/"><b>Média</b></a> : Lecteur multimédia : titre, pochette, commandes, volume

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-media-card
entity: media_player.salon
```

</details>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/tile/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/tile-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/tile-frost.webp"><img src="docs/images/cards/tile.png" alt="Card Tuile" width="240"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/tile/"><b>Tuile</b></a> : Tuile pour lumière, serrure, thermostat, volet, prise, capteur…

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-tile-card
entity: light.lampe_salon
```

</details>

</td>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/room/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/room-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/room-frost.webp"><img src="docs/images/cards/room.png" alt="Card Pièce" width="460"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/room/"><b>Pièce</b></a> : Pièce : température, humidité et boutons rapides

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-room-card
name: Salon
icon: mdi:sofa-outline
temperature: sensor.temperature_salon
humidity: sensor.humidite_salon
navigation_path: /maison/salon
buttons:
  - light.lampe_salon
  - media_player.tv_salon
  - fan.salon
```

</details>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/graph/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/graph-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/graph-frost.webp"><img src="docs/images/cards/graph.png" alt="Card Graphique" width="460"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/graph/"><b>Graphique</b></a> : Valeur + historique en barres (consommation, température…)

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-graph-card
entity: sensor.puissance
secondary_entity: sensor.energie_jour
hours: 24
```

</details>

</td>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/alerts/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/alerts-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/alerts-frost.webp"><img src="docs/images/cards/alerts.png" alt="Card Alertes" width="460"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/alerts/"><b>Alertes</b></a> : Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, règles perso

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-alerts-card
open_minutes: 10
battery_threshold: 20
alerts:
  - entity: binary_sensor.fenetre_chambre
    state: "on"
    message: Fenêtre ouverte, chauffage allumé
```

</details>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/transport/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/transport-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/transport-frost.webp"><img src="docs/images/cards/transport.png" alt="Card Transports" width="460"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/transport/"><b>Transports</b></a> : Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-transport-card
title: Gare de Lyon
walk_minutes: 4
lines:
  - line: "14"
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0
```

</details>

</td>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/nav/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/anim/nav-midnight.webp"><source media="(prefers-color-scheme: light)" srcset="docs/images/anim/nav-frost.webp"><img src="docs/images/cards/nav.png" alt="Card Navigation" width="460"></picture></a><br><a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/nav/"><b>Navigation</b></a> : Barre de navigation flottante entre les vues

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }
```

</details>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/setup/"><b>Assistant de démarrage</b></a> : Assistant de démarrage : détecte pièces et appareils, puis crée un tableau de bord complet (accueil + une page par pièce)

<details><summary>Voir le YAML</summary>

```yaml
type: custom:glass-setup-card
title: Maison       # nom proposé pour le tableau de bord
url_path: maison    # adresse proposée
theme: Glass Midnight
```

</details>

</td>
<td width="50%" valign="top">

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/layout/"><b>Mise en page</b></a> : Grille responsive : 2 colonnes sur mobile, 4 sur grand écran

<details><summary>Voir le YAML</summary>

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

</details>

</td>
</tr>
</table>
<!-- galerie:fin -->

Et aussi :

- **Éditeur visuel :** *Ajouter une carte › Glass · …* règle toutes les options, listes comprises, et pré-remplit ce qu'il peut : choisir la pièce d'une card Pièce remplit ses capteurs et ses boutons
- **Réorganiser :** les tableaux de bord créés par l'assistant sont des vues en sections de Home Assistant : on glisse une card pour la déplacer, l'onglet *Disposition* règle sa largeur
- **Actions :** `tap_action` et `hold_action` acceptent les actions de Home Assistant : `toggle`, `more-info`, `navigate`, `perform-action`, `url`, `none`
- **Tableau de bord d'exemple :** `glass-dashboard.yaml`, joint à chaque [release](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/releases/latest) : 7 vues prêtes à brancher sur vos appareils

## Démo sans Home Assistant

- **En ligne :** [la démo](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/) : fausses données, trois thèmes, mobile ou desktop, tout réagit au toucher
- **Assistant de démarrage :** [à essayer sur une maison fictive](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/?assistant)
- **Hors ligne :** `glass-cards-demo.html`, joint à chaque release, à ouvrir dans un navigateur

## Contribuer

- Un bug ou une idée : [ouvrir une issue](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/new/choose).
- Modifier le code ou ajouter une card : [CONTRIBUTING.md](CONTRIBUTING.md).
- Les vérifications et tâches automatiques : [docs/AUTOMATISMES.md](docs/AUTOMATISMES.md).
