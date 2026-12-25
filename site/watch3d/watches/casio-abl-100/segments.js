// The display's segments: where each one is, its shape, and what lights it. Plain numbers, no three.js. All places in mm from the plate's middle, read off
// Arno Welzel's picture of the test screen, where everything is lit, laid flat on Casio's pictures [R].
//
// ONE TABLE decides what shows: DIGITS, BLOCKS and SIGNS say which segments there are, screen() in module.js says what stands where, and light() turns that into the
// list of lit segments. The flat dial and the live watch both come from it.
import { insetPoly } from '../../kit/geo.js';
import { line, place as move } from '../casio-ga2100/letters.js';

const LEAN = 0.042;       // [R] how far everything leans to the right, mm a mm of height
export const SEVEN = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', o: 'cdeg', n: 'ceg', F: 'aefg', ' ': '' };   // [R] 6, 7 and 9 on Casio's pictures

// The places a figure can stand: its middle, its size, its upright and level strokes [R].
const big = (x) => ({ x, y: -3.82, w: 2.30, h: 4.10, v: 0.61, l: 0.50 }), sec = (x) => ({ x, y: -4.53, w: 1.62, h: 2.64, v: 0.45, l: 0.34 }), small = (x) => ({ x, y: 2.01, w: 1.22, h: 2.14, v: 0.33, l: 0.30 });
export const DIGITS = {
  hour1: big(-7.30), hour0: big(-4.14), min1: big(-0.22), min0: big(2.85), sec1: sec(5.77), sec0: sec(7.98),
  up5: small(-0.76), up4: small(0.80), up3: small(3.30), up2: small(4.84), up1: small(7.15), up0: small(8.69),       // the upper row's six, from the left: year, month, day, or the steps
};
// The 17 by 5 blocks of the day of the week and of the step graph [R].
export const COLUMNS = 17, ROWS = 5;
const BLOCK = { x: -9.30, dx: 0.387, w: 0.33, lean: 0.025, h: 0.35, y: [2.875, 2.44, 2.015, 1.57, 1.145] };
export const LETTERS = {
  S: ['.####', '#....', '.###.', '....#', '####.'], U: ['#...#', '#...#', '#...#', '#...#', '.###.'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
  A: ['.###.', '#...#', '#####', '#...#', '#...#'], T: ['#####', '..#..', '..#..', '..#..', '..#..'], F: ['#####', '#....', '####.', '#....', '#....'],
  R: ['####.', '#...#', '####.', '#..#.', '#...#'], I: ['.###.', '..#..', '..#..', '..#..', '.###.'], H: ['#...#', '#...#', '#####', '#...#', '#...#'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], O: ['.###.', '#...#', '#...#', '#...#', '.###.'],                       // [R] so far; the rest from the same blocks [E]
  E: ['#####', '#....', '####.', '#....', '#####'], D: ['####.', '#...#', '#...#', '#...#', '####.'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#####'], G: ['.###.', '#....', '#.###', '#...#', '.###.'], P: ['####.', '#...#', '####.', '#....', '#....'], ' ': ['.....', '.....', '.....', '.....', '.....'],
  0: ['.###.', '#..##', '#.#.#', '##..#', '.###.'], 1: ['..#..', '.##..', '..#..', '..#..', '.###.'], 2: ['####.', '....#', '.###.', '#....', '#####'], 3: ['####.', '....#', '.###.', '....#', '####.'],
  4: ['#..#.', '#..#.', '#####', '...#.', '...#.'], 5: ['#####', '#....', '####.', '....#', '####.'],
  6: ['.###.', '#....', '####.', '#...#', '.###.'], 7: ['#####', '....#', '...#.', '..#..', '..#..'], 8: ['.###.', '#...#', '.###.', '#...#', '.###.'], 9: ['.###.', '#...#', '.####', '....#', '.###.'],
  // the four-letter words' narrow letters, from the manual's figures [R]
  c: ['.##', '#..', '#..', '#..', '.##'], n: ['#...#', '##..#', '#.#.#', '#..##', '#...#'], t: ['###', '.#.', '.#.', '.#.', '.#.'],
};
export const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const BARS = 20;                                   // the bar from 0 to 100
const BAR = { x: -6.10, dx: 0.607, w: 0.48, y0: 5.25, y1: 6.21 };

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const round = (x, y, r, n = 20) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);
const lens = (x0, x1, y0, y1) => { const m = (y0 + y1) / 2, h = (y1 - y0) / 2, w = x1 - x0, p = []; for (let i = 0; i <= 10; i++) p.push([x0 + w * i / 10, m - h * Math.sin(Math.PI * i / 10) ** 0.6]); for (let i = 9; i >= 1; i--) p.push([x0 + w * i / 10, m + h * Math.sin(Math.PI * i / 10) ** 0.6]); return p; };
const flag = (x, y1, w, h) => [[x + w * 0.25, y1 - h], [x + w * 0.62, y1 - h], [x + w, y1], [x + w * 0.1, y1]];   // a minute or second mark: wide above, narrow below
const SIGN = { v: 0.21, t: 0.18, r: 0.20, wide: 1.22 }, FINE = { v: 0.22, t: 0.17, r: 0.20, wide: 0.98 }, TIGHT = { v: 0.20, t: 0.17, r: 0.18, wide: 0.92 }, WIDE = { v: 0.19, t: 0.17, r: 0.22, wide: 1.4 };           // the words' letters: wide, square, half bold
const word = (text, x0, x1, y0, y1, style = SIGN) => move(line(text, y1 - y0, style, { fit: x1 - x0 }), (x0 + x1) / 2, (y0 + y1) / 2).map(q => q.shape).filter(Boolean);

/** One segment of a figure, its corners mitred and its edges drawn in by half the light line between two. */
function stroke(at, s) {
  const { x, y, w, h, v, l } = at, W = w / 2, H = h / 2, m = l / 2, k = Math.min(v, l) * 0.36, gap = Math.max(0.03, v * 0.085);
  const flip = (p, sx, sy) => p.map(([a, b]) => [a * sx, b * sy]);
  const top = [[-W + k, H], [W - k, H], [W - v, H - l], [-W + v, H - l]];
  const side = [[W - k * 0.25, H - k * 0.5], [W, H - k * 1.5], [W, m * 0.5], [W - v * 0.5, 0], [W - v, m], [W - v, H - l]];
  const mid = [[-W + v * 0.5, 0], [-W + v, m], [W - v, m], [W - v * 0.5, 0], [W - v, -m], [-W + v, -m]];
  let p = { a: top, d: flip(top, 1, -1), b: side, c: flip(side, 1, -1), f: flip(side, -1, 1), e: flip(side, -1, -1), g: mid }[s], area = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area < 0) p = p.slice().reverse();
  return insetPoly(p, gap / 2).map(([a, b]) => [x + a + b * LEAN, y + b]);
}
const block = (c, r) => { const x = BLOCK.x + BLOCK.dx * c - BLOCK.lean * r, y = BLOCK.y[r], h = BLOCK.h / 2, k = BLOCK.lean * h / 0.43; return [[x - k, y - h], [x + BLOCK.w - k, y - h], [x + BLOCK.w + k, y + h], [x + k, y + h]]; };
const bow = (x, w, y, h, k) => { const p = []; for (let i = 0; i <= 8; i++) { const t = -1 + i / 4; p.push([x + w + k * (1 - t * t), y + h * t]); } for (let i = 8; i >= 0; i--) { const t = -1 + i / 4; p.push([x + k * (1 - t * t), y + h * t]); } return p; };
const waves = () => [[bow(5.90, 0.33, -2.265, 0.345, 0.16).slice(0, 9).concat([[5.90, -1.92], [5.90, -2.61]])], ...[[6.42, 0.2], [6.77, 0.17], [7.09, 0.14], [7.38, 0.11]].map(([x, w]) => [bow(x, w, -2.265, 0.345, 0.12)])];
const bell = () => {
  const x = 8.40, y = -2.17, out = [[-0.54, -0.33], [0.54, -0.33], [0.54, -0.25], [0.36, -0.1], [0.33, 0.13], [0.24, 0.32], [0.09, 0.42], [-0.09, 0.42], [-0.24, 0.32], [-0.33, 0.13], [-0.36, -0.1], [-0.54, -0.25]];
  const inn = [[-0.3, -0.2], [-0.22, 0.1], [-0.15, 0.24], [0, 0.31], [0.15, 0.24], [0.22, 0.1], [0.3, -0.2]];
  const at = (l) => l.map(([a, b]) => [x + a, y + b]);
  return [[at(out), at(inn)], [at(rect(-0.06, 0.42, 0.06, 0.57))], [round(x, y - 0.44, 0.15, 14)]];
};
const bluetooth = () => {                                  // the rune as one line drawn 0.13 wide
  const x = 8.72, y = 5.535, p = [[-0.36, 0.33], [0.31, -0.34], [0, -0.63], [0, 0.63], [0.31, 0.34], [-0.36, -0.33]], w = 0.075, out = [];
  for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], L = Math.hypot(c - a, d - b), nx = -(d - b) / L * w, ny = (c - a) / L * w, ex = (c - a) / L * w * 0.7, ey = (d - b) / L * w * 0.7; out.push([[[x + a - nx - ex, y + b - ny - ey], [x + c - nx + ex, y + d - ny + ey], [x + c + nx + ex, y + d + ny + ey], [x + a + nx - ex, y + b + ny - ey]]]); }
  return out;
};
// The signs: each a list of [outline, ...holes] [R].
export const SIGNS = {
  colon: [[round(-2.15, -3.02, 0.305)], [round(-2.26, -4.56, 0.305)]],
  minute: [[flag(-2.84, -1.77, 0.5, 0.73)]], second: [[flag(4.36, -1.77, 0.5, 0.73)], [flag(5.0, -1.77, 0.5, 0.73)]],
  year: [[flag(-1.86, 3.11, 0.32, 0.38)]], dash1: [[lens(1.69, 2.36, 1.89, 2.19)]], dash0: [[lens(5.64, 6.35, 1.89, 2.19)]],
  upColon: [[round(2.06, 2.55, 0.16, 14)], [round(1.99, 1.53, 0.16, 14)]], upMinute: [[flag(1.72, 3.11, 0.32, 0.38)]], upSecond: [[flag(5.72, 3.11, 0.3, 0.38)], [flag(6.08, 3.11, 0.3, 0.38)]],
  p: word('P', -9.01, -8.35, -2.60, -1.91, FINE), upP: word('P', -2.48, -1.90, 0.87, 1.45, FINE),
  mute: word('MUTE', 0.61, 3.89, 3.58, 4.25), steps: word('STEPS', 5.19, 9.11, 3.58, 4.25), dst: word('DST', 5.67, 8.08, -1.34, -0.71),
  lap: [...word('LAP', -8.19, -6.60, -1.34, -0.71, TIGHT), [[[-6.42, -0.75], [-6.17, -1.3], [-5.92, -0.75]].reverse()]], rec: word('REC', -3.49, -1.10, -1.34, -0.71),
  spl: [...word('SPL', 2.47, 4.72, -1.34, -0.71), [[[1.57, -1.3], [2.15, -1.3], [1.86, -0.75]]]], ps: word('PS', -9.39, -7.92, 4.97, 5.54, WIDE),
  alarm: waves(), signal: bell(), bluetooth: bluetooth(),
};
// Printed on the glass, always there, on or off [R].
export const PRINTED = { figures: [...word('0', -6.99, -6.44, 5.43, 6.06, FINE), ...word('100', 6.39, 7.89, 5.31, 6.03, FINE)], lines: [4.62, 0.05], lineWidth: 0.07 };

