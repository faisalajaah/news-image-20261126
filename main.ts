// The World Today — Thursday 26 November 2026
// news-image-20261126 entry. Draws a 1024x1024 PNG newspaper front page
// with Node 22 standard library only. Deterministic: same bytes every run.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- font ----
// 5x7 bitmap font. Each glyph is 7 rows of 5 pixels ("#" = ink).
const FONT: Record<string, string[]> = {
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
  c: ["00000", "00000", "01110", "10001", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "11110", "10001", "10001", "11110", "10000", "10000"],
  q: ["00000", "01111", "10001", "10001", "01111", "00001", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11110", "01000", "01000", "01000", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01011", "00110", "00100"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "•": ["00000", "00000", "01100", "01100", "00000", "00000", "00000"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
};

const BLANK = ["00000", "00000", "00000", "00000", "00000", "00000", "00000"];

// ------------------------------------------------------------- canvas ----
const W = 1024;
const H = 1024;
const buf = Buffer.alloc(W * H * 4);

type RGB = [number, number, number];
const PAPER: RGB = [247, 243, 232];
const INK: RGB = [24, 24, 22];
const RED: RGB = [176, 30, 36];
const BLUE: RGB = [31, 78, 121];
const GREY: RGB = [110, 105, 95];
const LIGHT: RGB = [232, 226, 210];
const GOLD: RGB = [198, 148, 44];

function px(x: number, y: number, c: RGB): void {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 4;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
  buf[i + 3] = 255;
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 4;
      buf[i] = c[0];
      buf[i + 1] = c[1];
      buf[i + 2] = c[2];
      buf[i + 3] = 255;
    }
  }
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  fillRect(x, y, t, h, c);
}

// Bresenham line
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  let dx = Math.abs(x1 - x0);
  let dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    if (t === 1) px(x, y, c);
    else fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const dx = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -dx; x <= dx; x++) px(cx + x, cy + y, c);
  }
}

function ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) {
      px(cx + Math.round((r - k) * Math.cos(rad)), cy + Math.round((r - k) * Math.sin(rad)), c);
    }
  }
}

// Filled triangle
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.floor(Math.min(x0, x1, x2));
  const maxX = Math.ceil(Math.max(x0, x1, x2));
  const minY = Math.floor(Math.min(y0, y1, y2));
  const maxY = Math.ceil(Math.max(y0, y1, y2));
  const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
      const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) px(x, y, c);
    }
  }
}

// Filled convex polygon (scanline via triangle fan)
function poly(points: [number, number][], c: RGB): void {
  for (let i = 1; i + 1 < points.length; i++) {
    tri(points[0][0], points[0][1], points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], c);
  }
}

// -------------------------------------------------------------- text -----
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale; // 5px glyph + 1px gap, per char
}

function drawChar(ch: string, x: number, y: number, scale: number, c: RGB): void {
  const g = FONT[ch] ?? BLANK;
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r][col] === "1") {
        fillRect(x + col * scale, y + r * scale, scale, scale, c);
      }
    }
  }
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB): number {
  let cx = x;
  for (const ch of s) {
    drawChar(ch, cx, y, scale, c);
    cx += 6 * scale;
  }
  return cx;
}

function drawTextCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - textWidth(s, scale) / 2, y, scale, c);
}

// Word-wrap into lines of at most maxW pixels at given scale.
function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textWidth(test, scale) <= maxW || !cur) {
      cur = test;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- PNG -----
function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let k = 0; k < 8; k++) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  // Raw scanlines: filter byte 0 + RGBA rows
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0;
    buf.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------- small story icons -----
