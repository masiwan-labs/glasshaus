# Installer Glasshaus

[English](INSTALLATION.md) · **Français**

- **Durée :** environ cinq minutes, depuis un Home Assistant neuf
- **Il faut :** Home Assistant 2026.9 ou plus récent, avec le *Marketplace* (intégré depuis 2026.11) ou HACS
- **Étapes :** 1 et 2 pour installer ; 5 pour mettre à jour ; 6 et 7 facultatives

Glasshaus est **une intégration** : un seul téléchargement apporte toute l'interface. En l'ajoutant,
les cards arrivent dans les ressources de vos tableaux de bord et les thèmes dans la liste des thèmes, tout seuls.

**Le chemin court.** Le bouton ouvre Glasshaus dans votre Home Assistant (*My Home Assistant* ; la première fois, il demande l'adresse de votre instance) :

<p><a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus&amp;category=integration"><img align="absmiddle" alt="Installer Glasshaus" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install-fr.png" height="46"></a></p>

1. Appuyer sur **Installer Glasshaus**, puis **Télécharger** dans Home Assistant, et redémarrer quand il le demande.
2. *Paramètres › Appareils et services › Ajouter une intégration*, chercher **Glasshaus**, **Valider**. Rien à configurer.
3. Ajouter la card **Glasshaus · Assistant de démarrage** sur un tableau de bord (étape 4 ci-dessous) : elle crée votre tableau de bord, puis propose de choisir le thème pour tout le monde.

Les sections suivantes détaillent chaque étape, et la méthode à la main si le bouton ne marche pas chez vous.

## 1. Télécharger Glasshaus

### Avec le Marketplace (recommandé)

1. Appuyer sur le bouton ci-dessus, ou *Paramètres › Marketplace*, **Ajouter depuis un lien** (en haut à droite) : saisir `masiwan-labs/glasshaus`, puis **Ajouter**
   (type **Intégration** si demandé). La première fois, le Marketplace demande de connecter un compte GitHub.
2. Sur la page **Glasshaus**, **Télécharger**, vérifier la version, **Télécharger** à nouveau.
3. **Redémarrer Home Assistant** (*Paramètres › Système › ⏻ › Redémarrer Home Assistant*) : Home Assistant ne lit une nouvelle intégration qu'au démarrage.

Le Marketplace signale chaque nouvelle version. Quand Glasshaus sera dans le catalogue du Marketplace, l'étape 1 disparaîtra : il suffira de chercher **Glasshaus**.

### À la main

1. Télécharger `glasshaus.zip` (*Assets* de la [dernière release](https://github.com/masiwan-labs/glasshaus/releases/latest)).
2. Le décompresser dans `/config/custom_components/glasshaus/` (créer les dossiers si besoin) : `manifest.json` doit se trouver directement dans ce dossier.
3. Redémarrer Home Assistant.

## 2. Ajouter l'intégration

<a href="https://my.home-assistant.io/redirect/config_flow_start/?domain=glasshaus"><img align="absmiddle" alt="Ajouter l'intégration Glasshaus" src="https://my.home-assistant.io/badges/config_flow_start.svg"></a>

*Paramètres › Appareils et services › Ajouter une intégration › **Glasshaus***, puis **Valider**. Recharger ensuite la page (sur téléphone : tirer vers le bas).

Elle fait trois choses, et les défait si vous la supprimez :

- elle sert les cards et les ajoute aux **ressources** de vos tableaux de bord (aucune adresse à saisir, et une nouvelle à chaque version : les navigateurs ne gardent jamais une ancienne copie) ;
- elle écrit les **thèmes** dans `/config/themes/glasshaus/` et les recharge : pas de redémarrage ;
- elle signale dans *Paramètres › Réparations* ce qu'elle ne peut pas faire toute seule (voir plus bas).

**Rien dans la liste des thèmes ?** `configuration.yaml` doit contenir `frontend:` puis `themes: !include_dir_merge_named themes`
(Home Assistant écrit ces lignes à l'installation). Les remettre si elles ont été retirées, puis redémarrer une fois. *Réparations* le signale aussi.

**Ressources écrites en YAML** (`lovelace: resources:` dans `configuration.yaml`) : l'intégration ne peut pas ajouter la sienne ;
*Réparations* donne la ligne à ajouter.

### Depuis une version précédente (0.6 ou avant)

Avant la 0.7, les cards et les thèmes étaient deux téléchargements séparés. L'intégration remplace les deux ; vos tableaux de bord ne changent pas.

1. Télécharger et ajouter l'intégration (étapes 1 et 2). Elle remplace d'elle-même l'ancienne ressource des cards.
2. Dans le Marketplace, supprimer l'ancien téléchargement **Glasshaus** de type **Tableau de bord**, ainsi que **Glasshaus Themes**.
   Si vous aviez copié `glasshaus.js` ou `glasshaus-themes.yaml` à la main, les supprimer de `/config/www/` et `/config/themes/`.
   *Réparations* signale l'ancien dossier du Marketplace et l'ancien fichier de thèmes s'ils sont encore là ; le message disparaît au redémarrage suivant.

### Le panneau Glasshaus

L'intégration ajoute aussi **Glasshaus** dans la barre latérale :

- **Apparence** : la couleur d'accent, les coins des cards, le flou derrière elles, la densité (compacte, normale ou aérée) et les animations, avec un aperçu en direct ;
- **Home Assistant** : le thème pour tout le monde, les onglets des tableaux de bord (comme chaque vue, icônes, texte, ou icône et texte), ce que montre la pilule « en cours », la commande vocale, la question avant une action sensible et ce qui est notifié (ci-dessous), et les parties de l'interface de Home Assistant qui prennent l'aspect verre ;
- **Tableaux de bord** : le tableau de bord automatique et l'assistant de démarrage (étape 4), **Convertir** pour un tableau de bord fait avec les cards de Home Assistant ou Mushroom, et **Réarranger** pour un que vous avez déjà ;
- **Bilan** : les piles à changer, les appareils qui ne répondent plus et ceux qui n'ont pas de pièce (ci-dessous) ;
- **Pour moi** : la langue des cards (français, anglais, allemand ou espagnol), les animations, la densité et les onglets, rien que pour vous ; les alertes sur votre téléphone (ci-dessous) ; et *Cet appareil*, le mode tablette murale (ci-dessous) ;
- **À propos** : ce qui est installé, **Signaler un problème** (un formulaire GitHub où les versions, le thème et le navigateur sont déjà remplis ; rien n'est envoyé tant que vous ne validez pas), et les réglages enregistrés dans un fichier ou relus.

Les réglages de la maison sont ceux d'un administrateur ; Home Assistant les garde (donc dans ses sauvegardes) et ils s'appliquent aussitôt sur tous les appareils.
L'onglet *Tableaux de bord* crée aussi le tableau de bord automatique (étape 4).

### Le bilan de la maison

*Glasshaus › Bilan* réunit ce qui demande un coup de main :

- **Piles à changer** : celles sous 20 %, la plus faible en premier, puis toutes les autres à la demande. Les téléphones, les robots, les voitures et les batteries domestiques n'y sont pas : ils se rechargent. Un appareil rechargeable n'y est pas non plus pendant sa charge ;
- **Ne répondent plus** : les appareils muets depuis une heure au moins. Les télés et les enceintes n'y sont pas : beaucoup cessent de répondre une fois éteintes. *Ignorer* met de côté ceux que vous débranchez exprès. Après un redémarrage de Home Assistant, la durée affichée repart de zéro ;
- **Sans pièce** : Glasshaus propose la pièce quand le nom de l'appareil la contient. Un appui l'y range dans Home Assistant, et *Annuler* revient en arrière.

Sur un tableau de bord, la card Alertes signale les deux premiers, sur une ligne chacun ; un appui ouvre le bilan.
Seul un administrateur peut ignorer un appareil ou lui donner une pièce.

### Qui dit quoi

Quatre endroits vous parlent de la maison, chacun avec sa question, pour que rien ne soit dit deux fois :

| Où | La question à laquelle il répond | Exemples |
|---|---|---|
| **Alertes** | Qu'est-ce qui ne va pas ? | une fuite, une fenêtre ouverte sous la pluie, un portail resté ouvert, avec un bouton pour agir quand c'est possible |
| **Pilule « en cours »**, tout en haut | Qu'est-ce qui est en cours ? | un minuteur, une machine qui tourne, la musique |
| **Pastilles**, à côté ou sous le titre | Où en est la maison ? | lumières allumées, volets ouverts, température, qui est là |
| **Résumé du jour**, sous la salutation | Que dois-je savoir aujourd'hui ? | la météo, les rendez-vous, les poubelles, une machine qui a fini |

Sur l'accueil des tableaux de bord automatiques, les alertes, le résumé et les pastilles partagent **une seule carte**, l'en-tête : une capsule peu haute, avec une salutation, ce qui compte le plus maintenant, puis deux phrases du résumé. *+3* dit combien d'autres attendent à l'intérieur, et son bouton rond compte les alertes. Touchez la capsule et elle s'ouvre : les alertes avec leurs boutons, la journée, puis la maison en chiffres. Le temps qu'il fait dehors s'y ajoute quand aucune card Météo n'est sur la page. Touchez une icône et sa liste s'ouvre : les lumières allumées, qui est là, la température de chaque pièce. Sur votre propre tableau de bord, choisissez *Tout en une carte* dans l'éditeur de la card En-tête, puis retirez les cards Alertes et Chips qu'elle remplace. Vous les préférez séparées ? Elles marchent toujours seules.

Quand deux d'entre eux pourraient dire la même chose, un seul le fait :

- l'alerte montre la fenêtre restée ouverte et donne la raison (*Il pleut*) ; le résumé n'en parle alors plus ;
- la pilule montre la machine en marche ; le résumé n'en parle qu'une fois qu'elle a fini ;
- le résumé ne dit jamais *Tout est calme à la maison* tant qu'il y a une alerte ;
- sans les alertes sur la page, le résumé annonce les dangers et ce qui est resté ouvert.

### Le résumé du jour

Sous la salutation, la card En-tête peut dire ce qui compte maintenant, une phrase par ligne : « Il pleut, et la fenêtre de la chambre est ouverte », « Le lave-linge a fini il y a 20 min », « Poubelles à sortir ce soir ».
Les tableaux de bord automatiques l'affichent sur leur accueil. Sur les vôtres, activez *Résumé du jour* dans l'éditeur de la card En-tête, ou écrivez `summary: true`.

- **Ni intelligence artificielle, ni clé, rien n'est envoyé nulle part** : une quarantaine de règles fixes regardent vos appareils, les prévisions, vos agendas et vos listes de tâches ;
- **Le plus important d'abord** : les dangers en rouge, ce qu'il faut faire maintenant en orange, puis ce qui est prévu aujourd'hui et ce qui est bon à savoir. Deux phrases s'affichent, *+3* ouvre les autres, et un appui sur une phrase ouvre l'appareil ;
- **À vous de choisir** le nombre de phrases, les sujets et les agendas. Les dangers sont toujours annoncés ;
- **Les noms comptent** : les fours, réfrigérateurs et congélateurs sont reconnus au nom de leur entité. « Personne à la maison » demande au moins une personne configurée dans Home Assistant. Une entité masquée dans Home Assistant n'est jamais citée.

Un lave-linge ne peut pas dire qu'il a été vidé : sa phrase s'en va au bout de trois heures.

### La pilule « en cours »

Une petite capsule en verre en haut des tableaux de bord montre ce qui se passe dans la maison, le plus important d'abord :

- une fuite, de la fumée, une serrure bloquée, une porte ou un garage ouvert depuis 5 minutes (à mettre de côté 10 minutes, ou jusqu'à la prochaine fois) ;
- les minuteurs (une minute de plus, pause, arrêt) ;
- les appareils, trouvés comme ceux de la card Électroménager (temps restant, *Préviens-moi quand c'est fini*) ;
- la musique et la vidéo (précédent, pause, suivant).

*+2* veut dire que deux autres choses sont en cours : un glissement les montre, un appui l'ouvre. Elle se place dans l'en-tête s'il y a de la place, juste en dessous sinon, et n'est pas là quand il ne se passe rien.
Choisissez ce qu'elle montre dans *Glasshaus › Home Assistant › Pilule « en cours »* ; éteignez tout pour l'enlever. Une entité masquée dans Home Assistant n'y apparaît jamais.

Une alerte ne s'affiche qu'à un seul endroit à la fois : la pilule la laisse à la card Alertes de la page s'il y en a une, et à la notification d'une fuite ou de fumée tant qu'elle est à l'écran.

### La commande vocale

Un micro se trouve à côté de la barre de navigation des tableaux de bord (en bas à droite quand la page n'a pas de barre). Touchez-le et parlez ; il s'arrête tout seul quand vous avez fini.

- **Un ordre** (« éteins la cuisine ») : il montre ce qui a changé, les cards de ces appareils s'éclairent, et **Annuler** remet tout comme avant. Seule exception, une porte qu'il vient de verrouiller : il ne la déverrouille jamais à votre place.
- **Une question** (« le garage est-il fermé ? ») : la réponse, avec l'action qui va avec.
- **Pas compris** : rien ne change, et vous pouvez réessayer ou écrire la phrase.

C'est Assist, l'assistant vocal de Home Assistant, qui fait le travail : Glasshaus n'ajoute ni moteur vocal ni mot d'activation. Pour lui parler, il faut :

1. **La reconnaissance vocale** dans votre assistant préféré, dans *Paramètres › Assistants vocaux* : Home Assistant Cloud, ou une application qui tourne chez vous comme Speech-to-Phrase ou Whisper ([le guide de Home Assistant](https://www.home-assistant.io/voice_control/), en anglais).
2. **Une adresse sécurisée (https)** : les navigateurs gardent le micro fermé en `http://`, sauf sur `localhost`. Dans l'application Home Assistant d'un téléphone, un bouton ouvre alors la fenêtre vocale de l'application.
3. **Vos appareils partagés avec Assist**, dans *Paramètres › Assistants vocaux › Exposer*. Un nom que vous diriez à voix haute fonctionne le mieux.

Sans 1 ou 2, un appui sur le micro permet d'écrire la phrase et dit ce qui manque. Le « mode film » demande une scène ou un script de ce nom.
Pour enlever le micro : *Glasshaus › Home Assistant › Commande vocale*.

### Les actions sensibles

Ce qui ouvre la maison demande d'abord confirmation, pour qu'un appui par erreur ne fasse rien : déverrouiller une porte, ouvrir un garage, un portail ou une porte motorisée, arrêter l'alarme sans code.

<img src="images/ha/confirm-fr.webp" alt="Sur un téléphone, la question « Ouvrir Garage ? » en bas du tableau de bord, avec son état et les boutons Annuler et Ouvrir" width="320">

- Verrouiller et fermer restent immédiats, tout comme arrêter une alarme qui sonne.
- La question vient de toutes les cards et de tous les panneaux de détails Glasshaus. Sans réponse, elle disparaît au bout de 30 secondes et rien ne se passe.
- Un garage est reconnu à son type dans Home Assistant (le réglage *Afficher en tant que* de son entité : garage, portail ou porte).
- Les cartes de Home Assistant ne demandent rien, et un ordre donné à la voix non plus : Assist l'exécute aussitôt. Pour qu'il n'ouvre pas un appareil, ne plus le partager dans *Paramètres › Assistants vocaux › Exposer*.

Pour la désactiver : *Glasshaus › Home Assistant › Actions sensibles*.

Toute autre action peut aussi demander confirmation, avec l'option `confirmation` de Home Assistant, dans l'éditeur de code de la card :

```yaml
type: custom:glasshaus-tile-card
entity: switch.server
tap_action:
  action: toggle
  confirmation: true          # ou votre propre texte, ci-dessous
  # confirmation:
  #   text: Les sauvegardes sont dessus.
```

`confirmation: false` fait l'inverse : cette card ne demande jamais rien, même pour ouvrir le garage.

### Les notifications en verre

Un message glisse en haut de toutes les pages Home Assistant ouvertes, même par-dessus l'horloge de la tablette murale :

- tout seul : une machine ou un minuteur qui se termine, la sonnette, une fuite, de la fumée ou du gaz, une pièce à aérer (à choisir dans *Glasshaus › Home Assistant › Notifications en verre*) ;
- depuis vos automatisations, avec l'action **Afficher une notification en verre** :

```yaml
action: glasshaus.notify
data:
  title: Poubelles
  message: À sortir ce soir
  icon: mdi:trash-can-outline
  level: info            # info, success, warning ou critical (reste jusqu'à ce que quelqu'un la touche)
  duration: 20           # secondes ; 0 : jusqu'à ce que quelqu'un la touche
  entity_id: calendar.bins   # ses détails s'ouvrent quand on touche la notification
  tag: bins              # une notification avec la même étiquette prend sa place
```

`glasshaus.dismiss` les enlève de tous les écrans (un `tag`, ou toutes). Seules les pages ouvertes à ce moment-là affichent une notification ; pour un téléphone dans une poche, voyez juste en dessous.
Pour les éteindre sur un seul écran : *Glasshaus › Pour moi › Cet appareil*.

### Les alertes sur votre téléphone

Home Assistant écrit lui-même à votre téléphone, même quand il n'est ouvert nulle part, chez vous ou ailleurs.

1. Installez l'[application Home Assistant](https://companion.home-assistant.io/) sur le téléphone, connectez-vous avec votre propre compte et autorisez les notifications.
2. Dans cette application ou dans un navigateur, ouvrez *Glasshaus › Pour moi › Alertes sur votre téléphone* et activez **M'envoyer les alertes importantes**.
3. Appuyez sur **Envoyer un essai**.

| Vous pouvez recevoir | Quand |
|---|---|
| Fuite, fumée, gaz, monoxyde de carbone, serrure bloquée | aussitôt, de jour comme de nuit ; sonne même si le téléphone est en silencieux |
| Une pièce à aérer | quand l'air reste mauvais 2 minutes ; pas entre 22 h et 7 h, sauf pour le monoxyde de carbone |
| Quelqu'un sonne à la porte | aussitôt |
| Une machine a fini | lave-linge, sèche-linge ou lave-vaisselle, à chaque cycle ; sans son entre 22 h et 7 h |
| Quelque chose reste ouvert (désactivé au départ) | une porte, une fenêtre ou un garage ouverts, ou une serrure déverrouillée, depuis 10 minutes |

Chaque personne choisit pour elle, et tous ses téléphones reçoivent le message. Une chose n'est dite qu'une fois, jusqu'à ce qu'elle soit finie ; une porte refermée ou une pièce aérée retire son message.
Une entité masquée dans Home Assistant n'est jamais annoncée. Les messages passent par le service de notification de l'application Home Assistant (celui de Google sur Android, d'Apple sur iPhone), la maison a donc besoin d'internet : cela ne remplace pas un vrai détecteur de fumée ou de monoxyde de carbone.
Les machines sont celles que la card Électroménager trouve toute seule. Tant que *Une machine a fini* est activé, la cloche de cette card disparaît pour vous : il n'y a plus rien à demander. Désactivé, la cloche revient, pour être prévenu d'un seul cycle.

### Tablette murale

Pour un écran fixé au mur : *Glasshaus › Pour moi › Cet appareil › Tablette murale*, sur la tablette elle-même
(ou ouvrez n'importe quelle page avec `?glasshaus_tablet=on` à la fin de l'adresse, pratique dans un navigateur kiosque ; `?glasshaus_tablet=off` le désactive).

- Les tableaux de bord s'affichent sans l'en-tête ni la barre latérale de Home Assistant ; le panneau Glasshaus et les Paramètres les gardent.
- Après quelques minutes sans contact, un écran horloge : l'heure, la date et la météo dehors. Le premier appui ne fait que le réveiller.
- Plus sombre la nuit, entre deux heures que vous choisissez.
- Retour à la première vue du tableau de bord après quelques minutes.
- L'écran reste allumé si Home Assistant est ouvert en https ; sinon, réglez-le dans la tablette ou son navigateur kiosque.

## 3. Choisir le thème

Pour tous les appareils d'un coup : *Glasshaus › Home Assistant › Thème pour tout le monde* (l'assistant de démarrage le propose sur son dernier écran).
Pour un seul appareil : *Profil › Thème* (le choix d'un appareil passe avant celui pour tout le monde).
Les thèmes : **Glasshaus Midnight**, **Glasshaus Graphite**, **Glasshaus Aurora**, **Glasshaus Dune**,
**Glasshaus Sage**, **Glasshaus Pastel**, **Glasshaus Blossom**, **Glasshaus Sky**,
**Glasshaus Mint**, **Glasshaus Coral**, **Glasshaus Electric**, **Glasshaus Citrus**.
Chacun a une version claire et une version sombre, et suit l’appareil. Pour toujours garder la même sur un appareil, choisissez *Clair* ou *Sombre* sous le thème, dans son profil.
Sans thème Glasshaus, les cartes gardent les couleurs de Home Assistant et restent lisibles.

### L'interface de Home Assistant

Quand un thème Glasshaus est le thème de toute la page (dans le profil, ou pour tout le monde), Home Assistant lui-même prend le même style :
une barre latérale en verre qui flotte, un en-tête sans bandeau avec des onglets soulignés, des dialogues et des menus en verre, des champs et des boutons plus ronds,
et la même barre de titre en verre en haut de chaque page (Paramètres, Calendrier, Historique, panneau Glasshaus…), qui reste en place pendant que le contenu s'estompe dessous. Vos cards ne changent pas, et un thème choisi pour une seule vue d'un tableau de bord ne change que cette vue.

Chaque partie peut être désactivée dans *Glasshaus › Home Assistant*. L'interface de Home Assistant change avec ses mises à jour :
si une partie n'est plus là où Glasshaus l'attend, elle garde le style de Home Assistant (le panneau l'indique) jusqu'à la mise à jour de Glasshaus.

## 4. Créer le tableau de bord

Deux façons : un tableau de bord qui se construit tout seul et suit toujours votre maison, ou un tableau de bord écrit une fois par l'assistant, que vous arrangez ensuite card par card.

### Automatique

*Glasshaus › Tableaux de bord › Tableau de bord automatique › **Le créer***. Il a un accueil, Pièces, Lumières, Climat, Énergie (d'après le tableau de bord énergie de Home Assistant s'il est réglé), et une page par pièce.

- Il est reconstruit à chaque ouverture : un nouvel appareil apparaît tout seul, dans la pièce que vous lui avez donnée ; un appareil enlevé disparaît.
- Avec plusieurs thermostats, la page Climat les réunit sur la card Chauffage de la maison : un mode pour toute la maison (confort, éco, absent), tout éteint d'un toucher.
- Un aspirateur robot a sa propre card sur l'accueil. Pour nettoyer une pièce à la fois, associez les pièces de son plan aux vôtres : ouvrez le robot dans Home Assistant, puis ses paramètres.
- Avec un capteur de CO₂, de particules ou de COV, la card Qualité de l'air rejoint l'accueil et la page Climat. Elle dit quand ouvrir les fenêtres, quand les fermer et quand lancer le purificateur : donnez la bonne pièce aux capteurs, aux contacts de fenêtre et au purificateur dans Home Assistant, et elle les associe. La card Alertes reprend ses conseils (*Signaler une pièce à aérer*, dans son éditeur, l'enlève).
- Ses options (titre, pages, pièces et entités à laisser de côté) sont derrière le crayon, en haut à droite du tableau de bord.
- Home Assistant peut en faire un tableau de bord ordinaire (*Prendre le contrôle*) si un jour vous voulez placer chaque card vous-même ; il ne suit alors plus la maison.
- À la main, dans l'éditeur YAML d'un tableau de bord vide, c'est une ligne sous `strategy` :

```yaml
strategy:
  type: custom:glasshaus
  # facultatif
  title: Ma maison
  pages: [rooms, lights, climate, energy]
  hidden_areas: [garage]
  hidden_entities: [light.lampe_de_test]
```

### Avec l'assistant

1. Sur n'importe quel tableau de bord : *⋮ › Modifier › Ajouter une carte › **Glasshaus · Assistant de démarrage***, enregistrer.
2. Choisir les pièces, nommer le tableau de bord, puis **Créer**.

Il utilise vos pièces et appareils (*Paramètres › Zones et pièces*) pour créer un accueil et une page par pièce, avec la barre de navigation.
Pour ouvrir une pièce sur son dessin, éclairé par ses lampes, ajoutez la card **Pièce dessinée** à sa page et choisissez la pièce ([comment elle trouve ses objets](https://glasshaus.masiwan-labs.workers.dev/fr/cards/room-scene/)).
Sur la page d'une pièce, les appareils laissent de côté son nom (« Mouvement salon » devient « Mouvement ») et sa température est une courbe.
Un tableau de bord créé par l'assistant avant la version 0.19 garde ses noms complets : recréez-le pour avoir les noms courts. Le tableau de bord automatique, lui, change tout seul.
Il faut être administrateur ; sinon, le bouton **YAML** copie la configuration à coller à la main. Retirez la card ensuite.

**Ancien tableau de bord** (toutes les cards dans une « Mise en page ») : sur le premier écran de l'assistant, **Convertir**
le passe en sections en gardant vos cards et leurs réglages.

### À la main, avec le tableau de bord d'exemple

1. *Paramètres › Tableaux de bord › Ajouter › Nouveau tableau de bord à partir de zéro* : titre **My home**, icône `mdi:home`,
   **URL `my-home`** (obligatoire : la barre de navigation utilise `/my-home/...`).
2. Dans ce tableau : *⋮ › Modifier › ⋮ › Éditeur de configuration brute*, remplacer tout par `glasshaus-dashboard.yaml` (release), **Enregistrer**.

Les 7 vues apparaissent (en anglais) : Home, Living room, Kitchen, Bedroom, Bathroom, Outside, Energy. Il reste à y brancher vos appareils :
les noms d'exemple (`light.living_room_ceiling`…) sont listés dans `entities.txt` (release). Pour chacun, renommez votre entité
(*Paramètres › Appareils et services › Entités*) ou remplacez le nom dans l'éditeur de configuration brute.
Chaque pièce dessinée prend l'identifiant d'une pièce (`area: living_room`) : ouvrez-la dans l'éditeur visuel et choisissez la vôtre.
Une entité absente affiche « Introuvable » sans rien casser ; supprimez le bloc de ce que vous n'avez pas.

<a id="venir-de-mushroom"></a>

### Convertir un tableau de bord

*Glasshaus › Tableaux de bord › Convertir un tableau de bord › **Convertir*** crée un second tableau de bord à côté du vôtre, nommé « … · Glasshaus ». Cela marche pour un tableau de bord fait avec les cards de base de Home Assistant, avec Mushroom, ou avec les deux. Le vôtre est seulement lu, jamais modifié. Si la copie ne vous plaît pas, supprimez-la dans *Paramètres › Tableaux de bord*.
Il faut être administrateur. Un tableau de bord écrit dans un fichier YAML peut aussi être converti.

**Ce qui est gardé :** les pages et leurs adresses, les groupes sous vos titres et leur ordre, les noms, les icônes, les actions, et ce qui affiche ou masque une card. Les liens entre pages mènent au nouveau tableau de bord. Les cards qui ne sont sous aucun titre sont triées par thème. Une page sans titre reçoit un en-tête, avec ses boutons à côté, et les listes sont réparties en colonnes de hauteur proche.

| Home Assistant | Devient |
|---|---|
| Tuile, bouton, lumière, entité, jauge, thermostat | Tuile |
| Tuile d'une personne | Personnes, une seule card pour toutes celles d'un groupe |
| Entités, coup d'œil | Un titre et une tuile par appareil ; ses liens et boutons deviennent des pastilles |
| Capteur ou historique avec une seule courbe | Graphique, en courbe ou en barres selon le capteur |
| Bouton qui ouvre la page d'une pièce, pièce | Pièce |
| Bouton qui fait autre chose | Pastilles |
| Météo, contrôle multimédia, panneau d'alarme | Météo, Média, Sécurité |
| Calendrier, liste de tâches | Calendrier et tâches |
| Nombre, liste, humidificateur, mise à jour | La tuile de Home Assistant, avec ses commandes |
| Piles, grilles, cards conditionnelles | Leurs cards, disposées par la page |

| Mushroom | Devient |
|---|---|
| Lumière, volet, ventilateur, climat, serrure, entité | Tuile |
| Personne | Personnes, une seule card pour toutes celles d'un groupe |
| Lecteur multimédia | Média avec ses boutons, sinon une tuile |
| Aspirateur, alarme | Robot aspirateur, Sécurité |
| Titre | En-tête en haut de la page, sinon un titre de groupe |
| Chips | Pastilles, dans l'en-tête s'il y a la place |
| Modèle qui ouvre une page | Pièce, avec les capteurs que lit son texte |
| Modèle qui affiche une entité | Tuile de cette entité |
| Nombre, liste, humidificateur, mise à jour | La tuile de Home Assistant, avec ses commandes |

Une *mini-graph-card* à un seul capteur devient aussi un Graphique. Les cards sans équivalent (plan, markdown, image, caméra, plusieurs courbes, autres extensions…) sont recopiées sans changement, avec le verre du thème. Une page qui n'a que celles-là reste exactement comme elle est.

**Ce qui reste tel quel**, et qui est listé après la conversion :

- une action que Glasshaus n'a pas : la fenêtre d'une autre extension, l'assistant vocal ;
- une tuile dont l'icône et la card font deux choses différentes, ou avec des commandes que Glasshaus n'a pas ;
- dans une liste, les lignes que seul Home Assistant sait afficher (un attribut, la ligne d'une autre extension) : elles restent ensemble dans une liste plus courte ;
- un texte calculé par un modèle Mushroom (`{% if … %}`), sauf les plus courants, qui affichent un état ou comptent les lumières ;
- les chips conditionnelles et de recherche de Mushroom, et ses cards écrites dans les options d'une autre card (*auto-entities*).

Gardez Mushroom installé si certaines de ses cards sont dans cette liste. **Ce qui n'est pas repris :** les couleurs choisies à la main, y compris les plages de couleur d'une jauge (le thème décide), la seconde ligne d'une rangée, les doubles appuis, l'interrupteur au-dessus d'une liste qui allumait ou éteignait tout, et les boutons menu et retour de Mushroom, que Home Assistant a déjà.
Une lumière ou une prise s'allume toujours d'un appui. Une serrure, un volet, un script ou un lecteur qui ouvrait ses détails d'un appui le fait toujours : rien ne se déverrouille parce que la card a changé.
Un tableau de bord qui se construit tout seul (celui de Home Assistant, *Mushroom Strategy*…) n'a pas de cards à convertir : le tableau de bord automatique ci-dessus fait le même travail.

### Réorganiser

**En un toucher :** *Glasshaus › Tableaux de bord › Réarranger un tableau de bord › **Réarranger***. Les cards sont triées par thème (Météo, Ma journée, Pièces, Lumières, Confort, Sécurité, Médias, Ménage, Énergie), chacun sous son titre, et alignées en colonnes équilibrées. Les tuiles sans hauteur choisie prennent la présentation *Compact* (les thermostats et les lecteurs gardent la leur), et les pastilles rejoignent l'en-tête, sur sa ligne quand il y a la place. Les autres réglages restent les mêmes, et un groupe sous un titre que vous avez écrit vous-même reste ensemble.
**Annuler**, au même endroit et sur le même appareil, remet la disposition d'avant, tant que le tableau de bord n'a pas été modifié depuis. Une page avec quelque chose qui ne peut pas suivre (une section avec son propre fond, par exemple) reste telle quelle.

**À la main :** chaque page est une **vue en sections**. En mode modification (crayon) :

- **déplacer** une card : la glisser, même vers une autre section ;
- **la modifier** : la toucher, l'éditeur visuel Glasshaus s'ouvre : les vignettes en haut choisissent une mise en page d'un geste (Tuile, Météo, Média, Navigation, Flux d'énergie, Personnes), les options sont rangées dans des sections repliables et les listes se réordonnent en glissant leur poignée ;
- **sa largeur** : onglet **Disposition** ;
- **une section** : poignée en haut à droite ;
- **le nombre de colonnes** : crayon à côté du nom de la page (une sur téléphone, jusqu'à quatre sur grand écran).

La barre de navigation est dans le pied de page de chaque vue.

## 5. Mettre à jour

- **Avec le Marketplace :** il propose la mise à jour dans *Paramètres* ; l'accepter, **redémarrer Home Assistant**, puis recharger la page.
  Les cards et les thèmes sont mis à jour ensemble.
- **À la main :** décompresser le nouveau `glasshaus.zip` par-dessus `/config/custom_components/glasshaus/`, puis redémarrer.

Les notes de chaque [release](https://github.com/masiwan-labs/glasshaus/releases) listent les nouveautés.
Sur l'app mobile, si rien ne change : *Paramètres de l'app › Débogage › Réinitialiser le cache du frontend*.

## 6. Finitions (facultatif)

- **Plein écran sans la barre du haut** : intégré, sur un écran, avec le [mode tablette murale](#tablette-murale). Pour le choisir plutôt par tableau de bord : card *kiosk-mode* (via HACS), avec `kiosk_mode: { hide_header: true }` en tête de la configuration.
- **Fond de la météo** : six dessins (ciel, montagnes, maison de verre, bord de mer, forêt, ville) qui suivent le temps et le soleil,
  à choisir dans l'éditeur de la card météo (*Fond*) ou avec `scene: house`.
- **Vos images météo** : photos dans `/config/www/weather/`, puis dans la card météo
  `images: { sunny: /local/weather/sunny.jpg, sunny-night: /local/weather/night.jpg, rainy: /local/weather/rainy.jpg }`.
- **Visuels d'appareils** sur les tuiles : `image: /local/devices/lamp.png` (PNG détouré).
- **Jauges animées** : mettez un capteur d'humidité, de batterie ou de production solaire dans une card *Tuile*, son niveau s'affiche tout seul sur le verre.
  Dans l'éditeur visuel, *Jauge (capteurs)* permet d'en choisir une autre ou aucune, et de régler la valeur d'une jauge pleine : pour des panneaux solaires, leur puissance crête en watts (`gauge_max: 6000`).
- **Fenêtre native de Home Assistant** : lien « Plus d'options » en bas de chaque panneau de détails.
- **Cards floutées** (pour un fond photo) : *Glasshaus › Apparence › Flou derrière les cards*.
  Par défaut seuls la barre flottante, la pilule « en cours » et le panneau de détails sont floutés : le flou est coûteux sur une vieille tablette.

## 7. Horaires des transports (Île-de-France Mobilités)

La card **Transports** affiche les prochains métros, RER, trains, trams ou bus, en temps réel via le portail gratuit **PRIM**.

### a. Clé d'accès PRIM

1. Créer un compte sur [prim.iledefrance-mobilites.fr](https://prim.iledefrance-mobilites.fr).
2. Générer un jeton dans [Mon jeton API](https://prim.iledefrance-mobilites.fr/fr/mon-jeton-api), et le garder pour soi comme un mot de passe.
3. Si on vous propose de vous abonner aux API : « Prochains passages (requête unitaire) » et « Messages Info Trafic ».

### b. Intégration « Ile de france Mobilite »

1. *Paramètres › Marketplace*, chercher **Ile de france Mobilite** (auteur *droso-hass*), **Installer**, redémarrer.
2. *Paramètres › Appareils et services › Ajouter une intégration › Ile de france Mobilite* : coller le jeton,
   puis choisir type de transport, ligne, arrêt et direction.
3. Recommencer pour chaque ligne et direction.

Chaque ligne crée 4 capteurs de départ (`sensor.idfm_…_0` à `_3`) et un capteur de perturbations (`binary_sensor.idfm_…`),
mis à jour toutes les 3 minutes (sauf de 1 h 30 à 5 h 30) ; la card décompte les minutes entre deux.

### c. Régler la card

*Ajouter une carte › Glasshaus · Transports*, ou dans le YAML de `glasshaus-transport-card` :

- le **premier capteur** de chaque ligne (celui en `_0`) suffit, les suivants sont trouvés seuls ;
- `line` (`"14"`, `"A"`, `"T3a"`, `"91"`…) choisit la couleur et la forme du badge ;
- `walk_minutes` (temps de marche jusqu'à l'arrêt) affiche « Partir dans 3 min » et grise les départs trop proches.

**Un seul sens, plusieurs terminus** (par exemple le RER C vers le sud) : choisissez la direction « any » dans
l'intégration, puis cachez les terminus de l'autre sens avec `exclude_destinations: [Pontoise, Montigny]`
(champ « Cacher ces destinations » du formulaire). À l'inverse, `destinations: […]` garde seulement celles-ci.
Un bout de nom suffit, majuscules et accents ignorés. Comme les 4 capteurs sont partagés entre les deux sens,
choisissez un nombre d'entités plus grand (8 par exemple) en ajoutant l'intégration.

<details>
<summary>Variante sans intégration : capteur REST branché sur PRIM</summary>

Il faut l'identifiant de l'arrêt (colonne *ZdA* de [arrets-lignes](https://data.iledefrance-mobilites.fr/explore/dataset/arrets-lignes/table)).
Dans `/config/secrets.yaml` : `prim_api_key: votre-jeton`, puis dans `configuration.yaml` :

```yaml
rest:
  # 43135 : exemple, remplacez-le par l'identifiant de votre arrêt
  - resource: https://prim.iledefrance-mobilites.fr/marketplace/stop-monitoring?MonitoringRef=STIF:StopArea:SP:43135:
    headers:
      apikey: !secret prim_api_key
    scan_interval: 120
    sensor:
      - name: PRIM Gare de Lyon
        value_template: "{{ value_json.Siri.ServiceDelivery.StopMonitoringDelivery[0].MonitoredStopVisit | count }}"
        json_attributes_path: "$.Siri.ServiceDelivery.StopMonitoringDelivery[0]"
        json_attributes: [MonitoredStopVisit]
recorder:
  exclude:
    entities: [sensor.prim_gare_de_lyon]   # trop gros pour l'historique
```

Dans la card : `entity: sensor.prim_gare_de_lyon`, `line_ref: C01742` (colonne *ID_Line* du
[référentiel des lignes](https://data.iledefrance-mobilites.fr/explore/dataset/referentiel-des-lignes/table)) et
`destinations: [Marne-la-Vallée, Boissy]` pour ne garder qu'une ligne et une direction.
</details>
