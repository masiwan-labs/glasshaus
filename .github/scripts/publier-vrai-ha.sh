#!/usr/bin/env bash
# Publie les captures du vrai Home Assistant sur la branche « captures-ha » et commente la PR.
#  - Sur main : les captures deviennent la référence (dossier main/) pour l'avant/après des PR.
#  - Sur une PR : compare avec main, publie dans pr-<numéro>/ et met à jour le commentaire « Vrai Home Assistant ».
# La branche captures-ha ne garde qu'un seul commit (remplacé à chaque fois) : elle ne grossit pas.
# Variables : GH_TOKEN, REPO, PR (vide sur main), STATUT, RUN.
set -euo pipefail
BRANCHE=captures-ha
DOSSIER=$([ -n "${PR:-}" ] && echo "pr-$PR" || echo main)
travail=$(mktemp -d)

for essai in 1 2 3; do
  rm -rf "$travail/arbre" "$travail/comparaison" && mkdir -p "$travail/arbre"
  ancien=""
  if git fetch -q --depth=1 origin "$BRANCHE" 2>/dev/null; then
    ancien=$(git rev-parse FETCH_HEAD)
    git archive FETCH_HEAD | tar -x -C "$travail/arbre"
  fi

  # Avant/après avec la référence de main
  if [ -n "${PR:-}" ]; then
    node scripts/comparer-captures.ts "$travail/arbre/main" captures-ha "$travail/comparaison"
  fi

  # Dossiers des PR fermées : retirés
  for d in "$travail"/arbre/pr-*; do
    [ -d "$d" ] || continue
    n=${d##*/pr-}
    [ "$(gh api "repos/$REPO/pulls/$n" --jq .state 2>/dev/null || echo closed)" = "open" ] || rm -rf "$d"
  done
  rm -rf "${travail:?}/arbre/$DOSSIER" && mkdir -p "$travail/arbre/$DOSSIER"
  cp captures-ha/*.jpg captures-ha/captures.json "$travail/arbre/$DOSSIER/"
  cp rapport-ha.md "$travail/arbre/$DOSSIER/" 2>/dev/null || true
  [ -d "$travail/comparaison" ] && cp "$travail"/comparaison/* "$travail/arbre/$DOSSIER/"

  # Cloudflare construit aussi cette branche : un petit site sans dépendance, qui liste les captures
  cat > "$travail/arbre/README.md" <<'TXT'
# Captures du vrai Home Assistant

Branche écrite par la vérification « Vrai Home Assistant » (.github/workflows/verifications.yml). Ne pas modifier à la main.
- `main/` : captures de la branche main, référence de l'avant/après.
- `pr-<numéro>/` : captures et avant/après de chaque PR ouverte.
TXT
  printf '{\n  "name": "captures-ha",\n  "private": true,\n  "scripts": { "site": "mkdir -p _site && cp -r main pr-* _site/ 2>/dev/null; echo ok" }\n}\n' > "$travail/arbre/package.json"
  printf '{\n  "name": "ha-glass-cards",\n  "compatibility_date": "2026-12-01",\n  "assets": { "directory": "./_site" }\n}\n' > "$travail/arbre/wrangler.jsonc"

  # Un seul commit, sans parent, poussé à la place de l'ancien (seulement si personne n'a écrit entre-temps)
  export GIT_INDEX_FILE="$travail/index"
  rm -f "$GIT_INDEX_FILE"
  git --git-dir="$PWD/.git" --work-tree="$travail/arbre" -C "$travail/arbre" add -A .
  arbre=$(git write-tree)
  unset GIT_INDEX_FILE
  commit=$(GIT_AUTHOR_NAME="github-actions[bot]" GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com" \
    GIT_COMMITTER_NAME="github-actions[bot]" GIT_COMMITTER_EMAIL="41898282+github-actions[bot]@users.noreply.github.com" \
    git commit-tree "$arbre" -m "Captures du vrai Home Assistant ($DOSSIER)")
  if git push -q --force-with-lease="$BRANCHE:$ancien" origin "$commit:refs/heads/$BRANCHE"; then break; fi
  [ "$essai" = 3 ] && { echo "Impossible de publier les captures"; exit 1; }
  sleep $((essai * 5))
done

lien="https://github.com/$REPO/tree/$BRANCHE/$DOSSIER"
echo "Captures publiées : $lien"
echo "📸 [Captures publiées sur la branche $BRANCHE]($lien)" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
[ -z "${PR:-}" ] && exit 0

# Commentaire de la PR
url() { echo "https://github.com/$REPO/blob/$commit/$DOSSIER/$1?raw=true"; }
{
  echo "<!-- vrai-ha -->"
  cat rapport-ha.md
  echo
  echo "### Avant / après"
  echo
  node --input-type=module -e "
    import { readFileSync, existsSync } from 'node:fs';
    const f = '$travail/comparaison/comparaison.json';
    const c = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
    const url = (n) => 'https://github.com/$REPO/blob/$commit/$DOSSIER/' + n + '?raw=true';
    if (!c || !c.reference) console.log('Pas encore de référence de main : elle sera prête après la prochaine fusion dans main.');
    else if (!c.changees.length) console.log('Aucune capture n’a changé par rapport à main (' + c.identiques + ' identiques).');
    else {
      console.log(c.changees.length + ' capture(s) ont changé par rapport à main, zones changées voilées de rouge (' + c.identiques + ' identiques) :\n');
      for (const x of c.changees) console.log('**' + x.theme + ' · ' + x.format + ' · ' + x.ecran + '** (' + x.part + ' % de l’image)\n\n<img src=\"' + url(x.image) + '\" width=\"720\">\n');
    }
    if (c && c.reference && c.nouvelles.length) console.log('\nNouvelles captures : ' + c.nouvelles.map((x) => x.fichier).join(', '));
  "
  echo
  echo "<details><summary>Toutes les captures</summary>"
  echo
  node --input-type=module -e "
    import { readFileSync } from 'node:fs';
    const { captures } = JSON.parse(readFileSync('captures-ha/captures.json', 'utf8'));
    const url = (n) => 'https://github.com/$REPO/blob/$commit/$DOSSIER/' + n + '?raw=true';
    for (const theme of [...new Set(captures.map((c) => c.theme))]) {
      console.log('\n**' + theme + '**\n');
      console.log(captures.filter((c) => c.theme === theme).map((c) => '<a href=\"' + url(c.fichier) + '\"><img src=\"' + url(c.fichier) + '\" width=\"' + (c.format === 'pc' ? 300 : 150) + '\" title=\"' + c.format + ' · ' + c.ecran + '\"></a>').join(' '));
    }
  "
  echo
  echo "</details>"
  echo
  echo "### Essayer cette version sur ton Home Assistant"
  echo
  echo "1. Copie l'adresse **Preview** du commentaire de Cloudflare sur cette PR."
  echo "2. Dans Home Assistant, colle-la dans **Glass Cards · adresse de la version**, puis appuie sur **Glass Cards · installer la version**."
  echo "3. Recharge la page. Pour revenir ensuite : **Glass Cards · revenir à la version principale**."
  echo
  echo "[Détail de la vérification]($RUN)"
} > commentaire-ha.md

ancien_commentaire=$(gh api "repos/$REPO/issues/$PR/comments?per_page=100" --jq '[.[] | select(.body | startswith("<!-- vrai-ha -->"))][0].id')
if [ -n "$ancien_commentaire" ] && [ "$ancien_commentaire" != "null" ]; then
  gh api -X PATCH "repos/$REPO/issues/comments/$ancien_commentaire" -F body=@commentaire-ha.md > /dev/null
  echo "Commentaire « Vrai Home Assistant » mis à jour sur la PR #$PR"
else
  gh api -X POST "repos/$REPO/issues/$PR/comments" -F body=@commentaire-ha.md > /dev/null
  echo "Commentaire « Vrai Home Assistant » ajouté sur la PR #$PR"
fi
