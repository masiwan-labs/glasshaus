# Glass Cards pour Home Assistant

Bibliothèque de cards au style « verre dépoli » : élégantes, minimalistes, prêtes à l'emploi.
Un seul fichier JavaScript, sans dépendance, et trois thèmes assortis.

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

## Les cards

| Card | Rôle |
|---|---|
| `glass-header-card` | Salutation selon l'heure, titre, badges d'alerte |
| `glass-chips-card` | Pastilles de résumé (lumières allumées, présence, températures…) |
| `glass-weather-card` | Météo illustrée (paysage qui change selon le temps et l'heure), prévisions |
| `glass-media-card` | Lecteur multimédia : titre, pochette, commandes, volume |
| `glass-tile-card` | Tuile pour lumière, serrure, thermostat, volet, prise, capteur… |
| `glass-room-card` | Pièce : température, humidité et boutons rapides |
| `glass-scenes-card` | Raccourcis vers des scènes ou scripts |
| `glass-graph-card` | Valeur + historique en barres (consommation, température…) |
| `glass-nav-card` | Barre de navigation flottante entre les vues |
| `glass-alerts-card` | Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, règles perso |
| `glass-transport-card` | Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche |
| `glass-layout-card` | Grille responsive : 2 colonnes sur mobile, 4 sur grand écran |

**Tableau de bord complet prêt à l'emploi** : `dashboard/glass-dashboard.yaml` (7 vues, 91 cards).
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
ouvre un formulaire avec sélecteurs d'entités. Les réglages avancés (badges, alertes personnalisées,
boutons de navigation, mise en page) restent dans l'éditeur YAML.
`tap_action` et `hold_action` acceptent les actions habituelles de Home Assistant
(`toggle`, `more-info`, `navigate`, `perform-action`, `url`, `none`).

### Exemples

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

```yaml
type: custom:glass-scenes-card
scenes:
  - entity: scene.bonjour
    icon: mdi:weather-sunset-up
  - scene.film
```

```yaml
type: custom:glass-graph-card
entity: sensor.puissance
secondary_entity: sensor.energie_jour
hours: 24
```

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

```yaml
type: custom:glass-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }
```

## Démo sans Home Assistant

Ouvrir `demo/glass-cards-demo.html` dans un navigateur (aussi joint à chaque release) : fausses données,
trois thèmes, affichage mobile ou desktop, et toutes les cards réagissent au toucher.

## Contribuer

Les idées et corrections sont les bienvenues : signalez un bug ou proposez une idée dans les
[issues](../../issues/new/choose). Pour modifier le code, le guide [CONTRIBUTING.md](CONTRIBUTING.md)
explique tout le circuit, de la branche à la release, et le style à respecter.

Le code des cards est dans `src/` (un fichier par card). `npm run build` les assemble dans
`dist/glass-cards.js`, puis régénère les thèmes, le tableau de bord YAML et la démo ; `npm test` vérifie le tout.
