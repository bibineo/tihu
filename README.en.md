<div align="center">

# Pelican Skyride · 云端飞骑

Ride with a pelican through floating islands, broken bridges and golden rings.

[Play online](https://tihu.dfunapp.com) · [Creator on X](https://x.com/neolee_ai) · [Game announcement](https://x.com/neolee_ai/status/2132313587297538247) · [简体中文](README.md)

</div>

[![Pelican Skyride title screen](docs/images/menu.jpg)](https://tihu.dfunapp.com)

A 3D endless runner built with Three.js. Your pelican pedals automatically while you change lanes, jump and double jump across elevated tracks, collect coins and chase your personal best. Play with a keyboard or touchscreen, switch between English and Chinese, and connect your own leaderboard backend.

## Screenshots

| Sky tracks and coins | Long gaps and double jumps |
| --- | --- |
| ![Changing lanes on a floating track](docs/images/ride.jpg) | ![Approaching a golden ring over a long gap](docs/images/flight.jpg) |

![End-of-run score, coins and distance](docs/images/score.jpg)

All images show the running game. Watch gameplay in the [game announcement on X](https://x.com/neolee_ai/status/2132313587297538247).

## Features

- One endless course with a fixed opening and procedurally combined towers, fences, narrow bridges, gaps and rings. Speed increases with distance.
- Steering, jumping and double jumping on curved, elevated tracks.
- Ten points per coin, with coins, distance, score and personal best on the results screen.
- Offline play and browser storage for personal best, language and audio preferences.
- English and Chinese interfaces, keyboard controls and touchscreen gestures.
- Optional X sign-in, verified score submission and a global top-500 leaderboard with avatars and names. Players outside the top 500 can view their own rank.
- Music, wind and gameplay sound effects generated with Web Audio.

## Run locally

Use Node.js 22 or later and a browser with WebGL 2 support.

```sh
git clone https://github.com/bibineo/tihu.git
cd tihu
npm ci
npm run build
npm run dev
```

Open [http://localhost:8080](http://localhost:8080). Development mode uses PGlite and stores data in the Git-ignored `.local-pg/` directory. Guest play and an empty leaderboard work without X credentials.

You can also open the checked-in `index.html` directly for offline play. It includes the scripts, 3D scene and sky illustration. Rebuild it after changing source files. Sign-in, online rankings and score sync require HTTP hosting and a configured backend.

Local development needs no `.env` by default. If you already have a production `.env`, set both origins to `http://localhost:8080` for local development.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Start or restart | Space / Enter | Tap the start or replay button |
| Change lanes | ← → / A D | Swipe left or right, or tap the arrows |
| Jump | Space / ↑ / W | Tap the playfield, swipe up or tap ↑ |
| Double jump | Jump again while airborne | Jump again while airborne |
| Pause or resume | Esc / P | Tap pause or continue |

Steer around towers and jump over fences. For long gaps, jump near the launch arrows and jump again near the top of the first arc. Follow the coin trail when the bridge narrows to one lane.

## Rankings and score validation

The backend uses Node.js and PostgreSQL. X OAuth 2.0 with PKCE reads a player's name, username and avatar. Each player's best run determines their rank, ordered by coins, distance, achievement time and player ID.

The public top 500 is cached for five minutes. Concurrent refreshes share one query, responses support gzip and ETag, and the browser displays 20 entries per page with lazy-loaded avatars. Personal ranks have a five-minute cache that is invalidated after a score submission.

The server assigns a random course seed and replays the submitted inputs to compute coins and distance. This checks consistency with the rules. Automated play can still produce a valid result. Ranked runs support up to four hours of active riding and 16,000 inputs. The browser queues failed submissions for retry with the same account and browser.

## Self-host

Docker Compose includes the application, PostgreSQL and Caddy. See the [deployment guide](docs/DEPLOYMENT.md#english) for environment variables, domain setup and X callback configuration.

```sh
cp .env.example .env
# Set your domains, database password and optional X application credentials.
docker compose up -d --build
```

The example configuration contains placeholder domains and empty credentials. Real credentials, player data, databases, internal server addresses and local recordings are excluded. Use your own database and X application for your deployment.

## Development

| Command | Purpose |
| --- | --- |
| `npm run build` | Bundle the source and illustration into `index.html` |
| `npm test` | Test collisions, double jumps and nine 10-kilometre random routes |
| `npm run test:server` | Test authentication, rankings, personal ranks and replays with mocked X responses and an in-memory database |
| `npm run test:browser` | Check controls, results, restart, storage and responsive layouts in Chrome |
| `npm run test:flight` | Check long gaps and rings on a reproducible course |
| `npm run test:online` | Run server tests and browser integration checks |

Browser checks require Google Chrome installed locally. GitHub Actions runs the build, game logic and server tests.

```text
src/                 Scene, rider, tracks, physics, audio, UI and translations
server/              X OAuth, PostgreSQL, rankings and input replay validation
assets/sky.png       Sky illustration
docs/images/         Screenshots from the game
docs/DEPLOYMENT.md   Self-hosting instructions
index.html           Standalone playable page
build.mjs            Single-file build script
compose.yaml         Application, PostgreSQL and HTTPS services
```

## Creator and license

Made by [neolee_ai](https://x.com/neolee_ai). Share feedback on the [game announcement](https://x.com/neolee_ai/status/2132313587297538247), or report a problem in [Issues](https://github.com/bibineo/tihu/issues).

Project code and original assets are available under the [MIT License](LICENSE). Dependencies retain their own licenses, listed in [third-party notices](THIRD_PARTY_NOTICES.md). The standalone page embeds the Three.js MIT license text.
