// The dial of the Tsuyosa Automatic 40 mm in any of its seven colours (faces.js): the brushed plate with its print, the applied bars with
// their lume, the printed lume squares, the date window with the ring of 31 figures under it, and the steel wall round the dial.
//
// One canvas holds everything printed, for the plate and for the wall that mirrors it, one thing to a channel (paintPlan). The ground's
// colour is worked out in the shader: Citizen's own colours, read off its pictures, are what must be seen, so the shader works back from
// them through the stage's tone curve and the light that falls on the dial. That is the way the Datejust 41 in this collection has it.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { D } from './dims.js';
import { drawName, NAME_W } from './logo.js';
import { faceOf } from './faces.js';

const PLATE_R = D.dialR + 0.15;           // the plate runs on under the foot of the wall
const HALF = PLATE_R + 0.02;              // half the painted canvas, mm
const HOURS = Array.from({ length: 12 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5);   // [R] at every hour, 3 too, a lume square stands in the stroke's place

// ---------------------------------------------------------------------------------------------------------------- print
// AUTOMATIC, outlines in capital heights off the straightened front at 180 px/mm: [left edge, width] of each letter in mm. NOT IN DIMS.
const AUTO = [['A', -4.03, 0.9], ['U', -3.015, 0.745], ['T', -2.16, 0.805], ['O', -1.28, 0.935], ['M', -0.16, 0.933], ['A', 0.92, 0.9], ['T', 1.805, 0.8], ['I', 2.795, 0.145], ['C', 3.145, 0.9]];
const PEN = 0.143, PEN_H = 0.124;         // NOT IN DIMS: [R] the same picture: upright and level strokes
/** One letter, its left edge at x = 0 and its foot at y = 0, h tall and w wide. */
function sans(x, ch, w, h) {
  const fill = (...loops) => {
    x.beginPath();
    for (const l of loops) { roundPoly(l, 0.022, 3).forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); }
    x.fill('evenodd');
  };
  const p = PEN, q = PEN_H;
  if (ch === 'I') fill([[0, 0], [p, 0], [p, h], [0, h]]);
  if (ch === 'T') fill([[(w - p) / 2, 0], [(w + p) / 2, 0], [(w + p) / 2, h - q], [w, h - q], [w, h], [0, h], [0, h - q], [(w - p) / 2, h - q]]);
  if (ch === 'A') {
    const s = (w / 2 - 0.074) / h, inn = (y) => 0.156 + s * y, b0 = 0.178, b1 = 0.31, peak = (w / 2 - 0.156) / s;   // the legs' slope; the bar; the counter's top
    fill([[0, 0], [0.156, 0], [inn(b0), b0], [w - inn(b0), b0], [w - 0.156, 0], [w, 0], [w / 2 + 0.074, h], [w / 2 - 0.074, h]], [[inn(b1), b1, 0], [w - inn(b1), b1, 0], [w / 2, peak, 0]]);
  }
  if (ch === 'M') fill([[0, 0], [p - 0.01, 0], [p - 0.01, 0.575], [w / 2 - 0.082, 0], [w / 2 + 0.082, 0], [w - p + 0.01, 0.575], [w - p + 0.01, 0], [w, 0], [w, h], [w - 0.185, h], [w / 2, 0.215], [0.185, h], [0, h]]);
  if (ch === 'U') {
    x.lineWidth = p; x.lineCap = 'butt'; x.lineJoin = 'round';
    const r = 0.29, l = p / 2, b = -0.008 + p / 2 - 0.01;
    x.beginPath(); x.moveTo(l, h); x.lineTo(l, b + r); x.arcTo(l, b, l + r, b, r); x.lineTo(w - l - r, b); x.arcTo(w - l, b, w - l, b + r, r); x.lineTo(w - l, h); x.stroke();
  }
  if (ch === 'O' || ch === 'C') {          // the round letters stand 0.02 over and under the line; the C's ends are cut at 17 and -10 degrees
    const rx = ch === 'O' ? w / 2 : 0.467, ry = h / 2 + 0.022, a0 = ch === 'O' ? 0 : 17 * DEG, a1 = ch === 'O' ? TAU : 350 * DEG, n = 72, out = [], inn = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([rx + rx * Math.cos(a), h / 2 + ry * Math.sin(a)]); inn.push([rx + (rx - p) * Math.cos(a), h / 2 + (ry - q) * Math.sin(a)]); }
    x.beginPath(); [...out, ...inn.reverse()].forEach((v, i) => x[i ? 'lineTo' : 'moveTo'](...v)); x.closePath(); x.fill();
  }
}
/** Names, minute strokes and, on the white dial, the frames of the lume squares, in the fill and line colour that is set. */
const FRAME = 0.11;                        // NOT IN DIMS: [R] NJ0150-56A_Catalog.png: the dark frame lies inside the square's outline
function paintPrint(x, face) {
  // NOT IN DIMS: nameCap 1.4 would make the name 8.32 wide; it measures 8.1 by 1.37, so its capitals follow from nameW.
  drawName(x, D.nameW / NAME_W, 0, D.nameY);
  for (const [ch, left, w] of AUTO) { x.save(); x.translate(left, D.autoY); sans(x, ch, w, D.autoCap); x.restore(); }
  for (const m of MINUTES) onCircle(x, 0, m * 6, () => { x.beginPath(); x.roundRect(-D.trackW / 2, D.trackIn, D.trackW, D.trackOut - D.trackIn, 0.03); x.fill(); });
  if (face.framed) for (const h of HOURS) onCircle(x, 0, h * 30, () => x.fillRect(-D.squareW / 2, D.squareR - D.squareW / 2, D.squareW, D.squareW));
}

