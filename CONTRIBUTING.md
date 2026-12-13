# Contribuer à Glass Cards

Merci de votre intérêt ! Ce guide explique comment proposer une modification, comment elle est
vérifiée, et comment elle finit dans une version publiée. Toutes les vérifications et tâches automatiques
(quand elles tournent, où voir leur résultat, quoi faire quand elles sont rouges) sont détaillées dans
[docs/AUTOMATISMES.md](docs/AUTOMATISMES.md).

## Le circuit en un coup d'œil

```mermaid
flowchart TD
    A["Branche depuis main<br/>feat/…, fix/…, docs/…"] --> B["Modifier les sources<br/>puis npm test"]
    B --> C["Pull request vers main<br/>titre feat: / fix: / docs: …"]
    C --> D{"Vérifications automatiques<br/>titre · build · test navigateur<br/>+ lien d'aperçu Cloudflare"}
    D -- "❌ échec" --> B
    D -- "✅ vert" --> E["Relecture et<br/>Squash and merge"]
    E --> F["Release Please met à jour<br/>la PR « release x.y.z »<br/>+ commentaire ✅ prête à publier"]
    E --> G["Démo de main<br/>mise à jour en ligne"]
    F -- "quand la version est jugée stable" --> H["Fusion de la PR de release"]
    H --> I["Tag vx.y.z + release GitHub<br/>glass-cards.js, thèmes, tableau de bord, démo"]
```

| Étape | Qui | Quoi |
|---|---|---|
| 1. Modifier | contributeur | une branche, les sources, `npm test` |
| 2. Proposer | contributeur | une pull request vers `main`, titre au bon format |
| 3. Vérifier | automatique | titre, build, test de la démo dans Chrome, lien d'aperçu |
| 4. Valider | propriétaire | regarde l'aperçu, relit, *Squash and merge* |
| 5. Préparer la version | automatique | PR de release : numéro, CHANGELOG, commentaire ✅ / ❌ |
| 6. Publier | propriétaire | fusionne la PR de release : tag et release GitHub |

## Votre première contribution, pas à pas

### 1. Préparer son poste

