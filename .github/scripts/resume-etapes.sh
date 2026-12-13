#!/usr/bin/env bash
# Résumé Markdown d'une vérification : une ligne par étape (✅ ❌ ⏭️), puis le rapport détaillé s'il existe.
# Usage : ETAPES="Nom|outcome (une par ligne)" resume-etapes.sh "Titre" [rapport.md]
set -euo pipefail
titre=$1 rapport=${2:-}
icone() { case "$1" in success) echo ✅ ;; failure) echo ❌ ;; cancelled) echo ⛔ ;; *) echo ⏭️ ;; esac; }
echec=0
case "$ETAPES" in *'|failure'*|*'|cancelled'*) echec=1 ;; esac
echo "## $([ $echec = 0 ] && echo ✅ || echo ❌) $titre"
echo
echo "| | Étape |"
echo "|---|---|"
while IFS='|' read -r nom etat; do
  if [ -n "$nom" ]; then echo "| $(icone "$etat") | $nom |"; fi
done <<< "$ETAPES"
echo
if [ -n "$rapport" ] && [ -f "$rapport" ]; then cat "$rapport"; fi
