// news-image-20261129 — "The World in One Image: Sunday 29 November 2026"
// A deterministic Node 22 program (standard library only) that draws a
// one-page newspaper front page summing up the world's news of Sunday
// 29 November 2026 and writes it as a 1024x1024 PNG to the output
// directory (argv[2], $MAKEFUN_OUTPUT_DIR, or ./output).
// No network, no clock, no randomness: two runs write identical bytes.
// Stories were first reported on 29 November 2026; sources are listed
// in README.md and in the footer of the image itself.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];

// Newsprint palette.
const PAPER: RGB = [246, 241, 227];
const INK: RGB = [27, 24, 21];
const RED: RGB = [168, 30, 34];
const BLUE: RGB = [31, 78, 121];
const GOLD: RGB = [201, 162, 39];
const DARKGOLD: RGB = [138, 109, 27];
const GREY: RGB = [110, 103, 92];
const RULE: RGB = [185, 178, 162];
const SKY: RGB = [214, 228, 238];
const SEA: RGB = [64, 110, 150];
const SAND: RGB = [222, 200, 150];
const GREEN: RGB = [46, 110, 62];
const FLAME: RGB = [224, 122, 32];
const WHITE: RGB = [250, 248, 242];

// ---------------------------------------------------------------- canvas
const px = new Uint8Array(W * H * 3);

function fillAll(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}

function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    set(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) set(cx + x, cy + y, c);
}

function ring(cx: number, cy: number, r: number, thick: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d <= r * r && d > (r - thick) * (r - thick)) set(cx + x, cy + y, c);
    }
}

// Scanline-filled polygon; points are [x, y] pairs.
function poly(points: Array<[number, number]>, c: RGB): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of points) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % points.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) set(x, y, c);
    }
  }
}

function starburst(cx: number, cy: number, rOuter: number, rInner: number, spikes: number, c: RGB): void {
  const pts: Array<[number, number]> = [];
  const n = spikes * 2;
  for (let i = 0; i < n; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    pts.push([Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)]);
  }
  poly(pts, c);
}

// ------------------------------------------------------- 5x7 bitmap font
// Hand-designed glyphs: 7 rows of 5 cells, "#" = ink, "." = empty.
const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],

  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10000", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00100", "00000", "00100", "00100", "00100", "10100", "01000"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "00000", "11110", "10001", "10001", "11110", "10000"],
  q: ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["00100", "00100", "11111", "00100", "00100", "00100", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01111"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10001", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  ">": ["10000", "01000", "00100", "00010", "00100", "01000", "10000"],
  "<": ["00001", "00010", "00100", "01000", "00100", "00010", "00001"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
};

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

function drawGlyph(x: number, y: number, ch: string, scale: number, c: RGB): void {
  const g = GLYPHS[ch] ?? GLYPHS["?"];
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r][col] === "1") {
        rect(x + col * scale, y + r * scale, scale, scale, c);
      }
    }
  }
}

function drawText(x: number, y: number, text: string, scale: number, c: RGB, bold = false): void {
  let cx = x;
  for (const ch of text) {
    drawGlyph(cx, y, ch, scale, c);
    if (bold) drawGlyph(cx + 1, y, ch, scale, c);
    cx += 6 * scale;
  }
}

function drawTextCentered(x: number, y: number, w: number, text: string, scale: number, c: RGB, bold = false): void {
  const tw = textWidth(text, scale) + (bold ? 1 : 0);
  drawText(x + Math.floor((w - tw) / 2), y, text, scale, c, bold);
}

