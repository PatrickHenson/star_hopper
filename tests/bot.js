// A scripted player that uses only the game's three inputs, shared by the playthrough tests.
"use strict";
const assert = require("node:assert");
const World = require("../web/world.js");
const { T } = World, DT = 1 / 120;

function bot(level) {
  const w = World.create(level);
  const log = [];
  const p = w.player;
  const cx = () => (p.x + p.w / 2) / T - 0.5;       // tile column the player is centred on
  const feet = () => (p.y + p.h) / T;
  const onIce = () => p.grounded && level.grid[Math.floor((p.y + p.h + 1) / T)][Math.floor((cx() + 0.5))] === "i";
  function run(input, until, what, limit = 8) {
    for (let t = 0; t < limit; t += DT) {
      if (until()) return;
      World.step(w, typeof input === "function" ? input() : input, DT);
      log.push(...w.events.splice(0));
    }
    assert.fail(`${what}: stuck at column ${cx().toFixed(1)}, feet row ${feet().toFixed(1)}`);
  }
  // On ice the explorer slides, so aim for where they would stop.
  const aim = () => cx() + (onIce() ? p.run * Math.abs(p.run) / (700 * T) : 0);
  const toward = x => ({ left: x < aim() - 0.08, right: x > aim() + 0.08 });
  const rest = () => run({}, () => p.grounded, "land");
  const tol = () => (onIce() ? 0.5 : 0.15);
  const walk = x => run(() => toward(x), () => Math.abs(cx() - x) < tol() || w.won, `walk to ${x}`, 20);
  // take off, climb until the feet are above `row`, then cruise to column x and land;
  // `lift` aims higher, for landing on a ledge that is hard to clear
  function fly(x, row, lift = 0) {
    run({}, () => p.grounded && p.fuel >= p.maxFuel - 0.01, "ready");
    World.step(w, {}, DT);
    run({ jet: true }, () => feet() <= row - lift, `climb to row ${row}`);
    run(() => ({ ...toward(x), jet: feet() > row - 0.2 - lift }), () => Math.abs(cx() - x) < 0.2, `fly to ${x}`);
    rest();
  }
  // walk off a ledge towards column x and fall until landing
  function drop(x) {
    run(() => toward(x), () => (Math.abs(cx() - x) < 0.2 && p.grounded) || w.won, `drop to ${x}`, 20);
  }
  // hold the jump key (flying) until the feet are above `row`, drifting towards column x
  function climb(x, row, lift = 0) {
    run({}, () => p.grounded && p.fuel >= p.maxFuel - 0.01, "ready");
    World.step(w, {}, DT);
    run(() => ({ ...toward(x), jet: true }), () => feet() <= row - lift, `climb to row ${row}`);
  }
  return { w, p, log, walk, fly, drop, climb, rest, run, cx, feet };
}

module.exports = { bot, T, DT };
