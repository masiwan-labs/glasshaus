<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Graphique

Valeur + historique en barres (consommation, température…).

<img src="../images/cards/graph.png" alt="Graphique" width="380">

## Exemple

```yaml
type: custom:glass-graph-card
entity: sensor.puissance
secondary_entity: sensor.energie_jour
hours: 24
```

Dans l’éditeur visuel, un capteur de puissance propose l’énergie du même appareil, et inversement.

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `entity` | Entité | entité `sensor` |  |
| `name` | Nom | texte |  |
| `icon` | Icône | icône (`mdi:…`) |  |
| `secondary_entity` | Entité secondaire | entité `sensor` |  |
| `secondary_name` | Nom secondaire | texte |  |
| `hours` | Nombre d’heures | nombre 1 à 168 h | `24` |
| `bars` | Nombre de barres | nombre 6 à 96 | `24` |
| `graph_height` | Hauteur du graphique (px) | nombre 30 à 200 px |  |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `hold_action` | Action à l'appui long | action Home Assistant |  |
| `span` | Largeur (colonnes) | nombre 1 à 6 |  |
| `mobile_span` | Largeur sur mobile | nombre 1 à 4 |  |
| `row_span` | Hauteur (rangées) | nombre 1 à 6 |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Graphique*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