// Each icon is drawn in a 22x22 box at (x, y) in the given colour.
function icon(x: number, y: number, kind: string, c: RGB): void {
  const cx = x + 11;
  const cy = y + 11;
  switch (kind) {
    case "fire": // flame
      poly([[cx - 6, cy + 8], [cx - 8, cy + 1], [cx - 3, cy - 3], [cx - 1, cy - 9], [cx + 3, cy - 2], [cx + 8, cy + 1], [cx + 6, cy + 8]], c);
      circle(cx, cy + 3, 3, PAPER);
      break;
    case "globe":
      circle(cx, cy, 8, c);
      circle(cx, cy, 8, PAPER);
      ring(cx, cy, 8, c, 2);
      line(cx - 8, cy, cx + 8, cy, c);
      line(cx, cy - 8, cx, cy + 8, c);
      break;
    case "rocket":
      tri(cx, cy - 9, cx - 4, cy + 2, cx + 4, cy + 2, c);
      fillRect(cx - 5, cy + 1, 10, 4, c);
      tri(cx - 5, cy + 5, cx - 8, cy + 9, cx - 2, cy + 5, c);
      tri(cx + 5, cy + 5, cx + 8, cy + 9, cx + 2, cy + 5, c);
      tri(cx - 2, cy + 5, cx + 2, cy + 5, cx, cy + 10, GOLD);
      break;
    case "chart":
      line(cx - 8, cy + 7, cx + 8, cy + 7, c, 2);
      line(cx - 8, cy + 7, cx - 8, cy - 8, c, 2);
      fillRect(cx - 6, cy + 1, 3, 6, c);
      fillRect(cx - 1, cy - 3, 3, 10, c);
      fillRect(cx + 4, cy - 7, 3, 14, c);
      break;
    case "gavel":
      line(cx - 7, cy - 6, cx + 7, cy + 6, c, 3);
      fillRect(cx - 8, cy - 8, 5, 5, c);
      fillRect(cx + 3, cy + 3, 5, 5, c);
      line(cx - 6, cy + 8, cx + 6, cy + 8, c, 2);
      break;
    case "ship":
      tri(cx - 8, cy + 2, cx + 8, cy + 2, cx, cy + 8, c);
      fillRect(cx - 1, cy - 8, 2, 10, c);
      tri(cx + 1, cy - 8, cx + 1, cy - 1, cx + 8, cy - 1, c);
      break;
    case "plane":
      tri(cx - 9, cy, cx + 9, cy - 2, cx + 9, cy + 2, c);
      tri(cx, cy - 2, cx + 3, cy - 8, cx + 5, cy - 2, c);
      tri(cx - 1, cy + 2, cx + 2, cy + 8, cx + 4, cy + 2, c);
      break;
    case "people":
      circle(cx - 4, cy - 4, 3, c);
      circle(cx + 4, cy - 4, 3, c);
      poly([[cx - 8, cy + 8], [cx - 8, cy + 1], [cx, cy + 1], [cx, cy + 8]], c);
      poly([[cx, cy + 8], [cx, cy + 1], [cx + 8, cy + 1], [cx + 8, cy + 8]], c);
      break;
    case "bolt":
      poly([[cx + 2, cy - 9], [cx - 5, cy + 1], [cx - 1, cy + 1], [cx - 3, cy + 9], [cx + 5, cy - 1], [cx + 1, cy - 1]], c);
      break;
    case "money":
      circle(cx, cy, 8, c);
      circle(cx, cy, 8, PAPER);
      ring(cx, cy, 8, c, 2);
      drawText("$", cx - 3, cy - 4, 1, c);
      break;
    case "flag":
      fillRect(cx - 6, cy - 9, 2, 18, c);
      tri(cx - 4, cy - 9, cx + 8, cy - 6, cx - 4, cy - 3, c);
      break;
    case "star":
      poly([[cx, cy - 9], [cx + 2, cy - 3], [cx + 8, cy - 3], [cx + 3, cy + 1], [cx + 5, cy + 7], [cx, cy + 3], [cx - 5, cy + 7], [cx - 3, cy + 1], [cx - 8, cy - 3], [cx - 2, cy - 3]], c);
      break;
    case "health":
      fillRect(cx - 8, cy - 2, 16, 4, c);
      fillRect(cx - 2, cy - 8, 4, 16, c);
      break;
    case "scale": // justice scales
      line(cx, cy - 8, cx, cy + 8, c, 2);
      line(cx - 8, cy - 6, cx + 8, cy - 6, c, 2);
      tri(cx - 9, cy - 5, cx - 5, cy - 5, cx - 7, cy, c);
      tri(cx + 5, cy - 5, cx + 9, cy - 5, cx + 7, cy, c);
      line(cx - 7, cy + 8, cx + 7, cy + 8, c, 2);
      break;
    case "book":
      fillRect(cx - 7, cy - 6, 14, 12, c);
      fillRect(cx - 5, cy - 4, 10, 8, PAPER);
      line(cx, cy - 4, cx, cy + 4, c);
      break;
    case "ball":
      circle(cx, cy, 8, c);
      circle(cx, cy, 8, PAPER);
      ring(cx, cy, 8, c, 2);
      poly([[cx - 2, cy - 6], [cx + 3, cy - 4], [cx + 2, cy + 1], [cx - 3, cy + 1]], c);
      break;
    case "wave":
      line(cx - 8, cy - 4, cx - 4, cy - 1, c, 2);
      line(cx - 4, cy - 1, cx, cy - 4, c, 2);
      line(cx, cy - 4, cx + 4, cy - 1, c, 2);
      line(cx + 4, cy - 1, cx + 8, cy - 4, c, 2);
      line(cx - 8, cy + 3, cx - 4, cy + 6, c, 2);
      line(cx - 4, cy + 6, cx, cy + 3, c, 2);
      line(cx, cy + 3, cx + 4, cy + 6, c, 2);
      line(cx + 4, cy + 6, cx + 8, cy + 3, c, 2);
      break;
    case "sun":
      circle(cx, cy, 5, c);
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        line(cx + Math.round(7 * Math.cos(a)), cy + Math.round(7 * Math.sin(a)), cx + Math.round(10 * Math.cos(a)), cy + Math.round(10 * Math.sin(a)), c, 2);
      }
      break;
    case "drop":
      poly([[cx, cy - 9], [cx + 6, cy + 1], [cx + 6, cy + 4], [cx - 6, cy + 4], [cx - 6, cy + 1]], c);
      circle(cx, cy + 3, 6, c);
      break;
    default: // bullet square
      fillRect(cx - 4, cy - 4, 8, 8, c);
  }
}

