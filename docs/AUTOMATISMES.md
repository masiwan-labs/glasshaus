# Tout ce qui tourne tout seul

Ce guide liste chaque vérification et chaque tâche automatique du projet : quand elle se lance, ce qu'elle fait,
où voir son résultat et ce qu'il faut faire quand elle est rouge. Pour proposer une modification pas à pas,
voir [CONTRIBUTING.md](../CONTRIBUTING.md).

## En un coup d'œil

| Automatisme | Quand | Où voir le résultat | Bloquant ? |
|---|---|---|---|
| [Titre de la PR](#titre-de-la-pr) | ouverture et modification d'une PR | en bas de la PR | oui |
| [Build et tests](#build-et-tests) | chaque PR, chaque push sur `main`, la PR de release | en bas de la PR, résumé dans la vérification | oui |
| [Cohérence doc ↔ code](#cohérence-doc--code) | dans *Build et tests* | message d'erreur de la vérification | oui |
| [Vrai Home Assistant](#vrai-home-assistant) | chaque PR, chaque push sur `main` | commentaire « Vrai Home Assistant » sur la PR | oui |
| [Avant / après des captures](#avant--après-des-captures) | dans *Vrai Home Assistant*, sur une PR | même commentaire | non : à regarder |
| [Aperçu Cloudflare](#aperçu-cloudflare) | chaque push sur une branche, et sur `main` | commentaire *Preview URL*, contrôle *Workers Builds* | oui |
| [Release](#release) | chaque push sur `main` | PR « chore(main): release x.y.z » | — |
| [Vérification de la PR de release](#vérification-de-la-pr-de-release) | à chaque mise à jour de la PR de release | commentaire ✅ / ❌ sur la PR de release | à lire avant de publier |
| [Images du README](#images-du-readme) | push sur `main` qui change le rendu | PR « chore: images du README à jour » | — |
| [Home Assistant bêta](#home-assistant-bêta) | chaque lundi, 6 h 17 (Paris, heure d'hiver) | issue « Home Assistant bêta : Glass Cards à vérifier » | — |
| [Relecture quotidienne de la doc](#relecture-quotidienne-de-la-doc) | chaque jour, 7 h 43 (Paris) | message dans le projet Claude | — |
| [Modèle de PR](#modèle-de-pr) | ouverture d'une PR | description de la PR | non : liste à cocher |

**« Bloquant » est une règle, pas un verrou.** Le dépôt est privé sur un compte GitHub gratuit : GitHub n'y permet
pas la protection de branche, donc rien n'empêche techniquement de fusionner une PR rouge. La règle est simple :
**on ne fusionne pas tant qu'une vérification est rouge.**

Les fichiers des vérifications sont dans [.github/workflows](../.github/workflows). On peut relancer à la main
*Vérifications*, *Images du README* et *Home Assistant bêta* depuis l'onglet *Actions* (bouton *Run workflow*).

## Sur chaque pull request

### Titre de la PR

- **Fichier :** [titre-pr.yml](../.github/workflows/titre-pr.yml)
- **Quand :** à l'ouverture d'une PR, à chaque modification de son titre et à chaque push.
- **Ce qu'il vérifie :** que le titre commence par un type connu (`feat:`, `fix:`, `perf:`, `docs:`, `style:`,
  `refactor:`, `test:`, `ci:`, `chore:`) suivi d'une description. Ce type décide du prochain numéro de version
  (voir [Le titre de la pull request](../CONTRIBUTING.md#le-titre-de-la-pull-request)).
- **Si c'est rouge :** corrigez le titre de la PR ; la vérification repasse toute seule.

### Build et tests

- **Fichier :** [verifications.yml](../.github/workflows/verifications.yml), tâche *Build et tests*.
- **Quand :** à chaque PR et à chaque push dessus, après chaque fusion sur `main`, et sur la PR de release.
- **Ce qu'il fait :**
  1. installe les dépendances (`npm ci`) et construit tout : `glass-cards.js`, les thèmes, le tableau de bord, la démo et le site ;
  2. lance la [vérification de cohérence](#cohérence-doc--code) ;
  3. lance `npm test` : syntaxe et numéro de version, types TypeScript (`tsc`), la démo ouverte dans Chrome (7 vues × 3 thèmes,
     mobile et desktop, sans erreur JavaScript ni card vide, un panneau de détails ouvert), chaque card seule
     avec ses cas de `src/cards/<card>/test.ts` dans les 3 thèmes, et la commande `nouvelle-card` essayée sur une copie du projet.
- **Où voir le résultat :** en bas de la PR ; le résumé des tests s'affiche sur la page de la vérification.
  Les captures d'écran et la démo en un fichier sont téléchargeables dans *Artifacts* (`apercu-captures-et-demo`) pendant **30 jours**.
- **Si c'est rouge :** ouvrez le détail, l'étape en échec dit quoi corriger. En local, `npm test` refait exactement la même chose.

### Cohérence doc ↔ code

- **Fichier :** [scripts/check-coherence.ts](../scripts/check-coherence.ts), lancé par *Build et tests* et par `npm run coherence`.
- **Ce qu'il vérifie :** chaque card a sa fiche et son éditeur visuel, les exemples et le configurateur du site
  n'utilisent que des options qui existent, les captures citées existent, aucun texte ne parle d'une card disparue
  ni d'un mauvais nombre de cards ou de vues, et aucun lien vers un fichier du dépôt n'est cassé ni ne vise un fichier généré.
- **Si c'est rouge :** le message dit quel fichier corriger. Relancez `npm run coherence` en local : quelques secondes suffisent.

### Vrai Home Assistant

- **Fichiers :** [verifications.yml](../.github/workflows/verifications.yml), tâche *Vrai Home Assistant* ;
  [scripts/vrai-ha.ts](../scripts/vrai-ha.ts) ; [.github/scripts/publier-vrai-ha.sh](../.github/scripts/publier-vrai-ha.sh).
- **Quand :** à chaque PR ouverte depuis ce dépôt (pas depuis un fork) et après chaque fusion sur `main`.
- **Ce qu'il fait :** il lance un Home Assistant neuf (image Docker `stable`) avec des appareils fictifs, puis :
  - installe la version de la PR avec le bouton « Installer la version », comme chez vous ;
  - vérifie que les 4 thèmes Glass et toutes les cards se chargent, sans aucune card en erreur ;
  - mesure la **lisibilité** de chaque texte (cards, fenêtres, menus, réglages, éditeur) par rapport à ce qu'il y a
    vraiment derrière, dans **7 thèmes** (Midnight, Frost, Pastel, Auto clair, Auto sombre, thème de Home Assistant
    clair et sombre), en mobile et sur PC. Sous **1,5**, le texte est illisible et la vérification échoue ; sous **3**,
    il est seulement signalé « à surveiller » ;
  - fait de **vraies actions** et vérifie leur effet : appui, glisser, +/−, lecture/pause, appui long, navigation ;
  - retrouve toutes les cards en cherchant « Glass » dans « Ajouter une carte », ouvre et enregistre l'éditeur visuel
    de chacune, et déroule l'assistant de démarrage du début à la fin.
- **Où voir le résultat :** un commentaire « Vrai Home Assistant » sur la PR, mis à jour à chaque push : le résultat
  de chaque test, la lisibilité, l'[avant / après](#avant--après-des-captures), toutes les captures, et comment essayer
  la version chez vous. Le détail est aussi sur la page de la vérification, et les captures dans *Artifacts* (`captures-vrai-ha`, 30 jours).
- **Sur `main` :** ses captures deviennent la **référence** de l'avant / après des PR suivantes.
- **En local :** `npm run site && npm run vrai-ha` (il faut Docker). `RAPIDE=1 npm run vrai-ha` ne teste qu'un thème,
  sans éditeur ni assistant, pour aller vite pendant qu'on développe.
- **Si c'est rouge :** le commentaire liste les tests en échec et les textes illisibles avec leur emplacement.

### Avant / après des captures

- **Fichier :** [scripts/comparer-captures.ts](../scripts/comparer-captures.ts), lancé par *Vrai Home Assistant* sur une PR.
- **Ce qu'il fait :** il compare chaque capture de la PR avec la même capture de `main`. Pour celles qui ont changé
  de plus de 0,4 % de l'image, il montre « avant | après » avec les zones changées voilées de rouge. Les nouvelles
  captures sont listées à part.
- **Où sont les images :** sur la branche `captures-ha`, écrite uniquement par la vérification (dossier `main/` pour la référence,
  `pr-<numéro>/` pour chaque PR ouverte ; les dossiers des PR fermées sont retirés). Elle ne garde qu'un seul commit,
  remplacé à chaque fois : ne la modifiez pas à la main.
- **Ce n'est pas bloquant :** c'est une aide pour la relecture. Regardez si ce qui a changé est bien ce que la PR voulait changer.
- **Captures reproductibles :** pour qu'une capture ne change que si le rendu change vraiment, la vérification fige
  tout ce qui dépend du moment : le navigateur vit à une heure fixe (14 h, deux jours après le démarrage de Home Assistant),
  le soleil est fixé « levé », les horaires de départ sont calculés depuis cette heure, et les animations sont arrêtées
  au moment de la capture. Deux vérifications du même code donnent donc les mêmes images : une PR qui ne touche que
  la documentation affiche « Aucune capture n'a changé ». Seule exception possible : les jours de la semaine des
  prévisions météo, qui suivent la vraie date (quelques lettres, sous le seuil de 0,4 %).

### Aperçu Cloudflare

- **Fichier :** [wrangler.jsonc](../wrangler.jsonc). Ce n'est pas un workflow GitHub : c'est Cloudflare (*Workers Builds*)
  qui construit le site avec `npm run site`.
- **Quand :** à chaque push sur une branche, et après chaque fusion sur `main`.
- **Ce qu'il fait :** sur une PR, il publie la démo et le site de la branche à une adresse d'aperçu, mise à jour à chaque push ;
  sur `main`, il met à jour le site en ligne. Chaque aperçu sert aussi les fichiers du bouton « Installer la version » (dossier `/ha/`).
- **Où voir le résultat :** le contrôle *Workers Builds* en bas de la PR, et le commentaire qui contient la *Preview URL*.
  Pratique pour juger le rendu sur téléphone, ou pour [essayer la PR dans son Home Assistant](../CONTRIBUTING.md#essayer-une-pr-sur-son-home-assistant).

### Modèle de PR

- **Fichier :** [.github/pull_request_template.md](../.github/pull_request_template.md).
- Chaque nouvelle PR contient une petite liste à cocher : titre au bon format, `npm test` qui passe, rendu vérifié
  dans les trois thèmes, documentation écrite à la main relue. Rien ne vérifie ces cases : c'est un pense-bête.

## Après une fusion sur `main`

Une fusion déclenche en même temps *Build et tests* et *Vrai Home Assistant* sur `main` (nouvelle référence des captures),
la mise à jour du site par Cloudflare, et les deux automatismes ci-dessous.

### Release

- **Fichier :** [release.yml](../.github/workflows/release.yml), avec
  [release-please-config.json](../release-please-config.json).
- **Ce qu'il fait :** il crée ou met à jour la PR « chore(main): release x.y.z » : prochain numéro de version calculé
  depuis les titres des PR fusionnées, `CHANGELOG.md`, et le numéro dans `package.json`, `src/version.ts` et le badge du README.
- **Quand la PR de release est fusionnée :** le tag `vx.y.z` et la release GitHub sont créés, puis les fichiers à installer
  sont construits depuis ce commit et joints à la release (`glass-cards.js`, `glass-themes.yaml`, `glass-dashboard.yaml`,
  `entites.txt`, `glass-cards-demo.html`). Détails dans [Les versions](../CONTRIBUTING.md#les-versions).

### Vérification de la PR de release

- GitHub ne lance pas les vérifications sur une PR créée par un workflow : le workflow *Release* lance donc lui-même
  *Build et tests* sur la branche de la PR de release.
- **Où voir le résultat :** un commentaire sur la PR de release, mis à jour à chaque fois : « ✅ Version x.y.z vérifiée :
  prête à publier » ou « ❌ ne pas publier », le résumé des tests, et un lien vers les captures et la démo.
- **Ne publiez que sur un ✅.** *Vrai Home Assistant* ne tourne pas sur la PR de release : il a déjà tourné sur `main`,
  qui a exactement le même code.

### Images du README

- **Fichier :** [images-readme.yml](../.github/workflows/images-readme.yml).
- **Quand :** après une fusion qui touche `src/`, `demo/`, `themes/`, `dashboard/` ou `scripts/build-images.ts`.
- **Ce qu'il fait :** il régénère les captures du README (`npm run images`). Si elles ont changé, il ouvre ou met à jour
  la PR « chore: images du README à jour » (branche `auto/images-readme`). L'animation GIF n'est mise à jour qu'avec les captures.
- **Quoi faire :** regardez les images dans *Files changed*, puis fusionnez. Elle ne change pas le numéro de version.

## Selon un horaire

### Home Assistant bêta

- **Fichier :** [ha-beta.yml](../.github/workflows/ha-beta.yml).
- **Quand :** chaque lundi à 6 h 17, heure de Paris en hiver (7 h 17 en été : GitHub compte en heure UTC).
  Se relance à la main depuis *Actions*.
- **Ce qu'il fait :** la même vérification que [Vrai Home Assistant](#vrai-home-assistant), sur le code de `main`,
  mais avec la **prochaine version** de Home Assistant (image `beta`, qui est la version stable quand aucune bêta n'est en cours).
- **Où voir le résultat :** si quelque chose casse, une issue « Home Assistant bêta : Glass Cards à vérifier » s'ouvre
  (ou est mise à jour) avec le rapport et les captures. Elle se **ferme toute seule** quand tout repasse.
- **Quoi faire :** corriger avant de mettre à jour Home Assistant chez soi.

### Relecture quotidienne de la doc

- **Où elle tourne :** ce n'est pas un workflow GitHub mais une tâche programmée de Claude, dans le projet Claude du dépôt.
  Elle n'apparaît donc pas dans l'onglet *Actions*.
- **Quand :** chaque jour à 7 h 43, heure de Paris.
- **Ce qu'elle fait :** elle construit le site, lance `npm run coherence`, puis relit ce que les scripts ne savent pas
  vérifier : le README, les textes du site et les guides ([INSTALLATION.md](INSTALLATION.md), [CONTRIBUTING.md](../CONTRIBUTING.md), ce guide-ci),
  comparés aux fonctionnalités réelles.
- **Où voir le résultat :** un message dans le projet : « Rien à signaler », ou la liste des écarts avec une correction proposée.
- **Elle ne pousse jamais rien** : une PR n'est ouverte qu'après accord.

## Bon à savoir

- **Avant de fusionner une PR :** tout est vert en bas, l'aperçu Cloudflare est regardé, et le commentaire
  « Vrai Home Assistant » est lu, avant / après compris.
- **Durée de conservation :** les captures et démos jointes aux vérifications (*Artifacts*) sont gardées 30 jours.
- **Modifier un workflow :** un changement dans `.github/workflows/` ne s'applique qu'aux exécutions suivantes ;
  pour la release, seulement aux PR de release créées après lui.
- **PR depuis un fork :** *Vrai Home Assistant* ne s'y lance pas (il a besoin d'écrire la branche `captures-ha`).
- **Ajouter un automatisme :** décrivez-le ici, dans le tableau et dans sa section.
