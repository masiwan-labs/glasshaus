<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Mise en page

Grille responsive : 2 colonnes sur mobile, 4 sur grand écran.

## Exemple

```yaml
type: custom:glass-layout-card
columns: 4          # grand écran
mobile_columns: 2
cards:
  - type: custom:glass-header-card
    title: Maison
    span: 4         # largeur dans la grille, réglable dans chaque card Glass
    mobile_span: 2
```

Ajoutez les cards de la grille ci-dessous. Leur largeur se règle dans chaque card Glass, section « Place dans la grille Glass ».

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `columns` | Colonnes (grand écran) | nombre 1 à 8 | `4` |
| `mobile_columns` | Colonnes (mobile) | nombre 1 à 4 | `2` |
| `gap` | Espacement (px) | nombre 0 à 40 px | `14` |
| `breakpoint` | Passage en mobile sous (px) | nombre 320 à 1600 px | `760` |
| `max_width` | Largeur maximale (px) | nombre 480 à 2400 px | `1240` |
| `padding` | Marges (CSS, ex. 16px 16px 110px) | texte |  |
| `cards` | Cards de la grille (n’importe quelle card Home Assistant) | liste de cards |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Mise en page*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
