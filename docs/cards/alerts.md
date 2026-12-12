<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · Alertes

Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, règles perso.

<img src="../images/cards/alerts.png" alt="Alertes" width="380">

## Exemple

```yaml
type: custom:glass-alerts-card
open_minutes: 10          # porte/fenêtre ouverte ou serrure déverrouillée depuis 10 min
battery_threshold: 20     # batteries sous 20 %
exclude: [binary_sensor.porte_cave]
alerts:                   # règles personnalisées
  - entity: binary_sensor.fenetre_chambre
    state: "on"
    condition_entity: climate.chambre
    condition_state: heat
    message: Fenêtre ouverte, chauffage allumé
    action:
      label: Couper
      action: perform-action
      perform_action: climate.set_hvac_mode
      target: { entity_id: climate.chambre }
      data: { hvac_mode: "off" }
```

Le bouton d’une alerte personnalisée s’écrit `action: { label, action, … }` en YAML ; l’éditeur visuel le présente en deux champs (libellé et action).

## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `auto` | Détection automatique | oui / non | `true` |
| `batteries` | Surveiller les batteries | oui / non | `true` |
| `open_minutes` | Alerte ouverture après (min) | nombre 0 à 240 min | `10` |
| `battery_threshold` | Seuil batterie faible (%) | nombre 5 à 50 % | `20` |
| `show_empty` | Afficher « Tout va bien » sans alerte | oui / non |  |
| `max` | Alertes visibles avant « + autres » | nombre 1 à 10 | `3` |
| `empty_message` | Message quand tout va bien | texte |  |
| `exclude` | Entités à ignorer | liste d'entités |  |
| `battery_exclude` | Batteries à ignorer | liste d'entités `sensor` (battery) |  |
| `alerts` | Alertes personnalisées | liste (voir plus bas) |  |
| `span` | Largeur (colonnes) | nombre 1 à 6 |  |
| `mobile_span` | Largeur sur mobile | nombre 1 à 4 |  |
| `row_span` | Hauteur (rangées) | nombre 1 à 6 |  |

### `alerts` : Alertes personnalisées

Chaque élément de la liste accepte :

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
| `entity` (requis) | Entité surveillée | entité |  |
| `state` | État qui déclenche (ex. on, open) | texte |  |
| `above` | Ou valeur au-dessus de | nombre |  |
| `below` | Ou valeur en dessous de | nombre |  |
| `for_minutes` | Depuis au moins (min) | nombre 0 à 1440 min |  |
| `condition_entity` | Seulement si cette entité… | entité |  |
| `condition_state` | …est dans cet état | texte |  |
| `message` | Message | texte |  |
| `secondary` | Texte secondaire | texte |  |
| `severity` | Gravité | choix : `critical`, `warning`, `info` | `warning` |
| `icon` | Icône | icône (`mdi:…`) |  |
| `action_label` | Bouton : libellé (ex. Couper) | texte |  |
| `action_run` | Bouton : action | action Home Assistant |  |

Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · Alertes*.
Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
