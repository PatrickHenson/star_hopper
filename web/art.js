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
  function key(ctx, x, y) {
    circle(ctx, x - 8, y, 9, null, "#ffcc33", 6);
    box(ctx, x, y - 3, 19, 6, 2, "#ffcc33"); box(ctx, x + 11, y + 2, 4, 8, 1, "#ffcc33");
  }
  function fuel(ctx, x, y) {
    box(ctx, x - 11, y - 14, 22, 30, 5, "#ff8c1a", "#7a3d00");
    box(ctx, x - 5, y - 20, 10, 7, 2, "#7a3d00");
    poly(ctx, "#fff3a0", [[x + 2, y - 9], [x - 6, y + 3], [x, y + 3], [x - 2, y + 11], [x + 7, y - 2], [x + 1, y - 2]]);
  }
  const ITEMS = { star: (ctx, x, y) => star(ctx, x, y, 15), part, key, fuel };

  function alien(ctx, a, t) {
    const cx = a.x + a.w / 2, bob = Math.sin(t * 5 + a.min) * 2, top = a.y + bob;
    for (const s of [-1, 1]) {
      path(ctx, null, () => { ctx.moveTo(cx + s * 8, top + 6); ctx.lineTo(cx + s * 13, top - 8); }, "#2f9e6e", 3);
      circle(ctx, cx + s * 13, top - 9, 4, "#ffd93d");
    }
    box(ctx, a.x, top + 2, a.w, a.h - 2 - bob, [18, 18, 8, 8], "#4fd6a0", "#1f6e4d");
    for (const s of [-1, 1]) {
      circle(ctx, cx + s * 7, top + 13, 5.5, "#fff");
      circle(ctx, cx + s * 7 + a.dir * 2, top + 13, 2.6, BLACK);
    }
    path(ctx, null, () => ctx.arc(cx, top + 20, 5, 0.2, Math.PI - 0.2), BLACK, 2);
    if (a.waving) {
      const hx = a.x + a.w + 6, hy = top + 4 + Math.sin(t * 12) * 4;
      path(ctx, null, () => { ctx.moveTo(a.x + a.w - 3, top + 18); ctx.lineTo(hx, hy); }, "#2f9e6e", 4);
      circle(ctx, hx, hy, 4.5, "#4fd6a0");
    }
  }

  const DOOR_COLORS = [RED, "#3d8bff", "#3ccf5a", "#ffcc33"];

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
    for (const a of w.aliens) alien(ctx, a, t);
  }

  function items(ctx, w, t) {
    for (const i of w.items) {
      if (i.taken) continue;
      ITEMS[i.type](ctx, (i.x + 0.5) * T, (i.y + 0.5) * T + Math.sin(t * 3 + i.x) * 4);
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

  return { background, tiles, props, items, spaceman, rocket, star, part, key, box, ITEMS };
})();
