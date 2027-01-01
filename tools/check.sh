#!/bin/bash
# tools/check.sh [quick|browser|soak|keys|casual] [BASE] : regression checks. With no argument, all of them. BASE is a folder with an older build to compare with:
#   git worktree add /tmp/base 994f8cb && tools/check.sh all /tmp/base
# quick   syntax, physics, crashes and slides, a few seconds, no browser       browser  soak both ways, drift score, keyboard flow, saves (two minutes; keys runs only those last two, soak only the first)
# SLOW=5 in front gives everything five times as long, for a busy machine
# casual  casual mode frames against BASE in all districts (about a minute). Only when asked for: casual mode is no longer looked after
cd "$(dirname "$0")/.."; WHAT=${1:-all}; BASE=$2; O=tools/out; mkdir -p $O; export PORT=${PORT:-8123}; SERVERS=(); JOBS=()
serve() { python3 -m http.server "$1" --directory "$2" >/dev/null 2>&1 & SERVERS+=($!); }
trap 'kill "${SERVERS[@]}" 2>/dev/null' EXIT
job() { local n=$1; shift; rm -f $O/$n.txt; (timeout $((100 * ${SLOW:-1})) "$@" > $O/$n.txt 2>&1 || echo "FAILED, exit $?" >> $O/$n.txt) & JOBS+=($!); NAMES+=($n); }
done_() { wait "${JOBS[@]}"; for n in "${NAMES[@]}"; do echo "== $n"; tail -n 7 $O/$n.txt | cut -c1-220; done; JOBS=(); NAMES=(); }
if [ $WHAT = all ] || [ $WHAT = quick ]; then node tools/preload.mjs; node tools/thumbs.mjs | tail -1; for f in js/*.js js/*/*.js js/*/*/*.js; do node --check --input-type=module < $f || echo "SYNTAX $f"; done; job physics node tools/physics.mjs $BASE; job crash node tools/crash.mjs; job slides node tools/slides.mjs; done_; fi
[ $WHAT = quick ] && exit; serve $PORT .; [ -n "$BASE" ] && serve $((PORT + 1)) "$BASE"; sleep 1
# does the server on this port show this folder? Another one may have had the port already, and the pictures would be somebody else's
shows() { local f; f=$(mktemp "$2/.who-XXXXXX"); curl -sf -o /dev/null "http://localhost:$1/$(basename "$f")"; local r=$?; rm -f "$f"; [ $r = 0 ] || { echo "port $1 is taken by another folder than $2: set PORT to a free one"; exit 1; }; }
shows $PORT .; [ -n "$BASE" ] && shows $((PORT + 1)) "$BASE"
if [ $WHAT = all ] || [ $WHAT = browser ] || [ $WHAT = soak ]; then
  job soak-forward node tools/page.mjs $O/soak0 page/soak.js REV=0; job soak-reverse node tools/page.mjs $O/soak1 page/soak.js REV=1; job drift node tools/page.mjs $O/drift page/drift.js CAR=tsubame; done_; fi
if [ $WHAT = all ] || [ $WHAT = browser ] || [ $WHAT = keys ]; then
  job keys node tools/keys.mjs; done_
  for k in ab c d; do job saves-$k node tools/save.mjs $k; done; done_
fi
if [ -n "$BASE" ] && [ $WHAT = casual ]; then
  for d in 0 1 2; do job new$d node tools/cas.mjs $PORT $O/new$d $d; job old$d node tools/cas.mjs $((PORT + 1)) $O/old$d $d; done; wait "${JOBS[@]}"
  echo "== casual mode, mean difference out of 255"; for d in 0 1 2; do python3 tools/diff.py $O/old$d $O/new$d; done
fi
