// Screens, keyboard input, camera and HUD.
"use strict";

const VIEW_W = 960, VIEW_H = 672, STEP = 1 / 120, LAUNCH_TIME = 3;
const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
const KEYS = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  Space: "jet", ArrowUp: "jet", KeyW: "jet",
};

let screen = "title";       // title | intro | play | paused | win
let easy = false;
let world = null;
let intro = "";             // the instructions, shown and read aloud before the level
let cam = 0, clock = 0, winTime = 0;
const held = new Set();     // physical keys currently down

function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + "px";
  canvas.style.height = Math.floor(VIEW_H * scale) + "px";
}
window.addEventListener("resize", fit);

function start() {
  world = World.create(Level1, { easy });
  screen = "play"; cam = 0; winTime = 0;
}
function showIntro() { screen = "intro"; Sound.say("intro"); }
function toTitle() { screen = "title"; world = null; Sound.jet(false); }

const input = () => {
  const on = new Set([...held].map(code => KEYS[code]));
  return { left: on.has("left"), right: on.has("right"), jet: on.has("jet") };
};

function handleEvents() {
  for (const e of world.events.splice(0)) {
    Sound.play(e);
    if (e === "win") { screen = "win"; Sound.jet(false); }
  }
}

function update(dt) {
  clock += dt;
  if (screen === "play") {
    World.step(world, input(), dt);
    Sound.jet(world.player.jetting);
    handleEvents();
    const target = world.player.x - VIEW_W * 0.42;
    const limit = Level1.W * World.T - VIEW_W;
    cam += (Math.max(0, Math.min(limit, target)) - cam) * Math.min(1, dt * 6);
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

function drawTitle() {
  Art.background(ctx, -1700, clock, VIEW_W, VIEW_H);   // planet clear of the title
  text("STAR HOPPER", VIEW_W / 2, 100, 72, "#ff4550");
  ctx.save(); ctx.translate(VIEW_W / 2, 320 + Math.sin(clock * 2) * 10); ctx.scale(3, 3);
  Art.spaceman(ctx, 0, 20, { t: clock, jetting: true, grounded: false });
  ctx.restore();
  for (const [label, isEasy, x] of [["Normal", false, VIEW_W / 2 - 110], ["Easy", true, VIEW_W / 2 + 110]]) {
    const on = easy === isEasy;
    Art.box(ctx, x - 90, 438, 180, 56, 14, on ? "#e0252f" : "#241a45", on ? "#fff" : "#8878b8", 3);
    text(label, x, 466, 28);
  }
  text(easy ? "Jet fuel never runs out" : "Jet fuel refills when you land", VIEW_W / 2, 520, 20, "#cfc4ff");
  keycap("←", 150, 590); keycap("→", 214, 590); text("walk", 182, 640, 20);
  keycap("space", VIEW_W / 2, 590, 190); text("jump  •  hold to fly", VIEW_W / 2, 640, 20);
  text("Press space to play", VIEW_W - 170, 590, 24, "#ffd93d");
  text("← → choose  •  M " + (Sound.muted ? "unmute" : "mute"), VIEW_W - 170, 632, 17, "#cfc4ff");
}

function drawIntro() {
  Art.background(ctx, -1700, clock, VIEW_W, VIEW_H);
  ctx.font = "bold 40px system-ui, sans-serif";
  wrap(intro, 720).forEach((row, i) => text(row, VIEW_W / 2, 170 + i * 56, 40));
  // the same goal in pictures, for children who can't read yet
  for (let i = 0; i < 3; i++) Art.part(ctx, 190 + i * 50, 400);
  text("→", 372, 400, 44, "#ffd93d");
  Art.key(ctx, 450, 400);
  text("→", 530, 400, 44, "#ffd93d");
  Art.rocket(ctx, 660, 485, { ready: 3 });
  text("Press space to start", VIEW_W / 2, 580, 28, "#ffd93d");
}

function drawWorld() {
  const p = world.player, launching = screen === "win";
  const view = Math.round(cam);
  Art.background(ctx, view, clock, VIEW_W, VIEW_H);
  ctx.save(); ctx.translate(-view, 0);
  Art.tiles(ctx, world, view, clock, VIEW_W);
  Art.props(ctx, world, clock);
  const lift = launching ? Math.max(0, winTime - 0.6) ** 2 * 190 : 0;
  Art.rocket(ctx, (Level1.rocket.x + 0.5) * World.T, 12 * World.T - lift,
    { flame: launching, t: clock, ready: world.parts });
  if (!launching) Art.spaceman(ctx, p.x + p.w / 2, p.y + p.h, { ...p, t: clock });
  ctx.restore();
}

function drawHud() {
  const p = world.player;
  Art.box(ctx, 12, 12, 300, 62, 14, "rgba(15,10,40,.75)");
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = i < world.parts ? 1 : 0.22;
    Art.part(ctx, 46 + i * 44, 43);
  }
  ctx.globalAlpha = world.hasKey ? 1 : 0.22; Art.key(ctx, 190, 43);
  ctx.globalAlpha = 1; Art.star(ctx, 238, 43, 14); text(String(world.stars), 280, 45, 26);

  const width = 130 * p.maxFuel / 1.3;
  Art.box(ctx, 12, 84, width + 62, 34, 10, "rgba(15,10,40,.75)");
  text("JET", 38, 102, 16);
  Art.box(ctx, 64, 93, width, 16, 6, "#2a2050");
  const level = world.easy ? 1 : p.fuel / p.maxFuel;
  if (level > 0.02) Art.box(ctx, 64, 93, width * level, 16, 6, level > 0.3 ? "#ff8c1a" : "#e0252f");
  text("Esc = pause", VIEW_W - 16, VIEW_H - 24, 18, "#cfc4ff", "right");
}

function panel(title, rows) {
  ctx.fillStyle = "rgba(8,4,24,.7)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(title, VIEW_W / 2, 220, 58, "#ff4550");
  rows.forEach(([str, color], i) => text(str, VIEW_W / 2, 320 + i * 54, 28, color));
}

function draw() {
  if (screen === "title") return drawTitle();
  if (screen === "intro") return drawIntro();
  drawWorld();
  if (screen !== "win") drawHud();
  if (screen === "paused") panel("Paused", [["Space — keep playing", "#ffd93d"], ["R — start again"], ["Q — title screen"]]);
  if (screen === "win" && winTime > LAUNCH_TIME) {
    panel("You did it!", [["Stars: " + world.stars + " of " + world.totalStars, "#ffd93d"],
      ["Space — play again"], ["Esc — title screen"]]);
  }
}

// ---------------------------------------------------------------- input / loop
window.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (KEYS[e.code] || e.code === "Escape") e.preventDefault();
  Sound.init();
  held.add(e.code);
  if (e.repeat) return;
  if (e.code === "KeyM") return Sound.setMuted(!Sound.muted);
  if (screen === "title") {
    if (e.code === "ArrowLeft") easy = false;
    else if (e.code === "ArrowRight") easy = true;
    else if (e.code === "Space" || e.code === "Enter") showIntro();
  } else if (screen === "intro") {
    if (e.code === "Space" || e.code === "Enter") { held.clear(); start(); }
    else if (e.code === "Escape") toTitle();
  } else if (screen === "play") {
    if (e.code === "Escape") { screen = "paused"; Sound.jet(false); }
  } else if (screen === "paused") {
    if (e.code === "Space" || e.code === "Escape") { held.clear(); screen = "play"; }
    else if (e.code === "KeyR") start();
    else if (e.code === "KeyQ") toTitle();
  } else if (winTime > LAUNCH_TIME) {
    if (e.code === "Space" || e.code === "Enter") { held.clear(); start(); }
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

fetch("lines.json").then(r => r.json()).then(d => { intro = d.intro; })
  .catch(err => console.error("could not load lines.json:", err));
fit();
requestAnimationFrame(frame);
