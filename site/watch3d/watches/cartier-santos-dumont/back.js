// The Santos-Dumont's closed back: a plate whose border slopes up to a square panel, four screws, and the engraving, which differs with the
// movement and the metal. The steel and gold quartz watch has a small gold plate let into the panel for its hallmarks.
//
// Built facing +Z in a group turned half a turn about the 12-6 line: +X is on the right as you look at the back with 12 up, a height h is -z.
// The lettering is a painted map laid on the surface: how much of the plain metal each cut covers, and the slopes of its walls.
// [M] maker, [R] read off a picture, [E] estimate. Places: research/watch3d/cartier-santos-dumont.md.
import * as THREE from '../../vendor/three.module.js';
import { mmCanvas, letters } from '../../kit/type.js';
import { SCRIPT, trace } from '../../families/santos/lettering.js';
import { Skin, sheet, screw, stand, groupOf, freeing } from '../../families/santos/case.js';
import { roundRect } from './dims.js';
import { SIGNATURE, MONOGRAM, WORDS } from './lettering.js';

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const SANS = "Arial, 'Liberation Sans', Helvetica, Roboto, sans-serif", HALF = 13.4, PX = 2048;

/** One word w mm wide about (cx, y), its capitals cap mm high. */
function word(x, text, cx, y, cap, w) { x.save(); x.translate(cx, y); letters(x, text, cap, { weight: 400, family: SANS, fit: w }); x.restore(); }
/** Wide round figures of the serial number, eight of them, `last` two others than 0 (the maker's pictures show XX or ##). */
function serial(x, cx, y, w, cap) {
  const p = w / 8, g = p * 0.8, t = 0.15; x.save(); x.lineWidth = t;
  for (let i = 0; i < 8; i++) { const c = cx - w / 2 + p * (i + 0.5); x.beginPath(); if (i < 6) x.ellipse(c, y, (g - t) / 2, (cap - t) / 2, 0, 0, 2 * Math.PI); else for (const s of [1, -1]) { x.moveTo(c - g / 2, y - s * cap / 2); x.lineTo(c + g / 2, y + s * cap / 2); } x.stroke(); }
  x.restore();
}
const shape = (x, outlines, k, cx, y) => { x.beginPath(); trace(x, outlines, k, cx, y); x.fill('evenodd'); };
/** Strokes of a drawn mark, [width, points], as they lie or k times as large about (cx, y) from their own middle (mx, my). */
function strokes(x, list, k = 1, cx = 0, y = 0, mx = 0, my = 0) {
  x.save(); x.lineCap = x.lineJoin = 'round';
  for (const [w, pts] of list) {
    const P = pts.map(([a, b]) => [cx + (a - mx) * k, y + (b - my) * k]); x.lineWidth = w * k; x.beginPath(); x.moveTo(...P[0]);
    for (let i = 1; i + 1 < P.length; i++) x.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
    x.lineTo(...P[P.length - 1]); x.stroke();
  }
  x.restore();
}
/** Hallmark, Au 750, scales and the maker's diamond on one line, about x = cx. */
const gold750 = (x, cx, y) => { shape(x, WORDS.HALLMARK, 1, cx - 4.48, y); shape(x, WORDS.AU750, 1, cx - 1.09, y); shape(x, WORDS.SCALES, 1, cx + 3.07, y); shape(x, WORDS.DIAMOND, 1, cx + 4.4, y); };

