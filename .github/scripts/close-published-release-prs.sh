#!/usr/bin/env bash
# Closes a release PR left open for a version that is already published.
# It happens when the release PR is merged while Release Please is still updating it for the previous merge:
# it finds its PR closed and opens the same one again.
# Variables: GH_TOKEN, REPO.
set -euo pipefail
prs=$(gh api "repos/$REPO/pulls?state=open&base=main&per_page=100" \
  --jq '.[] | select(.head.ref | startswith("release-please--")) | "\(.number) \(.title)"')
while read -r number title; do
  version=$(sed -nE 's/^.*release ([0-9]+\.[0-9]+\.[0-9]+)$/\1/p' <<< "$title")
  [ -z "$version" ] && continue
  if gh api "repos/$REPO/git/ref/tags/v$version" > /dev/null 2>&1; then
    gh api -X POST "repos/$REPO/issues/$number/comments" \
      -f body="Closed automatically: v$version is already published, this PR is a duplicate." > /dev/null
    gh api -X PATCH "repos/$REPO/pulls/$number" -f state=closed > /dev/null
    echo "Duplicate PR #$number closed: v$version is already published"
  fi
done <<< "$prs"
