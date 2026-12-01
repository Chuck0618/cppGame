#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
PORT="${CPPGAME_PORT:-8080}"
HOST="${CPPGAME_HOST:-127.0.0.1}"
cd "$ROOT"
make -s
mkdir -p logs data
if [[ -f logs/server.pid ]]; then
  PID="$(cat logs/server.pid)"
  if kill -0 "$PID" 2>/dev/null && grep -aq 'cppgame' "/proc/$PID/cmdline" 2>/dev/null; then
    echo "Already running: PID $PID, $HOST:$PORT"
    exit 0
  fi
fi
nohup "$ROOT/build/cppgame" "$ROOT/public" "$PORT" "$HOST" >> "$ROOT/logs/server.log" 2>&1 &
echo $! > logs/server.pid
sleep 1
kill -0 "$(cat logs/server.pid)"
echo "cppGame: PID $(cat logs/server.pid), http://$HOST:$PORT/"
