#!/usr/bin/env bash
# Commentaire « ✅ prête à publier / ❌ ne pas publier » sur la PR de release (un seul, mis à jour à chaque fois).
# Variables : GH_TOKEN, REPO, BRANCHE, STATUT, APERCU (lien des captures), RUN.
set -euo pipefail
pr=$(gh api "repos/$REPO/pulls?head=${REPO%%/*}:$BRANCHE&state=open" --jq '.[0].number')
[ -z "$pr" ] && { echo "Aucune PR de release ouverte pour $BRANCHE"; exit 0; }
version=$(node -p "require('./package.json').version")
{
  echo "<!-- verification-release -->"
  if [ "$STATUT" = "success" ]; then
    echo "## ✅ Version $version vérifiée : prête à publier"
  else
    echo "## ❌ Version $version : les vérifications ont échoué, ne pas publier"
  fi
  echo
  echo "Vérifié sur le commit \`${GITHUB_SHA:0:7}\`, exactement ce que contiendra la release."
  echo
  [ -f rapport.md ] && cat rapport.md
  echo
  [ -n "${APERCU:-}" ] && echo "📸 **[Captures d'écran et démo]($APERCU)** : chaque vue, dans chaque thème, en mobile et en desktop."
  echo
  echo "[Détail des vérifications]($RUN)"
} > commentaire.md
ancien=$(gh api "repos/$REPO/issues/$pr/comments?per_page=100" --jq '[.[] | select(.body | startswith("<!-- verification-release -->"))][0].id')
if [ -n "$ancien" ] && [ "$ancien" != "null" ]; then
  gh api -X PATCH "repos/$REPO/issues/comments/$ancien" -F body=@commentaire.md > /dev/null
  echo "Commentaire de vérification mis à jour sur la PR #$pr"
else
  gh api -X POST "repos/$REPO/issues/$pr/comments" -F body=@commentaire.md > /dev/null
  echo "Commentaire de vérification ajouté sur la PR #$pr"
fi