// ------------------------------------------------------------------------------------------------------------------- bars
// NOT IN DIMS: the bar at 3 runs in to 13.0, not 13.2. On every front its lume reaches the lens's edge at 13.2 with no bevel before it, so its
// bevelled inner end lies under the lens.
const BAR3_IN = 13.0;
/** Every applied bar: the clock angle it lies along, its middle's offset across that, and its two ends. */
const BARS = HOURS.flatMap(h => (h % 6 ? [[h * 30, 0, h === 3 ? BAR3_IN : D.markIn, D.markOut]] : [-1, 1].map(s => [h * 30, s * D.markPair, D.markIn, D.markOut])));
const LIP = 0.03;                          // [R] ref-top crop: a thin line of metal between facet and lume
const FACET_DROP = 0.18;                   // [R] 1260_8, tilted 27 degrees: inner facet 0.27 and wall 0.15 tall as seen, so the facet falls 0.15 to 0.18
const SUNK = 0.02;                         // [E] the lume under the metal's top
const inset = D.markBevel, lumeAt = (r0, r1) => [D.markW / 2 - inset, r0 + inset, r1 - LIP];   // half width, inner and outer end of a bar's lume

/**
 * What stands and is printed on the dial, one thing to a channel, 255 for none of it. Red is print, green the soft shade round what stands
 * on the dial, blue the bars themselves, which only the wall mirrors: 80 their metal, 0 their lume and that of the squares.
 */
const SHADE = [[0.1, 0.02, 0.6], [0.34, 0.1, 0.26]];      // [E] blur, drop and strength of the two shades round a bar
function paintPlan(size, face) {
  const { c, x, k } = mmCanvas(size, HALF);
  x.fillStyle = '#fff'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  const bars = (lume) => { for (const [a, off, r0, r1] of BARS) onCircle(x, 0, a, () => {
    if (!lume) { x.fillRect(off - D.markW / 2 + 0.02, r0 + 0.02, D.markW - 0.04, r1 - r0 - 0.04); return; }
    const [w, l0, l1] = lumeAt(r0, r1); x.fillRect(off - w, l0, 2 * w, l1 - l0);
  }); };
  x.globalCompositeOperation = 'multiply';
  const rim = x.createRadialGradient(0, 0, D.dialR - 0.4, 0, 0, D.dialR);     // the corner at the wall's foot
  rim.addColorStop(0, 'rgba(255,0,255,0)'); rim.addColorStop(0.6, 'rgba(255,0,255,0.03)'); rim.addColorStop(1, 'rgba(255,0,255,0.2)');
  x.fillStyle = rim; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  for (const [blur, dy, alpha] of SHADE) {
    x.save(); x.shadowColor = `rgba(255,0,255,${alpha})`; x.shadowBlur = blur * k; x.shadowOffsetY = dy * k; x.fillStyle = '#ff00ff'; bars(); x.restore();
  }
  x.globalCompositeOperation = 'source-over';
  x.fillStyle = '#ffff50'; bars(); x.fillStyle = '#ffff00'; bars(true);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = '#ffff00'; for (const h of HOURS) onCircle(x, 0, h * 30, () => x.fillRect(-D.squareW / 2, D.squareR - D.squareW / 2, D.squareW, D.squareW));
  x.fillStyle = x.strokeStyle = '#00ffff'; paintPrint(x, face);
  return c;
}

// ------------------------------------------------------------------------------------------------------------- geometry
/** Collects triangles with a normal for each; corners anticlockwise as seen from outside. */
function mesher() {
  const P = [], N = [];
  const tri = (a, b, c, n) => {
    if (!n) { const u = a.map((v, i) => b[i] - v), w = a.map((v, i) => c[i] - v); n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; }
    const l = Math.hypot(...n) || 1;
    for (const p of [a, b, c]) { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); }
  };
  return {
    tri, quad: (a, b, c, d, n) => { tri(a, b, c, n); tri(a, c, d, n); },
    geometry() {
      const g = new THREE.BufferGeometry(), uv = new Float32Array(P.length / 3 * 2);
      for (let i = 0; i < P.length / 3; i++) { uv[2 * i] = 0.5 + P[3 * i] / (2 * HALF); uv[2 * i + 1] = 0.5 + P[3 * i + 1] / (2 * HALF); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      return g;
    },
  };
}
/** Turns points drawn along 12 o'clock to the clock angle `deg`. */
const turner = (deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return ([x, y, z]) => [x * c + y * s, -x * s + y * c, z]; };

