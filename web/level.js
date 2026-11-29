// Level 1, "Crash Site". Positions are in tiles; the screen is 20 x 14 tiles.
"use strict";

const Level1 = (() => {
  const W = 100, H = 14, FLOOR = 12;
  const grid = Array.from({ length: H }, () => Array(W).fill(" "));
  function fill(x, y, w, h, ch = "#") {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = ch;
  }
  // A door fills the three rows above the floor, with solid wall above so it can't be flown over.
  function door(id, x) {
    fill(x, 0, 1, FLOOR - 3);
    return { id, x, y: FLOOR - 3, h: 3 };
  }

  fill(0, FLOOR, W, H - FLOOR);

  // Learn to walk, jump and fly
  fill(8, 11, 2, 1);
  fill(14, 8, 2, 4);
  // Goo lake with two islands
  fill(22, FLOOR, 12, 1, "g");
  fill(25, 9, 2, 1);
  fill(29, 8, 3, 1);
  // Puzzle 1: a button on a high ledge
  fill(47, 6, 4, 1);
  const buttonDoor = door("button", 56);
  // Puzzle 2: push the box onto the pad (the bump stops the box being pushed back too far)
  fill(60, 11, 1, 1);
  fill(66, 5, 3, 1);
  const boxDoor = door("box", 74);
  // Puzzle 3: a locked door
  fill(79, 5, 3, 1);
  const keyDoor = door("key", 85);
  fill(88, 9, 3, 1);

  const items = (type, list) => list.map(([x, y]) => ({ type, x, y }));

  return {
    W, H, grid,
    start: { x: 2, y: FLOOR },
    doors: [buttonDoor, boxDoor, keyDoor],
    button: { x: 49, y: 5 },
    box: { x: 64, minX: 61 },
    pad: { x: 73 },
    rocket: { x: 96 },
    flags: [20, 36, 58, 76],
    signs: [
      { x: 5, id: "sign_start" }, { x: 11, id: "sign_fly" }, { x: 18, id: "sign_goo" },
      { x: 42, id: "sign_button" }, { x: 62, id: "sign_box" }, { x: 78, id: "sign_key" },
      { x: 93, id: "sign_rocket" },
    ],
    aliens: [[10, 13], [36, 40], [50, 54], [75, 78], [91, 93]],
    items: [
      ...items("part", [[30, 7], [67, 4], [89, 8]]),
      ...items("key", [[80, 4]]),
      ...items("fuel", [[26, 5], [52, 3]]),
      ...items("star", [
        [6, 10], [7, 10], [8, 9], [9, 9], [14, 6], [15, 6], [18, 9], [23, 8], [26, 7], [34, 9],
        [39, 9], [40, 9], [44, 8], [48, 3], [50, 3], [53, 9], [59, 9], [63, 7], [66, 3], [68, 3],
        [71, 9], [77, 8], [81, 3], [83, 9], [87, 7], [92, 8],
      ]),
    ],
  };
})();

if (typeof module !== "undefined") module.exports = Level1;
