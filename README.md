<div align="center">

# Glass Cards pour Home Assistant

**Des cards au style « verre dépoli » : élégantes, minimalistes, prêtes à l'emploi.**<br>
Un seul fichier JavaScript, sans dépendance, trois thèmes assortis et un tableau de bord complet.

![Version](https://img.shields.io/badge/version-0.2.0) <!-- x-release-please-version -->
[![Vérifications](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/actions/workflows/verifications.yml/badge.svg)](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/actions/workflows/verifications.yml)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-cards-41bdf5?logo=homeassistant&logoColor=white)
![Sans dépendance](https://img.shields.io/badge/d%C3%A9pendances-aucune-success)

<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev"><img alt="Découvrir le site" src="https://img.shields.io/badge/D%C3%A9couvrir%20le%20site-f4f6fb?style=for-the-badge"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/"><img alt="Essayer la démo en ligne" src="https://img.shields.io/badge/%E2%96%B6%20Essayer%20la%20d%C3%A9mo%20en%20ligne-0d1322?style=for-the-badge"></a>

<img src="docs/images/apercu-themes.png" alt="L'accueil sur téléphone dans les thèmes Midnight, Frost et Pastel" width="100%">

</div>

## En action

<table>
<tr>
<td width="34%" align="center"><img src="docs/images/demo-interactions.gif" alt="Glisser pour régler une lumière, puis appui long pour ouvrir son panneau de détails" width="300"></td>
<td>

- **Appui court** : agit (allumer, verrouiller…).
- **Glisser** sur une tuile : règle l'intensité, la position, la vitesse ou le volume (`slider: false` pour désactiver).
- **Appui long** : panneau de détails glass adapté à l'appareil (variateur et couleurs, consigne et modes, position, historique…).
  `hold_action: { action: native-more-info }` ouvre plutôt la fenêtre de Home Assistant.
- **Micro-animations discrètes** : halo sur ce qui est allumé, ventilateur qui tourne, météo animée.
  Coupées si l'appareil demande de réduire les animations.

[**▶ Essayer la démo en ligne**](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/)

</td>
</tr>
</table>

Sur grand écran, la même vue passe à quatre colonnes :

<img src="docs/images/apercu-desktop.png" alt="Le tableau de bord sur ordinateur" width="100%">

## Thèmes

| Thème | Ambiance |
|---|---|
| **Glass Midnight** | verre sombre sur fond nuit bleu et ambre |
| **Glass Frost** | verre blanc dépoli, lumineux |
| **Glass Pastel** | fond lavande, boutons ronds sombres |
| **Glass Auto** | Frost en mode clair, Midnight en mode sombre |

## Installation

1. Copier `glass-cards.js` (dans *Assets* de la [dernière release](../../releases/latest)) dans `/config/www/`.
2. *Paramètres › Tableaux de bord › ⋮ › Ressources › Ajouter* : `/local/glass-cards.js`, **Module JavaScript**.
3. Copier `glass-themes.yaml` (même release) dans `/config/themes/`, et dans `configuration.yaml` :
   ```yaml
   frontend:
     themes: !include_dir_merge_named themes
   ```
4. Redémarrer, puis choisir le thème dans *Profil › Thème*.
5. Ajouter la card **Glass · Assistant de démarrage** : elle crée un tableau de bord complet à partir de vos pièces et appareils, sans YAML.

Guide détaillé, tableau de bord d'exemple et mises à jour : [docs/INSTALLATION.md](docs/INSTALLATION.md).

## Les cards

En-tête, pastilles de résumé, météo illustrée, lecteur multimédia, tuiles (lumière, volet, thermostat, serrure…),
pièces, graphiques, alertes, horaires des transports, barre de navigation, grille « Mise en page »,
et l'assistant de démarrage.

- **Exemples et toutes les options** : [une page par card sur le site](https://ha-glass-cards.masiwan-aitahmed.workers.dev/#toutes-les-cards), générée depuis le code, avec un configurateur.
- **Éditeur visuel complet** : *Ajouter une carte › Glass · …* règle toutes les options, listes comprises, et pré-remplit
  ce qu'il peut (choisir une pièce remplit ses capteurs et ses boutons).
- **Vues en sections** de Home Assistant : on glisse une card pour la déplacer, l'onglet *Disposition* règle sa largeur.
- **Actions** : `tap_action` et `hold_action` acceptent les actions de Home Assistant (`toggle`, `more-info`, `navigate`, `perform-action`, `url`, `none`).

## Démo sans Home Assistant

[En ligne](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/) ou avec `glass-cards-demo.html` (joint à chaque release) :
fausses données, trois thèmes, mobile ou desktop. [L'assistant](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/?assistant) s'y essaie aussi.

## Contribuer

Bug ou idée : [ouvrir une issue](../../issues/new/choose).
Modifier le code : [CONTRIBUTING.md](CONTRIBUTING.md). Vérifications et tâches automatiques : [docs/AUTOMATISMES.md](docs/AUTOMATISMES.md).
