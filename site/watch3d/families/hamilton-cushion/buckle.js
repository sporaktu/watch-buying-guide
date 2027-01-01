// The Hamilton Cushion's pin buckle: two flat arms, round where they hold the bar and slimmer towards a broad front rail with a bowed outer
// edge, all polished, HAMILTON cut across the rail, and a slim arched tang. [R] Time+Tide's pictures of its front and inside (18 and 20.7
// px/mm by the 16.4 mm between the arms) and Fratello's two from the side; good to about 0.2 mm.
//
// Worked in the buckle's own mm from its bar, which lies in the fold of the short piece at S.uP: x across, a along the strap towards the
// rail, h out from the wrist. The long piece runs over the bar and under the rail.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, merge } from '../../kit/geo.js';
import { smooth, solveStrap } from './band.js';
import { sheet } from './strap.js';
import { GLYPH } from './strap-stamp.js';

const R = 2.05;                                                            // the arms' round ends
const TOP = [[0, R], [3, 2.72], [6.5, 3.05], [10, 2.9], [12.6, 2.52], [16, 1.8], [18.1, 1.25]];      // the upper line of an arm and the rail, a h
const UNDER = [[0, -R], [3, -1.45], [6.5, -0.35], [10, 0.3], [12.6, 0.52], [16, 0.06], [18.1, -0.36]];
const INNER = { a: 12.6, r: 0.55 }, CORNER = 16, BOW = 18.05;              // the rail's inner edge and its corners' round; where the arms' outsides end; the middle of the outer edge
const ARM = [1.5, 1.95];                                                   // an arm's width at the bar and at the rail
const TANG = { w: 0.72, t: 0.36, tip: 15.1 };

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), mix = (a, b, t) => a + (b - a) * t;
const spline = (K, t) => { const i = Math.max(0, Math.min(K.length - 2, Math.floor(t))), f = t - i, at = (k) => K[Math.min(K.length - 1, Math.max(0, k))]; return K[0].map((_, c) => { const [a, b, d, e] = [-1, 0, 1, 2].map((k) => at(i + k)[c]); return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3); }); };
const along = (K, a) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < a) i++; return spline(K, i + (a - K[i][0]) / (K[i + 1][0] - K[i][0]))[1]; };

/** The plain capitals and figures inside, as strokes in a box one high. */
const PLAIN = {
  ...GLYPH, N: [0.66, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.lineTo(0.66, 0); x.lineTo(0.66, 1); }], A: [0.74, (x) => { x.moveTo(0, 0); x.lineTo(0.37, 1); x.lineTo(0.74, 0); x.moveTo(0.13, 0.33); x.lineTo(0.61, 0.33); }],
  H: [0.66, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.moveTo(0.66, 0); x.lineTo(0.66, 1); x.moveTo(0, 0.53); x.lineTo(0.66, 0.53); }], L: [0.5, (x) => { x.moveTo(0, 1); x.lineTo(0, 0); x.lineTo(0.5, 0); }], T: [0.68, GLYPH.T[1]],
  E: [0.58, (x) => { x.moveTo(0.58, 1); x.lineTo(0, 1); x.lineTo(0, 0); x.lineTo(0.58, 0); x.moveTo(0, 0.53); x.lineTo(0.53, 0.53); }], F: [0.54, (x) => { x.moveTo(0.54, 1); x.lineTo(0, 1); x.lineTo(0, 0); x.moveTo(0, 0.51); x.lineTo(0.47, 0.51); }],
  S: [0.64, (x) => { x.moveTo(0.61, 0.75); x.bezierCurveTo(0.57, 1.08, 0.05, 1.08, 0.05, 0.75); x.bezierCurveTo(0.05, 0.42, 0.64, 0.6, 0.64, 0.27); x.bezierCurveTo(0.64, -0.09, 0.02, -0.09, 0, 0.28); }],
  4: [0.54, (x) => { x.moveTo(0.42, 0); x.lineTo(0.42, 1); x.lineTo(0, 0.26); x.lineTo(0.54, 0.26); }], 5: [0.52, (x) => { x.moveTo(0.48, 1); x.lineTo(0.1, 1); x.lineTo(0.04, 0.5); x.bezierCurveTo(0.2, 0.7, 0.52, 0.62, 0.52, 0.32); x.bezierCurveTo(0.52, -0.1, 0.03, -0.1, 0, 0.25); }],
};

