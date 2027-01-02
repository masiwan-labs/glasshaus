<div align="center">

<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/logo-180.png" alt="" width="96">

# Glasshaus

**L'interface en verre complète pour Home Assistant.**<br>
Cards, thèmes, tableaux de bord automatiques et réglages, en une seule installation.

[English](https://github.com/masiwan-labs/glasshaus/blob/main/README.md) · **Français**

[![Dernière version](https://img.shields.io/github/v/release/masiwan-labs/glasshaus?label=release&color=7cc4ff)](https://github.com/masiwan-labs/glasshaus/releases/latest)
[![Vérifications](https://github.com/masiwan-labs/glasshaus/actions/workflows/checks.yml/badge.svg)](https://github.com/masiwan-labs/glasshaus/actions/workflows/checks.yml)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.9%2B-41bdf5?logo=homeassistant&logoColor=white)
![Sans dépendance](https://img.shields.io/badge/d%C3%A9pendances-aucune-success)
![Langues](https://img.shields.io/badge/langues-English%20%C2%B7%20Deutsch%20%C2%B7%20Espa%C3%B1ol%20%C2%B7%20Fran%C3%A7ais-7cc4ff)

<a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus&amp;category=integration"><img align="absmiddle" alt="Installer Glasshaus" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install-fr.png" height="46"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/"><img align="absmiddle" alt="Découvrir le site" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-website-fr.png" height="46"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/demo/?lang=fr"><img align="absmiddle" alt="Essayer la démo en ligne" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-demo-fr.png" height="46"></a>

<a href="https://glasshaus.masiwan-labs.workers.dev/fr/#day-night"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/showcase/day-night.webp" alt="Le même tableau de bord d'un matin ensoleillé jusqu'au soir : les lampes s'allument dans les pièces dessinées et la batterie prend le relais du soleil" width="100%"></a>
<sub>Un seul tableau de bord, matin et soir. <a href="https://glasshaus.masiwan-labs.workers.dev/fr/#day-night">Faites glisser la ligne vous-même sur le site</a>.</sub>

</div>

## Une installation, toute l'interface

- **[Des cards](#les-cards)** pour les lumières, le chauffage, la musique, l'énergie, l'agenda… toutes réglées dans un éditeur visuel.
- **[Des tableaux de bord](#tableaux-de-bord)** créés à partir de vos pièces et appareils, par un assistant ou automatiquement.
- **[Des thèmes](#thèmes) :** douze palettes, claires et sombres.
- **[Home Assistant lui-même](#home-assistant-en-verre)** en verre : barre latérale, onglets, boîtes de dialogue, notifications, et un mode pour tablette murale.
- **Un seul panneau** dans la barre latérale pour tout régler, pour toute la maison ou juste pour vous.

Prenez tout, ou seulement les cards : elles marchent aussi avec votre thème et vos tableaux de bord actuels.

## En action

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/demo-interactions-fr.webp" alt="Un tour de l'accueil, l'en-tête ouvert d'un appui sur son bouton, avec les alertes, la journée et les lumières allumées, le salon ouvert depuis sa card, un appui sur le lampadaire du dessin, éteint puis rallumé, un glissé sur sa tuile, un appui long qui ouvre son panneau de détails où l'on règle finement l'intensité, puis retour à l'accueil" width="28.16%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/preview-desktop.png" alt="Le tableau de bord sur ordinateur" width="68.84%"></p>
<p align="center"><sub>L'animation sur téléphone, et la même vue sur grand écran, en quatre colonnes.</sub></p>

L'animation commence par un tour de l'accueil, puis ouvre le salon depuis sa card. Ensuite, au doigt, directement sur les cards :

1. **Appui court** : allume ou éteint (ici le plafonnier). Il verrouille aussi une serrure, lance un média…
2. **Glisser** sur une tuile : règle l'intensité, la position d'un volet, la vitesse ou le volume.
   `slider: false` désactive ce geste.
3. **Appui long** : ouvre le panneau de détails glass, adapté à l'appareil : la météo heure par heure sur une courbe à faire glisser, la luminosité d'une lampe sous le doigt, un volet à tirer, le chauffage des dernières 24 heures, la journée d'une personne, une liste à cocher…
   `hold_action: { action: native-more-info }` ouvre plutôt la fenêtre de Home Assistant.
4. **Dans le panneau** : on règle finement l'intensité, puis on referme.

Les micro-animations restent discrètes : halo sur ce qui est allumé, ventilateur qui tourne, météo animée, humidité qui ondule comme de l'eau, soleil qui tourne avec la production, chaleur qui monte dans un thermostat quand il chauffe.
Elles sont coupées si l'appareil demande de réduire les animations, ou dans *Glasshaus › Apparence* (pour tous) et *Pour moi*.

## Les cards

Touchez une card pour voir sa page : exemple YAML, toutes les options et configurateur.

<!-- gallery:start -->
<!-- Generated from the card info files by "npm run gallery" (and by the "README images" workflow): do not edit by hand. -->
<h3 align="center">Accueil</h3>
<p align="center">
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/header/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/header.webp" alt="En-tête: Le haut de votre accueil en une carte peu haute : la salutation, ce qui compte le plus maintenant et la journée en deux phrases ; un appui ouvre les alertes, toute la journée et la maison en chiffres" title="En-tête" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/chips/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/chips.webp" alt="Pastilles: Pastilles de résumé (lumières allumées, présence, températures…)" title="Pastilles" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/people/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/people.webp" alt="Personnes: Qui est à la maison : présence, zone, depuis quand et batterie du téléphone" title="Personnes" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/calendar/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/calendar.webp" alt="Agenda et tâches: Les événements à venir en liste, semaine ou mois, le jour des poubelles, et des listes de tâches à cocher d'un toucher" title="Agenda et tâches" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/weather/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/weather.webp" alt="Météo: Météo illustrée (six fonds qui changent selon le temps et l'heure), prévisions" title="Météo" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/heating/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/heating.webp" alt="Chauffage de la maison: Tous les thermostats de la maison sur une card : confort, éco ou absent pour tous, la température de chaque pièce, et tout éteint d'un toucher" title="Chauffage de la maison" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/air-quality/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/air-quality.webp" alt="Qualité de l'air: L'air de chaque pièce, et quoi faire : ouvrir la fenêtre, la fermer, allumer le purificateur" title="Qualité de l'air" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/security/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/security.webp" alt="Sécurité: L'alarme et ses modes, et ce qui est encore ouvert : portes, fenêtres, serrures et garage" title="Sécurité" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/energy-flow/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/energy-flow.webp" alt="Flux d'énergie: La puissance en direct entre panneaux solaires, réseau, batterie et maison, avec des points qui circulent lentement et l'autonomie" title="Flux d'énergie" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/appliances/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/appliances.webp" alt="Électroménager: Lave-linge, sèche-linge et lave-vaisselle : temps restant, programme, et une notification quand c'est fini" title="Électroménager" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/alerts/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/alerts.webp" alt="Alertes: Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, appareils qui ne répondent plus, règles perso" title="Alertes" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/transport/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/transport.webp" alt="Transports: Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche" title="Transports" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/nav/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/nav.webp" alt="Navigation: Barre de navigation flottante entre les vues" title="Navigation" width="32%"></a>
</p>

<h3 align="center">Appareils</h3>
<p align="center">
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/media/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/media.webp" alt="Média: Lecteur multimédia : titre, pochette, position, commandes, volume. Seuls les boutons que le lecteur connaît sont affichés" title="Média" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/tile/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/tile.webp" alt="Tuile: Tuile pour lumière, serrure, thermostat, volet, prise, capteur… Une lampe allumée illumine sa tuile avec sa propre couleur (`light_glow: false` désactive cet effet). Un capteur d’humidité, de batterie ou de production solaire montre son niveau sur le verre : une eau qui ondule, une batterie qui se remplit, un soleil qui tourne avec la production (`gauge: none` désactive cet effet). Le contour d’un thermostat s’éclaire doucement quand il chauffe ou refroidit." title="Tuile" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/vacuum/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/vacuum.webp" alt="Aspirateur robot: Aspirateur robot : ce qu'il fait, sa batterie, et un appui sur une pièce pour ne nettoyer qu'elle" title="Aspirateur robot" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/room-scene/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/room-scene.webp" alt="Pièce dessinée: Pièce dessinée : choisissez une pièce, et ses lampes, ses volets et sa télévision prennent place dans une image qui s’éclaire avec les vrais" title="Pièce dessinée" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/room/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/room.webp" alt="Pièce: Pièce : température, humidité et boutons rapides, sur un verre qui prend la couleur des lampes allumées" title="Pièce" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/graph/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/graph.webp" alt="Graphique: Valeur et historique : des barres pour ce qui se consomme (puissance, énergie, eau), une courbe pour ce qui monte et descend (température, humidité…), du vert, de l'orange et du rouge pour l'air (CO₂, particules…), ou aujourd'hui par-dessus hier. Glissez un doigt sur une courbe pour en lire n'importe quel moment" title="Graphique" width="32%"></a>
</p>

<h3 align="center">Mise en place</h3>
<p align="center">
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/setup/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/setup.webp" alt="Assistant de démarrage: Assistant de démarrage : détecte pièces et appareils, puis crée un tableau de bord complet (accueil + une page par pièce)" title="Assistant de démarrage" width="32%"></a>
<a href="https://glasshaus.masiwan-labs.workers.dev/fr/cards/layout/"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/thumbnails/fr/layout.webp" alt="Mise en page: Grille responsive : 2 colonnes sur mobile, 4 sur grand écran" title="Mise en page" width="32%"></a>
</p>
<!-- gallery:end -->

Et aussi :

- **Éditeur visuel :** *Ajouter une carte › Glasshaus · …* règle toutes les options, listes comprises, propose des mises en page en vignettes, et pré-remplit ce qu'il peut : choisir la pièce d'une card Pièce remplit ses capteurs et ses boutons
- **Du verre éclairé par vos lampes :** une card Pièce prend la vraie couleur des lumières allumées dans la pièce, d'autant plus fort qu'elles éclairent ; la tuile d'une lumière prend aussi sa propre couleur
- **Jauges animées :** la tuile d'un capteur d'humidité, de batterie ou de production solaire montre son niveau sur le verre : de l'eau, une batterie qui se remplit, un soleil
- **Actions :** `tap_action` et `hold_action` acceptent les actions de Home Assistant : `toggle`, `more-info`, `navigate`, `perform-action`, `url`, `none`, et son option `confirmation`
- **Aucune porte ouverte par erreur :** déverrouiller une porte, ouvrir le garage ou arrêter l'alarme sans code [demande d'abord confirmation](docs/INSTALLATION.fr.md#les-actions-sensibles)

**Vos pièces, dessinées :** choisissez une pièce, et la [card Pièce dessinée](https://glasshaus.masiwan-labs.workers.dev/fr/cards/room-scene/) met ses lampes, ses volets et sa télévision dans une image, éclairée par la vraie couleur de vos lampes. Touchez le lampadaire : il s'allume, dans l'image et dans la pièce. Ce que votre maison n'a pas n'est pas dessiné, et une liste dans l'éditeur corrige le reste.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/showcase/drawn-rooms-fr.webp" alt="Quatre pièces dessinées, le soir : un salon avec son lampadaire et le ruban bleu derrière la télévision, une cuisine éclairée par les lampes de l'îlot, une chambre avec sa lampe de chevet, et une salle de bain avec son miroir lumineux et un sèche-serviettes chaud" width="80%"></p>

**Des graphiques qui se lisent au doigt :** une courbe pour la température, du vert, de l'orange et du rouge pour l'air, aujourd'hui par-dessus hier, ou des barres pour l'électricité. La [card Graphique](https://glasshaus.masiwan-labs.workers.dev/fr/cards/graph/) prend le dessin qui convient au capteur, ou vous choisissez. Glissez un doigt le long d'une courbe : une bille de verre donne l'heure et la valeur.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/showcase/graphs-fr.webp" alt="Quatre dessins de la card Graphique : une courbe de température avec une bille de verre sous le doigt, le CO₂ en orange et en rouge, la consommation du jour par-dessus celle d'hier, et l'électricité en barres" width="80%"></p>

## Tableaux de bord

Un tableau de bord complet, sans écrire de YAML :

- **Assistant de démarrage :** il détecte vos pièces et vos appareils, puis crée un accueil et une page par pièce, avec ses appareils et sa courbe de température. Le résultat est à vous, modifiable.
- **Tableau de bord automatique :** Accueil, Pièces, Lumières, Climat et Énergie, construits d'après votre maison à chaque ouverture. Un nouvel appareil apparaît tout seul.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/wizard-fr.webp" alt="L'assistant de démarrage liste les pièces trouvées, chacune avec un interrupteur ; à côté, l'accueil qu'il crée : météo, agenda, pièces, chauffage, serrures, médias et aspirateur" width="99%"></p>

**Réarranger :** un tableau de bord plein de trous ? *Glasshaus › Tableaux de bord › **Réarranger*** le trie par thème et l'aligne d'un toucher, avec Annuler.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/rearrange-fr.webp" alt="Animation : un tableau de bord plein de trous ; un appui sur Réarranger et les cards glissent dans trois colonnes, triées par thème" width="80%"></p>

**Vous avez déjà un tableau de bord ?** Fait avec les cards de base de Home Assistant, avec Mushroom, ou avec les deux : *Glasshaus › Tableaux de bord › **Convertir*** en crée une copie Glasshaus, avec les mêmes pages, groupes et actions. L'original reste tel quel, à côté. [Ce que devient chaque card](docs/INSTALLATION.fr.md#convertir-un-tableau-de-bord)

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/mushroom-fr.webp" alt="Le même tableau de bord deux fois : en cards Mushroom, puis en cards Glasshaus, avec les mêmes groupes pièces, lumières, confort, famille et médias" width="99%"></p>

Les tableaux de bord de l'assistant sont des vues en sections de Home Assistant : on glisse une card pour la déplacer, l'onglet *Disposition* règle sa largeur.
Vous préférez le YAML ? `glasshaus-dashboard.yaml`, joint à chaque [release](https://github.com/masiwan-labs/glasshaus/releases/latest), contient 7 vues prêtes à brancher sur vos appareils.

## Thèmes

Douze palettes, chacune avec une version claire et une version sombre qui suit le mode de l’appareil.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/preview-themes.png" alt="Un ordinateur, une tablette murale et un téléphone, chacun avec son tableau de bord, dans les thèmes Midnight, Sage et Dune" width="99%"></p>

<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-midnight-fr.png" alt="Glasshaus Midnight : bleu et ambre, jour clair ou nuit profonde" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-graphite-fr.png" alt="Glasshaus Graphite : noir, blanc et rien d’autre" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-aurora-fr.png" alt="Glasshaus Aurora : aurore boréale, vert et violet" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-dune-fr.png" alt="Glasshaus Dune : sable chaud, lumière de fin de journée" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-sage-fr.png" alt="Glasshaus Sage : vert végétal apaisé" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-pastel-fr.png" alt="Glasshaus Pastel : lavande douce" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-blossom-fr.png" alt="Glasshaus Blossom : rose poudré" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-sky-fr.png" alt="Glasshaus Sky : bleu poudré" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-mint-fr.png" alt="Glasshaus Mint : vert menthe frais" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-coral-fr.png" alt="Glasshaus Coral : corail et rose vifs" width="49%">
</p>
<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-electric-fr.png" alt="Glasshaus Electric : bleu et violet vifs" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/themes/theme-citrus-fr.png" alt="Glasshaus Citrus : citron et citron vert vifs" width="49%">
</p>

Choisissez-en un pour tous les appareils dans *Glasshaus › Home Assistant › Thème pour tout le monde*, ou pour un seul appareil dans son profil.

## Home Assistant en verre

Avec un thème Glasshaus, Home Assistant lui-même prend le même style : une barre latérale en verre flottante, un en-tête sans bandeau avec des onglets soulignés, des boîtes de dialogue et des menus en verre, des champs et des boutons plus ronds.
Le panneau **Glasshaus**, dans la barre latérale, règle tout pour la maison : couleur d'accent, coins, flou, densité, animations, thème pour tout le monde, onglets des tableaux de bord en icônes ou en texte, et les parties de Home Assistant qui passent en verre.
Dans *Pour moi*, chaque personne choisit sa langue, ses animations, sa densité et ses onglets, et une tablette murale a un mode plein écran avec horloge et écran assombri la nuit.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/showcase/wall.webp" alt="Une tablette sur un mur vert sauge, près d'une lampe de chevet et d'une tasse de café : la météo, quatre pièces, la musique et quelques réglages" width="80%"></p>

En haut des tableaux de bord, une petite **pilule « en cours »** montre ce qui se passe : le lave-linge et son temps restant, un minuteur, la musique, une porte restée ouverte. Un appui l'ouvre avec ses boutons, un glissement passe à la suite, et elle disparaît quand il ne se passe rien.

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/pill-fr.webp" alt="La pilule « en cours » en haut d'un tableau de bord, ouverte sur le lave-vaisselle : encore 42 minutes, une barre de progression et un bouton pour être prévenu à la fin" width="99%"></p>

**Parlez à votre maison** : touchez le micro à côté de la barre de navigation et dites « éteins toutes les lumières » ou « le garage est-il fermé ? ». La barre s'ouvre, écrit ce qu'elle a entendu, montre ce qui a changé et propose de l'annuler. Elle utilise l'assistant vocal de Home Assistant, et rien n'écoute avant que vous ne la touchiez. [Ce qu'il faut](docs/INSTALLATION.fr.md#la-commande-vocale)

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/voice-film-fr.webp" alt="La commande vocale sur un téléphone : un appui sur le micro, la barre écoute et écrit « Éteins toutes les lumières », les lumières s'éteignent, puis Annuler les rallume" width="460"></p>

Des **notifications en verre** glissent en haut de tous les écrans ouverts, tablettes murales comprises : une machine a fini, quelqu'un sonne, une fuite, une pièce à aérer. Vos automatisations peuvent afficher les leurs avec l'action `glasshaus.notify`.

**Le haut de l'accueil en une seule carte** : une salutation, ce qui compte le plus maintenant, et la journée en deux phrases. Un appui ouvre le reste : les alertes avec leurs boutons, le **résumé du jour** et la maison en chiffres (les lumières allumées, qui est là). Le résumé dit « Il pleut, et la fenêtre de la chambre est ouverte », « Poubelles à sortir ce soir », « Tout est calme à la maison ». Des règles fixes, pas d'intelligence artificielle, rien ne sort de chez vous. Il raconte la journée ; les alertes disent ce qui ne va pas, la pilule ce qui est en cours. [Qui dit quoi](docs/INSTALLATION.fr.md#qui-dit-quoi)

<p align="center"><img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/home-fr.webp" alt="L'accueil sur un téléphone, en trois temps : l'en-tête fermé, avec une alerte et deux phrases de la journée, l'en-tête ouvert avec les alertes, la journée et la maison en chiffres, puis la fenêtre de la météo avec sa courbe et ses heures" width="99%"></p>

Un **bilan de la maison** dans le panneau : les piles à changer, les appareils qui ne répondent plus, et ceux sans pièce, qu'un appui range au bon endroit. Sur vos tableaux de bord, la card Alertes vous prévient quand il y a quelque chose à voir. [Comment ça marche](docs/INSTALLATION.fr.md#le-bilan-de-la-maison)

Des **alertes sur votre téléphone**, même quand Home Assistant n'est ouvert nulle part : une fuite, de la fumée ou du gaz, une pièce à aérer, la sonnette, une machine qui a fini, une porte restée ouverte. Chacun [choisit les siennes](docs/INSTALLATION.fr.md#les-alertes-sur-votre-téléphone) dans le panneau Glasshaus.

<p align="center">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/panel-fr.webp" alt="Le panneau Glasshaus, onglet Apparence : couleur d'accent, coins, flou, densité, animations et aperçu en direct, à côté de la barre latérale de Home Assistant en verre" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/panel-interface-fr.webp" alt="Le panneau Glasshaus, onglet Home Assistant : le thème pour tout le monde, les onglets des tableaux de bord et ce que montre la pilule « en cours »" width="49%">
<img src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/images/ha/tablet-fr.webp" alt="L'écran horloge d'une tablette murale : l'heure, la date et la météo dehors" width="49%">
</p>

## Installation

Le bouton ouvre Glasshaus dans le Marketplace de votre Home Assistant : un seul téléchargement apporte toute l'interface.

<p><a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus&amp;category=integration"><img align="absmiddle" alt="Installer Glasshaus" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install-fr.png" height="46"></a></p>

1. **Télécharger :** cliquer sur **Installer Glasshaus** ci-dessus, choisir son Home Assistant, puis **Télécharger** et redémarrer Home Assistant. Ou à la main : *Paramètres › Marketplace*, **Ajouter depuis un lien** : `masiwan-labs/glasshaus` (type **Intégration**).
2. **L'ajouter :** *Paramètres › Appareils et services › Ajouter une intégration › **Glasshaus***. Rien à configurer : elle ajoute les cards à vos tableaux de bord et installe les thèmes.
3. Ajouter la card **Glasshaus · Assistant de démarrage** : elle crée un tableau de bord complet à partir de vos pièces et appareils, sans YAML.
   Ou, dans le panneau Glasshaus, créez le **tableau de bord automatique** : Accueil, Pièces, Lumières, Climat et Énergie, toujours à jour avec votre maison.

Le [guide d'installation](https://github.com/masiwan-labs/glasshaus/blob/main/docs/INSTALLATION.fr.md) détaille chaque étape, le tableau de bord d'exemple et les mises à jour.

## Langues

Les cards, le panneau de réglages et les alertes sur le téléphone suivent la langue de Home Assistant : **français**, **anglais**, **allemand** ou **espagnol** (anglais pour toute autre langue).
Cela vaut pour les cards, leur éditeur visuel, le panneau de détails et l'assistant de démarrage.
Chacun peut aussi choisir la langue des cards pour lui-même dans *Glasshaus › Pour moi*.
Une autre langue ? Voir [ajouter une langue](https://github.com/masiwan-labs/glasshaus/blob/main/CONTRIBUTING.md#languages) (en anglais).

## Démo sans Home Assistant

- **En ligne :** [la démo](https://glasshaus.masiwan-labs.workers.dev/demo/?lang=fr) : fausses données, douze thèmes, mobile ou desktop, tout réagit au toucher
- **Assistant de démarrage :** [à essayer sur une maison fictive](https://glasshaus.masiwan-labs.workers.dev/demo/?assistant&lang=fr)
- **Hors ligne :** `glasshaus-demo.html`, joint à chaque release, à ouvrir dans un navigateur

## Questions fréquentes

- **Faut-il écrire du YAML ?** Non. L'assistant de démarrage ou le tableau de bord automatique s'en charge et l'éditeur visuel règle toutes les options.
- **Ça marche avec le thème par défaut de Home Assistant ?** Oui. Les cards restent lisibles avec n'importe quel thème ; les thèmes Glasshaus ajoutent le fond en verre.
- **Téléphone, tablette, ordinateur ?** Les trois. Les vues passent d'une colonne sur téléphone à quatre sur grand écran.
- **Mes données partent-elles quelque part ?** Non. Les cards ne parlent qu'à votre Home Assistant, dans votre navigateur. Elles ne font aucune autre requête : même la police Manrope est incluse dans le fichier, elles gardent donc le même rendu sans internet.

## Contribuer

- Un bug : **Signaler un problème**, dans le panneau Glasshaus (onglet *À propos*), ouvre le formulaire avec vos versions déjà remplies.
- Une idée, ou un bug sans le panneau : [ouvrir une issue](https://github.com/masiwan-labs/glasshaus/issues/new/choose).
- Modifier le code, ajouter une card ou une langue : [CONTRIBUTING.md](https://github.com/masiwan-labs/glasshaus/blob/main/CONTRIBUTING.md) (en anglais).
- Les vérifications et tâches automatiques : [docs/AUTOMATION.md](https://github.com/masiwan-labs/glasshaus/blob/main/docs/AUTOMATION.md) (en anglais).

## Licence

[MIT](https://github.com/masiwan-labs/glasshaus/blob/main/LICENSE) : libre d'utiliser, modifier et partager, en gardant la mention de copyright.

Créé avec soin par [masiwan-labs](https://github.com/masiwan-labs). Si Glasshaus embellit votre maison, une ⭐ sur le dépôt aide d'autres personnes à le trouver.
