// Game rules and physics, with no drawing, audio or DOM, so tests can play a level in Node.
"use strict";

const World = (() => {
  const T = 48;                                   // tile size, px
  const GRAVITY = 1500, MAX_FALL = 700, RUN = 260, PUSH = 120;
  const JUMP = 560, BOUNCE = 720;
  const JET_SPEED = 270, JET_RESPONSE = 9, JET_DELAY = 0.18, FLOAT_FALL = 90;
  const FUEL_START = 1.3, FUEL_BONUS = 0.5, REFILL = 2.5;   // seconds; refill in tanks/second
  const BOOST = 3;                                // seconds of free flying after a fuel pickup
  const COYOTE = 0.1, BUFFER = 0.12;              // forgiving jump timing for small hands
  const NUDGE = 450, NUDGE_FADE = 6, NUDGE_HOP = 220;  // an alien's friendly shove: about 1.5 tiles
  const ICE_GRIP = 800, ICE_SLIDE = 350;          // speed gained / lost per second on ice
  const PAD = 1040, DRAFT = 230, DRAFT_RESPONSE = 4;   // bounce pad launch, updraft climb speed
  const ROCK_WOBBLE = 0.6, ROCK_SINK = 18, ROCK_RISE = 40;  // a sinking rock: wait (s), then px/s down and up

  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function create(level) {
    const player = { x: 0, y: 0, w: 28, h: 44, vx: 0, vy: 0, run: 0, facing: 1, grounded: true,
      coyote: 0, buffer: 0, airTime: 0, fuel: FUEL_START, maxFuel: FUEL_START,
      jetting: false, floating: false, walking: false, nudge: 0, boost: 0 };
    const checkpoint = { x: level.start.x * T + 10, y: (level.start.y + 1) * T - player.h };
    Object.assign(player, checkpoint);
    const boxHome = level.box && { x: level.box.x * T + 1, y: (level.box.y + 1) * T - 46 };
    return {
      level, player, checkpoint, time: 0, won: false, events: [], held: false, sign: null,
      doors: level.doors.map(d => ({ ...d, open: false, slide: 0 })),
      buttons: level.buttons.map(b => ({ ...b, down: false })),
      box: boxHome && { ...boxHome, w: 46, h: 46, vy: 0, home: boxHome, stuck: 0 },
      items: level.items.map(i => ({ ...i, taken: false })),
      flags: level.flags.map(f => ({ ...f, raised: false })),
      aliens: level.aliens.map((a, n) => ({ x: a.min * T, min: a.min * T, max: a.max * T, y: (a.y + 1) * T - 32,
        w: 36, h: 32, dir: n % 2 ? -1 : 1, waving: false })),
      rocks: level.rocks.map(r => ({ x: r.x * T, home: r.y * T, sink: 0, wobble: 0, stood: false, was: r.y * T })),
      levers: level.levers.map(l => ({ ...l, inside: false })), lever: false, warped: null,
      boxDone: false, parts: 0, stars: 0, totalStars: level.items.filter(i => i.type === "star").length,
      keys: new Set(), gravity: GRAVITY * level.gravity, pad: PAD * Math.sqrt(level.gravity), maxFall: MAX_FALL * Math.sqrt(level.gravity),
    };
  }

  const tile = (w, tx, ty) => {
    const { level } = w;
    return tx < 0 || tx >= level.W || ty < 0 || ty >= level.H ? "#" : level.grid[ty][tx];
  };
  // A cloud is solid only when landing on it from above.
  function solidTile(w, tx, ty, axis, d, wasAbove) {
    const c = tile(w, tx, ty);
    if (c === "#" || c === "i" || c === "^") return true;
    if (c === "=" || c === (w.lever ? "-" : "_")) return axis === "y" && d > 0 && wasAbove;
    return w.doors.some(door => !door.open && door.x === tx && ty >= door.y && ty < door.y + door.h);
  }
  // Move a body along one axis; stop flush against solid tiles. Returns true if blocked.
  function moveAxis(w, b, axis, d) {
    if (!d) return false;
    const bottom = b.y + b.h;
    b[axis] += d;
    const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - 0.01) / T);
    const y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!solidTile(w, tx, ty, axis, d, bottom <= ty * T + 0.5)) continue;
      const t = axis === "x" ? tx : ty, size = axis === "x" ? b.w : b.h;
      b[axis] = d > 0 ? t * T - size : (t + 1) * T;
      return true;
    }
    return false;
  }

  const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));

  function movePlayer(w, input, dt) {
    const p = w.player, box = w.box;
    const cx = p.x + p.w / 2;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir) p.facing = dir;
    p.walking = dir !== 0;
    const onIce = p.grounded && tile(w, Math.floor(cx / T), Math.floor((p.y + p.h + 1) / T)) === "i";
    p.run = onIce ? approach(p.run, dir * RUN, (dir ? ICE_GRIP : ICE_SLIDE) * dt) : dir * RUN;
    p.vx = p.run + p.nudge;
    p.nudge *= Math.exp(-NUDGE_FADE * dt);
    if (Math.abs(p.nudge) < 5) p.nudge = 0;

    if (input.jet && !w.held) p.buffer = BUFFER;
    w.held = input.jet;
    p.coyote = p.grounded ? COYOTE : p.coyote - dt;
    p.buffer -= dt;
    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = -JUMP; p.buffer = 0; p.coyote = 0; p.airTime = 0; p.grounded = false;
      w.events.push("jump");
    }
    p.airTime = p.grounded ? 0 : p.airTime + dt;

    p.jetting = p.floating = false;
    p.boost = Math.max(0, p.boost - dt);
    const wantsJet = input.jet && !p.grounded && p.airTime > JET_DELAY;
    const inDraft = tile(w, Math.floor(cx / T), Math.floor((p.y + p.h / 2) / T)) === "U";
    if (wantsJet && p.fuel > 0) {
      p.jetting = true;
      p.vy += (-JET_SPEED - p.vy) * Math.min(1, dt * JET_RESPONSE);
      if (!p.boost) p.fuel = Math.max(0, p.fuel - dt);
    } else if (inDraft) {
      p.vy += (-DRAFT - p.vy) * Math.min(1, dt * DRAFT_RESPONSE);
    } else {
      p.vy = Math.min(p.vy + w.gravity * dt, w.maxFall);
      if (wantsJet && p.vy > FLOAT_FALL) { p.vy = FLOAT_FALL; p.floating = true; }
    }

    // sideways, pushing the box when walking into it
    let dx = p.vx * dt;
    if (dx && box && !w.boxDone && overlap({ ...p, x: p.x + dx }, box)) {
      if (p.grounded) {
        const push = Math.sign(dx) * PUSH * dt;
        moveAxis(w, box, "x", push);
      }
      p.x = dx > 0 ? box.x - p.w : box.x + box.w;
      dx = 0;
    }
    if (moveAxis(w, p, "x", dx)) p.run = 0;

    // up and down, landing on the box as well as on tiles
    const feet = p.y + p.h;
    let landed = false;
    if (moveAxis(w, p, "y", p.vy * dt)) { landed = p.vy > 0; p.vy = 0; }
    if (box && !w.boxDone && overlap(p, box)) {
      if (feet <= box.y + 1) { p.y = box.y - p.h; landed = true; }
      else p.y = box.y + box.h;
      p.vy = 0;
    }
    for (const r of w.rocks) {
      const top = r.home + r.sink;
      // land on it, or ride it down as it sinks
      if (p.vy < 0 || p.x >= r.x + T || p.x + p.w <= r.x || feet > r.was + 1 || p.y + p.h < top - 4) continue;
      p.y = top - p.h; p.vy = 0; landed = true; r.stood = true;
    }
    if (landed && tile(w, Math.floor((p.x + p.w / 2) / T), Math.floor((p.y + p.h + 1) / T)) === "^") {
      p.vy = -w.pad; landed = false; p.airTime = 0; w.events.push("bounce");
    }
    p.grounded = landed;
    if (landed) p.fuel = Math.min(p.maxFuel, p.fuel + p.maxFuel * REFILL * dt);
  }

  function moveBox(w, dt) {
    const b = w.box;
    if (!b || w.boxDone) return;                  // there is none, or it has sunk into the pad
    b.vy = Math.min(b.vy + w.gravity * dt, w.maxFall);
    if (moveAxis(w, b, "y", b.vy * dt)) b.vy = 0;
    // pushed hard against a wall, where it can't be pushed back: pop to the start so nobody gets stuck
    const row = Math.floor((b.y + b.h / 2) / T);
    const walled = solidTile(w, Math.floor((b.x - 0.5) / T), row, "x", 0, false)
      || solidTile(w, Math.floor((b.x + b.w + 0.5) / T), row, "x", 0, false);
    b.stuck = walled ? b.stuck + dt : 0;
    if (b.stuck > 1 && !overlap(w.player, { ...b.home, w: b.w, h: b.h })) {
      Object.assign(b, b.home); b.stuck = 0; w.events.push("poof");
    }
  }

  // A rock wobbles while stood on, then sinks slowly into the goo; left alone, it floats back up.
  function moveRocks(w, dt) {
    for (const r of w.rocks) {
      r.was = r.home + r.sink;
      r.wobble = r.stood ? r.wobble + dt : 0;
      r.sink = r.wobble > ROCK_WOBBLE ? Math.min(T, r.sink + ROCK_SINK * dt) : Math.max(0, r.sink - (r.stood ? 0 : ROCK_RISE * dt));
      r.stood = false;
    }
  }

  function openDoors(w, opener) {
    for (const d of w.doors) {
      if (d.opener !== opener || d.open) continue;
      d.open = true; w.events.push("door");
    }
  }

  function interact(w, dt) {
    const p = w.player, L = w.level;
    const cx = p.x + p.w / 2;

    for (const d of w.doors) if (d.open) d.slide = Math.min(1, d.slide + dt * 1.5);

    for (const a of w.aliens) {
      const near = Math.abs(a.x + a.w / 2 - cx) < 70 && Math.abs(a.y - p.y) < 60;
      a.waving = near;
      if (p.vy > 0 && overlap(p, a) && p.y + p.h < a.y + 20) {
        p.vy = -BOUNCE; p.airTime = 0; p.grounded = false; w.events.push("bounce");
      } else if (!p.nudge && overlap(p, a)) {
        const away = cx < a.x + a.w / 2 ? -1 : 1;
        p.nudge = away * NUDGE;
        if (p.grounded) { p.vy = -NUDGE_HOP; p.grounded = false; p.airTime = 0; }
        a.dir = -away;                               // the alien steps back too
        w.events.push("nudge");
      }
      a.x += a.dir * 45 * dt;
      if (a.x < a.min || a.x > a.max) { a.dir *= -1; a.x = Math.max(a.min, Math.min(a.max, a.x)); }
    }

    for (const item of w.items) {
      if (item.taken || !overlap(p, { x: item.x * T + 8, y: item.y * T + 8, w: 32, h: 32 })) continue;
      item.taken = true;
      if (item.type === "star") w.stars++;
      if (item.type === "part") w.parts++;
      if (item.type === "key") w.keys.add(item.door);
      if (item.type === "fuel") { p.maxFuel += FUEL_BONUS; p.fuel = p.maxFuel; p.boost = BOOST; }
      w.events.push(item.type);
    }

    for (const b of w.buttons) {
      if (!b.down && overlap(p, { x: b.x * T + 6, y: b.y * T + 24, w: 36, h: 24 })) {
        b.down = true; openDoors(w, b.id);
      }
    }

    if (w.box && !w.boxDone && Math.abs(w.box.x + w.box.w / 2 - (L.pad.x * T + T / 2)) < 18) {
      w.boxDone = true; w.box.x = L.pad.x * T + T / 2 - w.box.w / 2;
      openDoors(w, "box");
    }

    for (const d of w.doors) {
      const near = Math.abs(cx - (d.x * T + T / 2)) < 80 && Math.abs(p.y + p.h / 2 - (d.y + d.h / 2) * T) < 3 * T;
      if (d.opener === "key" && !d.open && w.keys.has(d.n) && near) { d.open = true; w.events.push("door"); }
    }

    // walking into a lever flips it; it flips again only after stepping away
    for (const l of w.levers) {
      const inside = Math.abs(cx - (l.x + 0.5) * T) < 18 && Math.abs(p.y + p.h - (l.y + 1) * T) < T;
      if (inside && !l.inside) { w.lever = !w.lever; w.events.push("lever"); }
      l.inside = inside;
    }

    // standing on a teleporter pad takes you to its partner; step off before it works again
    const onPad = p.grounded && L.portals.find(t => Math.abs(cx - (t.x + 0.5) * T) < 16 && Math.abs(p.y + p.h - (t.y + 1) * T) < 2);
    if (onPad && onPad !== w.warped) {
      const to = onPad.to;
      Object.assign(p, { x: (to.x + 0.5) * T - p.w / 2, y: (to.y + 1) * T - p.h, vx: 0, vy: 0, run: 0, nudge: 0 });
      w.warped = to; w.events.push("warp");
    } else if (!onPad) w.warped = null;

    for (const f of w.flags) {
      if (f.raised || Math.abs(cx - (f.x * T + T / 2)) > 30 || !p.grounded || Math.abs(p.y + p.h - (f.y + 1) * T) > 8) continue;
      f.raised = true;
      w.checkpoint = { x: f.x * T + 10, y: p.y };
      w.events.push("flag");
    }

    const foot = p.y + p.h, bottom = (L.rocket.y + 1) * T;
    const atRocket = Math.abs(cx - (L.rocket.x + 0.5) * T) < T && foot > bottom - 3 * T && foot < bottom + T;
    if (atRocket && w.parts === L.parts) { w.won = true; w.events.push("win"); }

    const row = Math.floor((p.y + p.h - 14) / T), col = Math.floor(cx / T);
    if (tile(w, col, row) === "g") {
      Object.assign(p, w.checkpoint, { vx: 0, vy: 0, run: 0, nudge: 0, fuel: p.maxFuel, grounded: true });
      w.events.push("splash");
    }

    const tx = cx / T, ty = (p.y + p.h / 2) / T;
    const sign = L.signs.find(s => tx >= s.x0 && tx < s.x1 && ty >= s.y0 && ty < s.y1);
    w.sign = sign ? sign.id : null;
  }

  // Advance by dt seconds. input = {left, right, jet}. New events are appended to w.events.
  function step(w, input, dt) {
    if (w.won) return;
    w.time += dt;
    moveBox(w, dt);
    moveRocks(w, dt);
    movePlayer(w, input, dt);
    interact(w, dt);
  }

  return { T, create, step };
})();

if (typeof module !== "undefined") module.exports = World;
