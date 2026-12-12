# Installer le tableau de bord « Maison »

Ce guide part d'un Home Assistant fraîchement installé. Comptez une trentaine de minutes.

## 1. Copier les fichiers

Il vous faut un accès aux fichiers de Home Assistant : installez l'add-on **File editor** ou **Samba share**
(*Paramètres › Modules complémentaires › Boutique*).

Téléchargez les fichiers depuis la [dernière release](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/releases/latest),
en bas de la page, dans *Assets*. Ils n'existent que là : le dépôt contient les sources, pas ces fichiers construits.

| Fichier (dans *Assets*) | Où le copier dans Home Assistant |
|---|---|
| `glass-cards.js` | `/config/www/glass-cards.js` (créez le dossier `www` s'il n'existe pas) |
| `glass-themes.yaml` | `/config/themes/glass-themes.yaml` (créez le dossier `themes`) |

Puis ajoutez ces lignes à `/config/configuration.yaml` :

```yaml
frontend:
  themes: !include_dir_merge_named themes
```

Redémarrez Home Assistant (*Paramètres › Système › Redémarrer*).

## 2. Déclarer les cards

*Paramètres › Tableaux de bord › ⋮ (en haut à droite) › Ressources › Ajouter une ressource*

- URL : `/local/glass-cards.js`
- Type : **Module JavaScript**

> Le menu « Ressources » n'apparaît qu'avec le **mode avancé** activé dans votre profil.

Après chaque mise à jour du fichier, ajoutez `?v=2`, `?v=3`… à la fin de l'URL pour forcer le rafraîchissement.

## 3. Choisir le thème

