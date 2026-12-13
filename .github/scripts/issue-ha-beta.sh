#!/usr/bin/env bash
# Issue « Home Assistant bêta : Glass Cards à vérifier » : ouverte ou mise à jour si le test échoue, fermée quand il repasse.
# Variables : GH_TOKEN, REPO, STATUT, CAPTURES, RUN.
set -euo pipefail
titre="Home Assistant bêta : Glass Cards à vérifier"
issue=$(gh api "repos/$REPO/issues?state=open&per_page=100" --jq "[.[] | select(.title == \"$titre\")][0].number")
[ "$issue" = "null" ] && issue=""
resume() { echo "$1"; echo "$1" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"; }

if [ "$STATUT" = "success" ]; then
  if [ -n "$issue" ]; then
    gh api -X POST "repos/$REPO/issues/$issue/comments" -f body="✅ Tout repasse sur $(head -1 rapport-ha.md | sed 's/^## ✅ //'). [Détail]($RUN)" > /dev/null
    gh api -X PATCH "repos/$REPO/issues/$issue" -f state=closed > /dev/null
    resume "Issue #$issue fermée : tout repasse"
  else
    resume "Aucune issue : tout passe"
  fi
  exit 0
fi

{
  echo "La vérification « Vrai Home Assistant » échoue sur la prochaine version de Home Assistant."
  echo "À corriger avant de mettre à jour Home Assistant chez vous."
  echo
  cat rapport-ha.md
  echo
  if [ -n "${CAPTURES:-}" ]; then echo "📸 [Captures]($CAPTURES) · [Détail]($RUN)"; else echo "[Détail]($RUN)"; fi
} > issue.md
if [ -n "$issue" ]; then
  gh api -X PATCH "repos/$REPO/issues/$issue" -F body=@issue.md > /dev/null
  resume "Issue #$issue mise à jour"
else
  issue=$(gh api -X POST "repos/$REPO/issues" -f title="$titre" -F body=@issue.md --jq .number)
  resume "Issue #$issue ouverte"
fi
