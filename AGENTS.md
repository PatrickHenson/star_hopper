# AGENTS.md

## Project Overview
Star Hopper is a static browser platformer for children aged 5+, to be hosted at
`games.home.arpa` on the home lab.

## Design rules
- Keyboard only. Gentle exploring and simple puzzles; pure fun, no lives, no game over, no violence.
- Puzzles must never be able to get stuck.
- Keep words to a minimum: short, natural instructions at the start and congratulations at the end, no narration during play.
- Aliens may nudge the player back gently; never into a hazard, and never with damage.
- The hero is an original spaceman in red and black. Don't copy characters, art, music or levels
  from other games.

## Environment
- Plain HTML5 canvas and JavaScript, no dependencies or build step. Python 3 only for `build_audio.py`.

## Commands
- Audio: `python3 build_audio.py`
- Run: `python3 -m http.server 8766 --directory web`
- Test: `node tests/playthrough.js` (must pass after any level or physics change)

## Layout
- `web/level.js` — level data; `web/world.js` — rules and physics (no DOM, runs in Node)
- `web/art.js` — drawing; `web/audio.js` — sound; `web/main.js` — screens, input, HUD
- `web/lines.json` — the instructions and congratulations messages

## Code Quality
- Reuse before duplicating; keep refactors and features in separate commits; no dead code;
  surface errors rather than swallowing them; no speculative abstractions; verify before done.

## Testing
- Browser tests the user can't see must be muted.

## Licensing
Apache-2.0. Prefer permissive dependencies; GPL tools only as separate build-time programs.
