# cppGame — ChickRun

A standalone C++ teaching game extracted from the Maple Leaf Math website. ChickRun runs entirely in the browser and uses a small C++17/SQLite backend only for optional, voluntarily submitted completion records. The original website is not required to build or run this project.

## Features

- Four interactive chapters covering `for`, `printf`, strings, nested conditions, and Boolean expressions
- Custom SVG characters and scenery, synchronized animation, pause/resume, speed controls, and synthesized audio
- No external CDN, font, image, or audio service
- Optional player-name submission after a successful chapter
- Bounded record reads, prepared SQLite writes, UTF-8/name validation, and per-IP write throttling
- Security headers, restricted HTTP methods, and a database outside the public mount
- Standalone startup scripts and an automated smoke test

## Requirements

- A C++17 compiler and `make`
- SQLite 3 runtime library (the required headers are vendored)
- Bash, curl, and Python 3 for the smoke test

On Debian or Ubuntu:

```bash
sudo apt install g++ make libsqlite3-0 curl python3
```

## Build and run

```bash
git clone https://github.com/Chuck0618/cppGame.git
cd cppGame
make
./build/cppgame public 8080
```

Open <http://127.0.0.1:8080/> or <http://127.0.0.1:8080/game>.

On systems that provide only an unversioned SQLite linker name, use `make LDLIBS=-lsqlite3`.

The third command-line argument changes the listen address:

```bash
./build/cppgame public 8080 0.0.0.0
```

Use `GAME_DB_PATH` to select another SQLite file. The default is `data/game.db` beside `public/`.

## Background service

```bash
./start.sh
./stop.sh
```

`start.sh` writes `logs/server.pid` and `logs/server.log`. It defaults to `127.0.0.1:8080`; override the address with `CPPGAME_HOST` and `CPPGAME_PORT` when needed.

## Test

```bash
make test
```

The smoke test starts an isolated server with a temporary database and checks page and asset delivery, security headers, legacy redirects, API validation, record ordering, SQLite integrity, and write-rate limiting. It does not touch `data/game.db`.

## API

### Health

```http
GET /api/health
```

### Recent completion records

```http
GET /api/game/records?limit=10
```

`limit` defaults to 10 and must be between 1 and 50. The response contains the exact total and the newest records first.

### Submit a completion record

```http
POST /api/game/records
Content-Type: application/json

{"name":"Player name","level":1}
```

Names are voluntary, limited to 20 Unicode characters, and rejected if they contain control characters. `level` must be an integer from 1 to 4. The server allows eight writes per IP in ten minutes.

## Project layout

```text
public/game.html             Game page
public/game/chick-run.css    Layout, illustration, and animation styles
public/game/chick-run.js     Game engine, interactions, and audio
public/assets/favicon.svg    Site icon
src/main.cpp                 Standalone HTTP server and page routes
src/game.cpp                 Record API, validation, rate limiting, and SQLite access
src/game.hpp                 Game route registration
schema.sql                   Database schema for reference and manual setup
data/                        Runtime database (ignored by Git)
logs/                        Runtime logs and PID file (ignored by Git)
third_party/                 Vendored cpp-httplib and nlohmann/json
tests/smoke.sh               Isolated integration test
```

## Data privacy

`data/game.db` is deliberately excluded from Git. Only a player name explicitly accepted in the completion dialog, its chapter number, and the submission timestamp are stored. Game code and play history are not uploaded by the browser.

## License

Project code is released under the MIT License. Vendored third-party libraries retain their own licenses; see `THIRD_PARTY.md` and `third_party/`.