/** Every segment there is: [{ id, shapes: [[outline, ...holes], ...] }]. An id is `d:<place>:<segment>`, `b:<column>:<row>`, `n:<bar>` or `s:<sign>`. */
export const SEGMENTS = [
  ...Object.keys(DIGITS).flatMap(p => [...'abcdefg'].map(s => ({ id: `d:${p}:${s}`, shapes: [[stroke(DIGITS[p], s)]] }))),
  ...Array.from({ length: COLUMNS * ROWS }, (_, i) => ({ id: `b:${i % COLUMNS}:${Math.floor(i / COLUMNS)}`, shapes: [[block(i % COLUMNS, Math.floor(i / COLUMNS))]] })),
  ...Array.from({ length: BARS }, (_, n) => { const x = BAR.x + BAR.dx * n, k = LEAN * (BAR.y1 - BAR.y0) / 2; return { id: `n:${n}`, shapes: [[[[x - k, BAR.y0], [x + BAR.w - k, BAR.y0], [x + BAR.w + k, BAR.y1], [x + k, BAR.y1]]]] }; }),
  ...Object.entries(SIGNS).map(([k, shapes]) => ({ id: `s:${k}`, shapes })),
];
const NARROW = { CNCT: ['c', 'n', 'c', 't'], };
/** The blocks a word lights, from the first column. */
export function blocksOf(text) {
  const out = []; let c = 0;
  for (const ch of NARROW[text] || [...text]) { const g = LETTERS[ch]; g.forEach((r, j) => [...r].forEach((b, i) => { if (b === '#' && c + i < COLUMNS) out.push(`b:${c + i}:${j}`); })); c += g[0].length + 1; }
  return out;
}
/** The blocks of the step graph: heights 0 to 5 of its eight bars, the oldest hour first [M]. */
export const graphOf = (bars) => bars.flatMap((h, n) => Array.from({ length: h }, (_, j) => [`b:${1 + n * 2}:${ROWS - 1 - j}`, `b:${2 + n * 2}:${ROWS - 1 - j}`]).flat());