// ----------------------------------------------- hero illustrations ------
// Panel: x, y, w=320, h=132 illustration area.
function heroTariffs(x: number, y: number, w: number, h: number): void {
  const sky: RGB = [214, 228, 240];
  const navy: RGB = [31, 78, 121];
  fillRect(x, y, w, h, sky);
  // sun / globe
  circle(x + 62, y + 58, 40, navy);
  circle(x + 62, y + 58, 40, [240, 244, 248]);
  ring(x + 62, y + 58, 40, navy, 3);
  // meridian lines on globe
  for (let k = -2; k <= 2; k++) {
    line(x + 62 + k * 14, y + 22, x + 62 + k * 14, y + 94, [150, 175, 200]);
  }
  line(x + 24, y + 58, x + 100, y + 58, [150, 175, 200]);
  // land blobs
  poly([[x + 40, y + 40], [x + 58, y + 34], [x + 66, y + 46], [x + 50, y + 52]], [90, 140, 90]);
  poly([[x + 66, y + 66], [x + 84, y + 62], [x + 90, y + 76], [x + 70, y + 82]], [90, 140, 90]);
  // bar chart with falling arrow
  const bx = x + 150;
  const by = y + h - 22;
  fillRect(bx, by - 46, 18, 46, RED);
  fillRect(bx + 26, by - 62, 18, 62, navy);
  fillRect(bx + 52, by - 34, 18, 34, [120, 120, 120]);
  fillRect(bx + 78, by - 52, 18, 52, GOLD);
  line(bx - 6, by - 78, bx + 104, by - 30, RED, 3);
  tri(bx + 104, by - 30, bx + 92, by - 34, bx + 96, by - 20, RED);
  // tariff tags
  drawText("CHINA  EU  JAPAN  INDIA", x + 12, y + h - 14, 1, navy);
}

