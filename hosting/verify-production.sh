#!/usr/bin/env bash
# Inspect a clean snapshot of the published branch without rebuilding or publishing.
set -euo pipefail

release=$(mktemp -d)
trap 'rm -rf -- "$release"' EXIT

# A shallow fetch is sufficient in CI. Keep local checkout history intact.
if [[ ${GITHUB_ACTIONS:-} == true ]]; then
  git fetch --no-tags --depth=1 origin refs/heads/production
else
  git fetch --no-tags origin refs/heads/production
fi

current=$(git rev-parse FETCH_HEAD)

# A manual verify-only run checks the current branch tip. A publish pins the commit.
if [[ -n ${EXPECTED_PRODUCTION:-} && "$current" != "$EXPECTED_PRODUCTION" ]]; then
  echo "Expected production $EXPECTED_PRODUCTION but found $current. Run verify-only for the current release." >&2
  exit 1
fi

echo "Checking production $current"
git archive "$current" | tar -x -C "$release"

if [[ ! -s "$release/release.json" ]]; then
  echo "Production $current has no release.json. Check that it was built with this workflow." >&2
  exit 1
fi

node hosting/verify-release.mjs "$release" --live
