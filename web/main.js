// Screens, keyboard input, camera and HUD.
"use strict";

const VIEW_W = 960, VIEW_H = 672, BAR_H = 84, TOTAL_H = VIEW_H + BAR_H, STEP = 1 / 120, LAUNCH_TIME = 3;
const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
const KEYS = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  Space: "jet", ArrowUp: "jet", KeyW: "jet",
};

const SAVE_KEY = "starHopper.level";
let screen = "title";       // title | intro | card | play | paused | win
let world = null, levelNo = 0;
let lines = {};             // every message shown, by id: the spoken ones (lines.json) and the signs (signs.json)
let camX = 0, camY = 0, clock = 0, winTime = 0;
const held = new Set();     // physical keys currently down

function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / TOTAL_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + "px";
  canvas.style.height = Math.floor(TOTAL_H * scale) + "px";
}
window.addEventListener("resize", fit);

const level = () => Levels[levelNo];
const lastLevel = () => levelNo === Levels.length - 1;
function save(n) {
  try { localStorage.setItem(SAVE_KEY, String(n)); } catch (err) { console.warn("progress not saved:", err); }
}
function saved() {
  try { return Math.min(Levels.length - 1, Math.max(0, Number(localStorage.getItem(SAVE_KEY)) || 0)); }
  catch (err) { console.warn("progress not loaded:", err); return 0; }
}

function cameraTarget() {
  const p = world.player, L = level();
  return {
    x: Math.max(0, Math.min(L.W * World.T - VIEW_W, p.x - VIEW_W * 0.42)),
    y: Math.max(0, Math.min(L.H * World.T - VIEW_H, p.y - VIEW_H * 0.55)),
  };
}
function start() {
  world = World.create(level());
  screen = "play"; winTime = 0;
  ({ x: camX, y: camY } = cameraTarget());
}
function showIntro() { screen = "intro"; Sound.say("intro"); }
function showCard() { screen = "card"; save(levelNo); }
function toTitle() { screen = "title"; world = null; Sound.jet(false); }
function play() { levelNo = saved(); if (levelNo) showCard(); else showIntro(); }
function nextLevel() {
  if (lastLevel()) { levelNo = 0; save(0); toTitle(); return; }
  levelNo++; showCard();
}

const input = () => {
  const on = new Set([...held].map(code => KEYS[code]));
  return { left: on.has("left"), right: on.has("right"), jet: on.has("jet") };
};

function handleEvents() {
  for (const e of world.events.splice(0)) {
    Sound.play(e);
    if (e === "win") {
      screen = "win"; Sound.jet(false); Sound.say("win");
      save(lastLevel() ? 0 : levelNo + 1);
    }
  }
}

function update(dt) {
  clock += dt;
  if (screen === "play") {
    World.step(world, input(), dt);
    Sound.jet(world.player.jetting);
    handleEvents();
    const target = cameraTarget(), ease = Math.min(1, dt * 6);
    camX += (target.x - camX) * ease;
    camY += (target.y - camY) * ease;
  } else if (screen === "win") winTime += dt;
}