function heroRefinery(x: number, y: number, w: number, h: number): void {
  const dusk: RGB = [58, 52, 66];
  const orange: RGB = [232, 120, 40];
  const yellow: RGB = [250, 190, 60];
  fillRect(x, y, w, h, dusk);
  // low sun
  circle(x + 258, y + 34, 20, yellow);
  // skyline: refinery towers and tanks
  fillRect(x + 14, y + 66, 26, 66, [30, 28, 36]);
  fillRect(x + 46, y + 52, 20, 80, [30, 28, 36]);
  fillRect(x + 72, y + 76, 34, 56, [30, 28, 36]);
  fillRect(x + 112, y + 60, 16, 72, [30, 28, 36]);
  fillRect(x + 134, y + 84, 44, 48, [30, 28, 36]);
  // flare stack with flame
  fillRect(x + 196, y + 40, 10, 92, [30, 28, 36]);
  poly([[x + 192, y + 42], [x + 186, y + 22], [x + 196, y + 8], [x + 200, y + 24], [x + 210, y + 42]], orange);
  poly([[x + 194, y + 42], [x + 193, y + 30], [x + 198, y + 20], [x + 202, y + 32], [x + 204, y + 42]], yellow);
  // storage tanks
  circle(x + 250, y + 108, 22, [40, 38, 48]);
  circle(x + 292, y + 112, 16, [40, 38, 48]);
  // smoke
  circle(x + 52, y + 40, 10, [120, 112, 120]);
  circle(x + 66, y + 28, 12, [120, 112, 120]);
  circle(x + 82, y + 16, 10, [140, 132, 132]);
  // windows lit
  for (let i = 0; i < 5; i++) fillRect(x + 18 + i * 5, y + 74, 2, 3, yellow);
  for (let i = 0; i < 4; i++) fillRect(x + 50 + i * 5, y + 60, 2, 3, yellow);
  fillRect(x, y + h - 8, w, 8, [24, 22, 30]);
  drawText("RAS TANURA  •  OIL +2%", x + 12, y + h - 14, 1, [240, 230, 210]);
}

function heroSpace(x: number, y: number, w: number, h: number): void {
  const space: RGB = [12, 18, 38];
  fillRect(x, y, w, h, space);
  // stars
  const stars: [number, number][] = [[18, 14], [52, 30], [96, 10], [150, 22], [196, 12], [240, 28], [286, 16], [120, 44], [222, 52], [36, 58], [300, 44], [168, 8], [262, 66]];
  for (const [sx, sy] of stars) {
    fillRect(x + sx, y + sy, 2, 2, [255, 255, 255]);
  }
  // Earth arc at bottom, clipped to the panel so it cannot bleed below
  const ecx = x + 160;
  const ecy = y + h + 150;
  const er = 190;
  for (let py = y; py < y + h; py++) {
    const dy = py - ecy;
    const dx = Math.floor(Math.sqrt(er * er - dy * dy));
    for (let pxx = ecx - dx; pxx <= ecx + dx; pxx++) {
      px(pxx, py, [30, 90, 170]);
    }
  }
  poly([[x + 90, y + h - 30], [x + 150, y + h - 44], [x + 190, y + h - 20], [x + 130, y + h - 6]], [70, 150, 90]);
  poly([[x + 210, y + h - 26], [x + 260, y + h - 38], [x + 290, y + h - 12], [x + 230, y + h - 4]], [70, 150, 90]);
  // station: central module + panels
  fillRect(x + 118, y + 52, 84, 16, [200, 205, 210]);
  fillRect(x + 140, y + 44, 40, 8, [160, 165, 175]);
  fillRect(x + 118, y + 52, 10, 16, [150, 155, 165]);
  // solar panels
  fillRect(x + 30, y + 50, 82, 20, [40, 90, 200]);
  fillRect(x + 208, y + 50, 82, 20, [40, 90, 200]);
  for (let i = 0; i < 5; i++) {
    vline(x + 40 + i * 16, y + 50, 20, [120, 170, 240]);
    vline(x + 218 + i * 16, y + 50, 20, [120, 170, 240]);
  }
  // docking capsule
  circle(x + 160, y + 84, 10, [220, 225, 230]);
  ring(x + 160, y + 84, 10, [120, 125, 135], 2);
  drawText("SHENZHOU-24  •  TIANGONG", x + 12, y + h - 14, 1, [220, 225, 235]);
}

