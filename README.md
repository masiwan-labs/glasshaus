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

**Glisser pour régler** : sur une lumière, un volet, un ventilateur ou une enceinte, le doigt glisse sur la tuile
pour régler l'intensité, la position, la vitesse ou le volume.

**Appui long** : un panneau de détails glass adapté à l'appareil s'ouvre, avec variateur et couleurs pour une lumière,
consigne et modes pour un thermostat, position pour un volet, historique pour un capteur.

**Micro-animations discrètes** : halo doux sur ce qui est allumé, ventilateur qui tourne, volet dont le tablier
suit la position, pluie et nuages dans la météo. Rien de voyant.

[**▶ Essayer la démo en ligne**](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/) : fausses données, trois thèmes, tout réagit au toucher.

</td>
</tr>
</table>

**Sur grand écran**, la même vue passe à quatre colonnes :

<img src="docs/images/apercu-desktop.png" alt="Le tableau de bord sur ordinateur" width="100%">

## Les thèmes

| Thème | Ambiance |
|---|---|
| **Glass Midnight** | verre sombre sur fond nuit bleu et ambre |
| **Glass Frost** | verre blanc dépoli, lumineux |
| **Glass Pastel** | fond lavande, boutons ronds sombres |
| **Glass Auto** | Frost en mode clair, Midnight en mode sombre |

## Installation

1. Télécharger `glass-cards.js` depuis la [dernière release](../../releases/latest) (dans *Assets*) et le copier dans le dossier `/config/www/` de Home Assistant.
2. *Paramètres › Tableaux de bord › ⋮ › Ressources › Ajouter* : URL `/local/glass-cards.js`, type **Module JavaScript**.
3. Copier `glass-themes.yaml` (même release) dans `/config/themes/`, puis ajouter dans `configuration.yaml` :
   ```yaml
   frontend:
     themes: !include_dir_merge_named themes
   ```
4. Redémarrer Home Assistant, puis choisir le thème dans *Profil › Thème*.
5. Le plus simple ensuite : ajouter la card **Glass · Assistant de démarrage** sur n'importe quel tableau de bord. Elle détecte vos pièces et appareils et crée un tableau de bord complet en trois étapes, sans écrire de YAML.

## Les cards

En-tête, pastilles de résumé, météo illustrée, lecteur multimédia, tuiles (lumière, volet, thermostat, serrure…),
pièces, graphiques, alertes, horaires des transports, barre de navigation, grille « Mise en page » et un assistant
de démarrage qui crée le tableau de bord pour vous.

**[Voir toutes les cards, leurs exemples et toutes leurs options sur le site](https://ha-glass-cards.masiwan-aitahmed.workers.dev/#toutes-les-cards)** :
une page par card, toujours à jour, générée depuis le code.

**Tableau de bord complet prêt à l'emploi** : `glass-dashboard.yaml`, joint à chaque [release](../../releases/latest).
Guide pas à pas : [docs/INSTALLATION.md](docs/INSTALLATION.md).

**Simple à réorganiser** : les tableaux de bord créés par l'assistant (et celui d'exemple) sont des vues en sections
de Home Assistant. En mode modification, on glisse une card pour la déplacer, on la touche pour la modifier,
et l'onglet *Disposition* règle sa largeur. La barre de navigation reste en pied de page. Un tableau de bord
fait avec l'ancienne « Mise en page » se convertit en un clic depuis l'assistant.

Partout : un appui court agit (allumer, verrouiller…), un appui long ouvre un **panneau de détails glass**
adapté à l'appareil : variateur et couleur pour une lumière, consigne et modes pour un thermostat,
position pour un volet, lecteur complet, historique pour un capteur, prévisions pour la météo.
`hold_action: { action: native-more-info }` ouvre plutôt la fenêtre standard de Home Assistant.

**Glisser pour régler** : sur une tuile de lumière, de volet, de ventilateur ou d'enceinte, glissez le doigt
horizontalement pour régler l'intensité, la position, la vitesse ou le volume (`slider: false` pour désactiver).

**Micro-animations discrètes** : halo doux autour de ce qui est allumé, icône qui s'allume en douceur,
ventilateur qui tourne selon sa vitesse, volet dessiné dont le tablier suit la position, « clic » de serrure,
pluie, neige, nuages et étoiles animés dans la météo, égaliseur pendant la lecture, apparition des cards en fondu.
Tout est coupé si l'appareil est réglé sur « réduire les animations ».

**Éditeur visuel** : dans Home Assistant, *Modifier le tableau de bord › Ajouter une carte › Glass · …*
ouvre un formulaire qui couvre **toutes** les options, listes comprises (badges, pastilles, boutons d'une pièce,
lignes de transport, alertes personnalisées, boutons de navigation, cards d'une mise en page) : plus besoin du YAML.
Il propose aussi des valeurs par défaut : choisir la pièce Home Assistant d'une card Pièce remplit son nom, son icône,
ses capteurs de température et d'humidité, sa présence et ses boutons ; un capteur de puissance propose l'énergie
du même appareil ; une ligne IDFM trouve son capteur de perturbations. Les cards Glass sont aussi proposées
dans « Ajouter une carte » quand on part d'une entité.
`tap_action` et `hold_action` acceptent les actions habituelles de Home Assistant
(`toggle`, `more-info`, `navigate`, `perform-action`, `url`, `none`).

Exemples de YAML et tableau des options de chaque card : [sur le site](https://ha-glass-cards.masiwan-aitahmed.workers.dev/#toutes-les-cards).

## Démo sans Home Assistant

[En ligne](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/), ou en ouvrant `glass-cards-demo.html` (joint à chaque release) dans un navigateur : fausses données,
trois thèmes, affichage mobile ou desktop, et toutes les cards réagissent au toucher.
[L'assistant de démarrage](https://ha-glass-cards.masiwan-aitahmed.workers.dev/demo/?assistant) s'essaie aussi en ligne, sur une maison fictive.

## Site vitrine

[Le site](https://ha-glass-cards.masiwan-aitahmed.workers.dev) présente la bibliothèque : démo en direct dans un téléphone,
galerie des cards avec leur YAML, une page par card avec toutes ses options, et un **configurateur** qui compose une card réglage par réglage, avec aperçu en direct
et YAML prêt à copier. Il est construit par `npm run site` (dossier `_site/`, sources dans `site/`) et publié
automatiquement sur Cloudflare à chaque fusion dans `main` ; chaque PR reçoit sa propre adresse d'aperçu.

## Contribuer

Les idées et corrections sont les bienvenues : signalez un bug ou proposez une idée dans les
[issues](../../issues/new/choose). Pour modifier le code, le guide [CONTRIBUTING.md](CONTRIBUTING.md)
explique tout le circuit, de la branche à la release, et le style à respecter ;
[docs/AUTOMATISMES.md](docs/AUTOMATISMES.md) détaille chaque vérification et tâche automatique.

Chaque card vit dans son propre dossier, `src/cards/<nom>/` : son code et sa fiche (nom, description, exemple),
d'où sont générées sa place dans Home Assistant, sa page et sa vignette sur le site. Aucune liste centrale à modifier :
`npm run nouvelle-card` crée le dossier d'une nouvelle card, et deux pull requests ne se marchent pas dessus.
Les fichiers construits (`glass-cards.js`, thèmes, tableau de bord, démo) ne sont pas dans le dépôt : `npm run build`
les produit en local, la release les joint, et le site est construit par Cloudflare. Détails dans [CONTRIBUTING.md](CONTRIBUTING.md).
