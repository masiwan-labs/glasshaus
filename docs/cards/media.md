<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Média

Lecteur multimédia : titre, pochette, commandes, volume.

<img src="../images/cards/media.png" alt="Média" width="380">

## Exemple

```yaml
type: custom:glass-media-card
entity: media_player.salon
```

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `entity` | Entité | entité `media_player` |  |
| `name` | Nom | texte |  |
| `icon` | Icône | icône (`mdi:…`) |  |
| `large_art` | Grande pochette | oui / non |  |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `hold_action` | Action à l'appui long | action Home Assistant |  |
| `span` | Largeur (colonnes) | nombre 1 à 6 |  |
| `mobile_span` | Largeur sur mobile | nombre 1 à 4 |  |
| `row_span` | Hauteur (rangées) | nombre 1 à 6 |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Média*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
