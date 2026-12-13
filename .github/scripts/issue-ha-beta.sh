#!/usr/bin/env bash
# "Home Assistant beta: Glasshaus needs checking" issue: opened or updated if the test fails, closed when it passes again.
# Variables: GH_TOKEN, REPO, STATUS, SCREENSHOTS, RUN.
set -euo pipefail
title="Home Assistant beta: Glasshaus needs checking"
issue=$(gh api "repos/$REPO/issues?state=open&per_page=100" --jq "[.[] | select(.title == \"$title\")][0].number")
[ "$issue" = "null" ] && issue=""
summary() { echo "$1"; echo "$1" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"; }

if [ "$STATUS" = "success" ]; then
  if [ -n "$issue" ]; then
    gh api -X POST "repos/$REPO/issues/$issue/comments" -f body="✅ Everything passes again on $(head -1 ha-report.md | sed 's/^## ✅ //'). [Details]($RUN)" > /dev/null
    gh api -X PATCH "repos/$REPO/issues/$issue" -f state=closed > /dev/null
    summary "Issue #$issue closed: everything passes again"
  else
    summary "No issue: everything passes"
  fi
  exit 0
fi

{
  echo "The \"Real Home Assistant\" check fails on the next Home Assistant version."
  echo "Fix it before updating your own Home Assistant."
  echo
  cat ha-report.md
  echo
  if [ -n "${SCREENSHOTS:-}" ]; then echo "📸 [Screenshots]($SCREENSHOTS) · [Details]($RUN)"; else echo "[Details]($RUN)"; fi
} > issue.md
if [ -n "$issue" ]; then
  gh api -X PATCH "repos/$REPO/issues/$issue" -F body=@issue.md > /dev/null
  summary "Issue #$issue updated"
else
  issue=$(gh api -X POST "repos/$REPO/issues" -f title="$title" -F body=@issue.md --jq .number)
  summary "Issue #$issue opened"
fi