// ---------------------------------------------------------------- drawing
function text(str, x, y, size, color = "#fff", align = "center") {
  ctx.font = "bold " + size + "px system-ui, sans-serif";
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.lineWidth = size / 6; ctx.strokeStyle = "rgba(10,5,30,.75)"; ctx.lineJoin = "round";
  ctx.strokeText(str, x, y); ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function keycap(label, x, y, w = 56) {
  Art.box(ctx, x - w / 2, y - 24, w, 48, 8, "#f2f2fa", "#55556a", 3);
  ctx.font = "bold 22px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#222236"; ctx.fillText(label, x, y + 1);
}
function wrap(str, maxWidth) {
  const out = [""];
  for (const word of str.split(" ")) {
    const next = (out[out.length - 1] + " " + word).trim();
    if (ctx.measureText(next).width > maxWidth && out[out.length - 1]) out.push(word);
    else out[out.length - 1] = next;
  }
  return out;
}

function backdrop(theme = Levels[0].theme) { Art.background(ctx, -1700, 0, clock, VIEW_W, VIEW_H, theme); }  // planet clear of the text

function drawTitle() {
  backdrop();
  text("STAR HOPPER", VIEW_W / 2, 100, 72, "#ff4550");
  ctx.save(); ctx.translate(VIEW_W / 2, 320 + Math.sin(clock * 2) * 10); ctx.scale(3, 3);
  Art.spaceman(ctx, 0, 20, { t: clock, jetting: true, grounded: false });
  ctx.restore();
  keycap("←", 150, 590); keycap("→", 214, 590); text("walk", 182, 640, 20);
  keycap("space", VIEW_W / 2, 590, 190); text("jump  •  hold to fly", VIEW_W / 2, 640, 20);
  const n = saved();
  text(n ? "Space: play level " + (n + 1) : "Press space to play", VIEW_W - 170, 590, 24, "#ffd93d");
  if (n) text("N: start over", VIEW_W - 170, 624, 17, "#cfc4ff");
  text("M " + (Sound.muted ? "unmute" : "mute"), VIEW_W - 170, n ? 650 : 632, 17, "#cfc4ff");
}

function drawIntro() {
  backdrop();
  ctx.font = "bold 40px system-ui, sans-serif";
  wrap(lines.intro || "", 720).forEach((row, i) => text(row, VIEW_W / 2, 230 + i * 56, 40));
  // the same goal in pictures, for children who can't read yet
  for (let i = 0; i < 3; i++) Art.part(ctx, 190 + i * 50, 400);
  text("→", 372, 400, 44, "#ffd93d");
  Art.key(ctx, 450, 400);
  text("→", 530, 400, 44, "#ffd93d");
  Art.rocket(ctx, 660, 485, { ready: 3 });
  text("Press space to start", VIEW_W / 2, 580, 28, "#ffd93d");
}

function drawCard() {
  const L = level();
  backdrop(L.theme);
  text("Level " + (levelNo + 1), VIEW_W / 2, 150, 34, "#cfc4ff");
  text(L.name, VIEW_W / 2, 225, 64, "#ff4550");
  ctx.font = "bold 38px system-ui, sans-serif";
  wrap(lines[L.goal] || "", 740).forEach((row, i) => text(row, VIEW_W / 2, 330 + i * 54, 38));
  for (let i = 0; i < L.parts; i++) Art.part(ctx, VIEW_W / 2 + (i - (L.parts - 1) / 2) * 56, 470);
  text("Press space to start", VIEW_W / 2, 580, 28, "#ffd93d");
}

function drawWorld() {
  const p = world.player, L = level(), launching = screen === "win";
  const vx = Math.round(camX), vy = Math.round(camY);
  Art.background(ctx, vx, vy, clock, VIEW_W, VIEW_H, L.theme);
  ctx.save(); ctx.translate(-vx, -vy);
  Art.tiles(ctx, world, vx, vy, clock, VIEW_W, VIEW_H);
  Art.props(ctx, world, clock);
  const lift = launching ? Math.max(0, winTime - 0.6) ** 2 * 190 : 0;
  Art.rocket(ctx, (L.rocket.x + 0.5) * World.T, (L.rocket.y + 1) * World.T - lift,
    { flame: launching, t: clock, ready: world.parts, total: L.parts });
  if (!launching) Art.spaceman(ctx, p.x + p.w / 2, p.y + p.h, { ...p, t: clock });
  if (L.dark) {
    // a cave is dark except around the explorer; the glowing things stay visible
    const sx = p.x + p.w / 2 - vx, sy = p.y + p.h / 2 - vy;
    ctx.restore(); ctx.save();
    const g = ctx.createRadialGradient(sx, sy, 90, sx, sy, 420);
    g.addColorStop(0, "rgba(4,2,18,0)"); g.addColorStop(1, "rgba(4,2,18,.93)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.translate(-vx, -vy); Art.items(ctx, world, clock);
    if (!launching) Art.spaceman(ctx, p.x + p.w / 2, p.y + p.h, { ...p, t: clock });
  }
  ctx.restore();
}

function drawHud() {
  const p = world.player, L = level();
  const keys = L.items.filter(i => i.type === "key");
  const keyX = 46 + L.parts * 44 + 8, starX = keyX + keys.length * 50 + (keys.length ? 10 : 0);
  Art.box(ctx, 12, 12, starX + 80, 62, 14, "rgba(15,10,40,.75)");
  for (let i = 0; i < L.parts; i++) {
    ctx.globalAlpha = i < world.parts ? 1 : 0.22;
    Art.part(ctx, 46 + i * 44, 43);
  }
  keys.forEach((k, i) => {
    ctx.globalAlpha = world.keys.has(k.door) ? 1 : 0.22;
    Art.key(ctx, keyX + 8 + i * 50, 43, Art.DOOR_COLORS[k.door - 1]);
  });
  ctx.globalAlpha = 1; Art.COLLECT[L.collect].draw(ctx, starX + 8, 43, 14); text(String(world.stars), starX + 50, 45, 26);

  const width = 130 * p.maxFuel / 1.3;
  Art.box(ctx, 12, 84, width + 62, 34, 10, "rgba(15,10,40,.75)");
  text("JET", 38, 102, 16);
  Art.box(ctx, 64, 93, width, 16, 6, "#2a2050");
  const fill = p.fuel / p.maxFuel;
  const glow = p.boost > 0 && (p.boost > 1 || Math.sin(clock * 20) > 0);   // gold while flying free; flickers as it ends
  if (fill > 0.02) Art.box(ctx, 64, 93, width * fill, 16, 6, glow ? "#ffe14d" : fill > 0.3 ? "#ff8c1a" : "#e0252f");
  text("Esc = pause", VIEW_W - 16, 24, 18, "#cfc4ff", "right");
}

// The instruction for the part of the level the explorer is in, in a fixed bar below the play field
// so it never covers anything. Big and in short words.
function drawSignBar() {
  ctx.fillStyle = "#0f0a28"; ctx.fillRect(0, VIEW_H, VIEW_W, BAR_H);
  ctx.fillStyle = "#cfc4ff"; ctx.fillRect(0, VIEW_H, VIEW_W, 3);
  const str = world && screen !== "win" ? lines[world.sign] : null;
  if (!str) return;
  ctx.font = "bold 28px system-ui, sans-serif";
  const rows = wrap(str, 900), top = VIEW_H + (BAR_H - rows.length * 36) / 2;
  rows.forEach((row, i) => text(row, VIEW_W / 2, top + 18 + i * 36, 28));
}

function panel(title, rows) {
  ctx.fillStyle = "rgba(8,4,24,.7)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(title, VIEW_W / 2, 220, 58, "#ff4550");
  rows.forEach(([str, color], i) => text(str, VIEW_W / 2, 320 + i * 54, 28, color));
}

function drawScreen() {
  if (screen === "title") return drawTitle();
  if (screen === "intro") return drawIntro();
  if (screen === "card") return drawCard();
  drawWorld();
  if (screen !== "win") drawHud();
  if (screen === "paused") panel("Paused", [["Space — keep playing", "#ffd93d"], ["R — start again"], ["Q — title screen"]]);
  if (screen === "win" && winTime > LAUNCH_TIME) {
    const stars = [Art.COLLECT[level().collect].label + ": " + world.stars + " of " + world.totalStars, "#ffd93d"];
    if (lastLevel()) panel("Congratulations, explorer!", [["You did it!"], stars, ["Space — title screen"]]);
    else panel("Level " + (levelNo + 1) + " done!", [["Great flying!"], stars, ["Space — next level"], ["Esc — title screen"]]);
  }
}

function draw() {
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, VIEW_W, TOTAL_H);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VIEW_W, VIEW_H); ctx.clip();
  drawScreen();
  ctx.restore();
  drawSignBar();
}

