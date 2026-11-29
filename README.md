# Star Hopper

A gentle 2D platformer for ages 5+. A spaceman in red and black walks, jumps and flies a jetpack
across an alien world, solves simple puzzles and collects three rocket parts to blast off. There
are no lives and no game over. Keyboard only.

| Key | Action |
|---|---|
| Left / Right (or `A` / `D`) | Walk |
| `Space` (or Up / `W`) | Jump; hold to fly |
| `Esc` | Pause (`R` start again, `Q` title screen) |
| `M` | Mute |

On the title screen, Left / Right chooses **Normal** (jet fuel refills on landing) or **Easy**
(unlimited fuel).

## Run it

```
python3 build_audio.py                       # once: spoken instructions (needs Piper and ffmpeg)
python3 -m http.server 8766 --directory web  # then open http://localhost:8766
```

The game also runs without the audio step; the instructions are then shown but not read aloud.

## Test

`node tests/playthrough.js` plays the whole level using only the game's inputs.
