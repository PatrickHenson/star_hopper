// Checks every level's map, then plays levels 2 and up from start to finish using only the game's
// inputs. Run: node tests/levels.js
"use strict";
const assert = require("node:assert");
const Levels = require("../web/level.js");
const World = require("../web/world.js");
const { bot, T, DT } = require("./bot.js");

const solid = (L, x, y) => "#i^".includes((L.grid[y] || [])[x] || "#");

// Everything stands where it should and every level can be started, won and read.
const signs = { ...require("../web/signs.json") };
Levels.forEach((L, n) => {
  const at = (what, p) => `${L.name}: ${what} at ${p.x},${p.y}`;
  const rooted = (what, p) => {
    assert.ok(!solid(L, p.x, p.y), at(what + " is inside rock", p));
    assert.ok(solid(L, p.x, p.y + 1) || L.grid[p.y + 1][p.x] === "=", at(what + " has nothing under it", p));
  };
  rooted("start", L.start); rooted("rocket", L.rocket);
  [...L.flags, ...L.buttons, ...L.levers, ...L.portals].forEach(p => rooted("flag/button/lever/teleporter", p));
  L.aliens.forEach(a => { rooted("alien start", a); rooted("alien end", { x: a.max, y: a.y }); });
  if (L.box) rooted("box", L.box);
  assert.strictEqual(!!L.box, !!L.pad, `${L.name}: a box needs a pad`);
  L.items.forEach(i => assert.ok(!solid(L, i.x, i.y), at(i.type + " is inside rock", i)));
  L.doors.forEach(d => assert.ok(d.opener, `${L.name}: door ${d.n} has no opener`));
  assert.ok(L.parts > 0, `${L.name}: no rocket parts`);
  for (const id of [L.goal, ...L.signs.map(s => s.id)]) assert.ok(signs[id], `${L.name}: no words for ${id}`);
});
console.log(`PASS ${Levels.length} level maps are well formed`);

