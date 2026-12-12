<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Météo

Météo illustrée (paysage qui change selon le temps et l'heure), prévisions.

<img src="../images/cards/weather.png" alt="Météo" width="380">

## Exemple

```yaml
type: custom:glass-weather-card
entity: weather.maison
show_daily: true        # prévisions sur plusieurs jours (masquées sur petit écran)
days: 3
images:                 # optionnel : vos propres photos par condition
  sunny: /local/meteo/soleil.jpg
  sunny-night: /local/meteo/nuit.jpg
```

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `entity` | Entité | entité `weather` |  |
| `name` | Nom | texte |  |
| `height` | Hauteur (px) | nombre 150 à 600 px |  |
| `show_hourly` | Prévisions horaires | oui / non | `true` |
| `show_curve` | Courbe de température | oui / non | `true` |
| `show_daily` | Prévisions sur plusieurs jours | oui / non |  |
| `compact` | Version compacte | oui / non |  |
| `hours` | Nombre d’heures | nombre 2 à 12 | `6` |
| `days` | Nombre de jours | nombre 1 à 7 | `3` |
| `images` | Vos propres photos par météo (URL, ex. /local/meteo/soleil.jpg) | objet : `sunny`, `sunny-night`, `partlycloudy`, `partlycloudy-night`, `cloudy`, `rainy`, `pouring`, `snowy`, `fog`, `lightning`, `windy`, `default` |  |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `hold_action` | Action à l'appui long | action Home Assistant |  |
| `span` | Largeur (colonnes) | nombre 1 à 6 |  |
| `mobile_span` | Largeur sur mobile | nombre 1 à 4 |  |
| `row_span` | Hauteur (rangées) | nombre 1 à 6 |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Météo*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
