<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Navigation

Barre de navigation flottante entre les vues.

<img src="../images/cards/nav.png" alt="Navigation" width="380">

## Exemple

```yaml
type: custom:glass-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }
```

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `floating` | Barre flottante | oui / non | `true` |
| `items` | Boutons de navigation | liste (voir plus bas) |  |

### `items` : Boutons de navigation

Chaque élément de la liste accepte :

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `name` | Nom | texte |  |
| `icon` (requis) | Icône | icône (`mdi:…`) |  |
| `path` | Vue (ex. /maison/salon) | texte |  |
| `entity` | Entité liée (facultatif) | entité |  |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `hold_action` | Action à l'appui long | action Home Assistant |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Navigation*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
