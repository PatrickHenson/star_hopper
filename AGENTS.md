# AGENTS.md

## Project Overview
Star Hopper is a static browser platformer for children aged 5+, to be hosted at
`games.home.arpa` on the home lab.

## Design rules
- Keyboard only. Gentle exploring and simple puzzles; pure fun, no lives, no game over, no violence.
- Puzzles must never be able to get stuck.
- Only the intro and congratulations are spoken (`lines.json`). Each area of a level has a short on-screen instruction in beginner-reader words (`signs.json`) to encourage reading; these are never read aloud.
- Aliens may nudge the player back gently; never into a hazard, and never with damage.
- The hero is an original spaceman in red and black. Don't copy characters, art, music or levels
  from other games.

## Environment
- Plain HTML5 canvas and JavaScript, no dependencies or build step. Python 3 only for `build_audio.py`.

## Commands
- Audio: `python3 build_audio.py`
- Run: `python3 -m http.server 8766 --directory web`
- Test: `node tests/playthrough.js && node tests/levels.js` (must pass after any level or physics change; a new level needs a route in `tests/levels.js`)

## Layout
- `web/level.js` — level data; `web/world.js` — rules and physics (no DOM, runs in Node)
- `web/art.js` — drawing; `web/audio.js` — sound; `web/main.js` — screens, input, HUD
- `web/lines.json` — spoken intro and congratulations; `web/signs.json` — on-screen instructions per level area; `web/maps.js` — level maps

## Code Quality
- Reuse before duplicating; keep refactors and features in separate commits; no dead code;
  surface errors rather than swallowing them; no speculative abstractions; verify before done.

## Testing
- Browser tests the user can't see must be muted.

## Licensing
Apache-2.0. Prefer permissive dependencies; GPL tools only as separate build-time programs.
