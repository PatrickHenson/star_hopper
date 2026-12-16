// Turns the text maps in maps.js into level objects. Positions are in tiles; the screen is 20 x 14 tiles.
//
//   Terrain   # rock   i ice   g goo   = cloud (stand on top, pass through from below)
//             U updraft (air that lifts)   ^ bounce pad   . air
//   Things    S start   R rocket   f flag   n..N alien patrol (left end .. right end)
//             * star   P rocket part   K key   F fuel
//             x box   o pad for the box   a-d buttons   1-4 doors (a column of digits)
"use strict";

const Levels = (() => {
  const maps = typeof MAPS !== "undefined" ? MAPS : require("./maps.js");
  const TERRAIN = "#igU=^g";
  const ITEMS = { "*": "star", P: "part", K: "key", F: "fuel" };
  const THEME = {
    sky: ["#0b0a2a", "#3b2366"], rock: "#6a4c93", rockDark: "#58407d", rockTop: "#b48ee0",
    ice: ["#bfe6f7", "#e9f8ff"], hills: ["#2d1d52", "#422a6b"], goo: "#52d93f", gooLight: "#a8f58f",
    planet: ["#f4a259", "#ffd9a0"], cloud: "#f4eeff",
  };

  function build(def) {
    const H = def.rows.length, W = def.rows[0].length;
    def.rows.forEach((r, y) => {
      if (r.length !== W) throw new Error(`${def.name}: row ${y} is ${r.length} wide, expected ${W}`);
    });
    const at = (x, y) => (def.rows[y] || "")[x] || "#";
    const L = {
      name: def.name, W, H, grid: def.rows.map(r => [...r].map(c => (TERRAIN.includes(c) ? c : " "))),
      theme: { ...THEME, ...def.theme }, gravity: def.gravity || 1, monster: def.monster || "green", collect: def.collect || "star", dark: !!def.dark,
      start: null, rocket: null, box: null, pad: null,
      doors: [], buttons: [], flags: [], aliens: [], items: [],
      signs: def.signs.map(([x0, x1, y0, y1, id]) => (id ? { x0, x1, y0, y1, id } : { x0, x1, y0: 0, y1: H, id: y0 })),
      goal: def.goal,
    };
    const lefts = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = at(x, y);
      if (c === "S") L.start = { x, y };
      else if (c === "R") L.rocket = { x, y };
      else if (c === "x") L.box = { x, y };
      else if (c === "o") L.pad = { x, y };
      else if (c === "f") L.flags.push({ x, y });
      else if (c >= "a" && c <= "d") L.buttons.push({ id: c, x, y });
      else if (ITEMS[c]) L.items.push({ type: ITEMS[c], x, y });
      else if (c === "n") lefts.push({ x, y });
      else if (c === "N") {
        const left = lefts.filter(a => a.y === y && a.x < x).pop();
        if (!left) throw new Error(`${def.name}: alien end at ${x},${y} has no start`);
        L.aliens.push({ x: left.x, y, min: left.x, max: x });
        lefts.splice(lefts.indexOf(left), 1);
      } else if (c >= "1" && c <= "4" && at(x, y - 1) !== c) {
        let h = 1;
        while (at(x, y + h) === c) h++;
        L.doors.push({ n: +c, opener: def.doors[c], x, y, h });
      }
    }
    if (lefts.length) throw new Error(`${def.name}: alien start at ${lefts[0].x},${lefts[0].y} has no end`);
    if (!L.start || !L.rocket) throw new Error(`${def.name}: needs S (start) and R (rocket)`);
    L.doors.sort((a, b) => a.n - b.n);
    L.aliens.sort((a, b) => a.y - b.y || a.min - b.min);
    L.parts = L.items.filter(i => i.type === "part").length;
    return L;
  }

  return maps.map(build);
})();

if (typeof module !== "undefined") module.exports = Levels;
