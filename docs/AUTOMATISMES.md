# Tout ce qui tourne tout seul

Chaque vérification et chaque tâche automatique du projet : quand elle se lance, ce qu'elle fait, où voir son résultat
et que faire quand elle est rouge. Pour proposer une modification pas à pas, voir [CONTRIBUTING.md](../CONTRIBUTING.md).

## En un coup d'œil

| Automatisme | Quand | Où voir le résultat | Bloquant ? |
|---|---|---|---|
| [Titre de la PR](#titre-de-la-pr) | PR ouverte ou modifiée | en bas de la PR | oui |
| [Build et tests](#build-et-tests) | chaque PR, chaque fusion, la PR de release | en bas de la PR, et le résumé | oui |
| [Vrai Home Assistant](#vrai-home-assistant) | chaque PR, chaque fusion | commentaire « Vrai Home Assistant » | oui |
| [Aperçu Cloudflare](#aperçu-cloudflare) | chaque push | commentaire *Preview URL* | oui |
| [Release](#release) | chaque fusion | PR « chore(main): release x.y.z » et son commentaire ✅ / ❌ | à lire avant de publier |
| [Images du README](#images-du-readme) | fusion qui change le rendu | PR « chore: images du README à jour » | — |
| [Home Assistant bêta](#home-assistant-bêta) | chaque lundi, 6 h 17 (Paris, hiver) | issue, seulement si ça casse | — |
| [Relecture de la doc](#relecture-quotidienne-de-la-doc) | chaque jour, 7 h 43 (Paris) | message dans le projet Claude | — |

### Règles communes

| | |
|---|---|
| **Bloquant** | C'est une règle, pas un verrou : le dépôt privé gratuit n'a pas de protection de branche. On ne fusionne pas tant qu'une vérification est rouge. |
| **Résumé** | Chaque workflow écrit en haut de sa page d'exécution (onglet *Actions*) ce qu'il a fait et son résultat. |
| **Nouveau push sur une PR** | La vérification en cours est annulée et relancée sur le nouveau code (jamais sur `main`). |
| **Relancer à la main** | *Actions › (le workflow) › Run workflow* : possible pour *Vérifications*, *Images du README* et *Home Assistant bêta*. |
| **Fichiers** | Workflows dans [.github/workflows](../.github/workflows), préparation commune (Node, dépendances, navigateur) dans [.github/actions/preparer](../.github/actions/preparer/action.yml), scripts longs dans [.github/scripts](../.github/scripts). |

## Sur chaque pull request

### Titre de la PR

**À quoi il sert :** le titre d'une PR devient, après fusion, le message du commit sur `main` et une ligne du CHANGELOG.
Release Please lit son préfixe (`feat:`, `fix:`…) pour calculer le prochain numéro de version. Ce workflow refuse donc
un titre mal formé avant qu'il n'arrive sur `main`.

**Ce qu'il fait :** il lit le titre de la PR, vérifie son format avec l'action *semantic-pull-request*, puis écrit dans le résumé
« ✅ Titre valide » ou « ❌ Titre refusé », avec le format attendu. Il ne regarde pas le code.

| | |
|---|---|
| **Fichier** | [titre-pr.yml](../.github/workflows/titre-pr.yml) |
| **Quand** | à l'ouverture d'une PR, à chaque changement de titre et à chaque push |
| **Vérifie** | que le titre commence par `feat:`, `fix:`, `perf:`, `docs:`, `style:`, `refactor:`, `test:`, `ci:` ou `chore:`, suivi d'une description. Ce type décide du prochain numéro de version ([détails](../CONTRIBUTING.md#le-titre-de-la-pull-request)). |
| **Si c'est rouge** | corriger le titre de la PR : la vérification repasse toute seule |

### Build et tests

**À quoi il sert :** s'assurer qu'une PR ne casse rien, sans Home Assistant : le code se construit, les types sont justes,
la documentation correspond au code, et chaque card s'affiche sans erreur dans un vrai navigateur. C'est la vérification
la plus rapide (quelques minutes) ; elle tourne avant tout le reste.

**Ce qu'il fait :** il prépare une machine neuve (Node, dépendances, Chrome), construit tout comme le fera la release,
puis lance les contrôles ci-dessous un par un. À la fin, il écrit le tableau des étapes dans le résumé, garde les captures
d'écran et la démo, et, sur la PR de release seulement, écrit le commentaire ✅ / ❌.

| | |
|---|---|
| **Fichier** | [verifications.yml](../.github/workflows/verifications.yml), tâche *Build et tests* |
| **Quand** | à chaque PR et à chaque push dessus, après chaque fusion sur `main`, et sur la PR de release |
| **Résultat** | en bas de la PR ; un tableau ✅ / ❌ des étapes dans le résumé ; captures et démo dans *Artifacts* (`apercu-captures-et-demo`, 30 jours) |
| **Si c'est rouge** | ouvrir le détail : l'étape en ❌ dit quoi corriger. En local, `npm test` fait la même chose. |

Une étape par contrôle. Toutes tournent, même si l'une échoue, pour voir tous les problèmes d'un coup :

| Étape | Ce qu'elle vérifie |
|---|---|
| Construction | `glass-cards.js`, les thèmes, le tableau de bord, la démo et le site se construisent |
| Syntaxe, modules et version | le fichier assemblé est valide et porte le bon numéro de version |
| Types TypeScript | `tsc` ne trouve aucune erreur de type |
| Cohérence doc ↔ code | chaque card a sa fiche et son éditeur ; exemples et configurateur n'utilisent que des options qui existent ; captures et liens valides ; nombres de cards et de vues justes. En local : `npm run coherence`. |
| Démo dans Chrome | 7 vues × 3 thèmes × mobile et desktop, sans erreur JavaScript ni card vide ; un panneau de détails, l'assistant et chaque éditeur visuel s'ouvrent |
| Chaque card seule | sa configuration par défaut et les cas de `src/cards/<card>/test.ts`, dans les 3 thèmes |
| Commande « nouvelle-card » | essayée sur une copie du projet |

### Vrai Home Assistant

**À quoi il sert :** la démo de *Build et tests* imite Home Assistant ; celui-ci utilise le vrai. Il attrape ce que la démo ne
peut pas voir : une card qui ne se charge pas dans Home Assistant, un texte illisible sur un vrai fond, une action sans effet,
un éditeur qui ne s'enregistre pas. Il produit aussi les captures de l'avant / après.

**Ce qu'il fait, dans l'ordre :** il télécharge Home Assistant (Docker) et construit le site, comme l'aperçu Cloudflare ;
il démarre un Home Assistant neuf avec des appareils fictifs et y fait les vérifications ci-dessous ; il écrit le rapport
dans le résumé ; il publie les captures sur la branche `captures-ha`, les compare à celles de `main` et met à jour le
commentaire « Vrai Home Assistant » de la PR. Il dure une vingtaine de minutes.

| | |
|---|---|
| **Fichiers** | [verifications.yml](../.github/workflows/verifications.yml), tâche *Vrai Home Assistant* ; [scripts/vrai-ha.ts](../scripts/vrai-ha.ts) ; [publier-vrai-ha.sh](../.github/scripts/publier-vrai-ha.sh) |
| **Quand** | à chaque PR ouverte depuis ce dépôt (pas depuis un fork : il doit écrire la branche `captures-ha`) et après chaque fusion sur `main` |
| **Résultat** | le journal donne une ligne par étape et par vérification ; le commentaire « Vrai Home Assistant » de la PR, mis à jour à chaque push, donne le tableau complet, l'[avant / après](#avant--après-des-captures), toutes les captures et comment essayer la version chez soi |
| **Si c'est rouge** | le commentaire liste les tests en échec et les textes illisibles, avec leur emplacement |
| **En local** | `npm run site && npm run vrai-ha` (il faut Docker) ; `RAPIDE=1 npm run vrai-ha` ne teste qu'un thème, sans éditeur ni assistant |

Il lance un Home Assistant neuf (image Docker `stable`) avec des appareils fictifs, puis :

| Vérification | Détail |
|---|---|
| Installation | la version s'installe avec le bouton « Installer la version », comme chez vous |
| Chargement | les 4 thèmes Glass et toutes les cards se chargent, sans card en erreur |
| Lisibilité | contraste de chaque texte (cards, fenêtres, menus, réglages, éditeur) avec ce qu'il y a vraiment derrière, dans 7 thèmes (Glass, et celui de Home Assistant clair et sombre), mobile et PC. Sous 1,5 : illisible, la vérification échoue. Sous 3 : « à surveiller ». |
| Vraies actions | appui, glisser, +/−, lecture/pause, appui long, navigation : leur effet est vérifié dans Home Assistant |
| Éditeur et assistant | toutes les cards trouvées en cherchant « Glass » dans « Ajouter une carte », l'éditeur visuel de chacune ouvert et enregistré, l'assistant de démarrage déroulé jusqu'au bout |

#### Avant / après des captures

| | |
|---|---|
| **Fichier** | [scripts/comparer-captures.ts](../scripts/comparer-captures.ts), lancé par *Vrai Home Assistant* sur une PR |
| **Ce qu'il fait** | compare chaque capture de la PR avec celle de `main`. Celles qui ont changé de plus de 0,4 % sont montrées « avant \| après », zones changées voilées de rouge. |
| **Bloquant ?** | non : c'est une aide à la relecture. Vérifier que seul ce que la PR voulait changer a changé. |
| **Où sont les images** | branche `captures-ha` : `main/` pour la référence, `pr-<numéro>/` pour chaque PR ouverte. Un seul commit, remplacé à chaque fois : ne pas la modifier à la main. |
| **Reproductibles** | heure, soleil et animations sont figés : le même code donne les mêmes images. Une PR de documentation affiche « Aucune capture n'a changé ». |

### Aperçu Cloudflare

**À quoi il sert :** voir et essayer la PR pour de vrai, avant de la fusionner : sur son téléphone, ou dans son propre Home Assistant.

**Ce qu'il fait :** à chaque push, Cloudflare récupère la branche, lance `npm run site` et publie le résultat (site, démo,
fichiers à installer) à une adresse propre à la branche.

| | |
|---|---|
| **Fichier** | [wrangler.jsonc](../wrangler.jsonc). Ce n'est pas un workflow GitHub : Cloudflare (*Workers Builds*) construit le site avec `npm run site`. |
| **Quand** | à chaque push sur une branche, et après chaque fusion sur `main` |
| **Résultat** | sur une PR, une adresse d'aperçu (commentaire *Preview URL*, contrôle *Workers Builds*) ; sur `main`, le site en ligne |
| **À quoi ça sert** | juger le rendu sur téléphone, et [essayer la PR dans son Home Assistant](../CONTRIBUTING.md#essayer-une-pr-sur-son-home-assistant) (chaque aperçu sert les fichiers du dossier `/ha/`) |

## Après une fusion sur `main`

*Build et tests* et *Vrai Home Assistant* tournent sur `main` (les captures deviennent la nouvelle référence),
Cloudflare met le site à jour, et les deux workflows ci-dessous se lancent.

### Release

**À quoi il sert :** publier une nouvelle version sans rien faire à la main. Il tient à jour une PR « release » qui
rassemble tout ce qui a été fusionné depuis la dernière version ; fusionner cette PR publie la version.

**Ce qu'il fait :** à chaque fusion sur `main`, il lance les trois tâches ci-dessous. La première tourne toujours ;
la deuxième seulement tant que la version n'est pas publiée ; la troisième seulement quand elle vient de l'être.

| | |
|---|---|
| **Fichiers** | [release.yml](../.github/workflows/release.yml), avec [release-please-config.json](../release-please-config.json) |
| **Résultat** | la PR « chore(main): release x.y.z » et son commentaire ✅ / ❌ ; le résumé dit ce qui a été fait |
| **À faire** | ne fusionner la PR de release que sur un ✅. Détails : [Les versions](../CONTRIBUTING.md#les-versions). |

Trois tâches, dans l'ordre :

| Tâche | Ce qu'elle fait |
|---|---|
| Préparer la version | Release Please crée ou met à jour la PR « chore(main): release x.y.z » : numéro calculé depuis les titres des PR, `CHANGELOG.md`, numéro dans `package.json`, `src/version.ts` et le README |
| Vérifier la PR de release | GitHub ne lance aucune vérification sur une PR créée par un workflow : cette tâche y lance *Build et tests*, qui finit par le commentaire « ✅ Version x.y.z vérifiée : prête à publier » ou « ❌ ne pas publier », avec les captures. *Vrai Home Assistant* n'y tourne pas : il a déjà tourné sur `main`, qui a le même code. |
| Joindre les fichiers à la release | quand la PR de release est fusionnée : construit depuis le commit de la release et joint `glass-cards.js`, `glass-themes.yaml`, `glass-dashboard.yaml`, `entites.txt` et `glass-cards-demo.html` |

### Images du README

**À quoi il sert :** garder les images du README fidèles au rendu actuel, sans les refaire à la main.

**Ce qu'il fait :** il ouvre la démo dans Chrome, refait chaque capture et l'animation, puis compare avec les images
du dépôt. Si rien n'a changé, il s'arrête ; sinon, il propose les nouvelles images dans une PR.

| | |
|---|---|
| **Fichier** | [images-readme.yml](../.github/workflows/images-readme.yml) |
| **Quand** | après une fusion qui touche `src/`, `demo/`, `themes/`, `dashboard/` ou `scripts/build-images.ts` |
| **Ce qu'il fait** | régénère les images du README (`npm run images`). Si elles ont changé, ouvre ou met à jour la PR « chore: images du README à jour ». L'animation n'est mise à jour qu'avec les captures. |
| **À faire** | regarder les images dans *Files changed*, puis fusionner. Cette PR ne change pas le numéro de version. |

## Selon un horaire

### Home Assistant bêta

**À quoi il sert :** prévenir une casse avant qu'elle n'arrive chez vous. Home Assistant sort une nouvelle version chaque
mois, avec une bêta une semaine avant : ce workflow essaie les cards sur cette bêta.

**Ce qu'il fait :** les mêmes étapes que [Vrai Home Assistant](#vrai-home-assistant), avec l'image `beta` au lieu de `stable`
et sans comparaison de captures ; puis il ouvre, met à jour ou ferme l'issue selon le résultat.

| | |
|---|---|
| **Fichier** | [ha-beta.yml](../.github/workflows/ha-beta.yml) |
| **Quand** | chaque lundi à 6 h 17, heure de Paris en hiver (7 h 17 en été : GitHub compte en UTC) |
| **Ce qu'il fait** | le test [Vrai Home Assistant](#vrai-home-assistant) sur `main`, avec la **prochaine** version de Home Assistant (image `beta`, qui est la stable quand aucune bêta n'est en cours) |
| **Résultat** | si quelque chose casse, l'issue « Home Assistant bêta : Glass Cards à vérifier » s'ouvre ou se met à jour avec le rapport et les captures. Elle se ferme toute seule quand tout repasse. |
| **À faire** | corriger avant de mettre à jour Home Assistant chez soi |

### Relecture quotidienne de la doc

**À quoi elle sert :** repérer ce que les scripts ne savent pas vérifier, par exemple une phrase du README qui décrit
un ancien comportement.

| | |
|---|---|
| **Où** | une tâche programmée de Claude, dans le projet Claude du dépôt (absente de l'onglet *Actions*) |
| **Quand** | chaque jour à 7 h 43, heure de Paris |
| **Ce qu'elle fait** | construit le site, lance `npm run coherence`, puis compare le README, les textes du site et les guides aux fonctionnalités réelles |
| **Résultat** | un message dans le projet : « Rien à signaler », ou les écarts avec une correction proposée. Elle ne pousse jamais rien sans accord. |

## Bon à savoir

| | |
|---|---|
| **Avant de fusionner une PR** | tout est vert en bas, l'aperçu Cloudflare est regardé, et l'avant / après du commentaire « Vrai Home Assistant » est compris |
| **Modèle de PR** | [pull_request_template.md](../.github/pull_request_template.md) : une liste à cocher, un pense-bête que rien ne vérifie |
| **Durée de conservation** | captures et démos jointes aux vérifications (*Artifacts*) : 30 jours |
| **Modifier un workflow** | le changement ne s'applique qu'aux exécutions suivantes |
| **Ajouter un automatisme** | le décrire ici, dans le tableau du début et dans sa propre section |
