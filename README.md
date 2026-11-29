# Star Hopper

A gentle 2D platformer for ages 5+. A spaceman in red and black walks, jumps and flies a jetpack
across an alien world, solves simple puzzles and collects three rocket parts to blast off.
Friendly aliens give a gentle nudge backwards if bumped into. There are no lives and no game
over. Keyboard only.

| Key | Action |
|---|---|
| Left / Right (or `A` / `D`) | Walk |
| `Space` (or Up / `W`) | Jump; hold to fly |
| `Esc` | Pause (`R` start again, `Q` title screen) |
| `M` | Mute |

Play it on the home lab at `http://games.home.arpa/star_hopper/`. Deployment is handled by
`home_lab/games/deploy.sh`, which copies `web/` (run `build_audio.py` first).

## Run it

```
python3 build_audio.py                       # once: spoken instructions (needs Piper and ffmpeg)
python3 -m http.server 8766 --directory web  # then open http://localhost:8766
```

The game also runs without the audio step; the instructions are then shown but not read aloud.

## Test

`node tests/playthrough.js` plays the whole level using only the game's inputs.