const MONO = (() => { const p = MONOGRAM.flatMap((q) => q[1]), x = p.map((q) => q[0]), y = p.map((q) => q[1]), lo = Math.min(...y), hi = Math.max(...y); return { x: (Math.min(...x) + Math.max(...x)) / 2, y: (lo + hi) / 2, k: 4.6 / (hi - lo) }; })();
/** Everything cut into the back of a version, in mm with y up; w: { hand, gold, two, number }. [R] */
function engrave(x, { hand, gold, two, number }) {
  x.fillStyle = x.strokeStyle = '#fff';
  const turned = (text, cx, cy, deg, len) => { x.save(); x.translate(cx, cy); x.rotate(deg * Math.PI / 180); letters(x, text, 0.95, { weight: 400, family: SANS, fit: len }); x.restore(); };
  if (hand) {
    shape(x, SCRIPT, gold ? 10.5 : 11.2, 0, gold ? 7.6 : 7.9);
    if (gold) { strokes(x, MONOGRAM); shape(x, WORDS.MECANIQUE, 1, 0, -4.46); serial(x, -2.28, -6.33, 8, 0.95); word(x, number, 5.13, -6.32, 0.95, 2.7); gold750(x, 0, -8.52); }
    else { strokes(x, SIGNATURE); word(x, 'STAINLESS STEEL', 0, -4.5, 0.95, 12.5); serial(x, -1.9, -6.45, 9.9, 0.95); word(x, number, 5.5, -6.45, 0.95, 2.9); shape(x, WORDS.MECANIQUE, 1, 0, -8.4); }
    turned('WATER RESISTANT', -12, -0.1, 90, 12.6); turned('SWISS MADE', 12, -0.05, -90, 8.5);
  } else {
    // off the maker's own back of W2SA0046; the plain steel and the gold quartz backs, which it does not show, are set the same way
    shape(x, SCRIPT, 11.4, 0, 8.1); strokes(x, MONOGRAM, MONO.k * 5.1 / 4.6, 0, 3.2, MONO.x, MONO.y);
    if (!gold) word(x, 'STAINLESS STEEL', 0, -0.65, 1.02, 12.8);
    word(x, 'SWISS MADE', 0, -2.67, 1.02, 9.2); word(x, 'WATER RESISTANT', 0, -4.68, 1.02, 13.6);
    serial(x, -2.55, -6.7, 9.35, 1.0); word(x, number, 5.62, -6.7, 1.0, 3.2);
    if (gold) gold750(x, 0, -8.9);
    if (two) { shape(x, WORDS.HALLMARK, 1, -3.16, -9.16); shape(x, WORDS.AU750, 1, -1.5, -9.16); shape(x, WORDS.SCALES, 1, 0.29, -9.16); shape(x, WORDS.DIAMOND, 1, 1.7, -9.16); }
  }
}

/** The map of the engraving: alpha is how dark the cut lies, the normals lean at its walls. */
function maps(M, how) {
  const { c, x } = mmCanvas(PX, HALF); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, PX, PX); x.restore();
  engrave(x, how);
  const src = x.getImageData(0, 0, PX, PX).data, W = PX, k = PX / 2 / HALF, m = new Float32Array(W * W), s = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) m[(W - 1 - j) * W + i] = src[(j * W + i) * 4] / 255;   // row 0 is the lowest
  for (let n = 0; n < 2; n++) {   // the walls lean: two passes over nine neighbors
    for (let j = 0; j < W; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i; s[q] = (m[q - 1] + m[q] + m[q + 1]) / 3; }
    for (let q = W; q < W * W - W; q++) m[q] = (s[q - W] + s[q] + s[q + W]) / 3;
  }
  const DEPTH = 0.05, col = new Uint8Array(W * W * 4), nrm = new Uint8Array(W * W * 4);   // [E]
  for (let q = 0; q < W * W; q++) { nrm[q * 4] = nrm[q * 4 + 1] = 128; nrm[q * 4 + 2] = nrm[q * 4 + 3] = 255; col[q * 4] = col[q * 4 + 1] = col[q * 4 + 2] = 255; }
  for (let j = 1; j < W - 1; j++) for (let i = 1; i < W - 1; i++) {
    const q = j * W + i, v = m[q], du = (m[q + 1] - m[q - 1]) * 0.5 * k, dv = (m[q + W] - m[q - W]) * 0.5 * k; if (!v && !du && !dv) continue;
    const nx = DEPTH * du, ny = DEPTH * dv, l = Math.hypot(nx, ny, 1), e = q * 4;
    nrm[e] = (nx / l * 0.5 + 0.5) * 255; nrm[e + 1] = (ny / l * 0.5 + 0.5) * 255; nrm[e + 2] = (1 / l * 0.5 + 0.5) * 255; col[e + 3] = 255 * Math.max(0.85 * Math.min(1, Math.hypot(du, dv) * 0.06), 0.6 * v);
  }
  c.width = c.height = 1;
  const tex = (data, srgb) => { const t = new THREE.DataTexture(data, W, W, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = M.maxAniso || 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; };
  return { map: tex(col, true), normalMap: tex(nrm, false) };
}