// NOT IN DIMS: the window's frame is 0.3 wide, not dateBevel's 0.16. On the straightened front, through the lens, it is 0.49 left, right and
// above of a window 3.45 wide, which is 2.13; on tbz_3, where it shows beside the lens, it is 0.3 beside a figure of 1.45.
const FRAME_W = 0.3;
const FRAME_DEEP = 0.24;                   // [E] of the dateDrop of 0.45 to the disc; the rest is the thin cut edge under it
/** The plate with its window: four flat sides that meet in mitres, then the cut edge down past the disc. */
function plateGeometry() {
  const m = mesher(), z = D.dialZ, X = D.dateX, w = D.dateW / 2, h = D.dateH / 2, N = 240;
  const box = (a, b, zz) => [[X - a, -b, zz], [X + a, -b, zz], [X + a, b, zz], [X - a, b, zz]];
  const outer = box(w + FRAME_W, h + FRAME_W, z), inner = box(w, h, z - FRAME_DEEP), low = box(w, h, z - D.dateDrop - 0.06);
  const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), ring = Array.from({ length: N }, (_, i) => [PLATE_R * Math.cos(TAU * i / N), PLATE_R * Math.sin(TAU * i / N), z]);
  const hole = [...outer].reverse(), all = [...ring, ...hole];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(ring), [V(hole)])) {
    const [p, q, r] = [all[a], all[b], all[c]], up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
    m.tri(p, up ? q : r, up ? r : q, [0, 0, 1]);
  }
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.quad(outer[i], outer[j], inner[j], inner[i]); m.quad(inner[i], inner[j], low[j], low[i]); }
  return m.geometry();
}

/** The bars: upright walls, a facet along both sides and the inner end, the outer end cut square through all of them; the lume open to view. */
function barsGeometry() {
  const metal = mesher(), lume = mesher(), z0 = D.dialZ - 0.04, top = D.dialZ + D.markH, bend = top - FACET_DROP, W = D.markW / 2;
  for (const [a, off, r0, r1] of BARS) {
    const turn = turner(a), at = (x, y, z) => turn([x + off, y, z]), w = W - inset + LIP, y0 = r0 + inset - LIP, [lw, l0, l1] = lumeAt(r0, r1);
    const q = (...c) => metal.quad(...c.map(p => at(...p)));
    q([-W, r0, z0], [W, r0, z0], [W, r0, bend], [-W, r0, bend]);                       // walls
    q([W, r0, z0], [W, r1, z0], [W, r1, bend], [W, r0, bend]); q([-W, r1, z0], [-W, r0, z0], [-W, r0, bend], [-W, r1, bend]);
    q([W, r1, z0], [-W, r1, z0], [-W, r1, bend], [W, r1, bend]); q([W, r1, bend], [-W, r1, bend], [-w, r1, top], [w, r1, top]);   // the square end
    q([-W, r0, bend], [W, r0, bend], [w, y0, top], [-w, y0, top]);                      // facets
    q([W, r0, bend], [W, r1, bend], [w, r1, top], [w, y0, top]); q([-W, r1, bend], [-W, r0, bend], [-w, y0, top], [-w, r1, top]);
    q([-w, y0, top], [w, y0, top], [lw, l0, top], [-lw, l0, top]); q([lw, l1, top], [w, r1, top], [-w, r1, top], [-lw, l1, top]);   // the lip
    q([w, y0, top], [w, r1, top], [lw, l1, top], [lw, l0, top]); q([-w, r1, top], [-w, y0, top], [-lw, l0, top], [-lw, l1, top]);
    lume.quad(...[[-lw, l0], [lw, l0], [lw, l1], [-lw, l1]].map(([x, y]) => at(x, y, top - SUNK)));
    for (const [p, r] of [[[lw, l0], [-lw, l0]], [[lw, l1], [lw, l0]], [[-lw, l1], [lw, l1]], [[-lw, l0], [-lw, l1]]]) metal.quad(at(...p, top - SUNK - 0.02), at(...r, top - SUNK - 0.02), at(...r, top), at(...p, top));
  }
  return { metal: metal.geometry(), lume: lume.geometry() };
}
function squaresGeometry(face) {
  const m = mesher(), s = D.squareW / 2 - (face.framed ? FRAME : 0);
  for (const h of HOURS) { const turn = turner(h * 30); m.quad(...[[-s, -s], [s, -s], [s, s], [-s, s]].map(([x, y]) => turn([x, D.squareR + y, D.dialZ + 0.02]))); }
  return m.geometry();
}