// ---------------------------------------------------------------- input / loop
window.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (KEYS[e.code] || e.code === "Escape") e.preventDefault();
  Sound.init();
  held.add(e.code);
  if (e.repeat) return;
  const go = e.code === "Space" || e.code === "Enter";
  if (e.code === "KeyM") return Sound.setMuted(!Sound.muted);
  if (screen === "title") {
    if (e.code === "KeyN") { save(0); levelNo = 0; showIntro(); }
    else if (go) play();
  } else if (screen === "intro" || screen === "card") {
    if (go) { held.clear(); start(); }
    else if (e.code === "Escape") toTitle();
  } else if (screen === "play") {
    if (e.code === "Escape") { screen = "paused"; Sound.jet(false); }
  } else if (screen === "paused") {
    if (go || e.code === "Escape") { held.clear(); screen = "play"; }
    else if (e.code === "KeyR") start();
    else if (e.code === "KeyQ") toTitle();
  } else if (winTime > LAUNCH_TIME) {
    if (go) { held.clear(); nextLevel(); }
    else if (e.code === "Escape") toTitle();
  }
});
window.addEventListener("keyup", e => held.delete(e.code));
window.addEventListener("blur", () => {
  held.clear();
  if (screen === "play") { screen = "paused"; Sound.jet(false); }
});

let last = performance.now(), pending = 0;
function frame(now) {
  pending += Math.min(0.1, (now - last) / 1000); last = now;
  while (pending >= STEP) { update(STEP); pending -= STEP; }
  draw();
  requestAnimationFrame(frame);
}

Promise.all(["lines.json", "signs.json"].map(f => fetch(f).then(r => r.json())))
  .then(all => { lines = Object.assign({}, ...all); })
  .catch(err => console.error("could not load the messages:", err));
fit();
requestAnimationFrame(frame);
