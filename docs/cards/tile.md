<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Tuile

Tuile pour lumière, serrure, thermostat, volet, prise, capteur….

<img src="../images/cards/tile.png" alt="Tuile · lumière" width="200"> <img src="../images/cards/tile-thermostat.png" alt="Tuile · thermostat" width="200">

## Exemple

```yaml
type: custom:glass-tile-card
entity: climate.salon      # + et − pour régler la consigne
image: /local/appareils/thermostat.png   # optionnel : visuel d'appareil
```

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `entity` | Entité | entité |  |
| `name` | Nom | texte |  |
| `icon` | Icône | icône (`mdi:…`) |  |
| `label` | Libellé au-dessus du nom | texte |  |
| `height` | Hauteur (px) | nombre 90 à 300 px | `150` |
| `image` | Image d'appareil (URL) | texte |  |
| `slider` | Glisser pour régler | oui / non | `true` |
| `controls` | Boutons + / − | oui / non | `true` |
| `step` | Pas de la consigne (°C) | nombre 0.1 à 2 °C |  |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `hold_action` | Action à l'appui long | action Home Assistant |  |
| `span` | Largeur (colonnes) | nombre 1 à 6 |  |
| `mobile_span` | Largeur sur mobile | nombre 1 à 4 |  |
| `row_span` | Hauteur (rangées) | nombre 1 à 6 |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Tuile*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
