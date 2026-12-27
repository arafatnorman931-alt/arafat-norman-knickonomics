#!/usr/bin/env bash
# Stays on while games are played: every ten minutes it adds games that have finished, checks everything and publishes.
# GitHub skips most short timed jobs, so one long run is the only dependable way to be there when a game ends.
set -uo pipefail
R="node --max-old-space-size=4096 --import ./scripts/lib/register.mjs"; N=/tmp/night; END=$((SECONDS + ${MINUTES_ON:-330} * 60)); B=${BRANCH:-main}
git config user.name "github-actions[bot]"; git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
rebuild() { node scripts/sync-model-data.mjs && $R scripts/build-player-index.mjs && $R scripts/build-boards.mjs; }
while :; do
  git rebase --abort 2>/dev/null; git fetch -q origin "$B" && git reset -q --hard "origin/$B" && git clean -fdq data public
  $R scripts/update-live-data.mjs; git add -A data public
  rm -f $N/box.csv; $R scripts/night.mjs --out $N || echo '{"ready":false,"ahead":1,"waiting":1}' > $N/state.json
  # Who is playing tonight stays, even when a box score does not pass.
  git add -A data/highlights
  if [ -f $N/box.csv ]; then
    NIGHT=$(node -p "require('$N/state.json').night || ''")
    if ! { $R scripts/update-season.mjs --file $N/box.csv && $R scripts/build-records.mjs --file $N/box.csv --night "$NIGHT" && rebuild && DAILY=1 $R scripts/test.mjs; }; then
      echo "A check failed. Player stats stay as they were."; git restore --worktree data public; git clean -fdq data public
    fi
  fi
  if ! { git diff --quiet HEAD -- data public && [ -z "$(git ls-files --others --exclude-standard data public)" ]; }; then
    # Scores alone still need their own check before they are published.
    if git diff --quiet -- data public && [ -z "$(git ls-files --others --exclude-standard data public)" ]; then rebuild && DAILY=1 $R scripts/test.mjs || { git reset -q --hard; }; fi
    git add -A data public; git diff --cached --quiet || { git commit -qm "data: game night $(date -u +%Y-%m-%dT%H:%MZ)" && { git pull -q --rebase && git push -q || echo "Another job was writing. Trying again next time."; }; }
  fi
  [ "$(node -p "const s=require('$N/state.json'); s.ahead || s.waiting ? 1 : 0")" = 1 ] || { echo "Every game is in."; break; }
  [ $((SECONDS + 600)) -lt $END ] || { echo "Time is up. The next run carries on."; break; }
  sleep 600
done
