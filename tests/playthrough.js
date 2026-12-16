// Plays level 1 from start to finish using only the three inputs. Run: node tests/playthrough.js
"use strict";
const assert = require("node:assert");
const World = require("../web/world.js");
const level = require("../web/level.js")[0];
const { T } = World, DT = 1 / 120;

function bot() {
  const w = World.create(level);
  const log = [];
  const p = w.player;
  const cx = () => (p.x + p.w / 2) / T - 0.5;       // tile column the player is centred on
  const feet = () => (p.y + p.h) / T;
  function run(input, until, what, limit = 8) {
    for (let t = 0; t < limit; t += DT) {
      if (until()) return;
      World.step(w, typeof input === "function" ? input() : input, DT);
      log.push(...w.events.splice(0));
    }
    assert.fail(`${what}: stuck at column ${cx().toFixed(1)}, feet row ${feet().toFixed(1)}`);
  }
  const toward = x => ({ left: x < cx() - 0.08, right: x > cx() + 0.08 });
  const rest = () => run({}, () => p.grounded, "land");
  const walk = x => run(() => toward(x), () => Math.abs(cx() - x) < 0.15 || w.won, `walk to ${x}`, 20);
  // take off, climb until the feet are above `row`, then cruise to column x and land
  function fly(x, row) {
    run({}, () => p.grounded, "ready");
    World.step(w, {}, DT);
    run({ jet: true }, () => feet() <= row, `climb to row ${row}`);
    run(() => ({ ...toward(x), jet: feet() > row - 0.2 }), () => Math.abs(cx() - x) < 0.2, `fly to ${x}`);
    rest();
  }
  return { w, p, log, walk, fly, rest, run, cx, feet };
}

{
  const { w, log, walk, fly, run, cx } = bot();
  walk(6.5);
  fly(11, 10);                      // hop over the small step
  walk(12);
  fly(18, 7);                       // over the first wall
  walk(20.5);
  fly(25.5, 7.5);                   // first island
  fly(30, 6.5);                     // second island, rocket part 1
  assert.strictEqual(w.parts, 1, "part 1");
  fly(36, 6.5);
  assert.ok(!log.includes("splash"), "crossed the goo dry");

  walk(45);
  walk(55);
  assert.ok(cx() < 55.5 && !w.doors[0].open, "button door blocks the way");
  walk(45.5);
  fly(49, 4.5);                     // button on the ledge
  assert.ok(w.doors[0].open, "button opens door 1");
  walk(52);
  walk(58);

  fly(62, 9);                       // over the bump, to the left of the box
  walk(63);
  run({ right: true }, () => w.doors[1].open, "push the box onto the pad", 12);
  walk(70);
  fly(67, 3.8);                     // rocket part 2
  assert.strictEqual(w.parts, 2, "part 2");
  walk(70);
  walk(77);                         // the box is out of the way: straight through the door

  walk(83);
  walk(84);
  assert.ok(!w.doors[2].open, "locked door needs the key");
  walk(77.5);
  fly(80, 3.8);                     // key
  assert.ok(w.hasKey, "got the key");
  walk(83);
  walk(86.5);
  assert.ok(w.doors[2].open, "key opens door 3");
  fly(89, 7.5);                     // rocket part 3
  assert.strictEqual(w.parts, 3, "part 3");
  walk(94);
  walk(96);
  assert.ok(w.won, "rocket launches");
  console.log(`PASS level completed in ${w.time.toFixed(0)}s of play, ${w.stars}/${w.totalStars} stars`);
}

// The box pops back home if pushed against the bump, and goo returns the player to a flag.
{
  const { w, p, log, walk, fly, run } = bot();
  walk(6.5); fly(11, 10); walk(12); fly(18, 7); walk(20.5);
  run({ right: true }, () => log.includes("splash"), "fall in the goo");
  assert.ok(Math.abs(p.x - w.checkpoint.x) < 5, "back at the flag");
  w.doors[0].open = true;
  Object.assign(p, { x: 66 * T, y: 12 * T - p.h });
  run({ left: true }, () => log.includes("poof"), "box pops home", 6);
  assert.strictEqual(w.box.x, w.box.home.x);
  console.log("PASS goo checkpoint and box reset");
}

// An alien shoves the player back gently, and no alien can shove them into the goo.
{
  const { w, p, log, run } = bot();
  const alien = w.aliens[2];                         // open floor on both sides
  Object.assign(p, { x: alien.x - 80, y: 12 * T - p.h });
  run({ right: true }, () => log.includes("nudge"), "walk into an alien", 4);
  const hit = p.x;
  run({}, () => p.grounded && !p.nudge, "settle", 3);
  const pushed = (hit - p.x) / T;
  assert.ok(pushed > 0.8 && pushed < 2, `pushed back ${pushed.toFixed(1)} tiles`);

  for (let delay = 0; delay < 8; delay += 0.25) {      // meet every alien at many points of its walk
    for (let n = 0; n < w.aliens.length; n++) {
      const s = bot();
      for (let t = 0; t < delay; t += DT) World.step(s.w, {}, DT);
      const a = s.w.aliens[n];
      for (const side of [-1, 1]) {
        Object.assign(s.p, { x: a.x + side * 25, y: 12 * T - s.p.h, vy: 0, nudge: 0, grounded: true });
        for (let t = 0; t < 1.5; t += DT) World.step(s.w, {}, DT);
        assert.ok(!s.w.events.includes("splash"), `alien ${n} pushed the player into the goo`);
      }
    }
  }
  console.log(`PASS alien nudge: ${pushed.toFixed(1)} tiles back, never into the goo`);
}