// ------------------------------------------------------------------------------------------------------------- the date
// The figures are a plain round-ended sans, as every press picture of a sold watch shows (20 on abtw_5, 18 on 1260_3, 27 on tbz_3): pen lines in figure
// heights, foot at 0, in a box `w` wide. 0, 1, 2, 7 and 8 follow those; 3, 4, 5, 6 and 9 are drawn to match [E]. Citizen's own render has a
// broad brush-drawn 7 instead, which no photograph shows.
const NUM_PEN = 0.115;                     // NOT IN DIMS: [R] 0.17 mm on the disc
const FIG = {
  0: [0.6, 'M.0575 .31A.2425 .2525 0 0 1 .5425 .31L.5425 .69A.2425 .2525 0 0 1 .0575 .69Z'],
  1: [0.27, 'M.03 .84L.2 .9425L.2 0'],
  2: [0.6, 'M.07 .72C.08 .86 .17 .9425 .3 .9425C.44 .9425 .53 .85 .53 .72C.53 .62 .49 .55 .41 .45L.09 .0575L.57 .0575'],
  3: [0.6, 'M.08 .77C.11 .88 .19 .9425 .29 .9425C.43 .9425 .515 .85 .515 .74C.515 .62 .42 .535 .25 .535M.25 .535C.44 .535 .5425 .43 .5425 .295C.5425 .15 .44 .0575 .29 .0575C.17 .0575 .08 .13 .0575 .25'],
  4: [0.62, 'M.35 1L.07 .245L.62 .245M.45 .47L.45 0'],
  5: [0.6, 'M.53 .9425L.13 .9425L.1 .5C.16 .56 .23 .59 .31 .59C.45 .59 .5425 .48 .5425 .325C.5425 .165 .44 .0575 .29 .0575C.17 .0575 .09 .12 .0575 .23'],
  6: [0.6, 'M.4 1L.1 .45M.0575 .31A.2425 .2525 0 0 1 .5425 .31A.2425 .2525 0 0 1 .0575 .31Z'],
  7: [0.6, 'M.02 .9425L.56 .9425C.42 .72 .27 .4 .22 0'],
  8: [0.6, 'M.3 .5425C.42 .5425 .5 .63 .5 .7425C.5 .86 .42 .9425 .3 .9425C.18 .9425 .1 .86 .1 .7425C.1 .63 .18 .5425 .3 .5425ZM.3 .5425C.45 .5425 .5425 .44 .5425 .3C.5425 .16 .45 .0575 .3 .0575C.15 .0575 .0575 .16 .0575 .3C.0575 .44 .15 .5425 .3 .5425Z'],
};
FIG[9] = FIG[6];
const NUM_GAP = 0.09;                      // [R] between two figures, in heights
const STEP = TAU / 31, CELL = [2.9, 2.4], COLS = 5, ROWS = 7, INK = '#101113', PAPER = '#f3f3f1';   // CELL: a figure's piece of the ring, mm, along and across the radius at 3
/** All 31 figures, each in a cell of its own, so that a 2048 canvas is sharp under the lens (140 px/mm). */
function paintDates(size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), kx = size / COLS / CELL[0], ky = size / ROWS / CELL[1], H = D.dateNum;
  x.fillStyle = PAPER; x.fillRect(0, 0, size, size);
  for (let d = 1; d <= 31; d++) {
    const set = [...String(d)].map(q => [q, ...FIG[q]]), wide = set.reduce((s, q) => s + q[1], 0) + NUM_GAP * (set.length - 1);
    let at = -wide / 2;
    for (const [q, w, lines] of set) {
      x.setTransform(kx * H, 0, 0, -ky * H, ((d - 1) % COLS + 0.5) * size / COLS, (Math.floor((d - 1) / COLS) + 0.5) * size / ROWS);
      x.translate(at, -0.5);
      if (q === '9') { x.translate(w, 1); x.scale(-1, -1); }        // a 6 turned over
      x.lineWidth = NUM_PEN; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3; x.strokeStyle = INK;
      x.stroke(new Path2D(lines));
      at += w + NUM_GAP;
    }
  }
  return c;
}
/** The ring under the dial, one cell to a figure, the 1 at 3 o'clock; a cell is drawn flat, so its figure is not bent to the ring. */
function ringGeometry() {
  const P = [], U = [], I = [], r0 = D.dateX - CELL[0] / 2 + 0.05, r1 = D.dateX + CELL[0] / 2 - 0.05, n = 4;
  for (let d = 0; d < 31; d++) {
    const base = P.length / 3, col = d % COLS, row = Math.floor(d / COLS);
    for (let i = 0; i <= n; i++) for (const r of [r0, r1]) {
      const a = (i / n - 0.5) * STEP, lx = r * Math.cos(a), ly = r * Math.sin(a), t = a + d * STEP;      // [R] abtw_5: 19 stands under 20, so the next one comes from above
      P.push(r * Math.cos(t), r * Math.sin(t), D.dialZ - D.dateDrop);
      U.push((col + 0.5 + (lx - D.dateX) / CELL[0]) / COLS, 1 - (row + 0.5 - ly / CELL[1]) / ROWS);
    }
    for (let i = 0; i < n; i++) { const a = base + 2 * i; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** The wall round the dial, from under the plate to the crystal, and the flat ledge from its top out to the gasket. */
function wallGeometry(segs = 240, rows = 3) {
  const P = [], N = [], I = [], dr = D.rehautR - D.dialR, dz = D.rehautZ - D.dialZ, L = Math.hypot(dr, dz), wide = rows + 1;
  for (let i = 0; i <= segs; i++) {
    const a = TAU * i / segs, c = Math.cos(a), s = Math.sin(a), put = (r, z, nr, nz) => { P.push(r * c, r * s, z); N.push(nr * c, nr * s, nz); };
    for (let j = 0; j <= rows; j++) { const t = j / rows; put(D.dialR + dr * t, j ? D.dialZ + dz * t : D.dialZ - 0.05, -dz / L, dr / L); }
    put(D.rehautR, D.rehautZ, 0, 1); put(LEDGE_R, D.rehautZ, 0, 1);
  }
  const n = wide + 2;
  for (let i = 0; i < segs; i++) for (const j of [...Array(rows).keys(), wide]) { const a = i * n + j, b = a + n; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I);
  return g;
}
const LEDGE_R = 17.4;                      // [E] it laps under the bezel's inner edge (bezelInR 17.35)

// -------------------------------------------------------------------------------------------------------------- shaders
// The light a matt white face lying as the dial does sends back by day, as the shader counts it, in the two lights the page has.
const DAY = { studio: 1.6, showcase: 1.06 };
// The lamp the brushing mirrors, in the room's axes. Citizen's front is shot from 8.4 degrees below square on, and there the dark ground
// lies along 40 degrees; the way half between that camera and this lamp points there [R]. How far off the dial's axis it stands is [E].
const LAMP = 'vec3( 0.431, 0.659, 0.617 )';
const BEND = 0.04;                         // [R] the lamp is near: both fans bend toward it, by this much at the edge

const GLSL = `
  uniform vec3 uInk; uniform vec3 uDark; uniform vec3 uPale; uniform float uFan; uniform float uSide; uniform float uEdge;
  // The light that has to leave a surface for the screen to show the linear colour c: three's Neutral tone curve turned back.
  vec3 sent( vec3 c ) {
    float top = max( c.r, max( c.g, c.b ) );
    if ( top > 0.76 ) {
      float seen = min( top, 0.93 ), peak = 0.0576 / ( 1.0 - seen ) + 0.52, grey = 1.0 - 1.0 / ( 0.15 * ( peak - seen ) + 1.0 );
      c = max( ( c * seen / top - seen * grey ) / ( 1.0 - grey ), 0.0 ) * peak / seen;
    }
    float low = min( c.r, min( c.g, c.b ) );
    return c + ( low < 0.04 ? sqrt( max( low, 0.0 ) / 6.25 ) - low : 0.04 );
  }
  // The ground as it is seen at a point of the dial from the way "eye": a groove mirrors a lamp when it lies square to the way half between
  // the two. All along the dial's axes. "ray" is the way to the point from the middle, or a little off it for one stroke of the brush.
  vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
    vec2 lean = normalize( eye + lamp ).xy;
    float far = min( length( at ) / ${D.dialR.toFixed(2)}, 1.0 ), toward = dot( lean, ray ) / max( length( lean ), 0.14 ), across = toward - ${BEND.toFixed(3)} * far;
    return mix( uDark, uPale, pow( max( 1e-5, 1.0 - across * across ), uFan ) ) * ( 1.0 + uSide * far * toward ) * ( 1.0 - uEdge * far * sqrt( far ) );
  }`;
// The strokes of the brushing: about as wide at the edge as in the middle (their number doubles outward, one count fading into the next), each
// starting where it likes. Strokes finer than a screen dot fade out.
const BRUSH = `
  float chance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 43.7 ); }
  float stroke( float id, float level, float far, float longer ) {
    float s = far / longer + 7.0 * chance( vec2( id, level * 31.0 + longer ) ), i = floor( s );
    return mix( chance( vec2( id + 0.5, i + level * 57.0 ) ), chance( vec2( id + 0.5, i + 1.0 + level * 57.0 ) ), smoothstep( 0.0, 1.0, s - i ) ) - 0.5;
  }
  float strokes( float turn, float far, float wide, float longer, float dots ) {
    float level = log2( max( far, 0.4 ) * 6.2832 / wide ), low = floor( level ), up = level - low, sum = 0.0;
    for ( int u = 0; u < 2; u ++ ) {
      float at = low + float( u ), n = floor( exp2( at ) + 0.5 ), p = turn * n, i = floor( p );
      sum += mix( stroke( mod( i, n ), at, far, longer ), stroke( mod( i + 1.0, n ), at, far, longer ), smoothstep( 0.0, 1.0, p - i ) ) * ( u == 0 ? 1.0 - up : up );
    }
    return sum * ( 1.0 - smoothstep( 0.45, 1.3, dots / wide ) );
  }`;
const linear = (hex) => new THREE.Color(hex);

/** The uniforms every shader of one face shares. */
const toneOf = (face) => ({ uInk: { value: linear(face.print) }, uDark: { value: linear(face.dark) }, uPale: { value: linear(face.pale) }, uFan: { value: face.fan }, uSide: { value: face.side }, uEdge: { value: face.edge || 0 },
  uGrain: { value: face.grain }, uLight: { value: DAY.studio }, uDay: { value: 1 }, uWindow: { value: 1 }, uGlow: { value: new THREE.Color(0, 0, 0) } });

/** The plate. It has no gloss of its own: that washed a tipped dial out on the Datejust, and the crystal has some. */
function plateMaterial(plan, tone, darkPrint) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 1, map: plan });
  const vary = 'varying vec3 vDialX; varying vec3 vDialY; varying vec3 vDialN; varying vec3 vDialEye;\n';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, tone);
    s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vDialX = ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz; vDialY = ( modelMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz; vDialN = normal;
      vDialEye = cameraPosition - ( modelMatrix * vec4( 0.0, 0.0, ${D.dialZ.toFixed(2)}, 1.0 ) ).xyz;`);
    s.fragmentShader = `${vary}uniform float uGrain; uniform float uLight;\n${GLSL}${BRUSH}\n${s.fragmentShader
      .replace('#include <map_fragment>', 'vec4 plan = texture2D( map, vMapUv, - 0.8 );')
      .replace('#include <opaque_fragment>', `{
        vec2 at = ( vMapUv - 0.5 ) * ${(2 * HALF).toFixed(4)}, ray = normalize( at + 1e-4 );
        float far = length( at ), dots = length( fwidth( at ) ) * 0.7071, turn = atan( at.y, at.x ) / 6.2832 + 0.5;
        vec3 dialZ = cross( vDialX, vDialY ), look = normalize( vDialEye ), lamp = ${LAMP}, facing = normalize( vDialN );
        vec3 eye = vec3( dot( look, vDialX ), dot( look, vDialY ), dot( look, dialZ ) );
        lamp = vec3( dot( lamp, vDialX ), dot( lamp, vDialY ), dot( lamp, dialZ ) );
        float brush = 0.75 * strokes( turn, far, 0.045, 3.0, dots ) + 0.5 * strokes( turn, far, 0.09, 6.0, dots ) + 0.15 * strokes( turn, far, 0.2, 9.0, dots );
        vec3 tone = groundAt( at, normalize( ray + vec2( - ray.y, ray.x ) * brush * 0.1 ), eye, lamp ) * ( 1.0 + uGrain * brush );
        // The window's frame: a little paler than the dial above and below, a little darker left and right, the cut edge under it darker [R, front].
        float cut = 1.0 - smoothstep( 0.9, 0.985, facing.z );
        tone = mix( tone, mix( uDark, uPale, 0.35 + 0.6 * abs( facing.y ) ) * ( facing.z < 0.2 ? 0.55 : 0.94 + 0.16 * facing.y * facing.y ), cut );
        // The light on a matt white dial, with the hands' shadows and the night in it, over that of the day.
        float lit = dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3( 0.2126, 0.7152, 0.0722 ) ) / uLight;
        // A thin dark line averaged in light with the ground beside it would come out pale.
        outgoingLight = mix( sent( uInk ), sent( tone * plan.g ), pow( plan.r, ${darkPrint ? '1.5' : '1.0'} ) ) * lit;
      }
      #include <opaque_fragment>`)}`;
  };
  m.customProgramCacheKey = () => `tsuyosa dial ${darkPrint}`;
  return m;
}

/**
 * The wall. Seen from above, polished steel standing on a dial mirrors that dial, strokes, squares and bars and all, and the studio knows nothing of it: so the
 * wall follows its own reflection down to the painted plan. On Citizen's fronts it is the dial's own tone, darker at 12 and paler and greyer at 6; on the
 * macros, from lower down, a grey with the strokes and squares in it [R]. At night the lume's image glows there too (1260_25).
 */
function wallMaterial(F, plan, tone) {
  const m = F.steelClone(F.rehaut), before = m.onBeforeCompile, key = m.customProgramCacheKey();
  const vary = 'varying vec3 vWall; varying vec3 vWallN; varying vec3 vWallEye; varying vec3 vWallLamp;\n', across = (2 * HALF).toFixed(4);
  m.onBeforeCompile = (s, renderer) => {
    before.call(m, s, renderer);
    Object.assign(s.uniforms, tone, { uPlan: { value: plan } });
    s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vWall = position; vWallN = normal; vWallEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz; vWallLamp = ( vec4( ${LAMP}, 0.0 ) * modelMatrix ).xyz;`);
    s.fragmentShader = `uniform sampler2D uPlan; uniform float uDay; uniform vec3 uGlow;\n${vary}${GLSL}\n${s.fragmentShader.replace('#include <aomap_fragment>', `
      vec3 wallGlow = vec3( 0.0 );
      if ( vWallN.z < 0.9 ) {
        vec3 ray = reflect( normalize( vWall - vWallEye ), normalize( vWallN ) );
        vec2 out_ = normalize( vWall.xy ), hit = vWall.xy + ray.xy * clamp( ( ${D.dialZ.toFixed(3)} - vWall.z ) / min( ray.z, - 1e-3 ), 0.0, 40.0 );
        float down = smoothstep( 0.06, - 0.06, ray.z ), on = 1.0 - smoothstep( ${(D.dialR - 0.1).toFixed(3)}, ${(D.dialR + 0.3).toFixed(3)}, length( hit ) ), foot = 0.5 - 0.5 * out_.y;
        vec4 there = texture2D( uPlan, 0.5 + hit / ${across}, 0.6 );
        vec3 c = groundAt( hit, normalize( hit + 1e-4 ), - ray, vWallLamp ) * there.g;
        float grey = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
        c = mix( c, ( 0.09 + 0.86 * grey ) * vec3( 0.96, 1.0, 1.06 ), 0.16 + 0.5 * foot );
        c = mix( c, vec3( 0.62 ), 0.85 * ( 1.0 - there.b ) );
        c = mix( uInk, c, mix( 0.25, 1.0, there.r ) );
        c = mix( vec3( 0.2 ), c, on ) * ( 0.7 + 0.3 * foot ) * ( 0.75 + 0.25 * smoothstep( 0.0, 0.45, vWall.z - ${D.dialZ.toFixed(3)} ) );
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, sent( c ) * uDay, 0.92 * down );
        reflectedLight.directSpecular *= 1.0 - 0.8 * down;
        wallGlow = uGlow * 0.4 * down * on * smoothstep( 0.45, 0.95, 1.0 - there.b );
      } else {      // the ledge lies under the crystal's edge, which carries the dial's colour out to the bezel as a pale band [R, front]
        vec2 out_ = normalize( vWall.xy );
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, sent( mix( groundAt( out_ * 15.0, out_, normalize( vWallEye - vWall ), vWallLamp ), vec3( 0.6, 0.66, 0.68 ), 0.2 ) ) * uDay, 0.93 );
        reflectedLight.directSpecular *= 0.15;
      }
      #include <aomap_fragment>`).replace('#include <opaque_fragment>', 'outgoingLight += wallGlow;\n#include <opaque_fragment>')}`;
  };
  m.customProgramCacheKey = () => `${key}|tsuyosa wall`;
  return m;
}