*Profil (en bas à gauche) › Thème* : **Glass Midnight**, **Glass Frost**, **Glass Pastel**,
ou **Glass Auto** (Frost le jour, Midnight la nuit selon le mode de l'appareil).
Le choix se fait par appareil : vous pouvez mettre Pastel sur la tablette murale et Midnight sur le téléphone.

## 4. Créer le tableau de bord

### Le plus simple : l'assistant de démarrage

1. Ouvrez n'importe quel tableau de bord, puis *⋮ › Modifier le tableau de bord › Ajouter une carte*.
2. Choisissez **Glass · Assistant de démarrage** et enregistrez.
3. Suivez les trois étapes : les pièces à afficher, le style, puis **Créer**.

L'assistant utilise vos pièces et appareils déclarés dans *Paramètres › Zones et pièces* : il crée un accueil
(météo, alertes, pastilles, une carte par pièce) et une page par pièce, avec la barre de navigation.
Vous devez être administrateur. Sinon, le bouton **YAML** copie la configuration pour la coller à la main.
Une fois le tableau de bord créé, vous pouvez retirer la card de l'assistant.

### À la main : le tableau de bord d'exemple

1. *Paramètres › Tableaux de bord › Ajouter un tableau de bord › Nouveau tableau de bord à partir de zéro*.
2. Titre : **Maison**, icône `mdi:home`, et surtout **URL : `maison`** (la barre de navigation utilise `/maison/...`).
3. Ouvrez-le, puis *⋮ › Modifier le tableau de bord › ⋮ › Éditeur de configuration brute*.
4. Remplacez tout le contenu par celui de `glass-dashboard.yaml` (joint à la release, dans *Assets*), puis **Enregistrer**.

Les 7 vues apparaissent : Accueil, Salon, Cuisine, Chambre, Salle de bain, Extérieur, Énergie.

### Ranger, modifier et redimensionner les cards

Chaque page est une **vue en sections** de Home Assistant : chaque card Glass y est une card à part entière.
Passez en mode modification (crayon en haut à droite), puis :

- **déplacer une card** : maintenez-la appuyée (ou attrapez-la à la souris) et glissez-la où vous voulez, même dans une autre section ;
- **la modifier** : touchez-la, l'éditeur visuel Glass s'ouvre ;
- **changer sa largeur** : onglet **Disposition** de la card ;
- **déplacer une section entière** : poignée en haut à droite de la section ;
- **nombre de colonnes** : crayon à côté du nom de la page, réglage du nombre maximal de sections côte à côte
  (une colonne sur téléphone, jusqu'à quatre sur grand écran).

La barre de navigation est dans le **pied de page** de chaque vue : elle reste visible en bas de l'écran.

### Un tableau de bord fait avant ? Le convertir

Les tableaux de bord créés avec une version précédente rangeaient toutes les cards dans une seule card « Mise en page »,
qu'on ne pouvait pas réorganiser card par card. L'assistant de démarrage les repère : sur son premier écran,
touchez **Convertir**. Vos cards et leurs réglages sont gardés, seule leur disposition passe en sections.

## 5. Brancher vos appareils (tableau de bord d'exemple seulement)

Le tableau de bord utilise des noms d'entités d'exemple (`light.salon_plafond`, `sensor.temperature_salon`…).
La liste complète est dans `entites.txt`, joint à la release.

Pour chaque appareil :
- retrouvez son identifiant dans *Paramètres › Appareils et services › Entités* ;
- soit **renommez l'entité** dans Home Assistant pour qu'elle porte le nom d'exemple (le plus simple),
- soit remplacez le nom d'exemple dans l'éditeur de configuration brute (*Ctrl+F* pour le trouver).

Une card dont l'entité n'existe pas affiche « Introuvable » : rien ne casse, vous pouvez avancer pièce par pièce.
Pour retirer un élément dont vous n'avez pas l'équivalent, supprimez simplement son bloc dans la configuration.

## 6. Finitions (facultatif)

- **Masquer la barre du haut de Home Assistant** pour un rendu plein écran : installez
  [HACS](https://hacs.xyz) puis la card *kiosk-mode*, et ajoutez en tête de la configuration :
  ```yaml
  kiosk_mode:
    hide_header: true
  ```
- **Vos propres images météo** : déposez des photos dans `/config/www/meteo/` et ajoutez à la card météo
  `images: { sunny: /local/meteo/soleil.jpg, sunny-night: /local/meteo/nuit.jpg, rainy: /local/meteo/pluie.jpg }`.
- **Visuels d'appareils** sur les tuiles : `image: /local/appareils/lampe.png` (PNG détouré conseillé).
- **Fenêtre de détails native** : les panneaux glass remplacent la fenêtre standard. Le lien « Plus d'options »
  en bas de chaque panneau ouvre celle de Home Assistant (historique complet, paramètres, renommage).

## 7. Horaires des transports (Île-de-France Mobilités)

La card **Transports** de l'accueil affiche le temps avant le prochain métro, RER, train, tram ou bus.
Les horaires en temps réel viennent d'Île-de-France Mobilités, par son portail gratuit **PRIM**.
Trois étapes, à faire une seule fois.

### a. Obtenir votre clé d'accès PRIM (gratuit)

1. Créez un compte sur [prim.iledefrance-mobilites.fr](https://prim.iledefrance-mobilites.fr) (*Se connecter › Créer un compte*).
2. Une fois connecté, ouvrez [Mon jeton API](https://prim.iledefrance-mobilites.fr/fr/mon-jeton-api) et générez votre jeton.
   Copiez-le et gardez-le pour vous : c'est un mot de passe.
3. Si le site vous propose de vous abonner aux API, choisissez « Prochains passages (requête unitaire) »
   et « Messages Info Trafic ».

### b. Installer l'intégration « Ile de france Mobilite »

C'est une intégration de la communauté, gratuite, qui transforme vos lignes en capteurs Home Assistant.

1. *Paramètres › Marketplace* (l'ancien HACS), acceptez l'avertissement la première fois.
2. Cherchez **Ile de france Mobilite** (auteur *droso-hass*), puis **Installer**. Redémarrez Home Assistant.
3. *Paramètres › Appareils et services › Ajouter une intégration › Ile de france Mobilite*.
4. Collez votre jeton, puis choisissez dans les listes : le type de transport, la ligne, l'arrêt et la direction.
   La première ouverture prend quelques secondes (les listes sont téléchargées).
5. Recommencez l'étape 3 pour chaque ligne et chaque direction qui vous intéressent.

Chaque ligne crée 4 capteurs, un par départ (`sensor.idfm_…_0`, `_1`, `_2`, `_3`), et un capteur de
perturbations (`binary_sensor.idfm_…`). Les horaires se mettent à jour toutes les 3 minutes, sauf la nuit
(1 h 30 – 5 h 30) ; entre deux, la card décompte elle-même les minutes. Pour retrouver les noms :
*Paramètres › Appareils et services › Entités*, cherchez `idfm`.

### c. Régler la card

Dans l'éditeur de configuration brute, cherchez `glass-transport-card` et remplacez les capteurs d'exemple
par les vôtres. Il suffit du **premier capteur** de chaque ligne (celui qui finit par `_0`) : les suivants sont
trouvés tout seuls. Le numéro de ligne (`line: "14"`, `"A"`, `"T3a"`, `"91"`…) choisit la couleur et la forme du badge.
`walk_minutes` est votre temps de marche jusqu'à l'arrêt : la card affiche alors « Partir dans 3 min » et grise
les départs que vous ne pouvez plus attraper. Pour une nouvelle carte, *Ajouter une carte › Glass · Transports*
ouvre un formulaire pour une ligne ; plusieurs lignes dans la même carte se règlent en YAML (voir le README).

<details>
<summary>Variante avancée, sans intégration : un capteur REST branché directement sur PRIM</summary>

Utile si vous ne voulez pas d'intégration de la communauté. Il faut l'identifiant de l'arrêt (colonne *ZdA*
du jeu de données [arrets-lignes](https://data.iledefrance-mobilites.fr/explore/dataset/arrets-lignes/table)).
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
    entities: [sensor.prim_gare_de_lyon]   # la liste des départs est trop grosse pour l'historique
```

Dans la card : `entity: sensor.prim_gare_de_lyon`, plus `line_ref: C01742` (identifiant de la ligne, colonne *ID_Line*
du [référentiel des lignes](https://data.iledefrance-mobilites.fr/explore/dataset/referentiel-des-lignes/table)) et
`destinations: [Marne-la-Vallée, Boissy]` pour ne garder qu'une ligne et une direction.
</details>

## Pourquoi pas HACS ?

HACS (intégré à Home Assistant sous le nom *Marketplace* depuis 2026.11) n'accepte que les dépôts GitHub publics.
Ce dépôt étant privé, l'installation et les mises à jour se font à la main : un seul fichier à remplacer.

## Mettre à jour

1. Sur GitHub, ouvrez la [dernière release](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/releases/latest) :
   ses notes listent les nouveautés, et `glass-cards.js` est joint en bas, dans *Assets*. Téléchargez-le.
2. Avec l'add-on *File editor* (icône dossier › flèche d'import), remplacez `/config/www/glass-cards.js`.
3. Dans *Ressources*, remplacez le numéro à la fin de l'URL par celui de la version, par exemple `/local/glass-cards.js?v=0.2.0` (il doit changer à chaque fois).
4. Rechargez la page (sur mobile : *Paramètres de l'app › Débogage › Réinitialiser le cache du frontend*).

## Installer en un appui, et essayer une version avant sa sortie

Un bouton dans Home Assistant télécharge `glass-cards.js` et les thèmes depuis le site, puis recharge les thèmes :
plus de fichier à copier ni de `?v=` à changer. Le même bouton installe la version d'une pull request pour l'essayer chez vous.

**Une seule fois, pour l'installer :**

1. Avec *File editor*, créez le dossier `/homeassistant/packages`, puis dedans un fichier `glass_cards.yaml`,
   et collez-y le contenu de [ha/glass_cards.yaml](../ha/glass_cards.yaml).
2. Dans `/homeassistant/configuration.yaml`, ajoutez sous `homeassistant:` (créez la ligne si elle n'existe pas) :
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
3. Redémarrez Home Assistant (*Paramètres › Système › Redémarrer*).
4. Ajoutez sur un tableau de bord une carte *Entités* avec ces trois lignes :
   ```yaml
   type: entities
   title: Glass Cards
   entities:
     - input_text.glass_cards_adresse
     - script.glass_cards_installer
     - script.glass_cards_principale
   ```
5. Appuyez sur **Glass Cards · installer la version** en laissant l'adresse vide : la version principale s'installe,
   avec un petit fichier « chargeur ». Une notification confirme la version installée.
6. Dans *Ressources*, remplacez l'adresse `/local/glass-cards.js?v=…` par `/local/glass-cards-chargeur.js`.
   Le chargeur prend toujours la version installée : vous n'aurez plus jamais à changer cette adresse.

**Essayer une pull request :** copiez l'adresse *Preview* du commentaire de Cloudflare sur la PR, collez-la dans
**Glass Cards · adresse de la version**, appuyez sur **installer la version**, puis rechargez la page.
Pour revenir : **Glass Cards · revenir à la version principale** (la version de `main`, celle du site).