Il faut [Node.js](https://nodejs.org) 22.18 ou plus récent (il lance directement les scripts TypeScript) et Git.

```bash
git clone https://github.com/masiwanaitahmed-glitch/ha-glass-cards.git
cd ha-glass-cards
npm install
npx playwright install chromium   # navigateur utilisé par les tests
```

### 2. Créer une branche

```bash
git switch -c feat/carte-personnes   # ou fix/…, docs/…
```

Personne ne pousse directement sur `main`.

### 3. Modifier et voir le résultat

| Pour changer… | Modifier | |
|---|---|---|
| une card | `src/cards/<card>/` | un dossier par card : son code (`.ts`), sa fiche (`fiche.ts`), ses tests (`test.ts`) |
| la description, l'exemple, la capture d'une card | `src/cards/<card>/fiche.ts` | sa page et sa vignette sur le site en sont générées |
| sa place dans le configurateur du site | `src/cards/<card>/fiche.ts` | champ `configurateur` |
| les tests d'une card | `src/cards/<card>/test.ts` | cas affichés dans les 3 thèmes |
| les options d'une card | son éditeur visuel | leur documentation en est générée |
| un panneau de détails | `src/details/popup.ts` | |
| les styles communs, animations | `src/socle/styles.ts` | |
| l'éditeur visuel | `src/socle/editeur.ts` | schémas `ha-form` et libellés |
| les couleurs des thèmes | `scripts/build-themes.ts` | |
| le tableau de bord « Maison » | `dashboard/dashboard.ts` | |
| les fausses données de la démo | `demo/demo.js` | ou le champ `demo` de la fiche d'une card |
| le site vitrine | `site/` | `card.html` : le gabarit des pages de cards |

Lancez `npm run build`, puis ouvrez `demo/index.html` dans un navigateur. Après chaque modification,
relancez `npm run build` et rechargez la page. `npm run site` construit aussi le site complet dans `_site/`.

**Les fichiers construits ne sont jamais committés** : `dist/glass-cards.js`, `themes/glass-themes.yaml`,
`dashboard/glass-dashboard.yaml`, `dashboard/entites.txt`, la démo en un fichier (`demo/glass-cards-demo.html`,
`demo/glass-cards-editeur.html`, `demo/icons.js`, `demo/themes.js`, `demo/dashboard.js`, `demo/entites-cards.js`)
et les pages des cards du site. Ils sont ignorés par git (`.gitignore`) et construits là où il faut :
en local par `npm run build`, à chaque vérification de PR, à la release (fichiers joints) et par Cloudflare pour le site.
Ainsi, deux pull requests ne se marchent jamais dessus à cause d'un fichier généré.

### 4. Ajouter une nouvelle card

Une seule commande crée tout ce qu'il faut, dans un seul dossier :

```bash
npm run nouvelle-card                     # pose quelques questions
# ou directement :
npm run nouvelle-card -- personnes --nom "Personnes" --description "Qui est à la maison" --domaine person
```

| Créé | Pour quoi |
|---|---|
| `src/cards/personnes/personnes.ts` | la card, qui fonctionne déjà : icône, nom et état d'une entité, appui court et appui long ; son éditeur visuel est dedans (`static get editeur`) |
| `src/cards/personnes/fiche.ts` | sa fiche : nom, description, exemple, captures, réglages du configurateur du site, et une fausse entité pour la démo si elle n'en a aucune du type choisi |
| `src/cards/personnes/test.ts` | ses cas de test, affichés dans les 3 thèmes par `npm test` |

**Aucun fichier commun n'est modifié** : au build, chaque dossier de `src/cards/` est trouvé tout seul
(voir `src/catalogue.ts`). Sa fiche lui donne sa place dans Home Assistant (« Ajouter une carte »),
sa page avec toutes ses options et sa vignette sur le site, et sa place dans le configurateur.
Deux pull requests qui ajoutent chacune une card peuvent donc être fusionnées dans n'importe quel ordre.

Il reste à :

1. dessiner la card dans `src/cards/personnes/personnes.ts` (les endroits à revoir sont marqués « À FAIRE ») ;
2. compléter ses cas de test, et sa fiche (description, exemple, notes, capture, `ordre` pour sa place dans les listes) ;
3. si besoin, la placer dans `dashboard/dashboard.ts` (tableau de bord « Maison »), ce qui la fait
   aussi entrer dans le test des vues.

Options : `--essai` montre ce qui serait fait sans rien écrire, `--sans-build` ne reconstruit pas,
et `npm run nouvelle-card -- --retirer personnes` supprime le dossier de la card.

Une card peut tenir en plusieurs fichiers `.ts` dans son dossier (voir `src/cards/setup/`) : ils s'importent entre eux,
et tous ceux qui ne sont ni `fiche.ts` ni `test.ts` sont assemblés dans `glass-cards.js`.

Un cas de test ressemble à ceci (les entités sont celles de `demo/demo.js` et du champ `demo` de la fiche) :

```ts
export default [
  { nom: 'présent', config: { entity: 'person.masiwan' }, contient: ['Masiwan'] },
  { nom: 'sans entité', config: {}, erreur: 'entité' },   // la configuration doit être refusée
];
```

### Comment une card est écrite

Le code est en **TypeScript**, et chaque card est un composant **[Lit](https://lit.dev)** qui hérite de `GlassBase`
(`src/socle/base.ts`). Lit est inclus dans `glass-cards.js` : rien à installer dans Home Assistant.
esbuild assemble tout en un seul fichier (`scripts/lib/bundle.ts`) ; `tsc` vérifie seulement les types (`npm run types`).

- `template()` renvoie le contenu avec `` html`…` `` : le texte venant de Home Assistant y est **échappé automatiquement**.
- `css()` renvoie le style propre à la card (il peut dépendre de sa configuration) ; les styles communs sont dans `src/socle/styles.ts`.
- `watched()` liste les entités suivies : la card ne se redessine que quand l'une d'elles change.
- Appui court et appui long : `${this.appui(entité, tap_action, hold_action)}` sur l'élément ; les autres
  événements s'écrivent `@click=${…}`. Les directives communes (appui, curseur à glisser…) sont dans `src/socle/lit.ts`.

### 5. Les images du README

Elles sont générées depuis la démo par `npm run images` (`scripts/build-images.ts`, il faut `ffmpeg`
pour l'animation) : ne les modifiez pas à la main. Après chaque fusion qui change le rendu, une PR
automatique « chore: images du README à jour » propose les nouvelles images.

### 6. Vérifier

```bash
npm run coherence   # en quelques secondes : documentation, site et code d'accord
npm run types   # vérification des types TypeScript (tsc), en quelques secondes
npm test   # construit tout, puis : syntaxe, modules, version, types, cohérence, la démo dans Chrome
           # (7 vues × 3 thèmes × mobile et desktop), chaque card seule et ses cas de test, et « nouvelle-card »
```

### 7. Proposer la pull request

```bash
git add -A
git commit -m "feat: carte personnes"
git push -u origin feat/carte-personnes
```

Puis ouvrez la pull request vers `main` sur GitHub et remplissez le modèle proposé.

## Le titre de la pull request

Il suit le format [Conventional Commits](https://www.conventionalcommits.org/fr/) et décide du
prochain numéro de version. Une vérification refuse un titre mal formé.

| Préfixe | Quand | Effet sur la version |
|---|---|---|
| `feat:` | nouvelle card, nouvelle option | version mineure (0.1.0 → 0.2.0) |
| `fix:` | correction de bug | correctif (0.1.0 → 0.1.1) |
| `perf:` `docs:` | performances, documentation | correctif ou rien |
| `refactor:` `style:` `test:` `ci:` `chore:` | interne | aucune release |

Un changement incompatible (une option renommée, par exemple) s'écrit `feat!:` ;
tant que le projet est en 0.x, il donne une version mineure.

Le titre devient le message du commit sur `main` et une ligne du CHANGELOG : écrivez-le en français,
pour un utilisateur (« feat: carte personnes avec photo et lieu »).

## Ce qui est vérifié sur votre pull request

En résumé ci-dessous ; le détail de chaque vérification, et de ce qui tourne après la fusion ou selon un horaire,
est dans [docs/AUTOMATISMES.md](docs/AUTOMATISMES.md).

- **Titre de la PR** : format Conventional Commits.
- **Build et tests** : installation propre, construction de `glass-cards.js`, de la démo et du site, syntaxe et version cohérentes,
  puis la démo ouverte dans Chrome en mobile et en desktop : 7 vues × 3 thèmes, sans erreur JavaScript
  ni card vide, et un panneau de détails ouvert ; puis chaque card seule, avec sa configuration par défaut
  et les cas de `src/cards/<card>/test.ts`, dans les 3 thèmes ; enfin la commande `nouvelle-card`, essayée sur une copie du projet. Le résumé s'affiche sur la page de la vérification ;
  les **44 captures d'écran** et la démo sont téléchargeables dans *Artifacts*.
- **Cohérence documentation ↔ code** (`npm run coherence`) : chaque card du code a sa fiche et son
  éditeur visuel, les exemples et le configurateur n'utilisent que des options qui existent, les captures existent,
  aucun texte ne parle d'une card disparue ni d'un mauvais nombre de cards ou de vues, et aucun lien vers un
  fichier du dépôt n'est cassé ni ne vise un fichier généré. Le message dit quoi corriger.
- **Vrai Home Assistant** (`npm run site && npm run vrai-ha`, avec Docker) : un Home Assistant neuf avec des appareils
  fictifs installe votre version par son bouton « Installer la version », affiche chaque card sans erreur, mesure la
  **lisibilité** de chaque texte (cards, fenêtres, menus, réglages, éditeur) dans 7 thèmes (Glass, et celui de Home Assistant,
  clair et sombre), en mobile et sur PC, fait de **vraies actions** (appui, glisser, +/−, lecture, appui long, navigation)
  et vérifie leur effet, retrouve toutes les cards en cherchant « Glass », ouvre et enregistre l'éditeur visuel de chacune,
  et déroule l'assistant de démarrage. Le commentaire « Vrai Home Assistant » de la PR montre le résultat, les captures
  qui ont **changé par rapport à `main`** (avant | après, zones changées voilées de rouge) et toutes les autres.
  Chaque lundi, le même test tourne sur la **bêta** de Home Assistant et ouvre une issue si quelque chose casse.
- **Aperçu Cloudflare** : un commentaire avec une adresse (*Preview URL*) qui ouvre la démo de votre
  branche, mise à jour à chaque push. Pratique pour juger le rendu sur téléphone.

## Essayer une PR sur son Home Assistant

Pour les contributeurs : un bouton dans Home Assistant installe la version d'une PR (ou celle de `main`) sans copier de fichier.
Il télécharge depuis le site `glass-cards.js`, les thèmes et un petit **chargeur** (`/ha/` de chaque aperçu Cloudflare), puis recharge les thèmes.
Le chargeur, déclaré une fois comme ressource, charge toujours la version installée : plus de `?v=` à changer.

**Une seule fois :**

1. Avec *File editor*, créez le dossier `/homeassistant/packages` et, dedans, le fichier **`glass_cards.yaml`** avec le contenu
   de [ha/glass_cards.yaml](ha/glass_cards.yaml). Le **tiret bas est obligatoire** : Home Assistant refuse `glass-cards.yaml`
   (*Outils de développement › YAML › Vérifier la configuration* affiche alors « invalid slug »).
2. Dans `/homeassistant/configuration.yaml`, ajoutez sous `homeassistant:` (créez la ligne si elle n'existe pas) :
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
3. Faites un **vrai redémarrage** : *Paramètres › Système › ⏻ › Redémarrer Home Assistant* (« Recharger rapidement » ne lit pas un nouveau package).
4. Ajoutez une carte *Entités* :
   ```yaml
   type: entities
   title: Glass Cards
   entities:
     - input_text.glass_cards_adresse
     - script.glass_cards_installer
     - script.glass_cards_principale
   ```
5. Appuyez sur **Glass Cards · revenir à la version principale** : la version de `main` s'installe, avec le chargeur.
   Une notification confirme la version (ou dit pourquoi l'installation a échoué).
6. Dans *Ressources*, remplacez `/local/glass-cards.js?v=…` par **`/local/glass-cards-chargeur.js`**.

**Essayer une PR :** copiez l'adresse *Preview* du commentaire de Cloudflare sur la PR, collez-la dans
**Glass Cards · adresse de la version**, appuyez sur **Glass Cards · installer la version**, puis rechargez la page.
Un champ vide (ou jamais rempli) installe la version principale. Pour revenir : **revenir à la version principale**.

## Quand `main` a avancé pendant votre PR

Rien à faire dans la plupart des cas : aucun fichier généré n'est committé et chaque card a son propre dossier,
donc les pull requests se fusionnent dans n'importe quel ordre. Si deux PR modifient vraiment les mêmes lignes
(le même fichier du socle, par exemple), GitHub affiche un bouton **Update branch** sur la PR : il ramène les
nouveautés de `main` dans votre branche en un clic. Seul un vrai conflit de lignes demande une correction à la main.

## Une documentation toujours à jour

La documentation ne se recopie pas : elle se génère.

- **Une seule source de vérité.** La fiche de chaque card (`src/cards/<card>/fiche.ts` : nom, description,
  exemple, captures) et son éditeur visuel, qui décrit ses options. On en tire la liste « Ajouter une carte » de
  Home Assistant, une page par card sur le site avec le tableau complet de ses options, la galerie, la liste et le
  nombre de cards du site, le configurateur et la liste des captures (`npm run images`). Ces pages sont construites
  à chaque déploiement du site : rien de généré n'est committé, le README ne contient que du texte écrit à la main.
- **Un contrôle sur chaque pull request** : la vérification de cohérence ci-dessus bloque la PR au moindre écart.
- **Une case dans le modèle de PR** pour ce qui ne se génère pas : README, textes de présentation du site,
  guide d'installation, ce guide-ci.
- **Une relecture quotidienne par Claude** compare README, site, guides et fonctionnalités. S'il trouve un écart,
  il le signale dans le projet avec la correction proposée, et n'ouvre une PR qu'après accord.

## Le style Glass Cards

Ce qui fait l'identité du projet, à respecter dans chaque contribution :

- **Minimaliste et élégant avant tout.** En cas de doute, on enlève plutôt qu'on ajoute.
- **Animations discrètes** : surtout au changement d'état, jamais en boucle voyante. Tout doit
  s'arrêter avec « réduire les animations » (`prefers-reduced-motion`).
- **Les trois thèmes** : vérifier le rendu en Midnight, Frost et Pastel. Utiliser les variables
  `--gc-*` du thème, jamais de couleur en dur.
- **Mobile d'abord** : tout doit être lisible et utilisable au doigt sur un téléphone.
- **Textes en français**, dans l'interface comme dans la documentation.
- **Sans dépendance** : `dist/glass-cards.js` reste un seul fichier autonome.
- **Pas de card caméra** dans ce projet.

## Les versions

Les releases sont préparées par [Release Please](https://github.com/googleapis/release-please).
À chaque fusion sur `main`, une PR « chore(main): release x.y.z » est créée ou mise à jour :
elle calcule la prochaine version et le `CHANGELOG.md` à partir des titres des PR fusionnées,
et met à jour le numéro dans `package.json`, `src/version.ts` et le badge du README
(lignes marquées `x-release-please-version`).

La version sort **quand cette PR de release est fusionnée** : tag `vx.y.z`, release GitHub
avec ses notes, et les fichiers à installer, construits à ce moment-là depuis le commit de la release et joints
(`glass-cards.js`, `glass-themes.yaml`, `glass-dashboard.yaml`, `entites.txt`, `glass-cards-demo.html`).
On la fusionne quand on juge la version stable ; d'ici là, elle se met à jour toute seule.

### Vérifier une version avant de la publier

À chaque mise à jour de la PR de release, les vérifications sont relancées sur son contenu exact,
et un commentaire automatique sur la PR résume le résultat :

- ✅ ou ❌ en titre : prête à publier, ou non ;
- le résumé des tests ;
- un lien pour télécharger les **captures d'écran** de tous les affichages et la **démo**,
  pour juger le rendu soi-même.

## Signaler un bug ou proposer une idée

Ouvrez une [issue](../../issues/new/choose) avec le modèle qui correspond : il demande les
informations utiles (version, thème, appareil, capture d'écran).
