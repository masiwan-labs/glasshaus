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
<td width="34%" align="center"><img src="docs/images/demo-interactions.gif" alt="Un appui allume le plafonnier, un glissé règle le lampadaire, un appui long ouvre son panneau de détails où l'on choisit une couleur" width="300"></td>
<td>

Tout se fait au doigt, directement sur les cards. Dans l'animation, dans l'ordre :

1. **Appui court** : allume ou éteint (ici le plafonnier). Il verrouille aussi une serrure, lance un média…
2. **Glisser** sur une tuile : règle l'intensité, la position d'un volet, la vitesse ou le volume.
   `slider: false` désactive ce geste.
3. **Appui long** : ouvre le panneau de détails glass, adapté à l'appareil (variateur et couleurs, consigne et modes, position, historique…).
   `hold_action: { action: native-more-info }` ouvre plutôt la fenêtre de Home Assistant.
4. **Dans le panneau** : on choisit une couleur, puis on referme.

Les micro-animations restent discrètes : halo sur ce qui est allumé, ventilateur qui tourne, météo animée.
Elles sont coupées si l'appareil demande de réduire les animations.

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

1. Copier `glass-cards.js` (dans *Assets* de la [dernière release](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/releases/latest)) dans `/config/www/`.
2. *Paramètres › Tableaux de bord › ⋮ › Ressources › Ajouter* : `/local/glass-cards.js`, **Module JavaScript**.
3. Copier `glass-themes.yaml` (même release) dans `/config/themes/`, et dans `configuration.yaml` :
   ```yaml
   frontend:
     themes: !include_dir_merge_named themes
   ```
4. Redémarrer, puis choisir le thème dans *Profil › Thème*.
5. Ajouter la card **Glass · Assistant de démarrage** : elle crée un tableau de bord complet à partir de vos pièces et appareils, sans YAML.

Le [guide d'installation](docs/INSTALLATION.md) détaille chaque étape, le tableau de bord d'exemple et les mises à jour.

## Les cards

Touchez une card pour voir sa page : exemple YAML, toutes les options et configurateur.

<!-- galerie:debut -->
<!-- Générée depuis les fiches des cards par « npm run galerie » (et par le workflow « Images du README ») : ne pas modifier à la main. -->
<h3>Accueil</h3>
<p>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/header/"><img src="docs/images/vignettes/header.webp" alt="En-tête : Salutation selon l'heure, titre, badges d'alerte" title="En-tête" width="400"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/chips/"><img src="docs/images/vignettes/chips.webp" alt="Pastilles : Pastilles de résumé (lumières allumées, présence, températures…)" title="Pastilles" width="400"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/weather/"><img src="docs/images/vignettes/weather.webp" alt="Météo : Météo illustrée (paysage qui change selon le temps et l'heure), prévisions" title="Météo" width="400"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/alerts/"><img src="docs/images/vignettes/alerts.webp" alt="Alertes : Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, règles perso" title="Alertes" width="400"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/transport/"><img src="docs/images/vignettes/transport.webp" alt="Transports : Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche" title="Transports" width="400"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/nav/"><img src="docs/images/vignettes/nav.webp" alt="Navigation : Barre de navigation flottante entre les vues" title="Navigation" width="400"></a>
</p>

<h3>Appareils</h3>
<p>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/media/"><img src="docs/images/vignettes/media.webp" alt="Média : Lecteur multimédia : titre, pochette, commandes, volume" title="Média" width="400"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/tile/"><img src="docs/images/vignettes/tile.webp" alt="Tuile : Tuile pour lumière, serrure, thermostat, volet, prise, capteur…" title="Tuile" width="400"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/room/"><img src="docs/images/vignettes/room.webp" alt="Pièce : Pièce : température, humidité et boutons rapides" title="Pièce" width="400"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/graph/"><img src="docs/images/vignettes/graph.webp" alt="Graphique : Valeur + historique en barres (consommation, température…)" title="Graphique" width="400"></a>
</p>

<h3>Mise en place</h3>
<p>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/setup/"><img src="docs/images/vignettes/setup.webp" alt="Assistant de démarrage : Assistant de démarrage : détecte pièces et appareils, puis crée un tableau de bord complet (accueil + une page par pièce)" title="Assistant de démarrage" width="400"></a>
<a href="https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/layout/"><img src="docs/images/vignettes/layout.webp" alt="Mise en page : Grille responsive : 2 colonnes sur mobile, 4 sur grand écran" title="Mise en page" width="400"></a>
</p>
<!-- galerie:fin -->

Et aussi :

- **Éditeur visuel :** *Ajouter une carte › Glass · …* règle toutes les options, listes comprises, et pré-remplit ce qu'il peut : choisir la pièce d'une card Pièce remplit ses capteurs et ses boutons
- **Réorganiser :** les tableaux de bord créés par l'assistant sont des vues en sections de Home Assistant : on glisse une card pour la déplacer, l'onglet *Disposition* règle sa largeur
- **Actions :** `tap_action` et `hold_action` acceptent les actions de Home Assistant : `toggle`, `more-info`, `navigate`, `perform-action`, `url`, `none`
- **Tableau de bord d'exemple :** `glass-dashboard.yaml`, joint à chaque [release](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/releases/latest) : 7 vues prêtes à brancher sur vos appareils

## Démo sans Home Assistant

- **En ligne :** [la démo](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/) : fausses données, trois thèmes, mobile ou desktop, tout réagit au toucher
- **Assistant de démarrage :** [à essayer sur une maison fictive](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/?assistant)
- **Hors ligne :** `glass-cards-demo.html`, joint à chaque release, à ouvrir dans un navigateur

## Contribuer

- Un bug ou une idée : [ouvrir une issue](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/new/choose).
- Modifier le code ou ajouter une card : [CONTRIBUTING.md](CONTRIBUTING.md).
- Les vérifications et tâches automatiques : [docs/AUTOMATISMES.md](docs/AUTOMATISMES.md).
