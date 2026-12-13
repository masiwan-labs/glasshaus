# Tout ce qui tourne tout seul

Chaque vérification et chaque tâche automatique du projet : quand elle se lance, ce qu'elle fait, où voir son résultat
et que faire quand elle est rouge. Pour proposer une modification pas à pas, voir [CONTRIBUTING.md](../CONTRIBUTING.md).

## En un coup d'œil

| Automatisme | Quand | Où voir le résultat | Bloquant ? |
|---|---|---|---|
| [Titre de la PR](#titre-de-la-pr) | PR ouverte ou modifiée | en bas de la PR | oui |
| [Build et tests](#build-et-tests) | chaque PR, chaque fusion, la PR de release | en bas de la PR, et le résumé | oui |
| [Vrai Home Assistant](#vrai-home-assistant) | chaque PR, chaque fusion | commentaire « Vrai Home Assistant » | oui |
| [Règles HACS](#règles-hacs) | chaque PR, chaque fusion, chaque lundi (dépôt public seulement) | en bas de la PR | oui |
| [Aperçu Cloudflare](#aperçu-cloudflare) | chaque push | commentaire *Preview URL* | oui |
| [Release](#release) | chaque fusion | PR « chore(main): release x.y.z » et son commentaire ✅ / ❌ | à lire avant de publier |
| [Images du README](#images-du-readme) | fusion qui change le rendu ou une fiche | PR « chore: images du README à jour » (captures et galerie) | — |
| [Home Assistant bêta](#home-assistant-bêta) | chaque lundi, 6 h 17 (Paris, hiver) | issue, seulement si ça casse | — |
| [Relecture de la doc](#relecture-quotidienne-de-la-doc) | chaque jour, 7 h 43 (Paris) | message dans le projet Claude | — |

### Règles communes

- **Bloquant :** c'est une règle, pas un verrou : le dépôt privé gratuit n'a pas de protection de branche. On ne fusionne pas tant qu'une vérification est rouge.
- **Résumé :** chaque workflow écrit en haut de sa page d'exécution (onglet *Actions*) ce qu'il a fait et son résultat.
- **Nouveau push sur une PR :** la vérification en cours est annulée et relancée sur le nouveau code (jamais sur `main`).
- **Relancer à la main :** *Actions › (le workflow) › Run workflow* : possible pour *Vérifications*, *Règles HACS*, *Images du README* et *Home Assistant bêta*.
- **Fichiers :** workflows dans [.github/workflows](../.github/workflows), préparation commune (Node, dépendances, navigateur) dans [.github/actions/preparer](../.github/actions/preparer/action.yml), scripts longs dans [.github/scripts](../.github/scripts).

## Sur chaque pull request

### Titre de la PR

**À quoi il sert :** le titre d'une PR devient, après fusion, le message du commit sur `main` et une ligne du CHANGELOG.
Release Please lit son préfixe (`feat:`, `fix:`…) pour calculer le prochain numéro de version. Ce workflow refuse donc
un titre mal formé avant qu'il n'arrive sur `main`.

**Ce qu'il fait :** il lit le titre de la PR, vérifie son format avec l'action *semantic-pull-request*, puis écrit dans le résumé
« ✅ Titre valide » ou « ❌ Titre refusé », avec le format attendu. Il ne regarde pas le code.

- **Fichier :** [titre-pr.yml](../.github/workflows/titre-pr.yml)
- **Quand :** à l'ouverture d'une PR, à chaque changement de titre et à chaque push
- **Vérifie :** que le titre commence par `feat:`, `fix:`, `perf:`, `docs:`, `style:`, `refactor:`, `test:`, `ci:` ou `chore:`, suivi d'une description ([effet sur la version](../CONTRIBUTING.md#le-titre-de-la-pull-request))
- **Si c'est rouge :** corriger le titre de la PR : la vérification repasse toute seule

### Build et tests

**À quoi il sert :** s'assurer qu'une PR ne casse rien, sans Home Assistant : le code se construit, les types sont justes,
la documentation correspond au code, et chaque card s'affiche sans erreur dans un vrai navigateur. C'est la vérification
la plus rapide (quelques minutes) ; elle tourne avant tout le reste.

**Ce qu'il fait :**

1. prépare une machine neuve (Node, dépendances, Chrome) ;
2. construit tout, comme le fera la release ;
3. lance les contrôles du tableau ci-dessous, un par un ;
4. écrit le tableau ✅ / ❌ des étapes dans le résumé et garde les captures d'écran et la démo ;
5. sur la PR de release seulement, écrit le commentaire ✅ / ❌.

- **Fichier :** [verifications.yml](../.github/workflows/verifications.yml), tâche *Build et tests*
- **Quand :** à chaque PR et à chaque push dessus, après chaque fusion sur `main`, et sur la PR de release
- **Résultat :** en bas de la PR ; un tableau ✅ / ❌ des étapes dans le résumé ; captures et démo dans *Artifacts* (`apercu-captures-et-demo`, 30 jours)
- **Si c'est rouge :** ouvrir le détail : l'étape en ❌ dit quoi corriger. En local, `npm test` fait la même chose.

Une étape par contrôle. Toutes tournent, même si l'une échoue, pour voir tous les problèmes d'un coup :

| Étape | Ce qu'elle vérifie |
|---|---|
| Construction | `glasshaus.js`, les thèmes, le tableau de bord, la démo et le site se construisent |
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

**Ce qu'il fait** (une vingtaine de minutes) :

1. télécharge Home Assistant (Docker) et construit le site, comme l'aperçu Cloudflare ;
2. démarre un Home Assistant neuf avec des appareils fictifs et y fait les vérifications du tableau ci-dessous ;
3. écrit le rapport dans le résumé ;
4. publie les captures sur la branche `captures-ha` et les compare à celles de `main` ;
5. met à jour le commentaire « Vrai Home Assistant » de la PR.

- **Fichiers :** [verifications.yml](../.github/workflows/verifications.yml), tâche *Vrai Home Assistant* ; [scripts/vrai-ha.ts](../scripts/vrai-ha.ts) ; [publier-vrai-ha.sh](../.github/scripts/publier-vrai-ha.sh)
- **Quand :** à chaque PR ouverte depuis ce dépôt (pas depuis un fork : il doit écrire la branche `captures-ha`) et après chaque fusion sur `main`
- **Résultat :** le journal donne une ligne par étape et par vérification ; le commentaire « Vrai Home Assistant » de la PR, mis à jour à chaque push, donne le tableau complet, l'[avant / après](#avant--après-des-captures), toutes les captures et comment essayer la version chez soi
- **Si c'est rouge :** le commentaire liste les tests en échec et les textes illisibles, avec leur emplacement
- **En local :** `npm run site && npm run vrai-ha` (il faut Docker) ; `RAPIDE=1 npm run vrai-ha` ne teste qu'un thème, sans éditeur ni assistant

Les vérifications faites dans ce Home Assistant (image Docker `stable`) :

| Vérification | Détail |
|---|---|
| Installation | la version s'installe avec le bouton « Installer la version », comme chez vous |
| Chargement | les 4 thèmes Glasshaus et toutes les cards se chargent, sans card en erreur |
| Lisibilité | contraste de chaque texte (cards, fenêtres, menus, réglages, éditeur) avec ce qu'il y a vraiment derrière, dans 7 thèmes (Glasshaus, et celui de Home Assistant clair et sombre), mobile et PC. Sous 1,5 : illisible, la vérification échoue. Sous 3 : « à surveiller ». |
| Vraies actions | appui, glisser, +/−, lecture/pause, appui long, navigation : leur effet est vérifié dans Home Assistant |
| Éditeur et assistant | toutes les cards trouvées en cherchant « Glasshaus » dans « Ajouter une carte », l'éditeur visuel de chacune ouvert et enregistré, l'assistant de démarrage déroulé jusqu'au bout |

#### Avant / après des captures

- **Fichier :** [scripts/comparer-captures.ts](../scripts/comparer-captures.ts), lancé par *Vrai Home Assistant* sur une PR
- **Ce qu'il fait :** compare chaque capture de la PR avec celle de `main`. Celles qui ont changé de plus de 0,4 % sont montrées « avant | après », zones changées voilées de rouge.
- **Bloquant ? :** non : c'est une aide à la relecture. Vérifier que seul ce que la PR voulait changer a changé.
- **Où sont les images :** branche `captures-ha` : `main/` pour la référence, `pr-<numéro>/` pour chaque PR ouverte. Un seul commit, remplacé à chaque fois : ne pas la modifier à la main.
- **Reproductibles :** heure, soleil et animations sont figés : le même code donne les mêmes images. Une PR de documentation affiche « Aucune capture n'a changé ».

### Aperçu Cloudflare

**À quoi il sert :** voir et essayer la PR pour de vrai, avant de la fusionner : sur son téléphone, ou dans son propre Home Assistant.

**Ce qu'il fait :** à chaque push, Cloudflare récupère la branche, lance `npm run site` et publie le résultat (site, démo,
fichiers à installer) à une adresse propre à la branche.

- **Fichier :** [wrangler.jsonc](../wrangler.jsonc). Ce n'est pas un workflow GitHub : Cloudflare (*Workers Builds*) construit le site avec `npm run site`.
- **Quand :** à chaque push sur une branche, et après chaque fusion sur `main`
- **Résultat :** sur une PR, une adresse d'aperçu (commentaire *Preview URL*, contrôle *Workers Builds*) ; sur `main`, le site en ligne
- **À quoi ça sert :** juger le rendu sur téléphone, et [essayer la PR dans son Home Assistant](../CONTRIBUTING.md#essayer-une-pr-sur-son-home-assistant) (chaque aperçu sert les fichiers du dossier `/ha/`)

### Règles HACS

**À quoi il sert :** garantir que Glasshaus reste installable depuis le *Marketplace* de Home Assistant (HACS intégré).

**Ce qu'il fait :** l'action officielle de HACS lit le dépôt comme le ferait le Marketplace, et vérifie ce qu'il exige
pour une bibliothèque de cards : [hacs.json](../hacs.json), une release qui contient `glasshaus.js`, la licence, la description,
les sujets (*topics*) et les images du README.

- **Fichier :** [.github/workflows/hacs.yml](../.github/workflows/hacs.yml)
- **Quand :** chaque PR, chaque fusion sur `main`, et chaque lundi. Ignoré tant que le dépôt est privé, car HACS ne lit que les dépôts publics.
- **Si c'est rouge :** le message de l'action nomme la règle non respectée ; la plupart se corrigent dans *Settings* du dépôt (description, sujets, issues activées).

## Après une fusion sur `main`

*Build et tests* et *Vrai Home Assistant* tournent sur `main` (les captures deviennent la nouvelle référence),
Cloudflare met le site à jour, et les deux workflows ci-dessous se lancent.

### Release

**À quoi il sert :** publier une nouvelle version sans rien faire à la main. Il tient à jour une PR « release » qui
rassemble tout ce qui a été fusionné depuis la dernière version ; fusionner cette PR publie la version.

**Ce qu'il fait :** à chaque fusion sur `main`, il lance les trois tâches ci-dessous. La première tourne toujours ;
la deuxième seulement tant que la version n'est pas publiée ; la troisième seulement quand elle vient de l'être.

- **Fichiers :** [release.yml](../.github/workflows/release.yml), avec [release-please-config.json](../release-please-config.json)
- **Résultat :** la PR « chore(main): release x.y.z » et son commentaire ✅ / ❌ ; le résumé dit ce qui a été fait
- **À faire :** ne fusionner la PR de release que sur un ✅. Détails : [Les versions](../CONTRIBUTING.md#les-versions).

Trois tâches, dans l'ordre :

| Tâche | Ce qu'elle fait |
|---|---|
| Préparer la version | Release Please crée ou met à jour la PR « chore(main): release x.y.z » : numéro calculé depuis les titres des PR, `CHANGELOG.md`, numéro dans `package.json`, `src/version.ts` et le README |
| Vérifier la PR de release | GitHub ne lance aucune vérification sur une PR créée par un workflow : cette tâche y lance *Build et tests*, qui finit par le commentaire « ✅ Version x.y.z vérifiée : prête à publier » ou « ❌ ne pas publier », avec les captures. *Vrai Home Assistant* n'y tourne pas : il a déjà tourné sur `main`, qui a le même code. |
| Joindre les fichiers à la release | quand la PR de release est fusionnée : construit depuis le commit de la release et joint `glasshaus.js`, `glasshaus-themes.yaml`, `glasshaus-dashboard.yaml`, `entites.txt` et `glasshaus-demo.html` |

### Images du README

**À quoi il sert :** garder les images du README et sa galerie des cards fidèles au code actuel, sans rien refaire à la main.
Une nouvelle card apparaît ainsi dans la galerie, avec sa capture, juste après la fusion de sa PR.

**Ce qu'il fait :**

1. ouvre la démo dans Chrome et refait chaque capture, et la vignette de chaque card (animée si elle a un geste) ;
2. regénère la mosaïque des cards du README depuis leurs fiches (vignettes groupées par usage, liens vers les pages du site) ;
3. compare avec le dépôt : si rien n'a changé, il s'arrête ;
4. sinon, propose les nouvelles images et la galerie dans une PR.

- **Fichier :** [images-readme.yml](../.github/workflows/images-readme.yml)
- **Quand :** après une fusion qui touche `src/` (dont les fiches des cards), `demo/`, `themes/`, `dashboard/` ou les scripts des images et de la galerie
- **À faire :** regarder les images et la galerie dans *Files changed*, puis fusionner. Cette PR ne change pas le numéro de version.

## Selon un horaire

### Home Assistant bêta

**À quoi il sert :** prévenir une casse avant qu'elle n'arrive chez vous. Home Assistant sort une nouvelle version chaque
mois, avec une bêta une semaine avant : ce workflow essaie les cards sur cette bêta.

**Ce qu'il fait :** les mêmes étapes que [Vrai Home Assistant](#vrai-home-assistant), avec l'image `beta` au lieu de `stable` (la stable quand aucune bêta n'est en cours)
et sans comparaison de captures ; puis il ouvre, met à jour ou ferme l'issue selon le résultat.

- **Fichier :** [ha-beta.yml](../.github/workflows/ha-beta.yml)
- **Quand :** chaque lundi à 6 h 17, heure de Paris en hiver (7 h 17 en été : GitHub compte en UTC)
- **Résultat :** si quelque chose casse, l'issue « Home Assistant bêta : Glasshaus à vérifier » s'ouvre ou se met à jour avec le rapport et les captures. Elle se ferme toute seule quand tout repasse.
- **À faire :** corriger avant de mettre à jour Home Assistant chez soi

### Relecture quotidienne de la doc

**À quoi elle sert :** repérer ce que les scripts ne savent pas vérifier, par exemple une phrase du README qui décrit
un ancien comportement.

- **Où :** une tâche programmée de Claude, dans le projet Claude du dépôt (absente de l'onglet *Actions*)
- **Quand :** chaque jour à 7 h 43, heure de Paris
- **Ce qu'elle fait :** construit le site, lance `npm run coherence`, puis compare le README, les textes du site et les guides aux fonctionnalités réelles
- **Résultat :** un message dans le projet : « Rien à signaler », ou les écarts avec une correction proposée. Elle ne pousse jamais rien sans accord.

## Bon à savoir

- **Avant de fusionner une PR :** tout est vert en bas, l'aperçu Cloudflare est regardé, et l'avant / après du commentaire « Vrai Home Assistant » est compris
- **Modèle de PR :** [pull_request_template.md](../.github/pull_request_template.md) : une liste à cocher, un pense-bête que rien ne vérifie
- **Durée de conservation :** captures et démos jointes aux vérifications (*Artifacts*) : 30 jours
- **Modifier un workflow :** le changement ne s'applique qu'aux exécutions suivantes
- **Ajouter un automatisme :** le décrire ici, dans le tableau du début et dans sa propre section
