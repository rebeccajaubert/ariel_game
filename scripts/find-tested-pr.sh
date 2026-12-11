#!/usr/bin/env bash
set -euo pipefail

tree=$(git rev-parse 'HEAD^{tree}')
pr_head=$(gh api "repos/$GITHUB_REPOSITORY/commits/$GITHUB_SHA/pulls" --jq "
  .[] | select(.merged_at != null and .merge_commit_sha == \"$GITHUB_SHA\"
    and .base.ref == \"main\" and .head.repo.full_name == \"$GITHUB_REPOSITORY\") | .head.sha")
[[ "$pr_head" =~ ^[0-9a-f]{40}$ ]] || exit 1

run_id=$(gh run list --repo "$GITHUB_REPOSITORY" --workflow ci.yml \
  --event pull_request --commit "$pr_head" --status success --limit 1 \
  --json databaseId --jq '.[0].databaseId // empty')
[[ "$run_id" =~ ^[0-9]+$ ]] || exit 1

artifact=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$run_id/artifacts?name=tested-tree-$tree" \
  --jq ".artifacts[] | select(.name == \"tested-tree-$tree\" and .expired == false) | .id")
[[ "$artifact" =~ ^[0-9]+$ ]] || exit 1
printf '%s\n' "$run_id"