// Greedy word wrap; returns lines that fit maxWidth. Long words are split.
function wrapText(text: string, scale: number, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const trial = cur === "" ? word : cur + " " + word;
    if (textWidth(trial, scale) <= maxWidth) {
      cur = trial;
    } else {
      if (cur !== "") lines.push(cur);
      // Split an over-long single word.
      let rest = word;
      while (textWidth(rest, scale) > maxWidth) {
        let cut = 0;
        while (cut < rest.length && textWidth(rest.slice(0, cut + 1), scale) <= maxWidth) cut++;
        lines.push(rest.slice(0, Math.max(1, cut)));
        rest = rest.slice(Math.max(1, cut));
      }
      cur = rest;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ------------------------------------------------------------ PNG encoder
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}


// --------------------------------------------------------- illustrations
// Small vector scenes drawn inside a box (x, y, w, h). All deterministic.

function sceneSpain(x: number, y: number, w: number, h: number): void {
  // Sky, ground, and a ballot box in Spanish colours with a ballot paper.
  rect(x, y, w, h, SKY);
  rect(x, y + h - 26, w, 26, SAND);
  const bx = x + Math.floor(w * 0.30);
  const by = y + Math.floor(h * 0.30);
  const bw = Math.floor(w * 0.40);
  const bh = Math.floor(h * 0.52);
  // Ballot paper sliding into the slot, with a check mark.
  rect(bx + Math.floor(bw * 0.30), by - 34, 22, 40, WHITE);
  rect(bx + Math.floor(bw * 0.30), by - 34, 22, 2, INK);
  line(bx + Math.floor(bw * 0.30) + 5, by - 22, bx + Math.floor(bw * 0.30) + 9, by - 15, GREEN);
  line(bx + Math.floor(bw * 0.30) + 9, by - 15, bx + Math.floor(bw * 0.30) + 18, by - 30, GREEN);
  // Box body: red - yellow - red stripes.
  rect(bx, by, bw, bh, RED);
  rect(bx, by + Math.floor(bh * 0.30), bw, Math.floor(bh * 0.40), GOLD);
  rect(bx, by, bw, 3, INK);
  rect(bx, by, 3, bh, INK);
  rect(bx + bw - 3, by, 3, bh, INK);
  rect(bx, by + bh - 3, bw, 3, INK);
  // Slot on the lid.
  rect(bx + Math.floor(bw * 0.18), by - 8, Math.floor(bw * 0.64), 6, INK);
  // A small flag on a pole beside the box.
  const fx = x + Math.floor(w * 0.82);
  line(fx, y + 18, fx, y + h - 26, INK);
  rect(fx, y + 18, 44, 12, RED);
  rect(fx, y + 30, 44, 12, GOLD);
  rect(fx, y + 42, 44, 12, RED);
}

function sceneIsrael(x: number, y: number, w: number, h: number): void {
  // A parliament building with a dome, and a small circular rotation
  // arrow above it: the rotating premiership. Scaled to fit the band.
  rect(x, y, w, h, SKY);
  rect(x, y + h - 8, w, 8, SAND);
  const cx = x + Math.floor(w / 2);
  const base = y + h - 8;
  // Dome: narrow at the top, wide at the base, sitting on the columns.
  for (let k = 0; k < 14; k++) {
    const half = Math.floor(Math.sqrt(Math.max(0, 14 * 14 - (14 - k) * (14 - k))) * 0.9);
    rect(cx - half, base - 38 + k, half * 2, 1, BLUE);
  }
  rect(cx - 1, base - 44, 2, 6, BLUE);
  circle(cx, base - 45, 2, GOLD);
  // Columns, beam and steps.
  rect(cx - 62, base - 24, 124, 24, WHITE);
  for (let i = 0; i < 5; i++) rect(cx - 56 + i * 26, base - 22, 8, 22, BLUE);
  rect(cx - 66, base - 27, 132, 3, INK);
  rect(cx - 70, base - 3, 140, 3, GREY);
  // Rotation arrows: a small ring with two arrowheads above the dome.
  ring(cx, base - 52, 6, 2, RED);
  poly([[cx + 5, base - 58], [cx + 10, base - 55], [cx + 5, base - 52]], RED);
  poly([[cx - 5, base - 46], [cx - 10, base - 49], [cx - 5, base - 52]], RED);
}

function sceneAfghanistan(x: number, y: number, w: number, h: number): void {
  // A schoolhouse with a blast burst behind it.
  rect(x, y, w, h, SKY);
  rect(x, y + h - 18, w, 18, SAND);
  const cx = x + Math.floor(w * 0.62);
  const cy = y + Math.floor(h * 0.42);
  starburst(cx - 40, cy - 26, 34, 16, 10, FLAME);
  starburst(cx - 40, cy - 26, 20, 9, 10, GOLD);
  // School: walls, roof, door, windows.
  const sx = x + Math.floor(w * 0.30);
  const sy = y + Math.floor(h * 0.42);
  const sw = Math.floor(w * 0.46);
  const sh = Math.floor(h * 0.46);
  poly([[sx - 8, sy], [sx + Math.floor(sw / 2), sy - 30], [sx + sw + 8, sy]], RED);
  rect(sx, sy, sw, sh, WHITE);
  rect(sx, sy, sw, 3, INK);
  rect(sx, sy, 3, sh, INK);
  rect(sx + sw - 3, sy, 3, sh, INK);
  rect(sx + Math.floor(sw / 2) - 10, sy + sh - 30, 20, 30, BLUE);
  rect(sx + 12, sy + 12, 20, 16, BLUE);
  rect(sx + sw - 32, sy + 12, 20, 16, BLUE);
  // Smoke puffs.
  circle(cx - 62, cy - 52, 9, GREY);
  circle(cx - 46, cy - 60, 7, GREY);
}

function sceneHormuz(x: number, y: number, w: number, h: number): void {
  // An oil tanker on waves with a spiked naval mine and a small fire.
  rect(x, y, w, h, SKY);
  rect(x, y + Math.floor(h * 0.62), w, h - Math.floor(h * 0.62), SEA);
  const wy = y + Math.floor(h * 0.62);
  // Waves.
  for (let i = 0; i < 5; i++) {
    const wx = x + 8 + i * Math.floor((w - 16) / 5);
    line(wx, wy + 8, wx + 12, wy + 4, WHITE);
    line(wx + 12, wy + 4, wx + 24, wy + 8, WHITE);
  }
  // Tanker hull and superstructure.
  const hx = x + Math.floor(w * 0.10);
  const hw = Math.floor(w * 0.62);
  poly([[hx, wy - 6], [hx + hw, wy - 6], [hx + hw - 12, wy + 16], [hx + 10, wy + 16]], INK);
  rect(hx + 8, wy - 26, 16, 20, WHITE);
  rect(hx + 30, wy - 34, 12, 28, RED);
  rect(hx + 30, wy - 40, 12, 6, INK);
  rect(hx + 48, wy - 20, 30, 14, GOLD);
  // Naval mine: spiked circle, half-submerged, with a flame above.
  const mx = x + Math.floor(w * 0.82);
  const my = wy + 6;
  starburst(mx, my, 16, 8, 8, INK);
  circle(mx, my, 8, INK);
  starburst(mx, my - 16, 9, 4, 6, FLAME);
}

function sceneUkraine(x: number, y: number, w: number, h: number): void {
  // A quadcopter drone over a dark horizon, with an intercept burst.
  rect(x, y, w, h, SKY);
  rect(x, y + h - 22, w, 22, SAND);
  const cx = x + Math.floor(w * 0.42);
  const cy = y + Math.floor(h * 0.42);
  // Intercept burst on the right.
  starburst(x + Math.floor(w * 0.78), y + Math.floor(h * 0.38), 24, 11, 9, FLAME);
  starburst(x + Math.floor(w * 0.78), y + Math.floor(h * 0.38), 13, 6, 9, GOLD);
  // Drone body and arms.
  rect(cx - 16, cy - 8, 32, 16, INK);
  circle(cx, cy, 5, RED);
  line(cx - 16, cy - 4, cx - 34, cy - 16, INK);
  line(cx + 16, cy - 4, cx + 34, cy - 16, INK);
  line(cx - 16, cy + 4, cx - 34, cy + 16, INK);
  line(cx + 16, cy + 4, cx + 34, cy + 16, INK);
  // Rotor discs (thin horizontal bars).
  rect(cx - 48, cy - 19, 28, 3, GREY);
  rect(cx + 20, cy - 19, 28, 3, GREY);
  rect(cx - 48, cy + 16, 28, 3, GREY);
  rect(cx + 20, cy + 16, 28, 3, GREY);
  // Ground line and a small crater puff.
  line(x + 8, y + h - 22, x + w - 8, y + h - 22, INK);
  circle(x + Math.floor(w * 0.78), y + h - 26, 6, GREY);
}

function sceneBinance(x: number, y: number, w: number, h: number): void {
  // A cracked gold coin with a "B", and a steep red down arrow.
  const cx = x + Math.floor(w * 0.28);
  const cy = y + Math.floor(h / 2);
  const r = Math.floor(h * 0.38);
  circle(cx, cy, r, DARKGOLD);
  circle(cx, cy, r - 4, GOLD);
  // The letter B, drawn in the bitmap font at scale 3.
  const b = "B";
  const gw = textWidth(b, 3);
  drawText(cx - Math.floor(gw / 2), cy - 11, b, 3, INK);
  // Crack across the coin.
  line(cx - r + 6, cy - 10, cx - 6, cy + 2, INK);
  line(cx - 6, cy + 2, cx + 4, cy - 8, INK);
  line(cx + 4, cy - 8, cx + r - 8, cy + 12, INK);
  // Down arrow on the right.
  const ax = x + Math.floor(w * 0.68);
  line(ax, y + 8, ax, y + h - 18, RED);
  line(ax - 2, y + 8, ax - 2, y + h - 18, RED);
  line(ax + 2, y + 8, ax + 2, y + h - 18, RED);
  poly([[ax - 14, y + h - 26], [ax + 14, y + h - 26], [ax, y + h - 6]], RED);
  drawText(ax + 24, y + Math.floor(h / 2) - 8, "-50%", 2, RED, true);
}

// -------------------------------------------------------------- masthead
function drawMasthead(): void {
  rect(12, 12, W - 24, H - 24, INK); // outer frame, 1px via inner paper fill
  rect(14, 14, W - 28, H - 28, PAPER);
  drawTextCentered(28, 34, W - 56, "THE WORLD IN ONE IMAGE", 4, INK, true);
  rect(28, 92, W - 56, 3, INK);
  rect(28, 98, W - 56, 1, INK);
  drawTextCentered(
    28, 110, W - 56,
    "SUNDAY 29 NOVEMBER 2026  -  68 STORIES FROM 703 HEADLINES  -  ONE PAGE, THE WHOLE WORLD",
    1, GREY,
  );
}

// -------------------------------------------------------------- lead story
function drawLead(): void {
  const x = 28;
  const y = 138;
  const w = W - 56;
  const h = 258;
  rect(x, y, w, 2, INK);
  rect(x, y + h - 2, w, 2, INK);
  // Illustration on the left.
  sceneSpain(x + 14, y + 14, 300, h - 28);
  rect(x + 14, y + 14, 300, 1, INK);
  rect(x + 14, y + h - 15, 300, 1, INK);
  rect(x + 14, y + 14, 1, h - 28, INK);
  rect(x + 313, y + 14, 1, h - 28, INK);
  // Text on the right.
  const tx = x + 336;
  const tw = w - 336 - 16;
  drawText(tx, y + 16, "SPAIN  -  POLITICS", 1, RED, true);
  const head = wrapText("SPAIN VOTES AS FAR RIGHT NEARS POWER", 2, tw);
  let hy = y + 36;
  for (const ln of head) {
    drawText(tx, hy, ln, 2, INK, true);
    hy += 19;
  }
  const deck = [
    "Spaniards voted Sunday in a snap election for 350 lower-house",
    "seats. Polls put the conservative Popular Party first, ahead of",
    "PM Pedro Sanchez's Socialists. To govern, the PP would likely",
    "need the far-right Vox - a first far-right role in a Spanish",
    "government since the Franco dictatorship. Polls close at 8 p.m.",
  ];
  let dy = hy + 10;
  for (const ln of deck) {
    drawText(tx, dy, ln, 1, INK);
    dy += 11;
  }
  drawText(tx, y + h - 24, "MADRID  -  AL JAZEERA / UPI / THE HINDU", 1, GREY);
}


// ------------------------------------------------------------- story grid
interface Story {
  kicker: string;
  source: string;
  headline: string;
  deck: string;
  scene: (x: number, y: number, w: number, h: number) => void;
}

function drawPanel(x: number, y: number, w: number, h: number, s: Story): void {
  rect(x, y, w, 1, INK);
  rect(x, y + h - 1, w, 1, INK);
  rect(x, y, 1, h, INK);
  rect(x + w - 1, y, 1, h, INK);
  drawText(x + 10, y + 10, s.kicker, 1, RED, true);
  drawText(x + w - 10 - textWidth(s.source, 1), y + 10, s.source, 1, GREY);
  const head = wrapText(s.headline, 2, w - 20);
  let hy = y + 28;
  for (const ln of head) {
    drawText(x + 10, hy, ln, 2, INK, true);
    hy += 19;
  }
  const deck = wrapText(s.deck, 1, w - 20);
  let dy = hy + 6;
  for (const ln of deck.slice(0, 3)) {
    drawText(x + 10, dy, ln, 1, INK);
    dy += 11;
  }
  const bandY = y + h - 78;
  s.scene(x + 10, bandY, w - 20, 66);
  rect(x + 10, bandY, w - 20, 1, INK);
  rect(x + 10, bandY + 65, w - 20, 1, INK);
  rect(x + 10, bandY, 1, 66, INK);
  rect(x + w - 11, bandY, 1, 66, INK);
}

// ------------------------------------------------------------ bottom strip
function drawBinance(): void {
  const x = 28;
  const y = 828;
  const w = W - 56;
  const h = 96;
  rect(x, y, w, 1, INK);
  rect(x, y + h - 1, w, 1, INK);
  rect(x, y, 1, h, INK);
  rect(x + w - 1, y, 1, h, INK);
  sceneBinance(x + 10, y + 8, 230, h - 16);
  const tx = x + 252;
  const tw = w - 252 - 14;
  drawText(tx, y + 12, "CRYPTO  -  MARKETS", 1, RED, true);
  drawText(tx + tw - textWidth("THE NATIONAL / CNBC", 1), y + 12, "THE NATIONAL / CNBC", 1, GREY);
  drawText(tx, y + 30, "$6.3 BILLION BINANCE HACK UNFOLDS IN MINUTES", 2, INK, true);
  const deck = wrapText(
    "Attackers drained about $6.3 billion from Binance in about 20 minutes. A World Liberty Financial token tied to the Trump family fell more than 50% in a day.",
    1, tw,
  );
  let dy = y + 56;
  for (const ln of deck.slice(0, 2)) {
    drawText(tx, dy, ln, 1, INK);
    dy += 11;
  }
}

// ------------------------------------------------------------------ footer
function drawFooter(): void {
  rect(28, 932, W - 56, 1, INK);
  drawText(28, 942, "ALSO: VICTORIA LANDSLIDE ENDS 12 YEARS OF LABOR RULE - MYANMAR STRIKES KILL ABOUT 60, INCLUDING AT A WEDDING - LA SHAKEN BY 5.0 QUAKE", 1, INK);
  drawText(28, 956, "DUTERTE ICC TRIAL OPENS - FALKLANDS DRILLING BID REJECTED 18-3 - MAN UTD LOSE 4-0 - PALMEIRAS WIN LIBERTADORES", 1, INK);
  drawText(28, 972, "SOURCES: AL JAZEERA - BBC - REUTERS - AP - NPR - THE GUARDIAN - CBS - LE MONDE - ONE TURN - STRAITS TIMES - CNBC", 1, GREY);
}

// -------------------------------------------------------------------- main
function main(): void {
  fillAll(PAPER);
  drawMasthead();
  drawLead();
  drawPanel(28, 412, 472, 196, {
    kicker: "ISRAEL  -  POLITICS",
    source: "BBC / AL JAZEERA",
    headline: "NETANYAHU OFFERS RIVAL FIRST TURN AS PM",
    deck: "Caretaker PM Benjamin Netanyahu offered opposition leader Gadi Eisenkot the first turn as premier in a rotation deal. The two meet Sunday for coalition talks.",
    scene: sceneIsrael,
  });
  drawPanel(524, 412, 472, 196, {
    kicker: "AFGHANISTAN  -  DISASTER",
    source: "BBC / NPR",
    headline: "BLAST BESIDE SCHOOL KILLS 10, WOUNDS 110",
    deck: "An explosion beside a primary and middle school in Asadabad, Kunar, killed 10 students on Saturday. About 110 people were wounded, most of them children.",
    scene: sceneAfghanistan,
  });
  drawPanel(28, 620, 472, 196, {
    kicker: "IRAN  -  CONFLICT",
    source: "AL JAZEERA / CBS",
    headline: "TANKER HITS MINE NEAR HORMUZ AS US BLOCKADE BITES",
    deck: "Iran's navy said an oil tanker caught fire after hitting a naval mine east of the Strait of Hormuz. US forces disabled a merchant ship that tried to breach the blockade.",
    scene: sceneHormuz,
  });
  drawPanel(524, 620, 472, 196, {
    kicker: "UKRAINE  -  CONFLICT",
    source: "CBS / LE MONDE",
    headline: "RUSSIAN STRIKES KILL 10; MOSCOW CLAIMS 1,246 DRONES DOWNED",
    deck: "Overnight Russian strikes killed at least 10 people across Ukraine, including one in Zaporizhzhia. Russia said it shot down 1,246 Ukrainian drones overnight.",
    scene: sceneUkraine,
  });
  drawBinance();
  drawFooter();

  const outDir = process.argv[2] ?? process.env.MAKEFUN_OUTPUT_DIR ?? "./output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), encodePNG());
}

main();
