#!/usr/bin/env bash
# Starts the Claude scheduled task that writes the release notes. Variable: TOKEN (its own key, which can only start it).
# The answer holds a private link and this log is public: only the status and the error type are shown.
# No automatic retry: each accepted call starts a new run.
set -euo pipefail
url=${URL:-https://api.anthropic.com/v1/claude_code/routines/trig_01So9iMuxdqfZ35LS9dj6nNT/fire}
if [ -z "${TOKEN:-}" ]; then
  echo "❌ The RELEASE_NOTES_TOKEN secret is missing (Settings › Secrets and variables › Actions): the notes were not started"
  exit 1
fi
answer=$(mktemp)
trap 'rm -f "$answer"' EXIT
status=$(curl -sS --max-time 60 -o "$answer" -w '%{http_code}' -X POST "$url" \
  -H "Authorization: Bearer $TOKEN" -H "anthropic-version: 2023-06-01") || status="no answer"
if [ "$status" = 200 ]; then
  echo "✅ Release notes started: a PR with them follows in a few minutes"
else
  echo "❌ Release notes not started: $status $(jq -r '.error.type // empty' "$answer" 2>/dev/null || true)"
  [ "$status" = 401 ] && echo "The key no longer matches the task: generate a new one and update the RELEASE_NOTES_TOKEN secret."
  exit 1
fi
