<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Assistant de démarrage

Assistant de démarrage : détecte pièces et appareils, puis crée un tableau de bord complet (accueil + une page par pièce).

## Exemple

```yaml
type: custom:glass-setup-card
title: Maison       # nom proposé pour le tableau de bord
url_path: maison    # adresse proposée
theme: Glass Midnight
```

Ajoutez-la sur n’importe quel tableau de bord : trois étapes (pièces, style, récapitulatif), sans écrire de YAML. Démo hors Home Assistant : `demo/index.html?assistant`.

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `title` | Titre | texte |  |
| `url_path` | Adresse proposée (ex. maison) | texte |  |
| `theme` | Thème proposé | choix : `Glass Auto`, `Glass Midnight`, `Glass Frost`, `Glass Pastel` |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Assistant de démarrage*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
