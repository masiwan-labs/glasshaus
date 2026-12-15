# Installer Glasshaus

[English](INSTALLATION.md) · **Français**

- **Durée :** environ cinq minutes, depuis un Home Assistant neuf
- **Il faut :** Home Assistant 2026.11 ou plus récent (pour le *Marketplace*) ; rien d'autre
- **Étapes :** 1 à 4 pour installer ; 5 pour mettre à jour ; 6 et 7 facultatives

**Le chemin court.** Chaque bouton ouvre son dépôt dans votre Home Assistant (*My Home Assistant* ; la première fois, il demande l'adresse de votre instance) :

<p><a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus&amp;category=plugin"><img align="absmiddle" alt="Installer les cards" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install-cards-fr.png" height="46"></a>
<a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus-themes&amp;category=theme"><img align="absmiddle" alt="Installer les thèmes" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install-themes-fr.png" height="46"></a></p>

1. Appuyer sur **Installer les cards**, puis **Installer** dans Home Assistant.
2. Appuyer sur **Installer les thèmes**, puis **Installer**. Pas de redémarrage, pas de fichier à copier.
3. Ajouter la card **Glasshaus · Assistant de démarrage** sur un tableau de bord (étape 4 ci-dessous) : elle crée votre tableau de bord avec le thème choisi.

Les sections suivantes détaillent chaque étape, et la méthode à la main si les boutons ne marchent pas chez vous.

## 1. Installer les cards

### Avec le Marketplace (conseillé)

<a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus&amp;category=plugin"><img align="absmiddle" alt="Installer les cards" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install-cards-fr.png" height="46"></a>

1. Appuyer sur le bouton ci-dessus, ou *Paramètres › Marketplace*, **Ajouter depuis un lien** (en haut à droite) : saisir `masiwan-labs/glasshaus`, puis **Ajouter**
   (type **Dashboard** si demandé). La première fois, le Marketplace demande de connecter un compte GitHub.
2. Sur la page **Glasshaus**, **Installer**, vérifier la version, **Installer** encore, puis recharger la page.

Le Marketplace déclare lui-même la ressource et signale chaque nouvelle version.
Quand Glasshaus sera dans le catalogue du Marketplace, l'étape 1 disparaîtra : il suffira de chercher **Glasshaus**.

### À la main

1. Copier `glasshaus.js` (*Assets* de la [dernière release](https://github.com/masiwan-labs/glasshaus/releases/latest)) dans `/config/www/` (créer `www` si besoin).
2. *Paramètres › Tableaux de bord › ⋮ › Ressources › Ajouter une ressource* : URL `/local/glasshaus.js`, type **Module JavaScript**.
   Le menu *Ressources* n'apparaît qu'avec le **mode avancé** (profil).

## 2. Installer les thèmes

### Avec le Marketplace (conseillé)

<a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&amp;repository=glasshaus-themes&amp;category=theme"><img align="absmiddle" alt="Installer les thèmes" src="https://raw.githubusercontent.com/masiwan-labs/glasshaus/main/docs/brand/button-install-themes-fr.png" height="46"></a>

1. Appuyer sur le bouton ci-dessus, ou *Paramètres › Marketplace*, **Ajouter depuis un lien** : saisir `masiwan-labs/glasshaus-themes`, puis **Ajouter** (type **Thème** si demandé).
2. Sur la page **Glasshaus Themes**, **Installer**. Les thèmes sont chargés aussitôt : pas de redémarrage.

**Rien dans la liste des thèmes ?** `configuration.yaml` doit contenir `frontend:` puis `themes: !include_dir_merge_named themes`
(Home Assistant écrit ces lignes lors d'une nouvelle installation). Les remettre si elles ont été retirées, puis redémarrer une fois.

### À la main

1. Copier `glasshaus-themes.yaml` (*Assets* de la même release) dans `/config/themes/` (créer `themes` si besoin).
2. *Outils de développement › Actions* : `frontend.reload_themes`, **Exécuter l'action**. Pas besoin de redémarrer.

## 3. Choisir le thème (facultatif)

L'assistant de démarrage (étape 4) applique déjà le thème à chaque page qu'il crée.
Pour l'utiliser partout sur un appareil : *Profil › Thème* : **Glasshaus Midnight**, **Glasshaus Frost**, **Glasshaus Pastel**,
**Glasshaus Aurora**, **Glasshaus Dune**, **Glasshaus Graphite**, **Glasshaus Sage**
ou **Glasshaus Auto** (Frost en mode clair, Midnight en mode sombre).

## 4. Créer le tableau de bord

### Avec l'assistant (conseillé)

1. Sur n'importe quel tableau de bord : *⋮ › Modifier › Ajouter une carte › **Glasshaus · Assistant de démarrage***, enregistrer.
2. Choisir les pièces, le style, puis **Créer**.

Il utilise vos pièces et appareils (*Paramètres › Zones et pièces*) pour créer un accueil et une page par pièce, avec la barre de navigation.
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
Une entité absente affiche « Introuvable » sans rien casser ; supprimez le bloc de ce que vous n'avez pas.

### Réorganiser

Chaque page est une **vue en sections**. En mode modification (crayon) :

- **déplacer** une card : la glisser, même vers une autre section ;
- **la modifier** : la toucher, l'éditeur visuel Glasshaus s'ouvre ;
- **sa largeur** : onglet **Disposition** ;
- **une section** : poignée en haut à droite ;
- **le nombre de colonnes** : crayon à côté du nom de la page (une sur téléphone, jusqu'à quatre sur grand écran).

La barre de navigation est dans le pied de page de chaque vue.

## 5. Mettre à jour

- **Cards, avec le Marketplace :** il propose la mise à jour dans *Paramètres* ; l'accepter, puis recharger la page.
- **Cards, à la main :** remplacer `/config/www/glasshaus.js`, puis dans *Ressources* changer le numéro en fin d'URL,
  par exemple `/local/glasshaus.js?v=0.4.0` (il doit changer à chaque fois).
- **Thèmes, avec le Marketplace :** comme les cards ; ils sont rechargés tout seuls.
- **Thèmes, à la main :** remplacer `/config/themes/glasshaus-themes.yaml`, puis *Outils de développement › Actions* : `frontend.reload_themes`.

Les notes de chaque [release](https://github.com/masiwan-labs/glasshaus/releases) listent les nouveautés.
Sur l'app mobile, si rien ne change : *Paramètres de l'app › Débogage › Réinitialiser le cache du frontend*.

## 6. Finitions (facultatif)

- **Plein écran sans la barre du haut** : card *kiosk-mode* (via HACS), avec `kiosk_mode: { hide_header: true }` en tête de la configuration.
- **Vos images météo** : photos dans `/config/www/weather/`, puis dans la card météo
  `images: { sunny: /local/weather/sunny.jpg, sunny-night: /local/weather/night.jpg, rainy: /local/weather/rainy.jpg }`.
- **Visuels d'appareils** sur les tuiles : `image: /local/devices/lamp.png` (PNG détouré).
- **Fenêtre native de Home Assistant** : lien « Plus d'options » en bas de chaque panneau de détails.
- **Cards floutées** (pour un fond photo) : ajoutez `gh-card-backdrop: blur(24px) saturate(160%)` au thème.
  Par défaut seuls la barre flottante et le panneau de détails sont floutés : le flou est coûteux sur une vieille tablette.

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