// -------------------------------------------------------------- content ---
// 34 stories, all reported on Thursday 26 November 2026.
// Sources checked today: BBC, Reuters, Al Jazeera, The Guardian, AP, AFP,
// Yonhap, NPR, Euronews, France 24, Le Monde, The Hindu (via One Turn,
// Reuters summaries, Daily Summary, FeedCast briefs).

interface Story {
  h: string; // headline, <= 48 chars
  b: string; // one line, <= 48 chars
  icon: string;
  cat: string;
}

const HEROES: { h: string; s: string; draw: (x: number, y: number, w: number, h: number) => void }[] = [
  {
    h: "US proposes tariffs on 14 partners",
    s: "China, the EU, Japan and India face new import taxes.",
    draw: heroTariffs,
  },
  {
    h: "Houthis hit Saudi oil sites",
    s: "Ras Tanura refinery attacked; oil jumps as Riyadh intercepts missiles.",
    draw: heroRefinery,
  },
  {
    h: "First Pakistani in orbit",
    s: "Muhammad Zeeshan Ali boards China's Tiangong station.",
    draw: heroSpace,
  },
];

const STORIES: Story[] = [
  { h: "Cairo tanker fire kills at least 31", b: "Fuel tanker overturns and burns on ring road.", icon: "fire", cat: "DISASTER" },
  { h: "Ukraine hits Russian airbase; five jets damaged", b: "Strike on Savasleyka; Kyiv hit by missiles.", icon: "plane", cat: "WAR" },
  { h: "Kim orders wider tactical nuclear deployment", b: "Kim visits nuclear plants, ignores US overture.", icon: "bolt", cat: "KOREA" },
  { h: "US tells citizens to leave Iran", b: "Washington warns hostilities may escalate fast.", icon: "flag", cat: "IRAN" },
  { h: "AI sell-off pushes Nasdaq near bear market", b: "Tech shares slide; S&P 500 down 0.25%.", icon: "chart", cat: "MARKETS" },
  { h: "Huang returns as Nvidia chief", b: "CEO back after resigning; lawmakers ask why.", icon: "people", cat: "TECH" },
  { h: "Huawei guilty of stealing US trade secrets", b: "New York jury convicts on 10 of 12 counts.", icon: "scale", cat: "TECH" },
  { h: "China probes Shanghai party chief", b: "Fourth Politburo member probed since 2025.", icon: "gavel", cat: "CHINA" },
  { h: "Leaked data: Russia lost nearly 500,000 troops", b: "BBC analysis of leaked data puts toll at 490,334.", icon: "people", cat: "WAR" },
  { h: "EU leaders meet over Ukraine loan and budget", b: "Brussels summit on 45bn euro loan, 2tn budget.", icon: "globe", cat: "EUROPE" },
  { h: "Bank of Korea lifts rate to 3.25%", b: "Highest in two years; growth forecast up to 4.1%.", icon: "money", cat: "ECONOMY" },
  { h: "UK energy bills to rise 26% in January", b: "Typical bill up to 2,166 a year from January.", icon: "bolt", cat: "BRITAIN" },
  { h: "US-backed deal for Lukoil overseas assets", b: "Consortium to buy sanctioned oil giant's assets.", icon: "drop", cat: "ENERGY" },
  { h: "Asian stocks rebound as tariffs look milder", b: "Kospi leads gains; oil up on Gulf supply fears.", icon: "chart", cat: "MARKETS" },
  { h: "Colombia police free 76 supermarket hostages", b: "17-hour siege in Cartagena ends; gunman killed.", icon: "people", cat: "AMERICAS" },
  { h: "UK sends convicted refugees to Eswatini", b: "First known permanent resettlement abroad by UK.", icon: "ship", cat: "MIGRATION" },
  { h: "Bangladesh garment workers protest wage", b: "140 factories shut as workers block highways.", icon: "people", cat: "ASIA" },
  { h: "Nearly 2,000 migrants reach Canary Islands", b: "1,990 people arrive in 15 boats in a day.", icon: "ship", cat: "MIGRATION" },
  { h: "Macy's postpones Thanksgiving parade", b: "100th parade delayed to Saturday; a first.", icon: "star", cat: "USA" },
  { h: "Abrego Garcia leaves US for Spain", b: "Wrongly deported man departs after legal fight.", icon: "plane", cat: "USA" },
  { h: "Poundland collapses into administration", b: "UK discount chain fails; 11,000 jobs at risk.", icon: "money", cat: "BRITAIN" },
  { h: "Indonesia mine flood kills at least 13", b: "Heavy rain floods illegal gold mine on Java.", icon: "drop", cat: "ASIA" },
  { h: "Duran Duran guitarist Andy Taylor dies at 65", b: "Original guitarist dies of cancer at 65.", icon: "star", cat: "CULTURE" },
  { h: "Court hands Africa Cup title back to Senegal", b: "CAS rules against Morocco; title restored.", icon: "ball", cat: "SPORT" },
  { h: "Rare lakes found beneath the Red Sea", b: "Underwater lakes a mile down may reveal history.", icon: "wave", cat: "SCIENCE" },
  { h: "Miss Universe: Jennifer Barreto wins", b: "Puerto Rico's Barreto wins in San Juan.", icon: "star", cat: "CULTURE" },
  { h: "Canadian astronaut welcomes baby from orbit", b: "Joshua Kutryk becomes a father aboard the ISS.", icon: "rocket", cat: "SPACE" },
  { h: "King tides flood California coast", b: "Record tides driven by El Nino storms flood roads.", icon: "wave", cat: "WEATHER" },
  { h: "Hong Kong marks year since fire killed 168", b: "No official memorial a year after blaze.", icon: "fire", cat: "ASIA" },
  { h: "UN warns aid cuts may raise HIV infections", b: "UNAIDS sees new infections rising in 2027.", icon: "health", cat: "HEALTH" },
  { h: "Cargo ship hits mine in Strait of Hormuz", b: "Vessel catches fire; Iran says ships hit mines.", icon: "ship", cat: "IRAN" },
];

