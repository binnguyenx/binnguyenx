// Draws a plate of cơm tấm (broken rice with grilled pork chop) as pixel art
// and writes a light and a dark SVG to assets/. Run: node scripts/comtam.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const W = 190; // grid width in cells
const H = 76; // grid height in cells
const CELL = 4; // px per cell -> 760 x 304

const PALETTES = {
  light: {
    shadow: "#ece7de", outline: "#b9ad99", rim: "#ddd3c3", plate: "#f6f1e8", plateHi: "#fffdf8",
    rice: "#fbf8f1", riceShade: "#e3dccd", riceHi: "#ffffff",
    eggWhite: "#fffaf0", eggEdge: "#e9d7b4", yolk: "#f2a516", yolkHi: "#ffd36b",
    pork: "#b5652c", porkDark: "#7a3d17", porkChar: "#4f2610", porkHi: "#d98a45", bone: "#efe3c8",
    scallion: "#4f9a3a", cuke: "#bfe08e", cukeSkin: "#3f7d2e", cukeSeed: "#e6f2c6",
    tomato: "#d9432f", tomatoIn: "#f07a5f", carrot: "#ee8a2a", daikon: "#f3efe2",
    bowlRim: "#cfc4b2", bowl: "#efe8dc", sauce: "#c97a2b", chili: "#d3261c", garlic: "#f4ead2",
    steam: "#c9c2b6",
  },
  dark: {
    shadow: "#161b22", outline: "#8f8473", rim: "#cfc5b4", plate: "#ebe5d9", plateHi: "#f8f4ec",
    rice: "#f6f2e9", riceShade: "#d9d1c0", riceHi: "#ffffff",
    eggWhite: "#fbf5ea", eggEdge: "#dfcca6", yolk: "#f2a516", yolkHi: "#ffd36b",
    pork: "#b5652c", porkDark: "#7a3d17", porkChar: "#4f2610", porkHi: "#d98a45", bone: "#e8dcc0",
    scallion: "#5fae47", cuke: "#bfe08e", cukeSkin: "#4a8c36", cukeSeed: "#e6f2c6",
    tomato: "#d9432f", tomatoIn: "#f07a5f", carrot: "#ee8a2a", daikon: "#eee9dc",
    bowlRim: "#c4b9a6", bowl: "#e6dfd2", sauce: "#c97a2b", chili: "#e0322a", garlic: "#f4ead2",
    steam: "#6e7681",
  },
};

// Deterministic per-cell noise in [0, 1).
function hash(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const grid = Array.from({ length: H }, () => Array(W).fill(null));
const steam = [];

function set(x, y, key) {
  if (x >= 0 && x < W && y >= 0 && y < H && key) grid[y][x] = key;
}

// Fill an ellipse, rotated by `angle` radians. `paint(d, u, v, x, y)` returns a
// palette key; d is the normalized distance from the centre (0..1), u and v are
// the unrotated local coordinates.
function ellipse(cx, cy, rx, ry, paint, angle = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const r = Math.ceil(Math.max(rx, ry)) + 1;
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const u = dx * c + dy * s, v = -dx * s + dy * c;
      const d = Math.sqrt((u / rx) ** 2 + (v / ry) ** 2);
      if (d <= 1) set(x, y, paint(d, u, v, x, y));
    }
  }
}

// --- fish sauce bowl, behind the plate --------------------------------------
ellipse(174, 26, 14, 6.5, () => "shadow");
ellipse(172, 23, 13, 6, () => "outline");
ellipse(172, 23, 12, 5.2, (d) => (d > 0.8 ? "bowlRim" : "bowl"));
ellipse(172, 23.4, 10, 4.2, (d, u, v, x, y) => {
  const n = hash(x, y, 7);
  if (n < 0.12) return "chili";
  if (n < 0.2) return "garlic";
  return "sauce";
});

// --- plate -------------------------------------------------------------------
ellipse(97, 47, 83, 27, () => "shadow");
ellipse(95, 43, 82, 26.5, () => "outline");
ellipse(95, 43, 81, 25.5, (d, u, v) => {
  if (d > 0.88) return v < -18 && u < -10 && u > -55 ? "plateHi" : "rim";
  return "plate";
});

// --- pickled carrot and daikon (đồ chua), a small heap -------------------------
ellipse(40, 54, 9, 3.6, (d, u, v, x, y) => {
  const n = hash(x, y, 3);
  if (d > 0.85 && n < 0.5) return null;
  return n < 0.22 ? "daikon" : n < 0.32 ? "porkHi" : "carrot";
});

