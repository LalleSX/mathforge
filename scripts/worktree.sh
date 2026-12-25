#!/usr/bin/env bash
# pnpm worktree <path> [git worktree add options]
#
# A second checkout that is ready for checks. A plain worktree has no packages
# and no caches, so its first typecheck and lint start from nothing.
set -euo pipefail

[ $# -ge 1 ] || { echo "usage: pnpm worktree <path> [-b <branch>] [<commit>]" >&2; exit 2; }
from=$(git rev-parse --show-toplevel)
path=$1
shift
git worktree add "$path" "$@"
to=$(cd "$path" && pwd -P)

# Hard links take no space and no time, but only work within one file system.
if [ -d "$from/node_modules" ] && cp -al "$from/node_modules" "$to/node_modules" 2>/dev/null; then
  # Caches are written in place, so a linked one would be shared with this checkout.
  rm -rf "$to"/node_modules/{.cache,.vite,.vite-temp,.vitest-cache}
  mkdir "$to/node_modules/.cache"
  cache=node_modules/.cache
  [ ! -f "$from/$cache/tsbuildinfo" ] || cp "$from/$cache/tsbuildinfo" "$to/$cache/"
  # ESLint's cache names files by absolute path. It compares contents, so files that differ are linted again.
  [ ! -f "$from/$cache/eslintcache" ] || sed "s#\"$from/#\"$to/#g" "$from/$cache/eslintcache" > "$to/$cache/eslintcache"
  cmp -s "$from/pnpm-lock.yaml" "$to/pnpm-lock.yaml" || (cd "$to" && pnpm install --frozen-lockfile --prefer-offline)
else
  rm -rf "$to/node_modules"
  (cd "$to" && pnpm install --frozen-lockfile --prefer-offline)
fi
echo "Ready: $to"
