#!/usr/bin/env bash
# Markdown summary of a check: one line per step (✅ ❌ ⏭️), then the detailed report if there is one.
# Usage: STEPS="Name|outcome (one per line)" summarize-steps.sh "Title" [report.md]
set -euo pipefail
title=$1 report=${2:-}
icon() { case "$1" in success) echo ✅ ;; failure) echo ❌ ;; cancelled) echo ⛔ ;; *) echo ⏭️ ;; esac; }
failed=0
case "$STEPS" in *'|failure'*|*'|cancelled'*) failed=1 ;; esac
echo "## $([ $failed = 0 ] && echo ✅ || echo ❌) $title"
echo
echo "| | Step |"
echo "|---|---|"
while IFS='|' read -r name state; do
  if [ -n "$name" ]; then echo "| $(icon "$state") | $name |"; fi
done <<< "$STEPS"
echo
if [ -n "$report" ] && [ -f "$report" ]; then cat "$report"; fi
