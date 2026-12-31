# AGENTS.md — Math Escape Artist

## Overview
**Math Escape Artist** is part of the 14-repo **Family Quest Arcade** ecosystem — a zero-dependency, static HTML5/CSS3/Vanilla ES Modules 8-bit learning PWA hosted on GitHub Pages (`https://jacobbeasley.github.io/math-escape-artist/`).
8-bit arithmetic, visual coins & bills, times tables, making change, and intro algebra (`x`) maze/chase PWA.

## Commands
Requires Node.js 20+ (no `npm install` needed):
- `npm test` — Run Node's built-in test runner (`node --test tests/*.test.js`). Always run before committing.
- `npm run build` — Build cache-busted static bundle into `dist/` (`scripts/build.mjs`) and auto-generate `sw.js` precache manifest.
- `npm run serve` — Serve locally for manual browser testing.

## Architecture & Key Files
- `index.html`, `styles/main.css` — App shell (`#app`, `#modalRoot`) and retro 8-bit UI styles.
- `src/main.js` — Scene router and crash-safe startup restoration.
- `src/storage.js` — `localStorage` persistence under `mea_game_state_v1` plus append-only star event logging to `profile.starHistory` and shared `fqa_star_ledger_v1` for the Family Star Trophy Room.
- `src/data/math-levels.js` — 7 progressive math worlds from counting & +/-20 through money counting, multiplication, making change, and fill-in-the-blank algebra.
- `src/screens/math-chase-screen.js` — Visual coin/bill rendering, TTS read-aloud, wrong-answer monster lunge, and celebratory correct-answer chime.
- `sw.js`, `manifest.webmanifest`, `src/pwa.js` — Offline PWA precaching, auto-update reload, mobile Install button, and `canShowArcadeReturnButton()` (`🕹️ All Apps` link to `/family-quest-arcade/`, hidden inside standalone single-game PWAs).

## Shared Ecosystem Invariants & Conventions
- **Zero runtime npm dependencies**: Keep all app code vanilla ES modules; do not introduce build-required frameworks or runtime packages.
- **Relative asset paths (`./...`)**: Required so GitHub Pages subpath hosting (`/math-escape-artist/`) works cleanly.
- **Same-origin PWA isolation**: Keep `manifest.id` set to `"/math-escape-artist/"`, `STORAGE_KEY = "mea_game_state_v1"`, and `sw.js` cache cleanup strictly scoped to `CACHE_PREFIX = "mea-pwa-"` so sibling apps on `jacobbeasley.github.io` are never wiped.
- **Audio & Celebration SFX (`src/audio.js`)**: `tone(freq, dur, type, vol, delay, endFreq)` takes `delay` as its 5th parameter — always pass `0` before `endFreq`. `playKeyHit(streak)` plays a rising 3-note 8-bit celebration chime on correct answers.
- **TTS Read-Aloud (`src/tts.js`)**: Enabled by default (`voiceEnabled: true`) with a `🗣️ Voice:ON/OFF` toggle on every screen alongside SFX & BGM. Manual `🔊 Read Aloud` / `🔊 Hear Again` buttons must pass `{ force: true }` to `gameTts.speak()` so clicking them always speaks even when auto-TTS is OFF.
- **Victory Cutscene Guard**: Ensure `Skip ⏭` in `src/screens/cutscene-screen.js` never awards bonus stars more than once.
- **Open-Source Attribution**: Maintain `LICENSE` (Apache-2.0, Copyright 2026 Jacob Beasley), `NOTICE` (Section 4(d) attribution), and the `🐙 GitHub Repo` link in the UI.

## Repo-Specific Invariants
- **Wrong-answer monster catch-up**: Incorrect picks surge the monster forward smoothly (`+10%`) with red speed lines.

## Testing
Run `npm test` before every commit and update `tests/*.test.js` whenever changing game logic, storage schemas, or ecosystem invariants.