/**
 * STATED TRICK: bars and hands with a pale and a dark side. On Citizen's fronts every facet that looks to the upper left is nearly white and every one
 * that looks to the lower right dark grey. The page's room gives both the same grey. So their steel mirrors one more thing, a broad window at the
 * upper left: a facet is as bright as its mirrored ray points there. It turns with the watch, never falls to black, leaves the lamps their flashes, and is
 * off on the wrist, where the arm's own room is. `tone` holds uWindow, the strength of the daylight, set by keepRooms().
 */
const WINDOW = 'vec3( - 0.45, 0.885, 0.12 )', PALE = 0.86, DIM = 0.15, SHARE = 0.72;    // [R] front: facets of 225 to 235 and of 90 to 110 of 255
export function windowed(F, steel, tone, pale = PALE) {
  const m = F.steelClone(steel), before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, renderer) => {
    before.call(m, s, renderer);
    s.uniforms.uWindow = tone.uWindow;
    s.fragmentShader = `uniform float uWindow;\n${s.fragmentShader.replace('#include <aomap_fragment>', `
      if ( uWindow > 0.0 ) {
        float toward = dot( transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, normal ), viewMatrix ), ${WINDOW} );
        vec3 day = uWindow * diffuseColor.rgb * mix( ${DIM.toFixed(3)}, ${pale.toFixed(3)}, smoothstep( - 0.55, 0.6, toward ) ) / 0.72;
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, day, ${SHARE.toFixed(3)} );
        reflectedLight.directSpecular = min( 0.5 * reflectedLight.directSpecular, vec3( 0.35 * uWindow ) );      // a whole face flared up and lost its shape
      }
      #include <aomap_fragment>`)}`;
  };
  m.customProgramCacheKey = () => `${key}|tsuyosa window ${pale}`;
  return m;
}

