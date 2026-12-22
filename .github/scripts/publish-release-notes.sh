#!/usr/bin/env bash
# Puts docs/releases/<version>.md on the GitHub release, in place of the automatic list of PR titles.
# Just after a release: the notes of that version. On any other merge: the notes the merge changed, if their version is published.
# Variables: GH_TOKEN, REPO, TAG (empty when nothing was just published).
set -euo pipefail
if [ -n "${TAG:-}" ]; then
  versions=${TAG#v}
else
  versions=$(git diff --name-only --diff-filter=AM HEAD~1 HEAD -- docs/releases | sed -nE 's#^docs/releases/([0-9]+\.[0-9]+\.[0-9]+)\.md$#\1#p')
fi
[ -z "$versions" ] && { echo "No release notes to publish"; exit 0; }
for version in $versions; do
  if [ ! -f "docs/releases/$version.md" ]; then
    echo "No docs/releases/$version.md: release v$version keeps the automatic list"
  elif [ -z "${TAG:-}" ] && ! gh api "repos/$REPO/git/ref/tags/v$version" > /dev/null 2>&1; then
    echo "v$version is not published yet: its notes will go out with it"
  else
    node scripts/release-notes.ts "$version" > release-notes.md
    gh release edit "v$version" --repo "$REPO" --notes-file release-notes.md
    echo "Release notes of v$version published"
  fi
done