export default function (size) {
  const { D, under } = size, high = (x, y) => -size.backZ(x, y);
  const TURNED = [35, -38, -66, 52];   // NOT IN DIMS: [R] the screws' slots off WSSA0046-06, clockwise from the one at 10

  function buildBack({ M, metals, model, report }) {
    const S = metals.of(model.metal), satin = new Skin(), bright = new Skin(), dark = new Skin(), heads = new Skin(), slots = new Skin(), sign = new Skin(), plaque = new Skin(), bad = [];
    const CH = 0.12, SEG = 20, SIDE = 24, A = roundRect(D.plateX, D.plateY, D.plateR, SEG, SIDE), n = A.length;
    const rim = A.map((p, i) => { const a = A[(i + n - 1) % n], b = A[(i + 1) % n], t = unit([b[0] - a[0], b[1] - a[1]]); return { p, n: [t[1], -t[0]] }; });
    // four flat slopes from the panel's edges, meeting in the diagonals; a slope's normal is even, so each is a face of its own
    const top = rim.map(({ p, n: o }) => [p[0] - o[0] * CH, p[1] - o[1] * CH]), [px, py] = [D.panelX, D.panelY], bx = D.plateX - px, by = D.plateY - py, sideOf = ([x, y]) => (Math.abs(x) - px) / bx > (Math.abs(y) - py) / by ? (x > 0 ? 0 : 2) : (y > 0 ? 1 : 3);
    // the diagonal through each corner of the panel, to the plate's rounded edge
    const out = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => { let lo = 0, hi = 1; const inside = (t) => { const x = px + bx * t, y = py + by * t, X = D.plateX - CH, Y = D.plateY - CH, r = D.plateR - CH; return x <= X - r || y <= Y - r ? x <= X && y <= Y : Math.hypot(x - X + r, y - Y + r) <= r; }; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (inside(m)) lo = m; else hi = m; } return [sx * (px + bx * lo), sy * (py + by * lo)]; });
    const corner = [[px, py], [-px, py], [-px, -py], [px, -py]], N = [[-D.panelZ / bx, 0, 1], [0, -D.panelZ / by, 1], [D.panelZ / bx, 0, 1], [0, D.panelZ / by, 1]].map(unit);
    for (let f = 0; f < 4; f++) {   // f: 0 right, 1 top, 2 left, 3 bottom; it lies between the diagonals f-1 and f
      const from = out[(f + 3) % 4], to = out[f], mine = top.filter((p) => sideOf(p) === f), a0 = Math.atan2(from[1], from[0]), turn = (p) => ((Math.atan2(p[1], p[0]) - a0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      const poly = [corner[(f + 3) % 4], from, ...mine.filter((p) => turn(p) > 1e-3).sort((a, b) => turn(a) - turn(b)), to, corner[f]];
      satin.flat(poly, (x, y) => [x, y, high(x, y)], N[f], (x, y) => [y / 9, x / 9]);
    }
    satin.flat(corner, (x, y) => [x, y, -D.panelZ], [0, 0, 1], (x, y) => [y / 9, x / 9]);
    bright.grid(n + 1, 5, (i, j) => { const { p, n: o } = rim[i % n], f = Math.PI / 8 * j, d = CH * (1 - Math.sin(f)); return { p: [p[0] - o[0] * d, p[1] - o[1] * d, high(p[0] - o[0] * CH, p[1] - o[1] * CH) - CH * (1 - Math.cos(f))], n: [o[0] * Math.sin(f), o[1] * Math.sin(f), Math.cos(f)] }; });
    satin.grid(n + 1, 2, (i, j) => { const { p, n: o } = rim[i % n], h = high(p[0] - o[0] * CH, p[1] - o[1] * CH) - CH; return { p: [...p, j ? -under(p[1]) - 0.3 : h], n: [...o, 0], u: [i * 0.5 / 9, h / 9] }; });
    dark.grid(n + 1, 2, (i, j) => { const { p, n: o } = rim[i % n], d = j ? 0.08 : -0.05, y = p[1] + o[1] * d; return { p: [p[0] + o[0] * d, y, -under(y) + 0.02], n: [0, 0, 1] }; });
    // the four screws, level, each in a flat seat cut into the corner
    const one = screw({ r: D.backScrewR, wide: 0.24, deep: 0.16, high: 0.06 }), [X, Y] = D.backScrew, up = Math.max(high(X, Y), 0) + 0.2, m = 40;
    [[-X, Y], [X, Y], [X, -Y], [-X, -Y]].forEach(([x, y], k) => {
      const put = stand(x, y, up, [0, 0, 1], TURNED[k]); heads.add(one.head, put); slots.add(one.slot, put);
      const ring = (z, r) => (i) => { const a = 2 * Math.PI * i / m; return { a, p: [x + r * Math.cos(a), y + r * Math.sin(a), z] }; }, inner = ring(up, D.backScrewR + 0.03), outer = ring(up, D.backScrewR + 0.12);
      dark.grid(m + 1, 2, (i, j) => ({ p: (j ? ring(up, D.backScrewR - 0.02) : inner)(i).p, n: [0, 0, 1] }));
      satin.grid(m + 1, 2, (i, j) => ({ p: (j ? outer : inner)(i).p, n: [0, 0, 1] }));
      satin.grid(m + 1, 2, (i, j) => { const q = outer(i), z = high(q.p[0], q.p[1]) - 0.05; return { p: j ? [q.p[0], q.p[1], Math.min(z, up)] : q.p, n: [Math.cos(q.a), Math.sin(q.a), 0] }; });
    });
    const gold = model.metal === 'yellow' || model.metal === 'rose', two = model.metal === 'two', own = [];
    if (two) {   // [R] W2SA0046-04: a round-cornered gold plate 10.1 x 1.85 with a screw at each end
      const h = -D.panelZ + 0.03, a = roundRect(5.05, 0.92, 0.5, 6, 1).map(([x, y]) => [x, y - 9.16]);
      sheet(plaque, a, [], () => h); a.forEach((p, i) => { const q = a[(i + 1) % a.length], t = unit([q[0] - p[0], q[1] - p[1]]); plaque.grid(2, 2, (u, v) => ({ p: [...(u ? q : p), h - v * 0.1], n: [t[1], -t[0], 0] })); });
      const small = screw({ r: 0.5, wide: 0.17, deep: 0.1, high: 0.04 }); for (const [x, deg] of [[-4.24, 40], [4.22, -52]]) { const put = stand(x, -9.16, h, [0, 0, 1], deg); heads.add(small.head, put); slots.add(small.slot, put); }
    }
    const cut = maps(M, { hand: model.movement === 'hand', gold, two, number: model.number }), ink = S.engraved.clone(); ink.onBeforeCompile = S.engraved.onBeforeCompile; ink.customProgramCacheKey = S.engraved.customProgramCacheKey;   // clone() leaves these behind
    Object.assign(ink, { map: cut.map, normalMap: cut.normalMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); own.push(ink, cut.map, cut.normalMap);
    const uv = (x, y) => [x / 2 / HALF + 0.5, y / 2 / HALF + 0.5], lift = two ? 0.045 : 0.01;
    if (sheet(sign, [[-px, -py], [px, -py], [px, py], [-px, py]], [], () => -D.panelZ + lift, { uv, step: 30 }) > 1e-3) bad.push('the engraving\'s ground has a hole');
    for (const s of [1, -1]) sign.flat([[s * px, -7], [s * 12.9, -7], [s * 12.9, 7], [s * px, 7]], (x, y) => [x, y, high(x, y) + 0.01], N[s > 0 ? 0 : 2], uv);
    if (report?.warnings) report.warnings.push(...bad);
    const lettering = sign.mesh('back engraving', ink, false); lettering.renderOrder = 1;
    const parts = [satin.mesh('back plate', S.satin), bright.mesh('back plate edge', S.polished), heads.mesh('back screws', S.screw), slots.mesh('back screw slots', S.slot), dark.mesh('back gaps', M.dark), lettering];
    if (two) parts.push(plaque.mesh('back, gold plate', metals.gold.satin));
    const group = groupOf('back', ...parts); group.rotation.y = Math.PI;
    return freeing(group, own);
  }
  return { buildBack };
}