/** The disc: white card with its figures, in the shade of the window's upper and left side. `turn` is the ring's own turn. */
function discMaterial(F, map, turn) {
  const m = F.date.clone();
  m.map = map; m.color.copy(COOL);
  m.onBeforeCompile = (s) => {
    s.uniforms.uTurn = turn;
    s.vertexShader = `uniform float uTurn; varying vec2 vWindow;\n${s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vWindow = mat2( cos( uTurn ), sin( uTurn ), - sin( uTurn ), cos( uTurn ) ) * position.xy - vec2( ${D.dateX.toFixed(3)}, 0.0 );`)}`;
    s.fragmentShader = `varying vec2 vWindow;\n${s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb *= ( 1.0 - 0.3 * smoothstep( ${(D.dateH / 2 - 0.36).toFixed(3)}, ${(D.dateH / 2).toFixed(3)}, vWindow.y ) ) * ( 1.0 - 0.22 * smoothstep( ${(0.26 - D.dateW / 2).toFixed(3)}, ${(-D.dateW / 2).toFixed(3)}, vWindow.x ) );`)}`;
  };
  m.customProgramCacheKey = () => 'tsuyosa date disc';
  return m;
}

/**
 * NEEDED BESIDE lens.js. F's steels learn how bright their room is in a hook of the material itself (finish.js, onBeforeRender). lens.js draws every
 * mesh here with copies of its material, and a copy has no such hook: its room stayed dark and the steel went black. So this empty mesh, which is
 * drawn first, calls the hook with what the copy is wearing. `list` is [mesh, F's steel] pairs, `also(showcase, day, wrist)` then hears which
 * light the page has, how much of the day is left (1 to 0) and whether the watch is on the wrist.
 */