const CAT_COLORS: Record<string, RGB> = {
  DISASTER: RED,
  WAR: RED,
  KOREA: BLUE,
  IRAN: RED,
  MARKETS: [90, 90, 90],
  TECH: BLUE,
  CHINA: RED,
  EUROPE: BLUE,
  ECONOMY: [90, 90, 90],
  BRITAIN: BLUE,
  ENERGY: [120, 80, 20],
  AMERICAS: BLUE,
  MIGRATION: BLUE,
  USA: BLUE,
  ASIA: BLUE,
  CULTURE: [150, 60, 140],
  SPORT: [40, 120, 60],
  SCIENCE: [40, 120, 60],
  SPACE: BLUE,
  WEATHER: [40, 120, 160],
  HEALTH: [40, 120, 60],
};

// -------------------------------------------------------------- layout ---
const MX = 24; // margin
const CW = (W - MX * 2 - 16) / 3; // column width = 320

function drawHeader(): void {
  drawTextCentered("THE WORLD TODAY", W / 2, 20, 6, INK);
  drawText("THURSDAY 26 NOVEMBER 2026", MX, 78, 2, RED);
  drawText("ONE DAY  •  ONE PAGE  •  THE WORLD", W - MX - textWidth("ONE DAY  •  ONE PAGE  •  THE WORLD", 1), 82, 1, GREY);
  hline(MX, 104, W - MX * 2, INK, 3);
  hline(MX, 110, W - MX * 2, INK, 1);
}

