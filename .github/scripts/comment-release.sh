#!/usr/bin/env bash
# "✅ ready to publish / ❌ do not publish" comment on the release PR (a single one, updated each time).
# Variables: GH_TOKEN, REPO, BRANCH, STATUS, PREVIEW (screenshots link), RUN.
set -euo pipefail
pr=$(gh api "repos/$REPO/pulls?head=${REPO%%/*}:$BRANCH&state=open" --jq '.[0].number')
[ -z "$pr" ] && { echo "No open release PR for $BRANCH"; exit 0; }
version=$(node -p "require('./package.json').version")
{
  echo "<!-- release-check -->"
  if [ "$STATUS" = "success" ]; then
    echo "## ✅ Version $version checked: ready to publish"
  else
    echo "## ❌ Version $version: checks failed, do not publish"
  fi
  echo
  echo "Checked on commit \`${GITHUB_SHA:0:7}\`, exactly what the release will contain."
  echo
  if [ -f "docs/releases/$version.md" ]; then
    echo "📝 Release notes: [docs/releases/$version.md](https://github.com/$REPO/blob/$BRANCH/docs/releases/$version.md)"
  else
    echo "📝 No \`docs/releases/$version.md\`: normal, the illustrated notes come in a PR opened after the publication. Until it is merged, the release shows the list of PR titles."
  fi
  echo
  [ -f report.md ] && cat report.md
  echo
  [ -n "${PREVIEW:-}" ] && echo "📸 **[Screenshots and demo]($PREVIEW)**: every view, in every theme, on mobile and desktop."
  echo
  echo "[Check details]($RUN)"
} > comment.md
old=$(gh api "repos/$REPO/issues/$pr/comments?per_page=100" --jq '[.[] | select(.body | startswith("<!-- release-check -->") or startswith("<!-- verification-release -->"))][0].id')
if [ -n "$old" ] && [ "$old" != "null" ]; then
  gh api -X PATCH "repos/$REPO/issues/comments/$old" -F body=@comment.md > /dev/null
  echo "Check comment updated on PR #$pr"
else
  gh api -X POST "repos/$REPO/issues/$pr/comments" -F body=@comment.md > /dev/null
  echo "Check comment added on PR #$pr"
fi
