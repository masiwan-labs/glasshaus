<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · En-tête

Salutation selon l'heure, titre, badges d'alerte.

<img src="../images/cards/header.png" alt="En-tête" width="380">

## Exemple

```yaml
type: custom:glass-header-card
title: Maison
badges:
  - domain: lock            # nombre de serrures déverrouillées (masqué si 0)
    icon: mdi:lock-open-variant
```

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `title` | Titre | texte |  |
| `icon` | Icône | icône (`mdi:…`) |  |
| `subtitle` | Sous-titre (remplace la salutation) | texte |  |
| `name` | Nom | texte |  |
| `home_path` | Lien de l'icône | texte |  |
| `badges` | Badges | liste (voir plus bas) |  |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `span` | Largeur (colonnes) | nombre 1 à 6 |  |
| `mobile_span` | Largeur sur mobile | nombre 1 à 4 |  |
| `row_span` | Hauteur (rangées) | nombre 1 à 6 |  |

### `badges` : Badges

Chaque élément de la liste accepte :

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `domain` | Compter un type (ou choisir une entité) | choix : `light`, `person`, `media_player`, `lock`, `cover`, `switch`, `climate`, `fan`, `binary_sensor`, `vacuum` |  |
| `entity` | Entité | entité |  |
| `icon` | Icône | icône (`mdi:…`) |  |
| `color` | Couleur du compteur | choix : `warn`, `ok` |  |
| `show_state` | Afficher l'état de l'entité | oui / non | `true` |
| `hide_if_zero` | Masquer à zéro | oui / non | `true` |
| `tap_action` | Action au toucher | action Home Assistant |  |
| `hold_action` | Action à l'appui long | action Home Assistant |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · En-tête*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
