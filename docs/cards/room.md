<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Pièce

Pièce : température, humidité et boutons rapides.

<img src="../images/cards/room.png" alt="Pièce" width="380">

## Exemple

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

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `area` | Pièce Home Assistant (remplit le reste) | pièce Home Assistant |  |
| `name` | Nom | texte |  |
| `icon` | Icône | icône (`mdi:…`) |  |
| `temperature` | Capteur de température | entité `sensor` (temperature) |  |
| `humidity` | Capteur d'humidité | entité `sensor` (humidity) |  |
| `active_entity` | Entité qui teinte la carte (présence…) | entité `binary_sensor` |  |
| `navigation_path` | Vue de la pièce (ex. /maison/salon) | texte |  |
| `buttons` | Boutons rapides | liste (voir plus bas) |  |
| `info` | Infos supplémentaires | liste d'entités |  |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `hold_action` | Action à l'appui long | action Home Assistant |  |
| `span` | Largeur (colonnes) | nombre 1 à 6 |  |
| `mobile_span` | Largeur sur mobile | nombre 1 à 4 |  |
| `row_span` | Hauteur (rangées) | nombre 1 à 6 |  |

### `buttons` : Boutons rapides

Chaque élément de la liste accepte :

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `entity` (requis) | Appareil | entité `light`, `fan`, `media_player`, `cover`, `switch`, `lock`, `climate`, `vacuum`, `input_boolean`, `scene`, `script` |  |
| `name` | Nom | texte |  |
| `icon` | Icône | icône (`mdi:…`) |  |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `hold_action` | Action à l'appui long | action Home Assistant |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Pièce*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