const routes = {
  "Crystal Cave": ({ walk, fly, drop, climb, w }) => {
    walk(9); fly(13, 10); walk(21); walk(33); fly(38, 11);
    walk(43); fly(45, 9); fly(51, 7); fly(57, 5);
    assert.strictEqual(w.parts, 1, "part 1");
    fly(66, 6); assert.ok(w.doors[0].open, "button opens the door");
    drop(71); walk(74);
    fly(78, 10); fly(84, 9);
    assert.strictEqual(w.parts, 2, "part 2");
    fly(90, 10); fly(94, 10);
    fly(97, 8); assert.ok(w.keys.size, "got the key");
    drop(100); walk(102); assert.ok(w.doors[1].open, "key opens the door");
    fly(105, 9); assert.strictEqual(w.parts, 3, "part 3");
    walk(107);
  },
  "Mole Tunnels": ({ walk, fly, drop, run, p, cx, feet, w }) => {
    walk(21); fly(21, 3); assert.strictEqual(w.parts, 1, "part 1");
    walk(30); drop(36.5); walk(55); drop(56.5);
    walk(64); fly(72, 28.5); assert.strictEqual(w.parts, 2, "part 2");
    walk(79); fly(80, 28); assert.ok(w.doors[0].open, "button opens the door");
    run({ right: true }, () => cx() >= 84, "step into the wind");
    run({}, () => feet() <= 18.8, "ride the wind", 20);
    run({ right: true }, () => p.grounded && cx() > 86, "land in the tunnel", 10);
    walk(58); assert.ok(w.lever, "the lever puts the bridge out"); walk(40); walk(14); walk(9);
    assert.strictEqual(w.parts, 3, "part 3");
    drop(5.5); walk(20);
  },
  "Ice Fields": ({ walk, fly, drop, run, w }) => {
    walk(12); fly(17, 10); walk(25); fly(28, 10); fly(33, 9);
    assert.strictEqual(w.parts, 1, "part 1");
    fly(38, 9); fly(43, 11);
    run({ right: true }, () => w.doors[0].open, "push the box onto the pad", 20);
    walk(48); fly(52, 6);
    assert.strictEqual(w.parts, 2, "part 2");
    drop(62); fly(64, 10); fly(68, 8); fly(72, 6); assert.ok(w.keys.size, "got the key");
    drop(80); walk(84); assert.ok(w.doors[1].open, "key opens the door");
    fly(89, 10); fly(93, 8); fly(98, 6);
    assert.strictEqual(w.parts, 3, "part 3");
    fly(105, 10); fly(110, 10); walk(115);
  },
  "Sky Tower": ({ walk, fly, drop, run, p, cx, feet, w }) => {
    fly(3, 54); fly(11, 50); fly(4, 46);
    assert.strictEqual(w.parts, 1, "part 1");
    fly(12, 42); fly(6, 38); fly(11, 34); fly(8, 29); fly(4, 24);
    assert.strictEqual(w.parts, 2, "part 2");
    drop(12); walk(16);
    run({}, () => feet() <= 11.6, "ride the wind", 20);
    run({ left: true }, () => p.grounded && cx() < 15, "step onto the cloud");
    walk(11); fly(4, 8);
    assert.strictEqual(w.parts, 3, "part 3");
    walk(6); fly(10, 6); walk(15);
  },
  "Moon Bounce": ({ walk, fly, rest, run, p, cx, feet, log, w }) => {
    const bounces = () => log.filter(e => e === "bounce").length;
    // walk onto a pad, then steer through the air to land at column x with the feet at `row`
    const bounce = (x, row) => {
      const n = bounces();
      run({ right: true }, () => bounces() > n, "step on the pad");
      run(() => ({ right: cx() < x - 0.1, left: cx() > x + 0.1 }), () => p.grounded && feet() < row + 0.5, `land at ${x}`, 10);
    };
    walk(7); fly(11, 10); walk(22); fly(31, 11); fly(41, 11);
    walk(43); bounce(50, 6);
    assert.strictEqual(w.parts, 1, "part 1");
    walk(51); bounce(59, 4); walk(59);
    assert.strictEqual(w.parts, 2, "part 2");
    fly(70, 10); fly(74, 9);
    assert.strictEqual(w.parts, 3, "part 3");
    fly(81, 11); walk(95); rest(); walk(95); bounce(105, 6); walk(105);
  },
  "Slime Swamp": ({ walk, fly, drop, rest, w }) => {
    walk(12); fly(18, 10); fly(24, 9);
    assert.strictEqual(w.parts, 1, "part 1");
    fly(31, 10); fly(36, 9); fly(41, 9); walk(44); fly(48, 7);
    assert.ok(w.doors[0].open, "button opens the door");
    drop(55); walk(58);
    fly(63, 10); fly(68, 10);
    assert.strictEqual(w.parts, 2, "part 2");
    fly(73, 10); fly(79, 10); walk(81);
    fly(83, 10); fly(87, 8); fly(91, 6); assert.ok(w.keys.size, "got the key");
    drop(95); walk(98); assert.ok(w.doors[1].open, "key opens the door");
    fly(102, 10); fly(105, 9); fly(113, 6);
    assert.strictEqual(w.parts, 3, "part 3");
    drop(117);
  },
  "Spooky Graveyard": ({ walk, fly, drop, run, rest, w }) => {
    walk(7); fly(11, 10); fly(13, 9); fly(17, 9); walk(20);
    fly(26, 6); assert.strictEqual(w.parts, 1, "part 1");
    drop(28); fly(32, 8); assert.ok(w.doors[0].open, "button opens the gate");
    drop(35); walk(38); fly(41, 11);
    run({ right: true }, () => w.doors[1].open, "push the coffin onto the pad", 25);
    fly(46, 7); assert.strictEqual(w.parts, 2, "part 2");
    drop(53); walk(57);
    fly(61, 10); fly(65, 9); fly(69, 9);
    walk(69); fly(71, 10); fly(75, 8); fly(79, 6); assert.ok(w.keys.size, "got the key");
    drop(85); walk(87); assert.ok(w.doors[2].open, "key opens the door");
    walk(90); fly(98, 7); assert.strictEqual(w.parts, 3, "part 3");
    drop(103); walk(105);
  },
  "Down the Well": ({ walk, drop, w }) => {
    drop(15); assert.strictEqual(w.parts, 1, "part 1");
    drop(10); drop(4); drop(15); drop(3); assert.strictEqual(w.parts, 2, "part 2");
    drop(9); drop(15); assert.strictEqual(w.parts, 3, "part 3");
    drop(10); drop(4); walk(16);
  },
  "Crystal Mine": ({ walk, fly, drop, log, w }) => {
    walk(14); drop(16.5); walk(7); assert.ok(w.keys.has(2), "blue key");
    walk(28); fly(29.5, 12.5); assert.strictEqual(w.parts, 1, "part 1");
    walk(34); fly(39, 15); walk(48); drop(50.5);
    walk(49); fly(42, 30); walk(30); fly(29, 25.5); assert.strictEqual(w.parts, 2, "part 2");
    walk(43); fly(49, 30); walk(53); assert.ok(w.doors[1].open, "blue key opens the blue door");
    walk(58); assert.ok(w.keys.has(1), "red key");
    walk(61); assert.ok(log.includes("warp"), "the pad takes you up");
    walk(24); assert.ok(w.doors[0].open, "red key opens the red door");
    assert.strictEqual(w.parts, 3, "part 3");
    walk(28);
  },
  "Windy Canyon": ({ walk, fly, drop, run, p, cx, feet, w }) => {
    const ride = (x, top, landAt) => {
      run({ right: true }, () => cx() >= x, "step into the wind");
      run({}, () => feet() <= top, "ride the wind", 20);
      run({ right: true }, () => p.grounded && cx() > landAt, "land on the rock", 10);
    };
    walk(13); ride(16, 7.8, 19);
    walk(24); assert.strictEqual(w.parts, 1, "part 1");
    drop(33); walk(38); ride(40.5, 3.8, 43.5);
    walk(47); assert.strictEqual(w.parts, 2, "part 2");
    drop(56); walk(62); fly(69, 12); walk(71);
    assert.strictEqual(w.parts, 3, "part 3");
    drop(80); drop(87); ride(91, 7.8, 94);
    walk(100);
  },
  "Ancient Ruins": ({ walk, fly, drop, run, w }) => {
    walk(11); fly(14, 8); fly(19, 6); fly(20, 6); assert.ok(w.doors[0].open, "red button opens door 1");
    fly(26, 9); assert.strictEqual(w.parts, 1, "part 1");
    drop(29); walk(32);
    fly(39, 10); fly(44, 9); assert.ok(w.doors[1].open, "blue button opens door 2");
    fly(41, 5); assert.strictEqual(w.parts, 2, "part 2");
    fly(49, 10); fly(53, 10); walk(58); walk(62);
    fly(65, 10); fly(69, 8); fly(73, 6); assert.ok(w.keys.size, "got the key");
    drop(87); walk(89); assert.ok(w.doors[2].open, "key opens door 3");
    walk(92); fly(95, 11);
    run({ right: true }, () => w.doors[3].open, "push the box onto the pad", 30);
    walk(112); fly(116, 9); assert.strictEqual(w.parts, 3, "part 3");
    drop(120); walk(124);
  },
  "Bigfoot Forest": ({ walk, fly, drop, run, p, cx, feet, log, w }) => {
    const bounces = () => log.filter(e => e === "bounce").length;
    const bounce = (x, row) => {
      const n = bounces();
      run({ right: true }, () => bounces() > n, "step on the pad");
      run(() => ({ right: cx() < x - 0.1, left: cx() > x + 0.1 }), () => p.grounded && feet() < row + 0.5, `land at ${x}`, 10);
    };
    walk(8); bounce(15, 14); walk(16); bounce(23, 8); walk(22);
    assert.strictEqual(w.parts, 1, "part 1");
    fly(34, 8); fly(40, 9); fly(46, 10); fly(51, 6);
    assert.strictEqual(w.parts, 2, "part 2");
    drop(55); assert.ok(w.lever, "the lever puts the bridge out"); fly(57, 18.5); walk(67);
    fly(72, 17); fly(77, 15); fly(82, 13);
    assert.strictEqual(w.parts, 3, "part 3");
    drop(88); walk(114);
  },
  "Magma Caves": ({ walk, fly, rest, run, p, cx, feet, log, w }) => {
    const bounces = () => log.filter(e => e === "bounce").length;
    const hop = (x, what) => {
      run({ right: true, jet: true }, () => !p.grounded && feet() < 25, "hop", 2);
      run(() => ({ right: cx() < x, left: cx() > x + 0.2 }), () => p.grounded, what, 5);
    };
    walk(10.5);
    let n = bounces(); run({ right: true }, () => bounces() > n, "step on the pad");
    run(() => ({ right: cx() < 18.5, left: cx() > 18.7 }), () => p.grounded, "land on the island", 10);
    fly(19, 19); assert.strictEqual(w.parts, 1, "part 1");
    walk(20); run(() => ({ right: cx() < 22, left: cx() > 22.2 }), () => p.grounded && Math.abs(cx() - 22) < 0.3, "drop onto a rock", 5);
    hop(25, "hop to the next rock"); hop(28.5, "hop to the flag");
    assert.ok(!log.includes("splash"), "crossed the rocks dry");
    n = bounces(); run({ right: true }, () => bounces() > n, "step on the pad", 3);
    run(() => ({ right: feet() < 21 && cx() < 33.5 }), () => p.grounded, "land on the ledge", 10);
    fly(34.5, 16.5); run({ right: true }, () => cx() > 35.5, "step onto the platform", 2); rest();
    walk(38); assert.strictEqual(w.parts, 2, "part 2");
    walk(45); n = bounces(); run({ right: true }, () => bounces() > n, "step on the pad");
    run(() => ({ jet: feet() > 10.5, left: feet() < 10.8 && cx() > 44 }), () => p.grounded, "land on the top floor", 10);
    walk(22); assert.strictEqual(w.parts, 3, "part 3");
    walk(4);
  },
  "Rocket Run": ({ walk, fly, drop, rest, run, p, cx, feet, log, w }) => {
    const hop = x => {
      run({ right: true, jet: true }, () => !p.grounded && feet() < 11, "hop", 2);
      run(() => ({ right: cx() < x, left: cx() > x + 0.2 }), () => p.grounded, `land on the rock at ${x}`, 5);
    };
    const bounces = () => log.filter(e => e === "bounce").length;
    walk(12); fly(15, 10); fly(20, 10); walk(26);
    const n = bounces();
    run({ right: true }, () => bounces() > n, "step on the pad");
    run(() => ({ right: cx() < 31.9 }), () => p.grounded && feet() < 6.5, "land on the ledge", 10);
    walk(32); assert.strictEqual(w.parts, 1, "part 1");
    drop(38); walk(51);
    run({ right: true }, () => cx() >= 53, "step into the wind");
    run({}, () => feet() <= 2.9, "ride the wind", 20);
    run({ right: true }, () => p.grounded && cx() > 55.5, "land on the ledge", 10);
    walk(59); assert.strictEqual(w.parts, 2, "part 2");
    drop(66); walk(76); fly(79, 7); assert.ok(w.doors[0].open, "button opens door 1");
    drop(82); walk(86); fly(89, 8); assert.ok(w.keys.size, "got the key");
    drop(92); walk(93); walk(95); assert.ok(w.doors[1].open, "key opens door 2");
    fly(97, 8); assert.strictEqual(w.parts, 3, "part 3");
    drop(99); hop(101); hop(104); hop(107); fly(111, 10.5);
    assert.ok(!log.includes("splash"), "crossed the rocks dry");
    run({ right: true }, () => w.doors[2].open, "push the box onto the pad", 30);
    walk(115); fly(118, 6); assert.strictEqual(w.parts, 4, "part 4");
    drop(122); walk(125); walk(144);
  },
};

