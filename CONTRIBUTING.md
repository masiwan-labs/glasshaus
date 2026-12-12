# Contribuer à Glass Cards

Merci de votre intérêt ! Ce guide explique comment proposer une modification, comment elle est
vérifiée, et comment elle finit dans une version publiée.

## Le circuit en un coup d'œil

```mermaid
flowchart TD
    A["Branche depuis main<br/>feat/…, fix/…, docs/…"] --> B["Modifier les sources<br/>puis npm run build"]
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
| 1. Modifier | contributeur | une branche, les sources, `npm run build`, `npm test` |
| 2. Proposer | contributeur | une pull request vers `main`, titre au bon format |
| 3. Vérifier | automatique | titre, build, test de la démo dans Chrome, lien d'aperçu |
| 4. Valider | propriétaire | regarde l'aperçu, relit, *Squash and merge* |
| 5. Préparer la version | automatique | PR de release : numéro, CHANGELOG, commentaire ✅ / ❌ |
| 6. Publier | propriétaire | fusionne la PR de release : tag et release GitHub |

## Votre première contribution, pas à pas

### 1. Préparer son poste

Il faut [Node.js](https://nodejs.org) 22 ou plus récent et Git.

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
| une card | `src/cards/<card>.js` | un fichier par card |
| un panneau de détails | `src/details/popup.js` | |
| les styles communs, animations | `src/socle/styles.js` | |
| l'éditeur visuel | `src/socle/editeur.js` | schémas `ha-form` et libellés |
| les couleurs des thèmes | `scripts/build-themes.mjs` | |
| le tableau de bord « Maison » | `dashboard/dashboard.mjs` | |
| les fausses données de la démo | `demo/demo.js` | |
| les tests d'une card | `test/cards/<card>.mjs` | cas affichés dans les 3 thèmes |
| la description, l'exemple ou la capture d'une card | `src/catalogue.mjs` | README, `docs/cards/` et site en sont générés |
| les options d'une card | son éditeur visuel | leur documentation en est générée |
| le configurateur du site | `site/configurateur.js` | |

Ouvrez `demo/index.html` dans un navigateur : elle charge directement `dist/glass-cards.js`.
Après chaque modification, lancez `npm run build`, puis rechargez la page.

**Ne modifiez jamais à la main** les fichiers générés : `dist/glass-cards.js`, `themes/glass-themes.yaml`,
`dashboard/glass-dashboard.yaml`, `dashboard/entites.txt` et `demo/glass-cards-demo.html`, `demo/themes.js`,
`demo/dashboard.js`, `demo/icons.js`, les pages `docs/cards/*.md` et les blocs du README marqués
`<!-- généré:… -->`. `npm run build` les régénère ; ils sont committés, et la
vérification automatique échoue s'ils ne correspondent pas aux sources.

### 4. Ajouter une nouvelle card

Une seule commande crée tout ce qu'il faut :

```bash
npm run nouvelle-card                     # pose quelques questions
# ou directement :
npm run nouvelle-card -- personnes --nom "Personnes" --description "Qui est à la maison" --domaine person
```

| Créé ou modifié | Pour quoi |
|---|---|
| `src/cards/personnes.js` | la card, qui fonctionne déjà : icône, nom et état d'une entité, appui court et appui long ; son éditeur visuel est dedans (`static get editeur`) |
| `test/cards/personnes.mjs` | ses cas de test, affichés dans les 3 thèmes par `npm test` |
| `src/catalogue.mjs` | sa fiche : nom, description, exemple ; d'elle viennent sa place dans Home Assistant (« Ajouter une carte »), sa ligne dans le README et sa page `docs/cards/personnes.md` |
| `scripts/lib/bundle.mjs` | son ajout dans `dist/glass-cards.js` |
| `site/configurateur.js` | sa place dans le configurateur du site vitrine |
| `demo/demo.js` | une fausse entité, seulement si la démo n'en a aucune du type choisi |

La commande reconstruit ensuite `dist/`, la démo et la documentation. Il reste à :

1. dessiner la card dans `src/cards/personnes.js` (les endroits à revoir sont marqués « À FAIRE ») ;
2. compléter ses cas de test, et sa fiche dans `src/catalogue.mjs` (description, exemple, notes, capture) ;
3. si besoin, la placer dans `dashboard/dashboard.mjs` (tableau de bord « Maison »), ce qui la fait
   aussi entrer dans le test des vues et dans la galerie du README (`scripts/build-images.mjs`).

Options : `--essai` montre ce qui serait fait sans rien écrire, `--sans-build` ne reconstruit pas,
et `npm run nouvelle-card -- --retirer personnes` défait tout ce que la commande a fait.

Un cas de test ressemble à ceci (les entités sont celles de `demo/demo.js`) :

```js
export default [
  { nom: 'présent', config: { entity: 'person.masiwan' }, contient: ['Masiwan'] },
  { nom: 'sans entité', config: {}, erreur: 'entité' },   // la configuration doit être refusée
];
```

### 5. Les images du README

Elles sont générées depuis la démo par `npm run images` (`scripts/build-images.mjs`, il faut `ffmpeg`
pour l'animation) : ne les modifiez pas à la main. Après chaque fusion qui change le rendu, une PR
automatique « chore: images du README à jour » propose les nouvelles images.

### 6. Vérifier

```bash
npm run build
npm run coherence   # en quelques secondes : documentation, site et code d'accord
npm test   # syntaxe, modules, version, cohérence, la démo dans Chrome (7 vues × 3 thèmes × mobile et desktop),
           # chaque card seule et ses cas de test, et la commande « nouvelle-card »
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

- **Titre de la PR** : format Conventional Commits.
- **Build et tests** : installation propre, `npm run build` ne doit rien changer, syntaxe et version cohérentes,
  puis la démo ouverte dans Chrome en mobile et en desktop : 7 vues × 3 thèmes, sans erreur JavaScript
  ni card vide, et un panneau de détails ouvert ; puis chaque card seule, avec sa configuration par défaut
  et les cas de `test/cards/`, dans les 3 thèmes ; enfin la commande `nouvelle-card`, essayée sur une copie du projet. Le résumé s'affiche sur la page de la vérification ;
  les **44 captures d'écran** et la démo sont téléchargeables dans *Artifacts*.
- **Cohérence documentation ↔ code** (`npm run coherence`) : chaque card du code est au catalogue et a son
  éditeur visuel, les exemples et le configurateur n'utilisent que des options qui existent, les captures existent,
  le README et `docs/cards/` sont à jour, aucun texte ne parle d'une card disparue ni d'un mauvais nombre de cards
  ou de vues, et aucun lien vers un fichier du dépôt n'est cassé. Le message dit quoi corriger.
- **Aperçu Cloudflare** : un commentaire avec une adresse (*Preview URL*) qui ouvre la démo de votre
  branche, mise à jour à chaque push. Pratique pour juger le rendu sur téléphone.

## Une documentation toujours à jour

La documentation ne se recopie pas : elle se génère.

- **Une seule source de vérité.** `src/catalogue.mjs` liste les cards (nom, description, exemple, captures) et
  l'éditeur visuel de chaque card décrit ses options. `npm run build` en tire la liste « Ajouter une carte » de
  Home Assistant, le tableau, la galerie et les exemples du README, une page par card dans `docs/cards/` avec le
  tableau complet de ses options, la galerie et le nombre de cards du site, et la liste des captures (`npm run images`).
- **Un contrôle sur chaque pull request** : la vérification de cohérence ci-dessus bloque la PR au moindre écart.
- **Une case dans le modèle de PR** pour ce qui ne se génère pas : textes de présentation du README et du site,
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
et met à jour le numéro dans `package.json`, `src/version.js`, `dist/glass-cards.js` et la démo
(lignes marquées `x-release-please-version`).

La version sort **quand cette PR de release est fusionnée** : tag `vx.y.z`, release GitHub
avec ses notes, et les fichiers à installer joints (`glass-cards.js`, thèmes, tableau de bord, démo).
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
