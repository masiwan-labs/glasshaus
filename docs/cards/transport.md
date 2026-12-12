<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Transports

Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche.

<img src="../images/cards/transport.png" alt="Transports" width="380">

## Exemple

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
Installer la source des données : [guide d'installation, section 7](../INSTALLATION.md).

Choisissez le premier capteur de chaque ligne (…_0) : les suivants sont trouvés tout seuls, ainsi que le capteur de perturbations et le nom de l’arrêt quand ils viennent du même appareil.

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `title` | Titre | texte |  |
| `walk_minutes` | Temps de marche jusqu'à l'arrêt | nombre 0 à 30 min |  |
| `count` | Départs affichés par ligne | nombre 1 à 5 | `3` |
| `lines` | Lignes | liste (voir plus bas) |  |
| `span` | Largeur (colonnes) | nombre 1 à 6 |  |
| `mobile_span` | Largeur sur mobile | nombre 1 à 4 |  |
| `row_span` | Hauteur (rangées) | nombre 1 à 6 |  |

### `lines` : Lignes

Chaque élément de la liste accepte :

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `entity` (requis) | Capteur IDFM de la ligne (le premier, …_0) | entité `sensor` |  |
| `line` | Ligne (14, A, T3a, 91…) | texte |  |
| `mode` | Type de transport (deviné si vide) | choix : `metro`, `rer`, `transilien`, `tram`, `bus` |  |
| `stop` | Arrêt (affiché) | texte |  |
| `direction` | Direction (sinon celle du capteur) | texte |  |
| `destinations` | Garder seulement ces destinations | liste de textes |  |
| `traffic` | Capteur de perturbations | entité `binary_sensor` |  |
| `color` | Couleur de la ligne | couleur |  |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `hold_action` | Action à l'appui long | action Home Assistant |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Transports*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
