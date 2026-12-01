#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${CPPGAME_TEST_PORT:-18080}"
LOG="$ROOT/logs/test-server.log"
TMP="$(mktemp -d)"
mkdir -p "$ROOT/logs"
GAME_DB_PATH="$TMP/game.db" "$ROOT/build/cppgame" "$ROOT/public" "$PORT" >"$LOG" 2>&1 &
PID=$!
trap 'kill "$PID" 2>/dev/null || true; rm -rf "$TMP"' EXIT
for _ in {1..50}; do
  curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && break
  sleep .1
done
curl -fsS "http://127.0.0.1:$PORT/api/health" >"$TMP/health.json"
BASE="http://127.0.0.1:$PORT"
status() { curl -sS -o /dev/null -w '%{http_code}' "$@"; }

python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d=={"status":"ok","service":"cppGame","version":"1.0.0"}' "$TMP/health.json"
for path in / /index.html /game /game/chick-run.css /game/chick-run.js /assets/favicon.svg; do
  [[ "$(status "$BASE$path")" == 200 ]] || { echo "FAIL $path"; exit 1; }
done
headers="$(curl -sSI "$BASE/")"
[[ "$headers" == *'X-Content-Type-Options: nosniff'* ]]
[[ "$headers" == *'X-Frame-Options: DENY'* ]]
[[ "$headers" == *'Content-Security-Policy:'* ]]

page="$(curl -fsS "$BASE/game")"
[[ "$page" == *'小鸡过草地 · 编程游戏'* && "$page" == *'id="runBtn"'* ]]
[[ "$page" == *'data-level="1"'* && "$page" == *'data-level="2"'* && "$page" == *'data-level="3"'* && "$page" == *'data-level="4"'* ]]
[[ "$page" == *'id="playerDialog"'* && "$page" == *'id="cancelPlayer"'* && "$page" == *'id="playerName"'* ]]
[[ "$page" != *'https://cdn.jsdelivr.net'* && "$page" != *'主站'* ]]
curl -fsS -o "$TMP/chick-run.js" "$BASE/game/chick-run.js"
curl -fsS -o "$TMP/chick-run.css" "$BASE/game/chick-run.css"
for token in isAir isGround validateSequence runLevelFour unlockWithKey speedForLevel runLevelTwo previewBird __gameProbe; do
  grep -q "$token" "$TMP/chick-run.js"
done
grep -q 'hasKey && (isDay || isYellow)' "$TMP/chick-run.js"
grep -q '!isDay || hasKey' "$TMP/chick-run.js"
grep -q '!isDay && isYellow' "$TMP/chick-run.js"
grep -q 'chick-position' "$TMP/chick-run.css"
! grep -q 'energy--\|chickRun.records' "$TMP/chick-run.js"

for legacy in /test /test/chick-run.css /test/chick-run.js /admin/test/chick-run /admin/test/chick-run.css /admin/test/chick-run.js; do
  [[ "$(status "$BASE$legacy")" == 301 ]] || { echo "FAIL legacy $legacy"; exit 1; }
done
curl -fsSI "$BASE/test" | grep -qi '^Location: /game'
[[ "$(status "$BASE/data/game.db")" == 404 ]]
[[ "$(status "$BASE/api/not-found")" == 404 ]]
[[ "$(status -X PUT "$BASE/api/game/records")" == 405 ]]

curl -fsS "$BASE/api/game/records" >"$TMP/empty.json"
python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d["total"]==0 and d["records"]==[]' "$TMP/empty.json"
[[ "$(status "$BASE/api/game/records?limit=0")" == 400 ]]
[[ "$(status -H 'Content-Type: application/json' --data '{"name":"","level":1}' "$BASE/api/game/records")" == 400 ]]
[[ "$(status -H 'Content-Type: application/json' --data '{"name":"非法关卡","level":5}' "$BASE/api/game/records")" == 400 ]]
curl -fsS -H 'Content-Type: application/json' --data '{"name":"第一位同学","level":1}' "$BASE/api/game/records" >"$TMP/record-1.json"
curl -fsS -H 'Content-Type: application/json' --data '{"name":"第二位同学","level":4}' "$BASE/api/game/records" >"$TMP/record-2.json"
python3 -c 'import json,sys; a=json.load(open(sys.argv[1])); b=json.load(open(sys.argv[2])); assert a["record"]["id"]==1 and b["record"]["id"]==2 and b["record"]["level"]==4' "$TMP/record-1.json" "$TMP/record-2.json"
curl -fsS "$BASE/api/game/records?limit=1" >"$TMP/latest.json"
python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d["total"]==2 and len(d["records"])==1 and d["records"][0]["name"]=="第二位同学"' "$TMP/latest.json"
python3 - "$TMP/game.db" <<'PY'
import sqlite3,sys
con=sqlite3.connect(sys.argv[1])
assert con.execute('select count(*) from completion_records').fetchone()[0]==2
assert con.execute('select name,level from completion_records where id=2').fetchone()==('第二位同学',4)
assert con.execute('pragma integrity_check').fetchone()[0]=='ok'
con.close()
PY

for level in 1 2 3 1 2 3; do
  [[ "$(status -H 'Content-Type: application/json' --data "{\"name\":\"限流测试\",\"level\":$level}" "$BASE/api/game/records")" == 201 ]]
done
[[ "$(status -H 'Content-Type: application/json' --data '{"name":"超过限额","level":1}' "$BASE/api/game/records")" == 429 ]]
echo "cppGame smoke tests passed"
