#!/usr/bin/env bash
# Publishes the real Home Assistant screenshots on the "ha-screenshots" branch and comments on the PR.
#  - On main: the screenshots become the reference (main/ folder) for the PRs' before/after.
#  - On a PR: compares with main, publishes in pr-<number>/ and updates the "Real Home Assistant" comment.
# The ha-screenshots branch keeps a single commit (replaced each time): it does not grow.
# Variables: GH_TOKEN, REPO, PR (empty on main), STATUS, RUN.
set -euo pipefail
BRANCH=ha-screenshots
FOLDER=$([ -n "${PR:-}" ] && echo "pr-$PR" || echo main)
work=$(mktemp -d)

for attempt in 1 2 3; do
  rm -rf "$work/tree" "$work/comparison" && mkdir -p "$work/tree"
  previous=""
  if git fetch -q --depth=1 origin "$BRANCH" 2>/dev/null; then
    previous=$(git rev-parse FETCH_HEAD)
    git archive FETCH_HEAD | tar -x -C "$work/tree"
  fi

  # Before/after against main's reference
  if [ -n "${PR:-}" ]; then
    node scripts/compare-screenshots.ts "$work/tree/main" ha-screenshots "$work/comparison"
  fi

  # Folders of closed PRs: removed
  for d in "$work"/tree/pr-*; do
    [ -d "$d" ] || continue
    n=${d##*/pr-}
    [ "$(gh api "repos/$REPO/pulls/$n" --jq .state 2>/dev/null || echo closed)" = "open" ] || rm -rf "$d"
  done
  rm -rf "${work:?}/tree/$FOLDER" && mkdir -p "$work/tree/$FOLDER"
  cp ha-screenshots/*.jpg ha-screenshots/screenshots.json "$work/tree/$FOLDER/"
  cp ha-report.md "$work/tree/$FOLDER/" 2>/dev/null || true
  [ -d "$work/comparison" ] && cp "$work"/comparison/* "$work/tree/$FOLDER/"

  # Cloudflare also builds this branch: a tiny dependency-free site that lists the screenshots
  cat > "$work/tree/README.md" <<'TXT'
# Real Home Assistant screenshots

Branch written by the "Real Home Assistant" check (.github/workflows/checks.yml). Do not edit by hand.
- `main/`: screenshots of the main branch, the before/after reference.
- `pr-<number>/`: screenshots and before/after of each open PR.
TXT
  printf '{\n  "name": "ha-screenshots",\n  "private": true,\n  "scripts": { "site": "mkdir -p _site && cp -r main pr-* _site/ 2>/dev/null; echo ok" }\n}\n' > "$work/tree/package.json"
  printf '{\n  "name": "glasshaus",\n  "compatibility_date": "2026-12-01",\n  "assets": { "directory": "./_site" }\n}\n' > "$work/tree/wrangler.jsonc"

  # A single parentless commit, pushed in place of the old one (only if nobody wrote in the meantime)
  export GIT_INDEX_FILE="$work/index"
  rm -f "$GIT_INDEX_FILE"
  git --git-dir="$PWD/.git" --work-tree="$work/tree" -C "$work/tree" add -A .
  tree=$(git write-tree)
  unset GIT_INDEX_FILE
  commit=$(GIT_AUTHOR_NAME="github-actions[bot]" GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com" \
    GIT_COMMITTER_NAME="github-actions[bot]" GIT_COMMITTER_EMAIL="41898282+github-actions[bot]@users.noreply.github.com" \
    git commit-tree "$tree" -m "Real Home Assistant screenshots ($FOLDER)")
  if git push -q --force-with-lease="$BRANCH:$previous" origin "$commit:refs/heads/$BRANCH"; then break; fi
  [ "$attempt" = 3 ] && { echo "Could not publish the screenshots"; exit 1; }
  sleep $((attempt * 5))
done

link="https://github.com/$REPO/tree/$BRANCH/$FOLDER"
echo "Screenshots published: $link"
echo "📸 [Screenshots published on the $BRANCH branch]($link)" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
[ -z "${PR:-}" ] && exit 0

# PR comment
{
  echo "<!-- real-ha -->"
  cat ha-report.md
  echo
  echo "### Before / after"
  echo
  node --input-type=module -e "
    import { readFileSync, existsSync } from 'node:fs';
    const f = '$work/comparison/comparison.json';
    const c = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
    const url = (n) => 'https://github.com/$REPO/blob/$commit/$FOLDER/' + n + '?raw=true';
    if (!c || !c.reference) console.log('No reference from main yet: it will be ready after the next merge into main.');
    else if (!c.changed.length) console.log('No screenshot changed compared with main (' + c.identical + ' identical).');
    else {
      console.log(c.changed.length + ' screenshot(s) changed compared with main, changed areas veiled in red (' + c.identical + ' identical):\n');
      for (const x of c.changed) console.log('**' + x.theme + ' · ' + x.format + ' · ' + x.screen + '** (' + x.part + '% of the image)\n\n<img src=\"' + url(x.image) + '\" width=\"720\">\n');
    }
    if (c && c.reference && c.added.length) console.log('\nNew screenshots: ' + c.added.map((x) => x.file).join(', '));
  "
  echo
  echo "<details><summary>All screenshots</summary>"
  echo
  node --input-type=module -e "
    import { readFileSync } from 'node:fs';
    const { screenshots } = JSON.parse(readFileSync('ha-screenshots/screenshots.json', 'utf8'));
    const url = (n) => 'https://github.com/$REPO/blob/$commit/$FOLDER/' + n + '?raw=true';
    for (const theme of [...new Set(screenshots.map((c) => c.theme))]) {
      console.log('\n**' + theme + '**\n');
      console.log(screenshots.filter((c) => c.theme === theme).map((c) => '<a href=\"' + url(c.file) + '\"><img src=\"' + url(c.file) + '\" width=\"' + (c.format === 'pc' ? 300 : 150) + '\" title=\"' + c.format + ' · ' + c.screen + '\"></a>').join(' '));
    }
  "
  echo
  echo "</details>"
  echo
  echo "### Try this version on your Home Assistant"
  echo
  echo "1. Copy the **Preview** address from Cloudflare's comment on this PR."
  echo "2. In Home Assistant, paste it into **Glasshaus · version address**, then press **Glasshaus · install version**."
  echo "3. Reload the page. To go back afterwards: **Glasshaus · back to main version**."
  echo
  echo "[Check details]($RUN)"
} > comment-ha.md

old_comment=$(gh api "repos/$REPO/issues/$PR/comments?per_page=100" --jq '[.[] | select(.body | startswith("<!-- real-ha -->"))][0].id')
if [ -n "$old_comment" ] && [ "$old_comment" != "null" ]; then
  gh api -X PATCH "repos/$REPO/issues/comments/$old_comment" -F body=@comment-ha.md > /dev/null
  echo "\"Real Home Assistant\" comment updated on PR #$PR"
else
  gh api -X POST "repos/$REPO/issues/$PR/comments" -F body=@comment-ha.md > /dev/null
  echo "\"Real Home Assistant\" comment added on PR #$PR"
fi
