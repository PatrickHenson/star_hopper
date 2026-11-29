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

  function background(ctx, cam, t, width, height) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#0b0a2a"); sky.addColorStop(1, "#3b2366");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
    for (const s of stars) {
      const x = ((s.x - cam * 0.1) % 2000 + 2000) % 2000;
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2 + s.p);
      circle(ctx, x, s.y, s.s, "#fff");
    }
    ctx.globalAlpha = 1;
    const px = 760 - cam * 0.05;
    circle(ctx, px, 130, 62, "#f4a259");
    path(ctx, null, () => ctx.ellipse(px, 130, 105, 22, -0.3, 0, Math.PI * 2), "#ffd9a0", 6);
    for (const [speed, base, color] of [[0.25, 470, "#2d1d52"], [0.5, 530, "#422a6b"]]) {
      path(ctx, color, () => {
        ctx.moveTo(0, height);
        for (let x = 0; x <= width + 40; x += 40) {
          const wx = x + cam * speed;
          ctx.lineTo(x, base + Math.sin(wx / 170) * 38 + Math.sin(wx / 63) * 14);
        }
        ctx.lineTo(width, height);
      });
    }
  }

  function tiles(ctx, w, cam, t, width) {
    const { grid, H, W } = w.level;
    const first = Math.max(0, Math.floor(cam / T)), last = Math.min(W - 1, Math.ceil((cam + width) / T));
    for (let y = 0; y < H; y++) for (let x = first; x <= last; x++) {
      const px = x * T, py = y * T;
      if (grid[y][x] === "#") {
        ctx.fillStyle = "#6a4c93"; ctx.fillRect(px, py, T + 0.5, T + 0.5);
        circle(ctx, px + 12 + (x * 7 + y * 3) % 20, py + 24 + (x * 5 + y) % 14, 5, "#58407d");
        if (y === 0 || grid[y - 1][x] !== "#") box(ctx, px, py, T + 0.5, 10, 3, "#b48ee0");
      } else if (grid[y][x] === "g") {
        path(ctx, "#52d93f", () => {
          ctx.moveTo(px, py + T);
          for (let i = 0; i <= T; i += 8) ctx.lineTo(px + i, py + 14 + Math.sin(t * 3 + (px + i) / 18) * 4);
          ctx.lineTo(px + T, py + T);
        });
        const bubble = (t * 0.7 + x * 0.37) % 1;
        circle(ctx, px + 12 + (x * 13) % 24, py + 44 - bubble * 24, 3 + bubble * 2, "#a8f58f");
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

  function door(ctx, d) {
    const x = d.x * T, y = d.y * T, h = d.h * T, shown = h * (1 - d.slide);
    const color = { button: RED, box: "#ffcc33", key: "#d9a514" }[d.id];
    ctx.fillStyle = "#171028"; ctx.fillRect(x, y, T, h);
    if (shown <= 0) return;
    box(ctx, x + 4, y, T - 8, shown, 4, "#8d93a8", "#3d4258");
    for (let i = 14; i < shown - 6; i += 24) box(ctx, x + 8, y + i, T - 16, 8, 3, color);
    if (d.id === "key" && shown > h - 2) { circle(ctx, x + T / 2, y + h / 2, 9, BLACK); box(ctx, x + T / 2 - 3, y + h / 2, 6, 17, 2, BLACK); }
  }

  function props(ctx, w, t) {
    const L = w.level;
    for (const d of w.doors) door(ctx, d);

    const bx = L.button.x * T, by = (L.button.y + 1) * T;
    box(ctx, bx + 5, by - 8, 38, 8, 2, STEEL);
    box(ctx, bx + 10, by - (w.buttonDown ? 12 : 22), 28, w.buttonDown ? 6 : 16, [10, 10, 2, 2], RED, DARK_RED);

    const px = L.pad.x * T, floor = 12 * T;
    box(ctx, px - 2, floor - 6, T + 4, 8, 3, "#ffcc33", "#8a6d00");
    if (!w.boxDone) {
      const b = w.box;
      box(ctx, b.x, b.y, b.w, b.h, 5, "#c98a4b", "#6b431f", 3);
      path(ctx, null, () => {
        ctx.moveTo(b.x + 7, b.y + 7); ctx.lineTo(b.x + b.w - 7, b.y + b.h - 7);
        ctx.moveTo(b.x + b.w - 7, b.y + 7); ctx.lineTo(b.x + 7, b.y + b.h - 7);
      }, "#6b431f", 5);
    } else box(ctx, px + 1, floor - 9, T - 2, 7, 3, "#6bff7a", "#1f7a2c");

    for (const f of w.flags) {
      const x = f.x * T + T / 2, y = f.raised ? floor - 62 : floor - 32;
      box(ctx, x - 2, floor - 66, 4, 66, 2, "#d8d8e8");
      poly(ctx, f.raised ? RED : "#777790", [[x + 2, y], [x + 32, y + 10], [x + 2, y + 20]]);
    }

    for (const s of L.signs) {
      const x = s.x * T + T / 2;
      box(ctx, x - 3, floor - 34, 6, 34, 2, "#6b431f");
      box(ctx, x - 20, floor - 62, 40, 30, 5, "#e8c48a", "#6b431f", 3);
      ctx.fillStyle = "#6b431f"; ctx.font = "bold 24px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", x, floor - 46);
    }

    for (const i of w.items) {
      if (i.taken) continue;
      ITEMS[i.type](ctx, (i.x + 0.5) * T, (i.y + 0.5) * T + Math.sin(t * 3 + i.x) * 4);
    }
    for (const a of w.aliens) alien(ctx, a, t);
  }

  // x = centre, y = bottom of the fins.
  function rocket(ctx, x, y, { flame = false, t = 0, ready = 0 }) {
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
    for (let i = 0; i < 3; i++) circle(ctx, x - 16 + i * 16, y - 58, 6, i < ready ? "#6bff7a" : "#55556a", BLACK, 2);
  }

  return { background, tiles, props, spaceman, rocket, star, part, key, box, ITEMS };
})();
