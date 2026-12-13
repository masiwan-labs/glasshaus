# Contribuer à Glasshaus

Ce qui tourne tout seul (vérifications, release, tâches planifiées) : [docs/AUTOMATISMES.md](docs/AUTOMATISMES.md).

## Le circuit

| Étape | Qui | Quoi |
|---|---|---|
| 1. Modifier | contributeur | une branche depuis `main`, les sources, `npm test` |
| 2. Proposer | contributeur | une pull request vers `main`, [titre au bon format](#le-titre-de-la-pull-request) |
| 3. Vérifier | automatique | titre, build et tests, vrai Home Assistant, aperçu Cloudflare |
| 4. Valider | propriétaire | regarde l'aperçu et l'avant/après, puis *Squash and merge* |
| 5. Préparer la version | automatique | PR « release x.y.z » : numéro, CHANGELOG, commentaire ✅ / ❌ |
| 6. Publier | propriétaire | fusionne la PR de release : tag, release GitHub et fichiers joints |

Personne ne pousse directement sur `main`.

## Démarrer

Il faut [Node.js](https://nodejs.org) 22.18 ou plus (il lance les scripts TypeScript directement) et Git.

```bash
git clone https://github.com/masiwan-labs/glasshaus.git
cd glasshaus
npm install
npx playwright install chromium   # navigateur des tests
git switch -c feat/ma-modification   # ou fix/…, docs/…
```

`npm run build` construit tout ; ouvrez ensuite `demo/index.html` dans un navigateur. `npm run site` construit aussi le site dans `_site/`.

## Où modifier

| Pour changer… | Modifier |
|---|---|
| une card | `src/cards/<card>/` : son code (`.ts`), sa fiche (`info.ts`), ses tests (`test.ts`) |
| sa description, son exemple, sa capture, sa place dans le configurateur | `src/cards/<card>/info.ts` |
| ses options | son éditeur visuel (`static get editeur`) : leur documentation en est générée |
| un panneau de détails | `src/details/popup.ts` |
| les styles communs, les animations | `src/core/styles.ts` |
| l'éditeur visuel commun | `src/core/editor.ts` |
| les couleurs des thèmes | `scripts/build-themes.ts` |
| le tableau de bord « Maison » | `dashboard/dashboard.ts` |
| les fausses données de la démo | `demo/demo.js`, ou le champ `demo` d'une fiche |
| le site | `site/` (`card.html` : gabarit des pages de cards) |

**Les fichiers construits ne sont jamais committés** (`dist/`, thèmes, tableau de bord YAML, démo en un fichier, pages des cards) :
ils sont ignorés par git et construits en local, en CI, à la release et par Cloudflare. Les PR ne se gênent donc pas entre elles.

## Ajouter une card

```bash
npm run new-card                     # pose quelques questions
npm run new-card -- personnes --nom "Personnes" --description "Qui est à la maison" --domaine person
```

Elle crée `src/cards/personnes/` avec une card qui fonctionne déjà (`personnes.ts`, éditeur visuel compris), sa fiche (`info.ts`)
et ses tests (`test.ts`). Aucun fichier commun n'est modifié : chaque dossier de `src/cards/` est trouvé au build
et obtient sa place dans « Ajouter une carte », sa page et sa vignette sur le site, le configurateur,
et sa case dans la galerie du README (ajoutée après la fusion par le workflow *README images*).

Ensuite :

1. dessiner la card (endroits marqués « À FAIRE ») ;
2. compléter sa fiche (description, exemple, capture, `ordre`) et ses cas de test ;
3. si besoin, l'ajouter à `dashboard/dashboard.ts`.

| Option | Effet |
|---|---|
| `--essai` | montre ce qui serait fait, sans rien écrire |
| `--sans-build` | ne reconstruit pas après la création |
| `--retirer personnes` | supprime le dossier de la card |

Une card peut tenir en plusieurs fichiers `.ts` dans son dossier (voir `src/cards/setup/`) : tous, sauf `info.ts` et `test.ts`, sont assemblés dans `glasshaus.js`.

Un cas de test (entités de `demo/demo.js` et du champ `demo` de la fiche) :

```ts
export default [
  { nom: 'présent', config: { entity: 'person.masiwan' }, contient: ['Masiwan'] },
  { nom: 'sans entité', config: {}, erreur: 'entité' },   // configuration refusée
];
```

## Écrire une card

TypeScript + [Lit](https://lit.dev), en héritant de `GlassBase` (`src/core/base.ts`). esbuild assemble tout dans `glasshaus.js` (Lit compris) ; `tsc` vérifie les types.

- `template()` renvoie `` html`…` `` : le texte venant de Home Assistant est échappé automatiquement.
- `css()` : le style propre à la card ; les styles communs sont dans `src/core/styles.ts`.
- `watched()` : les entités suivies ; la card ne se redessine que quand l'une d'elles change.
- `${this.press(entité, tap_action, hold_action)}` gère l'appui court et l'appui long ; les autres événements s'écrivent `@click=${…}`.
- Les directives communes (appui, curseur à glisser…) sont dans `src/core/lit.ts`.

### Les langues

Les cards parlent anglais, et français quand Home Assistant est en français.
- Chaque texte s'écrit en anglais dans le code, avec `t('…')` (et `plural(n, '…', '…')` pour un nombre) depuis `src/core/i18n.ts`.
- Sa version française va dans `src/core/i18n-fr.ts`. `npm test` signale un texte qui n'en a pas.
- Quand un mot anglais a deux traductions, la clé porte un contexte : `'door|Open'` affiche « Open » en anglais et « Ouverte » en français.
- Pour essayer : la démo en anglais avec `?lang=en`, en français avec `?lang=fr`.
- Pour ajouter une langue : un fichier `src/core/i18n-<code>.ts` sur le modèle du français, puis l'ajouter dans `DICTIONARIES` et `pick()` de `src/core/i18n.ts`.

## Vérifier

```bash
npm run consistency   # quelques secondes : doc, site et code d'accord
npm run types       # types TypeScript
npm test            # tout : build, syntaxe, types, cohérence, démo dans Chrome, chaque card, « new-card »
npm run site && npm run real-ha   # vrai Home Assistant (Docker) ; QUICK=1 pour un seul thème
```

Les images du README et sa mosaïque des cards sont générées : ne pas les modifier à la main.
Après chaque fusion, une PR automatique les met à jour. En local : `npm run gallery` (galerie seule, instantané)
ou `npm run images` (captures, animations et galerie, il faut `ffmpeg`).
Dans la fiche d'une card, `groupe` choisit son groupe dans la mosaïque (Accueil, Appareils, Mise en place),
et le `geste` de sa capture (un glisser ou un appui, voir `src/cards/tile/info.ts`) anime sa vignette. Sans geste, la vignette est fixe.

## Le titre de la pull request

Format [Conventional Commits](https://www.conventionalcommits.org/fr/), en français, pour un utilisateur : il devient le commit
sur `main` et une ligne du CHANGELOG, et décide du numéro de version.

| Préfixe | Quand | Version |
|---|---|---|
| `feat:` | nouvelle card, nouvelle option | mineure (0.1.0 → 0.2.0) |
| `fix:` | correction de bug | correctif (0.1.0 → 0.1.1) |
| `perf:` `docs:` | performances, documentation | correctif |
| `refactor:` `style:` `test:` `ci:` `chore:` | interne | aucune |

Changement incompatible (option renommée…) : `feat!:` (version mineure tant qu'on est en 0.x).

## Quand `main` a avancé

En général rien à faire : pas de fichier généré committé, un dossier par card. Si deux PR touchent les mêmes lignes,
le bouton **Update branch** de la PR ramène `main` ; seul un vrai conflit se corrige à la main.

## Essayer une PR sur son Home Assistant

Un bouton dans Home Assistant installe la version d'une PR (ou de `main`) depuis son aperçu Cloudflare, sans copier de fichier.

**Une seule fois :**

1. Avec *File editor*, créez `/homeassistant/packages/glasshaus.yaml` avec le contenu de [ha/glasshaus.yaml](ha/glasshaus.yaml).
   **Pas de tiret dans le nom du fichier** : Home Assistant le refuserait (« invalid slug »).
2. Dans `/homeassistant/configuration.yaml` :
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
3. **Vrai redémarrage** : *Paramètres › Système › ⏻ › Redémarrer Home Assistant* (« Recharger rapidement » ne suffit pas).
4. Ajoutez une carte *Entités* :
   ```yaml
   type: entities
   title: Glasshaus
   entities:
     - input_text.glasshaus_address
     - script.glasshaus_installer
     - script.glasshaus_principale
   ```
5. Appuyez sur **Glasshaus · back to main version** (une notification confirme la version).
6. Dans *Ressources*, remplacez `/local/glasshaus.js?v=…` par **`/local/glasshaus-loader.js`**.

**Essayer une PR :** collez l'adresse *Preview* du commentaire Cloudflare dans **Glasshaus · version address**,
appuyez sur **Glasshaus · install version**, puis rechargez la page.

**Revenir à `main` :** appuyez sur **Glasshaus · back to main version**.

## Les versions

[Release Please](https://github.com/googleapis/release-please) tient à jour la PR « chore(main): release x.y.z » à chaque fusion :
numéro calculé depuis les titres des PR, `CHANGELOG.md`, et le numéro dans `package.json`, `src/version.ts` et le badge du README
(lignes `x-release-please-version`). Un commentaire ✅ / ❌ y dit si la version est prête.

**Fusionner la PR de release publie la version** : tag `vx.y.z`, release GitHub, et les fichiers à installer joints
(`glasshaus.js`, `glasshaus-themes.yaml`, `glasshaus-dashboard.yaml`, `entities.txt`, `glasshaus-demo.html`). On ne la fusionne que sur un ✅.

## La documentation

Générée, pas recopiée : la fiche et l'éditeur visuel de chaque card produisent « Ajouter une carte », sa page sur le site
et le configurateur. `npm run consistency` bloque la PR au moindre écart. À relire à la main quand un comportement change :
ce README, `docs/INSTALLATION.md`, les textes du site et ce guide.

## Le style Glasshaus

- **Minimaliste et élégant avant tout** : en cas de doute, on enlève.
- **Animations discrètes**, au changement d'état, jamais en boucle voyante ; coupées par `prefers-reduced-motion`.
- **Les trois thèmes** : vérifier Midnight, Frost et Pastel ; variables `--gh-*`, jamais de couleur en dur.
- **Mobile d'abord** : lisible et utilisable au doigt.
- **Textes en français**, interface et documentation.
- **Sans dépendance à installer** : `glasshaus.js` reste un seul fichier autonome.
- **Pas de card caméra.**