export default (size) => {
  const S = solveStrap(size), { D } = size, o = S.o, q = S.loop(S.uP), half = D.buckleW / 2 + 0.2, k0 = D.buckleW / 16;
  const at = (x, a, h, p) => { p[0] = x; p[1] = q.P[0] + q.T[0] * a + q.N[0] * h; p[2] = q.P[1] + q.T[1] * a + q.N[1] * h; };
  const way = (x, a, h) => [x, q.T[0] * a + q.N[0] * h, q.T[1] * a + q.N[1] * h];
  /** The long piece over the buckle's own level at a: its outside in the middle (1), its flat edge (0), its underside (-1). */
  const lie = (a, side) => { const s = S.sP - a, f = S.longLine(s), e = S.faces(s), d = side > 0 ? e.top : side < 0 ? -e.under : e.flange; return (f.P[0] + f.N[0] * d - q.P[0]) * q.N[0] + (f.P[1] + f.N[1] * d - q.P[1]) * q.N[1]; };
  const bow = (x) => mix(BOW, CORNER, (x / (half + ARM[1])) ** 2) - 0.35 * smooth((x / (half + ARM[1]) - 0.93) / 0.07);      // a hair off the corner itself
  const level = (K, a) => (a < 0 ? (K === TOP ? 1 : -1) * Math.sqrt(Math.max(0, R * R - a * a)) : along(K, a));

  function buildBuckle({ trim, model, report }) {
    const T = trim(model), group = new THREE.Group(), frame = [], dull = []; group.name = 'buckle';
    for (const a of range(12.6, 18, 4)) if (level(UNDER, a) < lie(a, 1) + 0.02) report.warnings.push(`buckle: the rail sits in the leather at ${a.toFixed(1)}: ${level(UNDER, a).toFixed(2)} under ${lie(a, 1).toFixed(2)}`);

    // ---- the frame: an arm to the outer corner, then half the rail. A station has a spot on the inner and one on the outer line
    const armOut = (a) => half + mix(ARM[0], ARM[1], Math.max(0, a) / CORNER), e = INNER.a - INNER.r, turn = (w) => [half - INNER.r + INNER.r * Math.cos(w * DEG), e + INNER.r * Math.sin(w * DEG)];
    const arm = [...range(90, 0, 9).map((w) => -R * Math.sin(w * DEG) * 0.999), ...range(0, e, 22).slice(1)].map((a) => [half, a, armOut(a), a]);
    arm.push(...range(0, 1, 6).slice(1).map((t) => { const a = mix(e, bow(armOut(CORNER)), t); return [...turn(45 * t), armOut(a), a]; }));
    const last = arm[arm.length - 1], rail = [...range(0, 1, 6).map((t) => { const x = mix(last[2], last[2] - 1.5, t); return [...turn(45 + 45 * t), x, bow(x)]; }), ...range(0, 1, 20).slice(1).map((t) => [mix(half - INNER.r, 0, t), INNER.a, mix(last[2] - 1.5, 0, t), bow(mix(last[2] - 1.5, 0, t))])];
    const section = ([ix, ia, ox, oa], i, run) => {      // the six corners of a section: inner wall, a hair of bevel, the face, a wider one outside that fades towards the rail, outer wall
      const f = run === rail ? 1 : smooth((ia + 1) / 11), up = (t) => level(TOP, mix(ia, oa, t)), lo = (t) => level(UNDER, mix(ia, oa, t)), w = Math.hypot(ox - ix, oa - ia), high = up(0) - lo(0), b = Math.min(0.13, high * 0.3), c = Math.min(mix(0.5, 0.15, f), high * 0.35), p = (t, h) => [mix(ix, ox, t), mix(ia, oa, t), h];
      return [p(0, lo(0) + b), p(0, up(0) - b), p(b / w, up(b / w)), p(1 - c / w, up(1 - c / w)), p(1, up(1) - c * 0.8), p(1, lo(1) + b), p(1 - b / w, lo(1 - b / w)), p(b / w, lo(b / w))];
    };
    for (const k of [1, -1]) for (const run of [arm, rail]) {
      const rings = run.map(section), m = rings.length, mid = (g) => [0, 1, 2].map((c) => g.reduce((t, p) => t + p[c], 0) / g.length);
      for (let f = 0; f < 8; f++) { const g = (f + 1) % 8, split = f === 2 || f === 6 ? 6 : 1;
        frame.push(sheet(m, split + 1, (i, j, v) => {
          const a = rings[i][f], b = rings[i][g], t = j / split, pt = (r) => [0, 1, 2].map((c) => mix(r[f][c], r[g][c], t)), P = pt(rings[i]), P0 = pt(rings[Math.max(0, i - 1)]), P1 = pt(rings[Math.min(m - 1, i + 1)]), d = P1.map((x, c) => x - P0[c]), u = b.map((x, c) => x - a[c]);
          if (run === rail && i > m - 2) { d[0] = -1; d[1] = d[2] = 0; }
          let n = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const c = mid(rings[i]), s = mid([a, b]).map((x, l) => x - c[l]); if (Math.hypot(...n) < 1e-7) n = s; if (n[0] * s[0] + n[1] * s[1] + n[2] * s[2] < 0) n = n.map((x) => -x);
          at(k * P[0], P[1], P[2], v.p); v.n = way(k * n[0], n[1], n[2]);
        })); }
      if (run === arm) frame.push(sheet(9, 2, (i, j, v) => { const p = rings[0][i % 8], c = mid(rings[0]); at(k * (j ? c[0] : p[0]), j ? c[1] : p[1], j ? c[2] : p[2], v.p); v.n = way(0, -1, 0); }));
    }
    frame.push(sheet(2, 21, (i, j, v) => { const w = (TAU * j) / 20; at((2 * i - 1) * (half + 0.4), 0.75 * Math.cos(w), 0.75 * Math.sin(w), v.p); v.n = way(0, Math.cos(w), Math.sin(w)); }));

    // ---- the tang: its eye on the bar, up through the hole in use, in a low arch over the leather and down on to the rail
    const H = S.sP - S.holeS[o.inUse], on = (a) => level(TOP, a) + TANG.t + 0.03;
    const keys = [[mix(0, H, 0.35), 0.95], [H - 0.12, 1.55], [H - 0.08, lie(H, -1) + 0.7], [H + 0.02, lie(H, 1) + 0.05], [H + 0.75, lie(H, 1) + 0.68], [H + 2.3, lie(H + 2.3, 1) + 0.95], [6.6, 3.72], [9.8, on(9.8) + 0.16], [INNER.a + 0.3, on(INNER.a + 0.3)], [TANG.tip, on(TANG.tip)]];
    const line = range(0, keys.length - 1, 80).map((t) => [...spline(keys, t), 1]), fin = line[80], ends = [0.95, 0.8, 0.55, 0.04].map((c) => [fin[0] + 0.5 * Math.sqrt(1 - c * c), fin[1] - 0.1 * (1 - c), c]), all = [...line, ...ends];
    frame.push(sheet(all.length, 25, (i, j, v) => {
      const [a, h, c] = all[i], b = all[Math.max(i - 1, 0)], d = all[Math.min(i + 1, all.length - 1)], l = Math.hypot(d[0] - b[0], d[1] - b[1]) || 1, t = i > 79 ? [line[80][0] - line[78][0], line[80][1] - line[78][1]].map((x, _, y) => x / Math.hypot(...y)) : [(d[0] - b[0]) / l, (d[1] - b[1]) / l], w = (TAU * j) / 24, sn = Math.sin(w), cs = Math.cos(w), sq = (z, r) => Math.sign(z) * Math.abs(z) ** r;
      const u = sq(sn, 0.7) * TANG.t * mix(1, c, 0.6); at(sq(cs, 0.45) * TANG.w * c ** 0.6, a - t[1] * u, h + t[0] * u, v.p);
      const x = sq(cs, 1.6) / TANG.w, y = sq(sn, 1.3) / TANG.t, g = i > 80 ? 3 * Math.sqrt(1 - c * c) : 0; v.n = way(x, -t[1] * y + t[0] * g, t[0] * y + t[1] * g);
    }));
    const eye = 1.12; for (const [r0, r1, x0, x1] of [[eye, eye, -TANG.w, TANG.w], [eye, 0.74, TANG.w, TANG.w], [0.74, eye, -TANG.w, -TANG.w]]) frame.push(sheet(25, 2, (i, j, v) => { const w = (TAU * i) / 24, r = j ? r1 : r0; at(j ? x1 : x0, r * Math.cos(w), r * Math.sin(w), v.p); v.n = x0 === x1 ? way(Math.sign(x0), 0, 0) : way(0, Math.cos(w), Math.sin(w)); }));

    const add = (name, g, mat) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; }, own = [];
    add('buckle, frame', merge(frame), T.polished);

    // ---- what is cut into the rail: HAMILTON outside [R], the maker's code and the steel inside (photographed on a steel one only)
    const word = (name, side, a0, high, list, tone) => {
      if (!globalThis.document) return;
      const W = 2 * half - 0.2, PX = 64, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(W * PX); c.height = Math.round(high * PX); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#fff'; x.lineCap = 'butt'; x.lineJoin = 'round';
      for (const { text, set, h, wide = 1, y, gap, starts, pen } of list) {
        const from = []; let run = 0; [...text].forEach((l, i) => { from.push(starts ? starts[i] * k0 : run); run = from[i] + (l === ' ' ? 0.55 : set[l][0]) * h * wide + gap * h; }); const end = starts ? from[from.length - 1] + set[text[text.length - 1]][0] * h * wide : run - gap * h;
        [...text].forEach((l, i) => { if (l === ' ') return; x.setTransform(PX, 0, 0, -PX, c.width / 2 + (from[i] - end / 2) * PX, c.height - y * PX); x.beginPath(); x.save(); x.scale(h * wide, h); set[l][1](x); x.restore(); x.lineWidth = pen; x.stroke(); });
      }
      const map = new THREE.CanvasTexture(c); map.anisotropy = 8; own.push(map);
      const g = sheet(13, 7, (i, j, v) => { const u = i / 12, t = j / 6, xx = (u - 0.5) * W, a = a0 + t * high, d = 0.02, K = side > 0 ? TOP : UNDER, slope = (level(K, a + d) - level(K, a - d)) / (2 * d); at(side * xx, a, level(K, a) + side * 0.012, v.p); v.n = way(0, -slope * side, side); v.uv = [u, t]; }, 1);
      const cut = T.polished.clone(); cut.alphaMap = map; cut.transparent = true; cut.depthWrite = false; cut.roughness = 0.55; cut.color.multiplyScalar(tone); own.push(cut); add(name, g, cut).castShadow = false;
    };
    word('buckle, name', 1, 12.9, 3.6, [{ text: 'HAMILTON', set: GLYPH, h: 1.5 * k0, wide: 1.35, y: 1.65, pen: 0.17, starts: [0, 2.6, 5, 7.95, 8.8, 9.75, 12, 13.95] }], 0.42);
    if (model.case !== 'pvd') word('buckle, inside', -1, 12.9, 4.2, [{ text: 'STAINLESS STEEL', set: PLAIN, h: 1.3 * k0, y: 0.85, gap: 0.2, pen: 0.2 }, { text: 'FH0526  428', set: PLAIN, h: 1.3 * k0, y: 2.55, gap: 0.2, pen: 0.2 }], 0.8);
    report.buckle = { triangles: group.children.reduce((t, m) => t + m.geometry.index.count / 3, 0), wide: +(2 * armOut(CORNER)).toFixed(1) };
    return { group, dispose: () => { for (const x of own) x.dispose(); } };
  }
  return { buildBuckle };
};