// --- broken rice mound -------------------------------------------------------
ellipse(66, 39, 36, 15.5, (d, u, v, x, y) => {
  const n = hash(x, y, 1);
  const lower = v > 15.5 * 0.35;
  if (d > 0.9 && v > -6) return "eggEdge";
  if (d > 0.82 && lower) return "riceShade";
  if (n < (lower ? 0.32 : 0.16)) return "riceShade";
  if (n > 0.9 && !lower) return "riceHi";
  return "rice";
});

// --- fried egg on the rice ---------------------------------------------------
ellipse(57, 31, 15, 7, (d, u, v, x, y) => {
  const wobble = 0.82 + hash(x, y, 2) * 0.18;
  if (d > wobble) return null;
  return d > wobble - 0.12 ? "eggEdge" : "eggWhite";
});
ellipse(59, 30, 5, 3.6, (d, u, v) => (u < -1 && v < -0.5 && d < 0.75 ? "yolkHi" : "yolk"));

// --- grilled pork chop (sườn nướng) ------------------------------------------
const chopAngle = -0.2;
ellipse(118, 40, 31, 10.5, (d, u, v, x, y) => {
  if (d > 0.9) return "porkChar";
  const stripe = (((u - v * 1.3) % 7) + 7) % 7;
  if (stripe < 1.4) return "porkDark";
  if (d < 0.72 && hash(x, y, 4) < 0.07) return "scallion";
  if (v < -4.5 && d < 0.85) return "porkHi";
  return "pork";
}, chopAngle);
// bone at the right end of the chop
ellipse(148, 33.5, 3.4, 2.3, (d) => (d > 0.8 ? "outline" : "bone"));

// --- cucumber and tomato slices ----------------------------------------------
for (const [cx, cy] of [[139, 56], [148, 55], [157, 53]]) {
  ellipse(cx, cy, 4.6, 3.2, (d) => (d > 0.78 ? "cukeSkin" : d < 0.32 ? "cukeSeed" : "cuke"));
}
for (const [cx, cy] of [[124, 56], [131, 58]]) {
  ellipse(cx, cy, 5.5, 3.6, (d, u, v) => {
    if (v < -0.6) return null; // half-moon
    return d > 0.68 ? "tomato" : "tomatoIn";
  });
}

// --- steam above the chop (animated) -----------------------------------------
for (const [i, x0] of [104, 116, 128].entries()) {
  const cells = [];
  for (let y = 26; y >= 10; y--) {
    const x = Math.round(x0 + Math.sin((y + i * 3) / 2.6) * 2);
    cells.push([x, y]);
  }
  steam.push(cells);
}

// --- render ------------------------------------------------------------------
function render(theme) {
  const pal = PALETTES[theme];
  const rects = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const key = grid[y][x];
      let end = x + 1;
      while (end < W && grid[y][end] === key) end++;
      if (key) {
        rects.push(`<rect x="${x * CELL}" y="${y * CELL}" width="${(end - x) * CELL}" height="${CELL}" fill="${pal[key]}"/>`);
      }
      x = end;
    }
  }
  const wisps = steam
    .map((cells, i) => {
      const r = cells.map(([x, y]) => `<rect x="${x * CELL}" y="${y * CELL}" width="${CELL}" height="${CELL}"/>`).join("");
      return `<g class="wisp" style="animation-delay:${i * 0.9}s">${r}</g>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W * CELL}" height="${H * CELL}" viewBox="0 0 ${W * CELL} ${H * CELL}" role="img" aria-labelledby="title">
<title id="title">A plate of com tam: broken rice, grilled pork chop, a fried egg, pickles and fish sauce, drawn as pixel art.</title>
<style>.wisp{fill:${pal.steam};opacity:0;animation:rise 3.2s ease-in-out infinite}@keyframes rise{0%{opacity:0;transform:translateY(8px)}35%{opacity:.85}100%{opacity:0;transform:translateY(-16px)}}@media(prefers-reduced-motion:reduce){.wisp{animation:none;opacity:.6}}</style>
<g shape-rendering="crispEdges">
${rects.join("")}
${wisps}
</g>
</svg>
`;
}

const outDir = new URL("../assets/", import.meta.url);
mkdirSync(outDir, { recursive: true });
for (const theme of Object.keys(PALETTES)) {
  writeFileSync(new URL(`comtam-${theme}.svg`, outDir), render(theme));
}
console.log("wrote assets/comtam-light.svg and assets/comtam-dark.svg");
