# Contribuer

## Le circuit d'une modification

1. **Une branche par sujet**, créée depuis `main` : `feat/carte-personnes`, `fix/volet-icone`, `docs/installation`…
   Personne ne pousse directement sur `main`.
2. **Une pull request** vers `main`. Son titre suit le format
   [Conventional Commits](https://www.conventionalcommits.org/fr/) :

   | Préfixe | Quand | Effet sur la version |
   |---|---|---|
   | `feat:` | nouvelle card, nouvelle option | version mineure (0.1.0 → 0.2.0) |
   | `fix:` | correction de bug | correctif (0.1.0 → 0.1.1) |
   | `perf:` `docs:` | performances, documentation | correctif ou rien |
   | `refactor:` `style:` `test:` `ci:` `chore:` | interne | aucune release |

   Un changement incompatible (une option renommée, par exemple) s'écrit `feat!:` ;
   tant que le projet est en 0.x, il donne une version mineure.
3. **La démo de la PR en un clic** : Cloudflare commente la PR avec une adresse d'aperçu
   (*Preview URL*) qui ouvre la démo telle que la PR la modifie. Elle est mise à jour à chaque push.
   La démo de `main` a son adresse fixe.
4. **Les vérifications automatiques** tournent sur chaque PR : titre de la PR, build,
   fichiers générés à jour, syntaxe JavaScript et test de la démo dans un vrai navigateur.
5. **Validation et fusion** par le propriétaire du dépôt, en *Squash and merge* :
   la PR devient un seul commit sur `main`, avec le titre de la PR.

## Les versions

Les releases sont préparées par [Release Please](https://github.com/googleapis/release-please).
À chaque fusion sur `main`, une PR « chore(main): release x.y.z » est créée ou mise à jour :
elle calcule la prochaine version et le `CHANGELOG.md` à partir des titres des PR fusionnées.

La version sort **quand cette PR de release est fusionnée** : tag `vx.y.z`, release GitHub
avec ses notes, et les fichiers à installer joints (`glass-cards.js`, thèmes, tableau de bord).
On la fusionne quand on juge la version stable ; d'ici là, elle se met à jour toute seule.

### Vérifier une version avant de la publier

À chaque mise à jour de la PR de release, les vérifications sont relancées sur son contenu exact,
et un commentaire automatique sur la PR résume le résultat :

- ✅ ou ❌ en titre : prête à publier, ou non ;
- le build reproduit, puis la démo ouverte dans un vrai navigateur : chaque vue, dans chaque thème,
  en mobile et en desktop, sans erreur JavaScript ni card vide, et un panneau de détails ouvert ;
- un lien pour télécharger les **captures d'écran** de tous ces affichages et la **démo**
  (`glass-cards-demo.html`, à ouvrir dans un navigateur), pour juger le rendu soi-même.

Les mêmes captures sont disponibles pour chaque PR, sur la page de ses vérifications (*Artifacts*).

## Travailler en local

```bash
npm install
npm run build   # régénère thèmes, tableau de bord YAML et démo
npm test        # vérifications et test de la démo
```

Les fichiers générés (`dist/`, `themes/`, `dashboard/glass-dashboard.yaml`, `demo/`) sont committés :
la vérification automatique échoue s'ils ne correspondent pas aux sources.
