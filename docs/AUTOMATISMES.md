# Tout ce qui tourne tout seul

Chaque vérification et tâche automatique : quand, quoi, où voir le résultat, que faire si c'est rouge.
Workflows dans [.github/workflows](../.github/workflows) ; chacun écrit un **résumé** en haut de sa page d'exécution (onglet *Actions*).

| Automatisme | Quand | Résultat | Bloquant ? |
|---|---|---|---|
| [Titre de la PR](#titre-de-la-pr) | PR ouverte ou modifiée | en bas de la PR | oui |
| [Build et tests](#build-et-tests) | chaque PR, chaque fusion, la PR de release | en bas de la PR + résumé | oui |
| [Vrai Home Assistant](#vrai-home-assistant) | chaque PR, chaque fusion | commentaire « Vrai Home Assistant » | oui |
| [Aperçu Cloudflare](#aperçu-cloudflare) | chaque push | commentaire *Preview URL* | oui |
| [Release](#release) | chaque fusion | PR « chore(main): release x.y.z » + commentaire ✅ / ❌ | à lire avant de publier |
| [Images du README](#images-du-readme) | fusion qui change le rendu | PR « chore: images du README à jour » | — |
| [Home Assistant bêta](#home-assistant-bêta) | lundi 6 h 17 (Paris, hiver) | issue si ça casse | — |
| [Relecture de la doc](#relecture-quotidienne-de-la-doc) | chaque jour 7 h 43 (Paris) | message dans le projet Claude | — |

**« Bloquant » est une règle, pas un verrou** : le dépôt privé gratuit n'a pas de protection de branche.
On ne fusionne pas tant qu'une vérification est rouge.

Sur une PR, un nouveau push **annule** la vérification en cours, devenue inutile (jamais sur `main`).
Relancer à la main : *Actions › (workflow) › Run workflow* pour *Vérifications*, *Images du README* et *Home Assistant bêta*.

## Sur chaque pull request

### Titre de la PR

[titre-pr.yml](../.github/workflows/titre-pr.yml). Le titre doit commencer par `feat:`, `fix:`, `perf:`, `docs:`, `style:`,
`refactor:`, `test:`, `ci:` ou `chore:` ([effet sur la version](../CONTRIBUTING.md#le-titre-de-la-pull-request)).
**Si c'est rouge :** corriger le titre, la vérification repasse seule.

### Build et tests

[verifications.yml](../.github/workflows/verifications.yml), tâche *Build et tests*. Une étape par contrôle, toutes lancées même si l'une échoue :

| Étape | Vérifie |
|---|---|
| Construction | `glass-cards.js`, thèmes, tableau de bord, démo et site se construisent |
| Syntaxe, modules et version | le fichier assemblé est valide et porte le bon numéro |
| Types TypeScript | `tsc` |
| Cohérence doc ↔ code | `npm run coherence` : chaque card a sa fiche et son éditeur, exemples et configurateur n'utilisent que des options existantes, captures et liens valides, nombres de cards et de vues justes |
| Démo dans Chrome | 7 vues × 3 thèmes × mobile et desktop, sans erreur JavaScript ni card vide ; panneau de détails, assistant et éditeurs |
| Chaque card seule | configuration par défaut et cas de `src/cards/<card>/test.ts`, dans les 3 thèmes |
| Commande « nouvelle-card » | essayée sur une copie du projet |

**Résultat :** tableau ✅ / ❌ des étapes dans le résumé, captures et démo dans *Artifacts* (`apercu-captures-et-demo`, 30 jours).
**Si c'est rouge :** l'étape en ❌ dit quoi corriger. En local, `npm test` fait la même chose.

### Vrai Home Assistant

[verifications.yml](../.github/workflows/verifications.yml), tâche *Vrai Home Assistant* ([scripts/vrai-ha.ts](../scripts/vrai-ha.ts),
[publier-vrai-ha.sh](../.github/scripts/publier-vrai-ha.sh)). Un Home Assistant neuf (image `stable`, appareils fictifs) :

- installe la version avec le bouton « Installer la version » ;
- charge les 4 thèmes et toutes les cards, sans card en erreur ;
- mesure la **lisibilité** de chaque texte dans 7 thèmes (Glass et thème de Home Assistant, clair et sombre), mobile et PC :
  sous 1,5 la vérification échoue, sous 3 c'est « à surveiller » ;
- fait de **vraies actions** (appui, glisser, +/−, lecture, appui long, navigation) et vérifie leur effet ;
- ouvre et enregistre l'éditeur visuel de chaque card, et déroule l'assistant de démarrage.

**Résultat :** le journal donne une ligne par vérification ; le commentaire « Vrai Home Assistant » de la PR (mis à jour à chaque push)
donne le tableau complet, l'avant / après, toutes les captures et comment essayer la version chez soi.
**Si c'est rouge :** le commentaire liste les tests en échec et les textes illisibles avec leur emplacement.
**En local :** `npm run site && npm run vrai-ha` (Docker) ; `RAPIDE=1` pour un seul thème, sans éditeur ni assistant.
Ne tourne pas sur les PR venant d'un fork (il écrit la branche `captures-ha`).

**Avant / après** ([comparer-captures.ts](../scripts/comparer-captures.ts)) : chaque capture qui a changé de plus de 0,4 % par rapport
à `main` est montrée « avant | après », zones changées en rouge. Non bloquant : vérifier que seul ce qui devait changer a changé.
Les captures sont reproductibles (heure, soleil et animations figés) : une PR de documentation affiche « Aucune capture n'a changé ».
Elles sont publiées sur la branche `captures-ha` (`main/` = référence, `pr-<numéro>/` par PR ouverte), un seul commit remplacé à chaque fois :
ne pas la modifier à la main.

### Aperçu Cloudflare

Pas un workflow GitHub : Cloudflare *Workers Builds* construit `npm run site` ([wrangler.jsonc](../wrangler.jsonc)) à chaque push.
Sur une PR, une adresse d'aperçu (commentaire *Preview URL*) ; sur `main`, le site en ligne. Chaque aperçu sert aussi `/ha/`,
pour [essayer la PR dans son Home Assistant](../CONTRIBUTING.md#essayer-une-pr-sur-son-home-assistant).

## Après une fusion sur `main`

*Build et tests* et *Vrai Home Assistant* tournent sur `main` (nouvelle référence des captures), Cloudflare met le site à jour, puis :

### Release

[release.yml](../.github/workflows/release.yml), [release-please-config.json](../release-please-config.json). Trois tâches :

1. **Préparer la version** : Release Please crée ou met à jour la PR « chore(main): release x.y.z » (numéro, `CHANGELOG.md`, version dans `package.json`, `src/version.ts` et le README).
2. **Vérifier la PR de release** : GitHub ne lance rien sur une PR créée par un workflow, donc *Build et tests* y est lancé ici.
   Il finit par un commentaire « ✅ Version x.y.z vérifiée : prête à publier » ou « ❌ ne pas publier », avec les captures.
3. **Joindre les fichiers à la release** (quand la PR de release est fusionnée) : `glass-cards.js`, `glass-themes.yaml`,
   `glass-dashboard.yaml`, `entites.txt` et `glass-cards-demo.html`, construits depuis le commit de la release.

**Ne publier que sur un ✅.** Détails : [Les versions](../CONTRIBUTING.md#les-versions).

### Images du README

[images-readme.yml](../.github/workflows/images-readme.yml), après une fusion qui touche `src/`, `demo/`, `themes/`, `dashboard/`
ou `scripts/build-images.ts`. Régénère les images (`npm run images`) et, si elles ont changé, ouvre ou met à jour la PR
« chore: images du README à jour ». **À faire :** regarder les images dans *Files changed*, puis fusionner.

## Selon un horaire

### Home Assistant bêta

[ha-beta.yml](../.github/workflows/ha-beta.yml), chaque lundi à 6 h 17 à Paris en hiver (7 h 17 en été). Le test
[Vrai Home Assistant](#vrai-home-assistant) sur `main` avec la **prochaine** version de Home Assistant (image `beta`).
Si ça casse, l'issue « Home Assistant bêta : Glass Cards à vérifier » s'ouvre ou se met à jour ; elle se ferme seule quand tout repasse.
**À faire :** corriger avant de mettre à jour Home Assistant chez soi.

### Relecture quotidienne de la doc

Tâche programmée de Claude (pas dans *Actions*), chaque jour à 7 h 43 (Paris) : construit le site, lance `npm run coherence`,
puis compare le README, le site et les guides aux fonctionnalités réelles. Résultat dans le projet Claude : « Rien à signaler »
ou les écarts avec une correction proposée. **Elle ne pousse jamais rien** sans accord.

## Bon à savoir

- **Avant de fusionner :** tout est vert, l'aperçu est regardé, l'avant / après est compris.
- **Modèle de PR** ([pull_request_template.md](../.github/pull_request_template.md)) : un pense-bête à cocher, rien ne le vérifie.
- **Modifier un workflow :** effet aux exécutions suivantes seulement. Préparation commune (Node, dépendances, navigateur) :
  [.github/actions/preparer](../.github/actions/preparer/action.yml) ; scripts longs : [.github/scripts](../.github/scripts).
- **Ajouter un automatisme :** le décrire ici, dans le tableau et dans sa section.
