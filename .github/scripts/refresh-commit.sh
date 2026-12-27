#!/usr/bin/env bash
# Commit refreshed site data, push it to $GITHUB_REF_NAME and dispatch the deploy.
# Usage: FILES="path path" refresh-commit.sh DIR, from a clean checkout.
# DIR holds a full copy of every path in FILES, so a file missing from it is deleted here.
# Dependency code wrote DIR, so do not trust it: only regular data files under FILES are
# copied, never as executables. A symlink or another file type stops the run.
# Needs GH_TOKEN and GITHUB_REPOSITORY.
set -euo pipefail

src=$1
list=$(mktemp)
trap 'rm -f "$list"' EXIT

refuse() { # %q keeps a newline in a file name from starting a workflow command
  printf '::error::Refused %q from the build job: %s.\n' "$1" "$2"
  exit 1
}

# Before the copy: a symlinked parent directory would lead it outside DIR.
odd=$(find "$src" ! -type f ! -type d)
[ -z "$odd" ] || refuse "$odd" "not a regular file"

# find fails when a path in FILES is missing, so an incomplete copy deletes nothing.
# shellcheck disable=SC2086 # FILES is a list of fixed paths.
(cd "$src" && find $FILES -type f -print0) >"$list"
while IFS= read -r -d '' path; do
  [[ $path =~ ^[A-Za-z0-9._/-]+\.(bib|cff|jpg|json|jsonl|jsonld|png|txt|webp)$ ]] || refuse "$path" "not a data file"
done <"$list"

# shellcheck disable=SC2086
rm -rf -- $FILES
while IFS= read -r -d '' path; do
  mkdir -p "$(dirname "$path")"
  install -m 644 "$src/$path" "$path"
done <"$list"

# shellcheck disable=SC2086
git ls-files --modified --others --exclude-standard -z -- $FILES >"$list"
if [ ! -s "$list" ]; then
  echo "No change in the site data."
  exit 0
fi
git config user.name "github-actions[bot]"
git config user.email "github-actions[bot]@users.noreply.github.com"
git add --pathspec-from-file="$list" --pathspec-file-nul
git commit -m "chore: refresh site data"
# Rebase onto commits that landed while the workflow ran.
git pull --rebase origin "$GITHUB_REF_NAME"
git push "https://x-access-token:$GH_TOKEN@github.com/$GITHUB_REPOSITORY.git" "HEAD:$GITHUB_REF_NAME"
gh workflow run deploy.yml --ref "$GITHUB_REF_NAME"
