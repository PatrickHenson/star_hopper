// All artwork is drawn with canvas paths, so there are no image files to license.
"use strict";

const Art = (() => {
  const T = World.T;
  const RED = "#e0252f", DARK_RED = "#9c1520", BLACK = "#17171d", STEEL = "#3a3a46";
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = (() => {
    const r = rng(7);
    return Array.from({ length: 140 }, () => ({ x: r() * 2000, y: r() * 520, s: r() * 2 + 0.6, p: r() * 6 }));
  })();

  function path(ctx, fill, draw, stroke, width = 2) {
    ctx.beginPath(); draw();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }
  const box = (ctx, x, y, w, h, r, fill, stroke, width) =>
    path(ctx, fill, () => ctx.roundRect(x, y, w, h, r), stroke, width);
  const circle = (ctx, x, y, r, fill, stroke, width) =>
    path(ctx, fill, () => ctx.arc(x, y, r, 0, Math.PI * 2), stroke, width);
  const poly = (ctx, fill, pts, stroke, width) => path(ctx, fill, () => {
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }, stroke, width);

  function background(ctx, camX, camY, t, width, height, theme) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, theme.sky[0]); sky.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
    for (const s of stars) {
      const x = ((s.x - camX * 0.1) % 2000 + 2000) % 2000, y = ((s.y - camY * 0.05) % 520 + 520) % 520;
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2 + s.p);
      circle(ctx, x, y, s.s, "#fff");
    }
    ctx.globalAlpha = 1;
    if (theme.planet) {
      const px = 760 - camX * 0.05, py = 130 - camY * 0.03;
      circle(ctx, px, py, 62, theme.planet[0]);
      path(ctx, null, () => ctx.ellipse(px, py, 105, 22, -0.3, 0, Math.PI * 2), theme.planet[1], 6);
    }
    [[0.25, 470, theme.hills[0]], [0.5, 530, theme.hills[1]]].forEach(([speed, base, color]) => {
      path(ctx, color, () => {
        ctx.moveTo(0, height);
        for (let x = 0; x <= width + 40; x += 40) {
          const wx = x + camX * speed;
          ctx.lineTo(x, base - camY * speed + Math.sin(wx / 170) * 38 + Math.sin(wx / 63) * 14);
        }
        ctx.lineTo(width, height);
      });
    });
  }

  function tiles(ctx, w, camX, camY, t, width, height) {
    const { grid, H, W, theme } = w.level;
    const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(W - 1, Math.ceil((camX + width) / T));
    const y0 = Math.max(0, Math.floor(camY / T)), y1 = Math.min(H - 1, Math.ceil((camY + height) / T));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x * T, py = y * T, c = grid[y][x];
      const solidAbove = y > 0 && "#i".includes(grid[y - 1][x]);
      if (c === "#") {
        ctx.fillStyle = theme.rock; ctx.fillRect(px, py, T + 0.5, T + 0.5);
        circle(ctx, px + 12 + (x * 7 + y * 3) % 20, py + 24 + (x * 5 + y) % 14, 5, theme.rockDark);
        if (!solidAbove) box(ctx, px, py, T + 0.5, 10, 3, theme.rockTop);
      } else if (c === "i") {
        ctx.fillStyle = theme.ice[0]; ctx.fillRect(px, py, T + 0.5, T + 0.5);
        path(ctx, null, () => { ctx.moveTo(px + 8, py + 36); ctx.lineTo(px + 22, py + 22); }, theme.ice[1], 3);
        if (!solidAbove) box(ctx, px, py, T + 0.5, 10, 3, theme.ice[1]);
      } else if (c === "=") {
        box(ctx, px, py, T + 0.5, 14, 7, theme.cloud, "#b9a8e6", 2);
        circle(ctx, px + 14, py + 3, 8, theme.cloud); circle(ctx, px + 32, py + 2, 9, theme.cloud);
      } else if (c === "^") {
        box(ctx, px + 6, py + 16, T - 12, T - 16, 4, STEEL);
        for (let i = 22; i < T - 4; i += 8) path(ctx, null, () => { ctx.moveTo(px + 10, py + i); ctx.lineTo(px + T - 10, py + i); }, "#9a9ab0", 3);
        box(ctx, px + 1, py + 1, T - 2, 14, 7, "#ff7a1a", "#9c3d00", 2);
      } else if (c === "-" || c === "_") {
        const [fill, edge] = c === "-" ? PLANK.on : PLANK.off;
        if (w.lever === (c === "-")) {
          box(ctx, px + 1, py, T - 2, 14, 4, fill, edge, 2);
          for (const dx of [10, T - 14]) circle(ctx, px + dx + 2, py + 7, 2.5, edge);
        } else {
          ctx.setLineDash([6, 6]); box(ctx, px + 3, py + 2, T - 6, 10, 4, null, fill, 2); ctx.setLineDash([]);
        }
      } else if (c === "U") {
        ctx.globalAlpha = 0.13; ctx.fillStyle = "#bfe9ff"; ctx.fillRect(px + 4, py, T - 8, T + 0.5);
        ctx.globalAlpha = 0.6;
        for (let i = 0; i < 2; i++) {
          const cy = py + T - ((t * 70 + i * T / 2 + x * 11) % T), cx = px + T / 2 + (i ? 9 : -9);
          path(ctx, null, () => { ctx.moveTo(cx - 8, cy + 6); ctx.lineTo(cx, cy - 4); ctx.lineTo(cx + 8, cy + 6); }, "#e8f8ff", 3);
        }
        ctx.globalAlpha = 1;
      } else if (c === "g") {
        path(ctx, theme.goo, () => {
          ctx.moveTo(px, py + T);
          for (let i = 0; i <= T; i += 8) ctx.lineTo(px + i, py + 14 + Math.sin(t * 3 + (px + i) / 18) * 4);
          ctx.lineTo(px + T, py + T);
        });
        const bubble = (t * 0.7 + x * 0.37) % 1;
        circle(ctx, px + 12 + (x * 13) % 24, py + 44 - bubble * 24, 3 + bubble * 2, theme.gooLight);
      }
    }
  }

  // x = centre, y = soles of the boots.
  function spaceman(ctx, x, y, { facing = 1, t = 0, walking = false, jetting = false, grounded = true }) {
    ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
    const swing = walking && grounded ? Math.sin(t * 14) * 6 : 0;
    if (jetting) {
      const f = 14 + Math.sin(t * 40) * 5;
      poly(ctx, "#ffb020", [[-20, -14], [-8, -14], [-14, -14 + f + 8]]);
      poly(ctx, "#fff3a0", [[-17, -14], [-11, -14], [-14, -14 + f]]);
    }
    box(ctx, -21, -34, 14, 21, 5, BLACK, STEEL);             // jetpack
    box(ctx, -19, -30, 4, 13, 2, RED);
    for (const [lx, s] of [[-9, swing], [1, -swing]]) {      // legs and boots
      const lift = grounded ? 0 : 3;
      box(ctx, lx + s * 0.6, -15 - lift, 9, 12, 3, BLACK);
      box(ctx, lx + s - 1, -6 - lift, 12, 6, 3, DARK_RED, BLACK, 1);
    }
    box(ctx, -11, -31, 23, 19, 7, RED, BLACK);               // suit
    box(ctx, -5, -27, 13, 9, 3, BLACK);
    circle(ctx, -1, -22.5, 1.6, "#ff5a5a"); circle(ctx, 4, -22.5, 1.6, "#ffffff");
    box(ctx, -11, -16, 23, 4, 2, BLACK);                     // belt
    box(ctx, -2 + swing * 0.5, -28, 8, 15, 4, DARK_RED, BLACK, 1.5);   // arm
    circle(ctx, 2 + swing * 0.7, -13, 4, BLACK);
    circle(ctx, 1, -40, 15, RED, BLACK, 2);                  // helmet
    box(ctx, -2, -47, 18, 14, 7, BLACK, STEEL, 1.5);         // visor
    path(ctx, null, () => { ctx.arc(8, -40, 6, 3.5, 4.7); }, "#ffffff", 2.5);
    box(ctx, -9, -55, 4, 6, 2, BLACK); circle(ctx, -7, -57, 3, RED);   // antenna
    ctx.restore();
  }

  function star(ctx, x, y, r, color = "#ffd93d") {
    poly(ctx, color, Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.45 : r;
      return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    }), "#b8860b", 1.5);
  }
  function part(ctx, x, y) {                                 // a rocket gear
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(i * Math.PI / 4);
      box(ctx, -4, -18, 8, 9, 2, "#9fe8ff"); ctx.restore();
    }
    circle(ctx, x, y, 12, "#9fe8ff", "#2b7a99", 2); circle(ctx, x, y, 4.5, "#2b7a99");
  }
  function key(ctx, x, y, color = "#ffcc33") {
    circle(ctx, x - 8, y, 9, null, BLACK, 9); circle(ctx, x - 8, y, 9, null, color, 6);
    box(ctx, x - 1, y - 4.5, 21, 9, 3, BLACK); box(ctx, x + 10, y + 1, 6, 11, 2, BLACK);
    box(ctx, x, y - 3, 19, 6, 2, color); box(ctx, x + 11, y + 2, 4, 8, 1, color);
  }
  function fuel(ctx, x, y) {
    box(ctx, x - 11, y - 14, 22, 30, 5, "#ff8c1a", "#7a3d00");
    box(ctx, x - 5, y - 20, 10, 7, 2, "#7a3d00");
    poly(ctx, "#fff3a0", [[x + 2, y - 9], [x - 6, y + 3], [x, y + 3], [x - 2, y + 11], [x + 7, y - 2], [x + 1, y - 2]]);
  }
  // The small things to collect differ from level to level; they all count as "stars" in the rules.
  const COLLECT = {
    star: { label: "Stars", draw: (ctx, x, y, r) => star(ctx, x, y, r) },
    gem: { label: "Gems", draw(ctx, x, y, r) {
      poly(ctx, "#5fe8ff", [[x - r, y - r * 0.3], [x - r * 0.5, y - r], [x + r * 0.5, y - r], [x + r, y - r * 0.3], [x, y + r]], "#1b7f95", 2);
      path(ctx, null, () => { ctx.moveTo(x - r, y - r * 0.3); ctx.lineTo(x + r, y - r * 0.3); ctx.moveTo(x - r * 0.3, y - r * 0.3); ctx.lineTo(x, y + r); ctx.moveTo(x + r * 0.3, y - r * 0.3); ctx.lineTo(x, y + r); }, "#d9fbff", 1.5);
    } },
    snowflake: { label: "Snowflakes", draw(ctx, x, y, r) {
      path(ctx, null, () => { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.lineTo(x - Math.cos(a) * r, y - Math.sin(a) * r); } }, "#ffffff", 3);
      circle(ctx, x, y, 3.5, "#bfe6f7");
    } },
    balloon: { label: "Balloons", draw(ctx, x, y, r) {
      path(ctx, null, () => { ctx.moveTo(x, y + r * 0.7); ctx.lineTo(x + 2, y + r * 1.5); }, "#ffffff", 1.5);
      path(ctx, "#ff5fa8", () => ctx.ellipse(x, y - 2, r * 0.8, r, 0, 0, Math.PI * 2), "#a8326b", 2);
      circle(ctx, x - 4, y - 8, 3, "#ffd0e6");
    } },
    cheese: { label: "Cheese", draw(ctx, x, y, r) {
      poly(ctx, "#ffd23d", [[x - r, y + r * 0.6], [x + r, y + r * 0.6], [x + r, y - r * 0.2], [x - r * 0.6, y - r * 0.7]], "#b8860b", 2);
      circle(ctx, x - 3, y + 3, 3, "#e0a800"); circle(ctx, x + 7, y, 2.5, "#e0a800");
    } },
    bug: { label: "Bugs", draw(ctx, x, y, r) {
      for (const s of [-1, 1]) path(ctx, null, () => { ctx.moveTo(x + s * r * 0.5, y - r * 0.5); ctx.lineTo(x + s * r, y - r); ctx.moveTo(x + s * r * 0.6, y + r * 0.6); ctx.lineTo(x + s * r * 1.1, y + r); }, BLACK, 2);
      path(ctx, "#ff4550", () => ctx.ellipse(x, y + 1, r * 0.8, r * 0.9, 0, 0, Math.PI * 2), BLACK, 2);
      circle(ctx, x, y - r * 0.8, 5, BLACK);
      for (const [dx, dy] of [[-5, 0], [5, 2], [0, 7]]) circle(ctx, x + dx, y + dy, 2.4, BLACK);
    } },
    pumpkin: { label: "Pumpkins", draw(ctx, x, y, r) {
      path(ctx, "#ff8c1a", () => ctx.ellipse(x, y + 2, r * 0.95, r * 0.8, 0, 0, Math.PI * 2), "#a14d10", 2);
      path(ctx, null, () => { ctx.moveTo(x - 4, y - 6); ctx.lineTo(x - 5, y + 10); ctx.moveTo(x + 4, y - 6); ctx.lineTo(x + 5, y + 10); }, "#d96a00", 2);
      box(ctx, x - 2, y - r * 0.9, 4, 7, 1, "#4fb83a");
    } },
    acorn: { label: "Acorns", draw(ctx, x, y, r) {
      path(ctx, "#c98a4b", () => ctx.ellipse(x, y + 3, r * 0.6, r * 0.75, 0, 0, Math.PI * 2), "#6b431f", 2);
      path(ctx, "#6b431f", () => ctx.ellipse(x, y - 5, r * 0.75, r * 0.5, 0, Math.PI, 0));
      box(ctx, x - 1.5, y - r * 0.95, 3, 5, 1, "#4a2c14");
    } },
    pearl: { label: "Pearls", draw(ctx, x, y, r) {
      circle(ctx, x, y, r * 0.8, "#f6f1ff", "#a99bd6", 2); circle(ctx, x - 4, y - 4, 3.5, "#fff");
    } },
    fruit: { label: "Fruit", draw(ctx, x, y, r) {
      circle(ctx, x, y + 2, r * 0.85, "#ff8c1a", "#a14d10", 2);
      path(ctx, null, () => { ctx.moveTo(x, y - r * 0.7); ctx.lineTo(x + 2, y - r); }, "#6b431f", 3);
      path(ctx, "#4fb83a", () => ctx.ellipse(x + 7, y - r * 0.8, 7, 3.5, -0.4, 0, Math.PI * 2));
    } },
    coin: { label: "Coins", draw(ctx, x, y, r) {
      circle(ctx, x, y, r * 0.85, "#ffcc33", "#8a6d00", 2.5); circle(ctx, x, y, r * 0.5, null, "#ffe48a", 2);
    } },
    butterfly: { label: "Butterflies", draw(ctx, x, y, r) {
      for (const s of [-1, 1]) {
        path(ctx, "#b06bff", () => ctx.ellipse(x + s * r * 0.55, y - r * 0.3, r * 0.6, r * 0.8, s * 0.5, 0, Math.PI * 2), "#5a32b8", 1.5);
        path(ctx, "#ff9ad0", () => ctx.ellipse(x + s * r * 0.4, y + r * 0.5, r * 0.4, r * 0.5, -s * 0.5, 0, Math.PI * 2), "#a8326b", 1.5);
      }
      box(ctx, x - 2, y - r * 0.7, 4, r * 1.5, 2, BLACK);
    } },
    mushroom: { label: "Mushrooms", draw(ctx, x, y, r) {
      box(ctx, x - 4, y, 8, r * 0.9, 3, "#f6efe0", "#b8a98a", 1.5);
      path(ctx, "#ff5f5f", () => ctx.ellipse(x, y, r * 0.95, r * 0.7, 0, Math.PI, 0), "#a02a2a", 2);
      for (const [dx, dy] of [[-6, -5], [4, -8], [8, -3]]) circle(ctx, x + dx, y + dy, 2.5, "#fff");
    } },
    nugget: { label: "Gold nuggets", draw(ctx, x, y, r) {
      poly(ctx, "#ffcc33", [[x - r, y + r * 0.6], [x - r * 0.7, y - r * 0.3], [x - r * 0.1, y - r * 0.8], [x + r * 0.7, y - r * 0.4], [x + r, y + r * 0.6]], "#8a6d00", 2);
      poly(ctx, "#fff0a8", [[x - r * 0.4, y - r * 0.1], [x, y - r * 0.5], [x + r * 0.3, y - r * 0.1]]);
    } },
    firefly: { label: "Fireflies", draw(ctx, x, y, r) {
      circle(ctx, x, y + 3, r * 0.95, "rgba(255,240,120,.35)");
      for (const s of [-1, 1]) path(ctx, "#dff6ff", () => ctx.ellipse(x + s * 7, y - 4, 8, 4, s * 0.6, 0, Math.PI * 2), "#7fa8b8", 1);
      path(ctx, "#4a3a2a", () => ctx.ellipse(x, y, 4.5, 8, 0, 0, Math.PI * 2));
      circle(ctx, x, y + 6, 4.5, "#ffee55", "#b8a000", 1.5);
    } },
  };
  const ITEMS = { part, fuel };

  // Each level has its own kind of monster: body colours, number of eyes, arms per side, and extras.
  const MONSTERS = {
    green:   { body: "#4fd6a0", edge: "#1f6e4d", eyes: 2, arms: 1, feelers: 2 },
    cyclops: { body: "#9b6bff", edge: "#5a32b8", eyes: 1, arms: 2, feelers: 1 },
    ice:     { body: "#8fdcff", edge: "#2b7fa8", eyes: 2, arms: 1, horns: true },
    fuzzy:   { body: "#ff8fc0", edge: "#a8326b", eyes: 2, arms: 3, spikes: true },
    robot:   { body: "#b8c4d6", edge: "#4c5a70", eyes: 1, arms: 2, feelers: 1, square: true },
    octo:    { body: "#ffa04f", edge: "#a14d10", eyes: 3, arms: 2 },
    bat:     { body: "#6a5a8c", edge: "#2c2347", eyes: 2, arms: 2, horns: true, square: true },
    sun:     { body: "#ffd93d", edge: "#b8860b", eyes: 2, arms: 3, spikes: true },
    stone:   { body: "#a39a8c", edge: "#5e564a", eyes: 3, arms: 2, square: true },
    leaf:    { body: "#8be04e", edge: "#3f7d1b", eyes: 2, arms: 2, feelers: 2, spikes: true },
    zombie:  { body: "#a9d68a", edge: "#4d6b3a", eyes: 2, arms: 2, stitches: true },
    bigfoot: { body: "#9a6a3c", edge: "#4a2c14", eyes: 2, arms: 3, spikes: true, feet: true },
    mole:    { body: "#b08968", edge: "#5c3d24", eyes: 2, arms: 2, feet: true, feelers: 1 },
    crystal: { body: "#7fe3f2", edge: "#2a7a96", eyes: 3, arms: 2, spikes: true, square: true },
    magma:   { body: "#ff8a3d", edge: "#9a2f0a", eyes: 2, arms: 3, horns: true, spikes: true },
    king:    { body: "#e0252f", edge: "#17171d", eyes: 3, arms: 3, horns: true, feelers: 1 },
  };

  function alien(ctx, a, t, kind) {
    const m = MONSTERS[kind], limb = m.edge;
    const cx = a.x + a.w / 2, bob = Math.sin(t * 5 + a.min) * 2, top = a.y + bob;
    const feelers = m.feelers === 2 ? [-1, 1] : m.feelers === 1 ? [0] : [];
    for (const s of feelers) {
      path(ctx, null, () => { ctx.moveTo(cx + s * 8, top + 6); ctx.lineTo(cx + s * 13, top - 8); }, limb, 3);
      circle(ctx, cx + s * 13, top - 9, 4, "#ffd93d");
    }
    if (m.horns) for (const s of [-1, 1]) poly(ctx, m.edge, [[cx + s * 5, top + 6], [cx + s * 15, top - 10], [cx + s * 15, top + 8]]);
    if (m.spikes) for (let i = -2; i <= 2; i++) poly(ctx, m.edge, [[cx + i * 7 - 4, top + 4], [cx + i * 7, top - 6], [cx + i * 7 + 4, top + 4]]);
    for (const s of [-1, 1]) for (let k = 0; k < m.arms; k++) {      // arms wave on both sides
      const y = top + 14 + k * 6, hx = cx + s * (a.w / 2 + 8), hy = y + 5 + Math.sin(t * 5 + k * 1.7 + s) * 4;
      path(ctx, null, () => { ctx.moveTo(cx + s * (a.w / 2 - 2), y); ctx.lineTo(hx, hy); }, limb, 3);
      circle(ctx, hx, hy, 3.5, m.body, limb, 1.5);
    }
    if (m.feet) for (const s of [-1, 1]) path(ctx, m.body, () => ctx.ellipse(cx + s * 9, a.y + a.h - 1, 10, 5, 0, 0, Math.PI * 2), m.edge, 2);
    box(ctx, a.x, top + 2, a.w, a.h - 2 - bob, m.square ? [7, 7, 4, 4] : [18, 18, 8, 8], m.body, m.edge);
    const eyeX = { 1: [0], 2: [-7, 7], 3: [-10, 0, 10] }[m.eyes], r = { 1: 8, 2: 5.5, 3: 4.2 }[m.eyes];
    eyeX.forEach(x => {
      circle(ctx, cx + x, top + 12 + (m.eyes === 3 && !x ? -2 : 0), r, "#fff");
      circle(ctx, cx + x + a.dir * 2, top + 12 + (m.eyes === 3 && !x ? -2 : 0), r / 2, BLACK);
    });
    if (m.stitches) {
      path(ctx, null, () => { ctx.moveTo(cx - 8, top + 21); for (let i = 1; i <= 4; i++) ctx.lineTo(cx - 8 + i * 4, top + (i % 2 ? 24 : 20)); }, BLACK, 2);
      path(ctx, null, () => { ctx.moveTo(a.x + 4, top + 6); ctx.lineTo(a.x + 14, top + 9); }, BLACK, 2);
    } else path(ctx, null, () => ctx.arc(cx, top + 21, 5, 0.2, Math.PI - 0.2), BLACK, 2);
    if (a.waving) {
      const hx = a.x + a.w + 6, hy = top - 2 + Math.sin(t * 12) * 4;
      path(ctx, null, () => { ctx.moveTo(a.x + a.w - 3, top + 12); ctx.lineTo(hx, hy); }, limb, 4);
      circle(ctx, hx, hy, 4.5, m.body, limb, 1.5);
    }
  }

  const DOOR_COLORS = [RED, "#3d8bff", "#3ccf5a", "#ffcc33"];
  const PLANK = { on: ["#3ad6c4", "#13766b"], off: ["#ff9a3c", "#8a4500"] };   // "-" and "_" planks, by lever side
  const PORTAL = { T: "#b46bff", V: "#33d6c8", W: "#ff6bb5" };

  function door(ctx, d) {
    const x = d.x * T, y = d.y * T, h = d.h * T, shown = h * (1 - d.slide);
    const color = DOOR_COLORS[d.n - 1];
    ctx.fillStyle = "#171028"; ctx.fillRect(x, y, T, h);
    if (shown <= 0) return;
    box(ctx, x + 4, y, T - 8, shown, 4, "#8d93a8", "#3d4258");
    for (let i = 14; i < shown - 6; i += 24) box(ctx, x + 8, y + i, T - 16, 8, 3, color);
    if (d.opener === "key" && shown > h - 2) { circle(ctx, x + T / 2, y + h / 2, 9, BLACK); box(ctx, x + T / 2 - 3, y + h / 2, 6, 17, 2, BLACK); }
  }

  function props(ctx, w, t) {
    const L = w.level;
    for (const d of w.doors) door(ctx, d);

    for (const r of w.rocks) {                       // sinking rocks bob on the goo and shake before sinking
      const shake = r.wobble > 0 ? Math.sin(t * 50) * 2.5 : 0, y = r.home + r.sink + Math.sin(t * 2 + r.x) * (r.sink ? 0 : 1.5);
      box(ctx, r.x + 3 + shake, y, T - 6, T - 8, [14, 14, 8, 8], L.theme.rock, L.theme.rockDark, 3);
      box(ctx, r.x + 6 + shake, y + 2, T - 12, 8, 4, L.theme.rockTop);
      circle(ctx, r.x + 17 + shake, y + 24, 4, L.theme.rockDark);
    }

    for (const l of w.levers) {                      // the handle leans towards the planks it has put out
      const x = (l.x + 0.5) * T, floor = (l.y + 1) * T, lean = w.lever ? 0.55 : -0.55;
      path(ctx, null, () => { ctx.moveTo(x, floor - 12); ctx.lineTo(x + Math.sin(lean) * 34, floor - 12 - Math.cos(lean) * 34); }, BLACK, 6);
      circle(ctx, x + Math.sin(lean) * 34, floor - 12 - Math.cos(lean) * 34, 7, (w.lever ? PLANK.on : PLANK.off)[0], BLACK, 2);
      box(ctx, x - 20, floor - 14, 20, 14, [7, 0, 0, 7], PLANK.off[0], BLACK, 2);
      box(ctx, x, floor - 14, 20, 14, [0, 7, 7, 0], PLANK.on[0], BLACK, 2);
    }

    for (const p of L.portals) {                     // teleporter pads: a glowing ring with sparkles rising
      const x = (p.x + 0.5) * T, floor = (p.y + 1) * T, color = PORTAL[p.id];
      ctx.globalAlpha = 0.25;
      path(ctx, color, () => ctx.ellipse(x, floor - 40, 20, 40, 0, 0, Math.PI * 2));
      ctx.globalAlpha = 1;
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.8 + i / 4) % 1;
        circle(ctx, x + Math.sin(t * 3 + i * 2) * 12, floor - 8 - k * 70, 3 * (1 - k) + 1, "#fff");
      }
      path(ctx, STEEL, () => ctx.ellipse(x, floor - 5, 22, 7, 0, 0, Math.PI * 2), BLACK, 2);
      path(ctx, color, () => ctx.ellipse(x, floor - 8, 18, 5, 0, 0, Math.PI * 2), "#fff", 2);
    }

    for (const b of w.buttons) {
      const color = DOOR_COLORS[L.doors.find(d => d.opener === b.id).n - 1];
      const bx = b.x * T, by = (b.y + 1) * T;
      box(ctx, bx + 5, by - 8, 38, 8, 2, STEEL);
      box(ctx, bx + 10, by - (b.down ? 12 : 22), 28, b.down ? 6 : 16, [10, 10, 2, 2], color, BLACK);
    }

    if (L.pad) {
      const px = L.pad.x * T, floor = (L.pad.y + 1) * T, n = L.doors.find(d => d.opener === "box").n;
      box(ctx, px - 2, floor - 6, T + 4, 8, 3, DOOR_COLORS[n - 1], BLACK);
      if (!w.boxDone) {
        const b = w.box;
        box(ctx, b.x, b.y, b.w, b.h, 5, "#c98a4b", "#6b431f", 3);
        path(ctx, null, () => {
          ctx.moveTo(b.x + 7, b.y + 7); ctx.lineTo(b.x + b.w - 7, b.y + b.h - 7);
          ctx.moveTo(b.x + b.w - 7, b.y + 7); ctx.lineTo(b.x + 7, b.y + b.h - 7);
        }, "#6b431f", 5);
      } else box(ctx, px + 1, floor - 9, T - 2, 7, 3, "#6bff7a", "#1f7a2c");
    }

    for (const f of w.flags) {
      const x = f.x * T + T / 2, floor = (f.y + 1) * T, y = f.raised ? floor - 62 : floor - 32;
      box(ctx, x - 2, floor - 66, 4, 66, 2, "#d8d8e8");
      poly(ctx, f.raised ? RED : "#777790", [[x + 2, y], [x + 32, y + 10], [x + 2, y + 20]]);
    }

    items(ctx, w, t);
    for (const a of w.aliens) alien(ctx, a, t, L.monster);
  }

  function items(ctx, w, t) {
    for (const i of w.items) {
      if (i.taken) continue;
      const x = (i.x + 0.5) * T, y = (i.y + 0.5) * T + Math.sin(t * 3 + i.x) * 4;
      if (i.type === "star") COLLECT[w.level.collect].draw(ctx, x, y, 15);
      else if (i.type === "key") key(ctx, x, y, DOOR_COLORS[i.door - 1]);
      else ITEMS[i.type](ctx, x, y);
    }
  }

  // x = centre, y = bottom of the fins.
  function rocket(ctx, x, y, { flame = false, t = 0, ready = 0, total = 3 }) {
    if (flame) {
      const f = 60 + Math.sin(t * 40) * 14;
      poly(ctx, "#ffb020", [[x - 24, y - 8], [x + 24, y - 8], [x, y + f]]);
      poly(ctx, "#fff3a0", [[x - 12, y - 8], [x + 12, y - 8], [x, y + f * 0.6]]);
    }
    poly(ctx, RED, [[x - 30, y - 60], [x - 54, y], [x - 28, y - 14]], BLACK);
    poly(ctx, RED, [[x + 30, y - 60], [x + 54, y], [x + 28, y - 14]], BLACK);
    path(ctx, "#e9e9f2", () => {
      ctx.moveTo(x, y - 170);
      ctx.bezierCurveTo(x + 48, y - 130, x + 40, y - 50, x + 28, y - 10);
      ctx.lineTo(x - 28, y - 10);
      ctx.bezierCurveTo(x - 40, y - 50, x - 48, y - 130, x, y - 170);
    }, BLACK, 3);
    poly(ctx, RED, [[x, y - 170], [x + 22, y - 144], [x - 22, y - 144]], BLACK);
    circle(ctx, x, y - 108, 17, "#6fd3ff", BLACK, 4);
    for (let i = 0; i < total; i++) circle(ctx, x + (i - (total - 1) / 2) * 16, y - 58, 6, i < ready ? "#6bff7a" : "#55556a", BLACK, 2);
  }

  return { background, tiles, props, items, spaceman, rocket, part, key, box, COLLECT, DOOR_COLORS };
})();
