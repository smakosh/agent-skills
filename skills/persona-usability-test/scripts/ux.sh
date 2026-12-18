#!/bin/bash
# Drive the user's own signed-in Google Chrome (macOS) through JXA, one tab per persona.
# Run state (window id, screenshot lock) lives in $UX_RUN, default ./ux-run.
set -o pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
RUN="${UX_RUN:-./ux-run}"
mkdir -p "$RUN"
JXA() { osascript -l JavaScript "$HERE/ux.js" "$@"; }
op="$1"; shift
case "$op" in
  setup)
    JXA setup "$1" > "$RUN/window" && cat "$RUN/window" ;;
  open)
    [ -s "$RUN/window" ] || { echo "run: ux.sh setup <url> first" >&2; exit 1; }
    for _ in $(seq 1 120); do mkdir "$RUN/.openlock" 2>/dev/null && break; sleep 0.5; done
    JXA open "$(cat "$RUN/window")" "$1"
    rmdir "$RUN/.openlock" 2>/dev/null
    sleep 4 ;;
  wait)
    sleep "${1:-5}"; echo waited ;;
  shot)
    tab="$1"; out="$2"; mkdir -p "$(dirname "$out")"
    for _ in $(seq 1 240); do mkdir "$RUN/.shotlock" 2>/dev/null && break; sleep 0.5; done
    b=$(JXA activate "$tab") && sleep 0.8 && screencapture -x -R"$b" "$out" && sips -Z 1400 "$out" >/dev/null 2>&1
    rc=$?
    rmdir "$RUN/.shotlock" 2>/dev/null
    url=$(JXA js "$tab" "location.href" 2>/dev/null)
    [ $rc -eq 0 ] && echo "saved $out ($url)" || echo "shot failed"
    ;;
  ""|-h|--help)
    echo "usage: ux.sh setup <url> | open <url> | snap <tab> [chars] | click <tab> <n> | type <tab> <n> <text> | enter <tab> <n> | scroll <tab> [px] | nav <tab> <url> | js <tab> <expr> | wait [s] | shot <tab> <file.png> | close <tab>" ;;
  *)
    JXA "$op" "$@" ;;
esac
