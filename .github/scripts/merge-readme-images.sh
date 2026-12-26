#!/usr/bin/env bash
# Merges the "chore: update README images" PR by itself once its checks are green. Only that PR.
# GitHub runs no check on a PR created by a workflow, and doesn't count those started by hand: they are
# started here on its branch, then their results are written on its commit, where the rules of main read them.
# If a check fails, nothing is merged: the PR stays open and this job is red.
# Variables: GH_TOKEN, REPO, PR (number), SHA (the commit the PR was created with), BRANCH.
set -euo pipefail
say() { echo "$1" | tee -a "$GITHUB_STEP_SUMMARY"; }

# Only generated files: anything else needs a person
files=$(gh api "repos/$REPO/pulls/$PR/files?per_page=100" --paginate --jq '.[].filename')
other=$(grep -vE '^(docs/images/|README(\.fr)?\.md$)' <<< "$files" || true)
if [ -z "$files" ] || [ -n "$other" ]; then
  say "## ❌ PR #$PR not merged: it changes other files than the images and the READMEs"
  echo "$other"
  exit 1
fi

title=$(gh api "repos/$REPO/pulls/$PR" --jq .title)

# Starts a workflow on the PR's branch, waits for its end, and writes its result under the name of the required check
check() {
  local workflow=$1 name=$2; shift 2
  local since id="" conclusion state
  since=$(date -u -d '1 minute ago' +%Y-%m-%dT%H:%M:%SZ)   # GitHub's clock may be a little behind
  gh workflow run "$workflow" --repo "$REPO" --ref "$BRANCH" "$@"
  for _ in $(seq 30); do
    sleep "${PAUSE:-5}"
    id=$(gh api "repos/$REPO/actions/workflows/$workflow/runs?event=workflow_dispatch&head_sha=$SHA&created=%3E%3D$since" --jq '.workflow_runs[0].id // empty')
    [ -n "$id" ] && break
  done
  [ -z "$id" ] && { say "## ❌ PR #$PR not merged: \"$name\" didn't start"; return 1; }
  # No limit here: the job's own timeout stops it
  until [ "$(gh api "repos/$REPO/actions/runs/$id" --jq .status)" = "completed" ]; do sleep "${PAUSE:-15}"; done
  # The required job itself, not the whole run: a skipped or missing job is not a pass
  conclusion=$(gh api "repos/$REPO/actions/runs/$id/jobs?per_page=100" --jq "[.jobs[] | select(.name == \"$name\")][0].conclusion // \"missing\"")
  state=failure; [ "$conclusion" = "success" ] && state=success
  gh api -X POST "repos/$REPO/statuses/$SHA" -f state="$state" -f context="$name" \
    -f description="Started by README images: $conclusion" -f target_url="https://github.com/$REPO/actions/runs/$id" > /dev/null
  echo "$name: $conclusion"
  [ "$state" = "success" ] || { say "## ❌ PR #$PR not merged: \"$name\" ended with \"$conclusion\""; return 1; }
}
check pr-title.yml "Conventional Commits title" -f title="$title"
check checks.yml "Build and tests"

# "sha": refused if the PR changed in the meantime. GitHub can take a few seconds to see the results: a few tries
for try in 1 2 3 4 5; do
  if gh api -X PUT "repos/$REPO/pulls/$PR/merge" -f merge_method=squash -f sha="$SHA" \
    -f commit_title="$title (#$PR)" -f commit_message="" > /dev/null; then
    say "## ✅ Images PR #$PR merged"
    exit 0
  fi
  [ "$try" = 5 ] || sleep "${PAUSE:-10}"
done
say "## ❌ PR #$PR: checks green, but GitHub refused the merge. See the message above"
exit 1