function drawHeroes(): void {
  const y = 120;
  const ph = 210;
  const pw = CW;
  for (let i = 0; i < HEROES.length; i++) {
    const x = MX + i * (pw + 8);
    const hero = HEROES[i];
    // border
    fillRect(x, y, pw, ph, INK);
    fillRect(x + 1, y + 1, pw - 2, ph - 2, PAPER);
    hero.draw(x + 1, y + 1, pw - 2, 132);
    const hl = wrap(hero.h, pw - 16, 2);
    let ty = y + 140;
    for (const l of hl) {
      drawText(l, x + 8, ty, 2, INK);
      ty += 15;
    }
    const sl = wrap(hero.s, pw - 16, 1.5);
    for (const l of sl) {
      drawText(l, x + 8, ty, 1.5, GREY);
      ty += 12;
    }
    drawText("TOP STORY", x + 8, y + 8, 1, [255, 255, 255]);
  }
}

function itemHeight(s: Story): number {
  const hl = wrap(s.h, CW - 28, 2).length;
  return 6 + hl * 15 + 12 + 6;
}

function drawItem(s: Story, x: number, y: number): number {
  const h = itemHeight(s);
  const col = CAT_COLORS[s.cat] ?? BLUE;
  icon(x, y + 6, s.icon, col);
  drawText(s.cat, x + 28, y + 2, 1, col);
  const hl = wrap(s.h, CW - 28, 2);
  let ty = y + 12;
  for (const l of hl) {
    drawText(l, x + 28, ty, 2, INK);
    ty += 15;
  }
  drawText(s.b, x + 28, ty, 1, [70, 66, 58]);
  hline(x, y + h - 1, CW, [210, 204, 188], 1);
  return h;
}

function drawColumns(): void {
  const y0 = 362;
  drawText("THE DAY IN BRIEF", MX, 340, 2, INK);
  drawText("34 STORIES  •  REPORTED THURSDAY 26 NOVEMBER 2026", W - MX - textWidth("34 STORIES  •  REPORTED THURSDAY 26 NOVEMBER 2026", 1), 344, 1, GREY);
  hline(MX, 356, W - MX * 2, INK, 2);
  // Greedy balance across 3 columns by height
  const cols: Story[][] = [[], [], []];
  const heights = [0, 0, 0];
  for (const s of STORIES) {
    let k = 0;
    if (heights[1] < heights[k]) k = 1;
    if (heights[2] < heights[k]) k = 2;
    cols[k].push(s);
    heights[k] += itemHeight(s);
  }
  for (let c = 0; c < 3; c++) {
    let y = y0;
    const x = MX + c * (CW + 8);
    for (const s of cols[c]) {
      y += drawItem(s, x, y);
    }
    if (c < 2) vline(x + CW + 4, y0, 600, [210, 204, 188], 1);
  }
}

function drawFooter(): void {
  const y = 968;
  hline(MX, y, W - MX * 2, INK, 2);
  drawTextCentered(
    "MARKETS:  S&P 500 -0.25%   •   NASDAQ NEAR BEAR MARKET   •   BRENT $91.19 +0.61%   •   BITCOIN -24.3% THIS MONTH",
    W / 2,
    y + 10,
    1,
    INK,
  );
  drawTextCentered(
    "SOURCES: BBC, REUTERS, AL JAZEERA, THE GUARDIAN, AP, AFP, YONHAP  —  THURSDAY 26 NOVEMBER 2026",
    W / 2,
    y + 26,
    1,
    GREY,
  );
}

// ---------------------------------------------------------------- main ---
function main(): void {
  fillRect(0, 0, W, H, PAPER);
  drawHeader();
  drawHeroes();
  drawColumns();
  drawFooter();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG();
  writeFileSync(`${outDir}/entry.png`, png);
  console.log(`wrote ${outDir}/entry.png (${png.length} bytes, ${STORIES.length + HEROES.length} stories)`);
}

main();