for (const [name, route] of Object.entries(routes)) {
  const L = Levels.find(l => l.name === name);
  const b = bot(L);
  route(b);
  assert.ok(b.w.won, `${name}: did not reach the rocket`);
  console.log(`PASS ${name} completed in ${b.w.time.toFixed(0)}s of play, ${b.w.stars}/${b.w.totalStars} stars`);
}

// No alien, met at any point of its walk from either side, can shove the explorer into the goo.
Levels.forEach(L => {
  L.aliens.forEach((_, n) => {
    for (let delay = 0; delay < 8; delay += 0.5) {
      const { w, p } = bot(L);
      for (let t = 0; t < delay; t += DT) World.step(w, {}, DT);
      const a = w.aliens[n];
      for (const side of [-1, 1]) {
        Object.assign(p, { x: a.x + side * 25, y: a.y + a.h - p.h, vy: 0, nudge: 0, grounded: true });
        for (let t = 0; t < 1.5; t += DT) World.step(w, {}, DT);
        assert.ok(!w.events.includes("splash"), `${L.name}: alien ${n} pushed the explorer into the goo`);
      }
    }
  });
});
console.log("PASS no alien pushes the explorer into the goo");

// A sinking rock never strands anyone: stand on it too long and the goo sends you back to the flag,
// and the rock floats back up once you have gone.
Levels.filter(L => L.rocks.length).forEach(L => {
  L.rocks.forEach((r, n) => {
    const { w, p, run, log } = bot(L);
    Object.assign(p, { x: (r.x + 0.5) * T - p.w / 2, y: r.y * T - p.h - 1, vy: 0 });
    run({}, () => log.includes("splash"), `${L.name}: rock ${n} sinks`, 6);
    assert.ok(Math.abs(p.x - w.checkpoint.x) < 1, `${L.name}: back at the flag`);
    run({}, () => w.rocks[n].sink === 0, `${L.name}: rock ${n} floats back up`, 4);
  });
});
console.log("PASS sinking rocks sink while stood on, then float back up");
