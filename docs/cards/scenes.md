<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Scènes

Raccourcis vers des scènes ou scripts.

<img src="../images/cards/scenes.png" alt="Scènes" width="380">

## Exemple

```yaml
type: custom:glass-scenes-card
scenes:
  - entity: scene.bonjour
    icon: mdi:weather-sunset-up
  - scene.film
```

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `title` | Titre | texte |  |
| `scenes` | Scènes et scripts | liste (voir plus bas) |  |
| `span` | Largeur (colonnes) | nombre 1 à 6 |  |
| `mobile_span` | Largeur sur mobile | nombre 1 à 4 |  |
| `row_span` | Hauteur (rangées) | nombre 1 à 6 |  |

### `scenes` : Scènes et scripts

Chaque élément de la liste accepte :

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `entity` (requis) | Scène ou script | entité `scene`, `script`, `button`, `input_button` |  |
| `name` | Nom | texte |  |
| `icon` | Icône | icône (`mdi:…`) |  |
| `tap_action` | Action au toucher | action Home Assistant |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Scènes*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