/**
 * The lit segments of a screen: { big, sec, up, word, graph, bar, flash, signs }. big: four characters, sec: two, up: six (the upper small row),
 * word: up to three or four letters, graph: bars, bar: how many of the 20, signs: names of SIGNS.
 */
export function light(s) {
  const out = [], put = (text, places) => places.forEach((p, i) => { for (const g of SEVEN[text[i]] || '') out.push(`d:${p}:${g}`); });
  put(s.big || '    ', ['hour1', 'hour0', 'min1', 'min0']); put(s.sec || '  ', ['sec1', 'sec0']); put(s.up || '      ', ['up5', 'up4', 'up3', 'up2', 'up1', 'up0']);
  if (s.word) out.push(...blocksOf(s.word));
  if (s.graph) out.push(...graphOf(s.graph));
  for (let n = 0; n < (s.bar || 0); n++) out.push(`n:${n}`);
  for (const k of s.signs || []) out.push(`s:${k}`);
  return out;
}

/** A list of failures: every segment a screen names must exist, and no two segments may touch. */
export function checkSegments(screens) {
  const bad = [], all = new Set(SEGMENTS.map(s => s.id));
  for (const [name, s] of screens) for (const ch of NARROW[s.word] || s.word || '') if (!LETTERS[ch]) bad.push(`${name}: no letter ${ch}`);
  if (bad.length) return bad;
  for (const [name, s] of screens) for (const id of light(s)) if (!all.has(id)) bad.push(`${name}: there is no segment ${id}`);
  for (const d of DAYS) if (blocksOf(d).some(id => +id.split(':')[1] > COLUMNS - 1)) bad.push(`${d} is wider than the row`);
  const box = SEGMENTS.filter(s => /^[dbn]/.test(s.id)).map(s => { const p = s.shapes[0][0]; return [s.id, Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))]; });
  for (const [id, x0, x1, y0, y1] of box) if (x0 < -10.0 || x1 > 10.0 || y0 < -6.5 || y1 > 6.5) bad.push(`segment ${id} is not inside the window`);
  return bad;
}
