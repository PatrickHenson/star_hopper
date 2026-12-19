# Star Hopper

A gentle 2D platformer for ages 5+. A spaceman in red and black walks, jumps and flies a jetpack
across twelve alien worlds, solves simple puzzles and collects rocket parts to blast off.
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

## Levels

Each level has its own look, monsters, something to collect and way of exploring. Short on-screen
instructions (in `web/signs.json`) change as you move through each area of a level.

| # | Level | Exploring |
|---|---|---|
| 1 | Crash Site | walk, jump, fly; button, box and key doors |
| 2 | Crystal Cave | dark cave, low tunnels, goo |
| 3 | Mole Tunnels | underground: drop down holes, ride the wind back up; a lever bridge |
| 4 | Ice Fields | slippery ice, a box to push |
| 5 | Sky Tower | climb straight up on clouds; wind |
| 6 | Moon Bounce | low gravity, bounce pads |
| 7 | Slime Swamp | stepping stones and lily pads |
| 8 | Spooky Graveyard | friendly zombies, a coffin to push |
| 9 | Down the Well | going down, side ledges |
| 10 | Crystal Mine | deep mine: blue and red keys, a teleporter back up |
| 11 | Windy Canyon | wind columns between mesas |
| 12 | Ancient Ruins | four doors: two buttons, a key, a box |
| 13 | Bigfoot Forest | mushroom bounce pads, treetops; a lever bridge over the mud |
| 14 | Magma Caves | lava cave: sinking rocks, bounce pads |
| 15 | Rocket Run | everything together, sinking rocks, four parts |

Progress is saved in the browser: Space continues from the last level reached, `N` on the title
screen starts again from level 1. Levels are text maps in `web/maps.js` (key in `web/level.js`).

## Test

`node tests/playthrough.js` plays level 1 using only the game's inputs, and `node tests/levels.js`
checks every map and plays levels 2 and up the same way.
