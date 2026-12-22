#!/usr/bin/env bash
# Publish only the checked artifact. Hostinger follows this independent history.
set -euo pipefail

release="$PWD/.output/public"
source_commit=$(git rev-parse HEAD)

if [[ $source_commit != "${GITHUB_SHA:?Missing source commit}" ]]; then
  echo "::error::The checkout differs from the tested commit." >&2
  exit 1
fi

RELEASE_SOURCE="$source_commit" node hosting/verify-release.mjs "$release"

work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT

# An absent branch is expected once. A failed lookup must stop the release.
existing=$(git ls-remote origin refs/heads/production)
previous=""

if [[ -n $existing ]]; then
  git fetch --no-tags --depth=1 origin refs/heads/production
  previous=$(git rev-parse FETCH_HEAD)

  if git cat-file -e "$previous:package.json" 2>/dev/null; then
    echo "::error::The production branch contains source code. Review it before publishing." >&2
    exit 1
  fi
fi

# An empty index keeps source files out and drops obsolete generated assets.
git_dir=$(git rev-parse --absolute-git-dir)

tree=$(
  export GIT_INDEX_FILE="$work/index" GIT_DIR="$git_dir" GIT_WORK_TREE="$release"
  cd "$release"

  git read-tree --empty
  git -c core.autocrlf=false add --force --all -- .
  git write-tree
)

# Check main as late as possible so an older build cannot overwrite a newer one.
latest=$(git ls-remote --exit-code origin refs/heads/main | cut -f1)

if [[ $source_commit != "$latest" ]]; then
  echo "::error::A newer commit is on main. Publish its verified build instead." >&2
  exit 1
fi

if [[ -n $previous && $(git rev-parse "$previous^{tree}") == "$tree" ]]; then
  commit=$previous
  echo "The verified site is already on production."
else
  # Start an independent history once, then append each release by fast-forward.
  args=("$tree")

  if [[ -n $previous ]]; then
    args+=(-p "$previous")
  fi

  commit=$(
    git -c user.name='jaa134' \
      -c user.email='dev@jacob-alspaw.com' \
      commit-tree "${args[@]}" \
      -m "Publish CWRUded ${source_commit:0:7}" \
      -m "Source: $source_commit"
  )

  git push origin "$commit:refs/heads/production"
  echo "Published $commit to production."
fi

# Both new and unchanged releases must pass the same live checks.
if [[ -n ${GITHUB_OUTPUT:-} ]]; then
  echo "production_sha=$commit" >> "$GITHUB_OUTPUT"
fi