const SHOWCASE = 1 / 8;                    // envMapIntensity of a part dressed for the display case by day, as in finish.js
export function keepRooms(list, also) {
  const o = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
  o.name = 'room hook'; o.userData.noLens = true; o.frustumCulled = false; o.renderOrder = -10; o.raycast = () => {};
  o.onBeforeRender = (renderer, scene) => {
    for (const [mesh, steel] of list) {
      const worn = mesh.material;
      if (worn === steel || !worn.isMeshStandardMaterial) continue;
      const was = [steel.envMap, steel.envMapIntensity];
      steel.envMap = worn.envMap; steel.envMapIntensity = worn.envMapIntensity;
      steel.onBeforeRender(renderer, scene);
      [steel.envMap, steel.envMapIntensity] = was;
    }
    const w = list[0][0].material;
    const wrist = scene.children.some(o => o.name === 'wrist'), by = w.envMap ? w.envMapIntensity : scene.environmentIntensity;
    also(!!w.envMap, Math.min(1, w.envMap ? by / SHOWCASE : by) * (wrist ? Math.min(1, by / 0.085) : 1), wrist);      // on the wrist it goes out with the light: under a new moon nothing is left
  };
  return o;
}

// --------------------------------------------------------------------------------------------------------------- build
/** The page's lamps are warm and turned the lume cream; on Citizen's fronts it is a neutral white beside every dial [R]. */
export const COOL = new THREE.Color(0.955, 1, 1.09);
export async function buildDial({ M, F, renderer, report, model }) {
  const face = faceOf(model), group = new THREE.Group(), began = performance.now(), size = Math.min(4096, renderer.capabilities.maxTextureSize);
  report.warnings = report.warnings || [];
  const add = (g, mat, name, cast = false, takes = true) => {
    const o = new THREE.Mesh(g, mat);
    o.name = name; o.castShadow = cast; o.receiveShadow = takes;
    group.add(o);
    return o;
  };
  const texture = (c, colour) => {
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = M.maxAniso; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  const plan = texture(paintPlan(size, face), false), dates = texture(paintDates(Math.min(2048, size)), true), painted = performance.now() - began;
  const tone = toneOf(face), turn = { value: 0 };
  const own = (m) => { const c = m.clone(); if (face.lume) c.color.set(face.lume); c.color.multiply(COOL); return c; };      // a clone keeps the lume tag

  add(plateGeometry(), plateMaterial(plan, tone, linear(face.print).g < 0.2), 'dial plate');
  const { metal, lume } = barsGeometry();
  const bright = windowed(F, F.rhodium, tone, 0.68), frames = add(metal, bright, 'marker frames', true, false);
  const glow = add(lume, own(F.lume), 'marker lume', false, false);
  add(squaresGeometry(face), own(F.lumePrint), 'lume squares').material.color.multiplyScalar(0.9);      // [R] front: a shade under the bars' lume
  const disc = add(ringGeometry(), discMaterial(F, dates, turn), 'date disc');
  disc.userData.plainBeside = PAPER;
  const steel = wallMaterial(F, plan, tone), wall = add(wallGeometry(), steel, 'rehaut', false, false);
  group.add(keepRooms([[wall, steel], [frames, bright]], (showcase, day, wrist) => {
    tone.uWindow.value = wrist ? 0 : day;
    tone.uLight.value = showcase ? DAY.showcase : DAY.studio;
    tone.uDay.value = day;
    const g = glow.material;
    if (g.emissive) tone.uGlow.value.copy(g.emissive).multiplyScalar(g.emissiveIntensity);
  }));

  let day = 0;
  const tick = (date) => {
    if (date.getDate() === day) return;
    day = date.getDate();
    disc.rotation.z = turn.value = -(day - 1) * STEP;
  };
  tick(new Date());

  // Checks.
  const bad = (t) => report.warnings.push(`dial: ${t}`);
  let triangles = 0;
  group.traverse((o) => { if (o.geometry) triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; });
  metal.computeBoundingBox();
  if (MINUTES.length !== 48) bad(`${MINUTES.length} minute strokes, not 48`);
  if (BARS.length !== 14) bad(`${BARS.length} bars, not 14`);
  if (metal.boundingBox.max.z > D.hourZ - 0.1) bad(`the bars reach ${metal.boundingBox.max.z.toFixed(2)}, too near the hour hand`);
  if (!FACE_OK(model, face)) bad(`no row in faces.js for the dial "${model && model.dial}"`);
  if (painted > 2000) bad(`painting took ${Math.round(painted)} ms`);
  report.dial = { face: (model && model.dial) || 'turquoise', triangles, meshes: group.children.length, canvas: size, paintMs: Math.round(painted), ms: Math.round(performance.now() - began) };
  return { group, tick };
}
const FACE_OK = (model, face) => !model || face === faceOf({ dial: model.dial }) && (model.dial === 'turquoise' || face !== faceOf(null));
