// The dial, in any of its faces (faces.js): the plate with its print, applied markers and coronet. The rehaut round it is rehaut.js.
// - The plate is one flat ring. The first reference's gloss green is a painted canvas: the same painter runs twice, for colour and for
//   height and gloss. Every other dial is given the colours of Rolex's own pictures by a shader (families/rolex-sunray.js), and its canvas is
//   a plan of where the print stands and where the markers shade the ground.
//   Every letter is this family's own drawing (print.js), stretched to the extents measured on the maker's picture of its size.
// - Markers are swept bevelled frames of white gold round sunk lume pads. The coronet is inflated from its outline.
// - A gloss lacquer reflects the markers by a trick: a mirrored copy lies under the plate, which lets a little of it through,
//   more of it at a low angle. Studio reflections come from the clear coat as usual.
// - A stated trick, as on the bezel and hands: the white gold here mirrors a small room of its own, because the kit's studio
//   is mostly dim walls and turns it grey. The frames' end bevels are toned a little darker.
import * as THREE from '../../vendor/three.module.js';
import { DEG } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { grain } from './finish.js';
import { FACES } from './faces.js';
import { coronetOutline, drawCoronet } from './coronet.js';
import { serif, sans } from './print.js';
import { paintMosaic } from './mosaic.js';
import { SENT, sent, seenPlate, sunrayGround } from '../rolex-sunray.js';

/** The part file for one size of the Oyster Perpetual (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;
  const SHEEN = '0.030';         // the most light the lacquer's clear coat may add, linear (the green itself is about 0.16)
  const HALF = D.dialR + 0.22;   // half the painted canvas, mm: the plate runs on under the rehaut
  const HOLE = 0.85;             // hidden by the hands' lowest disc

  // ---------------------------------------------------------------------------------------------------------------- print
  // Left and right edge of every letter, mm, measured on the maker's front picture; ~ marks one hidden there by the seconds
  // hand and set from its neighbours.
  const ROLEX = size.own('dial', 'ROLEX', { y0: 6.345, cap: 0.835, at: { R: [-2.79, -1.73], O: [-1.57, -0.58], L: [-0.36, 0.49], E: [0.67, 1.61], X: [1.75, 2.8] } });
  const LINES = size.own('dial', 'LINES', [
    { text: 'OYSTERPERPETUAL', y0: 5.425, cap: 0.65, w: 0.116, at: [[-5.08, -4.5], [-4.47, -3.85], [-3.79, -3.18], [-3.09, -2.54], [-2.45, -1.9], [-1.79, -1.2],
      [-0.78, -0.15], [-0.1, 0.42], [0.54, 1.14], [1.23, 1.85], [1.91, 2.46], [2.53, 3.1], [3.14, 3.78], [3.82, 4.52], [4.63, 5.11]] },
    { text: 'SUPERLATIVECHRONOMETER', y0: -6.365, cap: 0.59, w: 0.076, at: [[-4.77, -4.38], [-4.33, -3.96], [-3.87, -3.5], [-3.46, -3.11], [-3.0, -2.62], [-2.56, -2.25],
      [-2.21, -1.8], [-1.82, -1.44], [-1.37, -1.26], [-1.2, -0.8] /* ~ */, [-0.71, -0.36] /* ~ */,
      [-0.08, 0.27], [0.36, 0.75], [0.82, 1.19], [1.26, 1.63], [1.72, 2.11], [2.18, 2.57], [2.64, 3.1], [3.17, 3.52], [3.58, 3.93], [4.0, 4.33], [4.44, 4.81]] },
    { text: 'OFFICIALLYCERTIFIED', y0: -7.125, cap: 0.59, w: 0.076, at: [[-3.66, -3.29], [-3.2, -2.87], [-2.78, -2.46], [-2.37, -2.26], [-2.17, -1.82], [-1.73, -1.62], [-1.56, -1.12],
      [-1.05, -0.73] /* ~ */, [-0.66, -0.37], [-0.33, 0.04], [0.31, 0.68], [0.77, 1.1], [1.21, 1.58], [1.62, 1.97], [2.04, 2.15], [2.24, 2.56], [2.65, 2.76], [2.87, 3.2], [3.31, 3.68]] },
  ]);
  // SWISS and MADE follow the edge with their feet outward: x of each letter's left and right edge along the foot circle
  const EDGE = size.own('dial', 'EDGE', { r: 14.965, cap: 0.345, w: 0.066, text: 'SWISSMADE',
    at: [[-2.66, -2.24], [-2.22, -1.68], [-1.65, -1.56], [-1.5, -1.13], [-1.09, -0.71], [0.73, 1.22], [1.28, 1.76], [1.8, 2.24], [2.31, 2.66]] });
  const EDGE_CORONET = size.own('dial', 'EDGE_CORONET', { y: -14.795, h: 0.655, w: 0.71 });
  // the dials of the hundred years: their larger ROLEX and what they have at 6
  const ROLEX_100 = size.own('dial', 'ROLEX_100', ROLEX), EDGE_100 = size.own('dial', 'EDGE_100', EDGE);
  const STROKE = size.own('dial', 'STROKE', { w: 0.16, round: true });     // the minute strokes; the current dials' have square ends
  const PRINTED = Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5 && (i < 29 || i > 31));

  /** The strokes, the text and what stands at 6, in the ink that is set. big: the ink of the hundred years' ROLEX. */
  function paintPrint(x, { big, round = STROKE.round } = {}) {
    x.lineCap = round ? 'round' : 'butt';
    x.lineWidth = STROKE.w;
    const cap = round ? STROKE.w / 2 : 0;
    for (const i of PRINTED) {
      const a = i * 6 * DEG, s = Math.sin(a), c = Math.cos(a), r0 = D.trackR0 + cap, r1 = D.trackR1 - cap;
      x.beginPath(); x.moveTo(r0 * s, r0 * c); x.lineTo(r1 * s, r1 * c); x.stroke();
    }
    x.lineCap = 'round';
    const E = big ? EDGE_100 : EDGE, name = big ? ROLEX_100 : ROLEX, ink = x.fillStyle;
    if (big) x.fillStyle = x.strokeStyle = big;
    for (const ch of 'ROLEX') serif(x, ch, ...name.at[ch], name.y0, name.cap);
    if (big) x.fillStyle = x.strokeStyle = ink;
    for (const L of LINES) [...L.text].forEach((ch, i) => sans(x, ch, ...L.at[i], L.y0, L.cap, L.w));
    [...E.text].forEach((ch, i) => {
      const [a, b] = E.at[i], t = Math.asin((a + b) / 2 / E.r), half = (b - a) / 2;
      x.save(); x.rotate(t); x.translate(0, -E.r); sans(x, ch, -half, half, 0, E.cap, E.w); x.restore();
    });
    if (!big) drawCoronet(x, 0, EDGE_CORONET.y, EDGE_CORONET.h, { w: EDGE_CORONET.w });
  }
  function paintDial(x, ground, ink) {
    x.fillStyle = ground; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    x.fillStyle = ink; x.strokeStyle = ink;
    paintPrint(x);
  }
  /**
   * The other dials' plan, one thing to a channel, 255 for none of it: red the print, green the shade round what stands on the dial, blue the
   * print of a second colour.
   */
  const SHADE = [[0.12, 0.02, 0.6], [0.42, 0.13, 0.3]];         // [E] blur, drop and strength of the two shades round a marker
  function paintPlan(x, k, face) {
    x.fillStyle = '#fff'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    x.globalCompositeOperation = 'multiply';
    const rim = x.createRadialGradient(0, 0, D.dialR - 0.3, 0, 0, D.dialR);
    rim.addColorStop(0, 'rgba(255,0,255,0)'); rim.addColorStop(0.6, 'rgba(255,0,255,0.03)'); rim.addColorStop(1, 'rgba(255,0,255,0.2)');
    x.fillStyle = rim; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    for (const [blur, dy, alpha] of SHADE) {
      x.save();
      x.shadowColor = `rgba(255,0,255,${alpha})`; x.shadowBlur = blur * k; x.shadowOffsetY = dy * k;
      x.fillStyle = '#ff00ff';
      for (const { deg, r, side, w, len } of BATONS) { x.save(); x.rotate(-deg * DEG); x.fillRect(side - w / 2 + 0.02, r - len / 2 + 0.02, w - 0.04, len - 0.04); x.restore(); }
      drawCoronet(x, 0, CREST.y, CREST.h);
      x.restore();
    }
    x.fillStyle = x.strokeStyle = '#00ffff';
    paintPrint(x, { big: face.hundred && '#00ff00', round: STROKE.round || face.finish !== 'lacquer' });     // on the brushed dials and the mosaic the strokes end round [R]
    x.globalCompositeOperation = 'source-over';
  }

  // ------------------------------------------------------------------------------------------------------------- geometry
  /** Collects triangles with given normals and turns each to face the way its normals point. */
  function mesher() {
    const P = [], N = [], C = [], I = [];
    let shade = 1;
    const v = (p, n) => { C.push(shade, shade, shade); const l = Math.hypot(n[0], n[1], n[2]) || 1; P.push(p[0], p[1], p[2]); N.push(n[0] / l, n[1] / l, n[2] / l); return P.length / 3 - 1; };
    const tri = (a, b, c) => {
      const at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];
      const p = at(P, a), q = at(P, b), r = at(P, c), n = [0, 1, 2].map(k => N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]);
      const u = q.map((e, k) => e - p[k]), w = r.map((e, k) => e - p[k]);
      const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (Math.hypot(...f) < 1e-10) return;
      if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0) I.push(a, c, b); else I.push(a, b, c);
    };
    return { v, tri, tone: (t) => { shade = t; }, quad: (a, b, c, d) => { tri(a, b, c); tri(a, c, d); },
      get tris() { return I.length / 3; }, get top() { let t = -1e9; for (let i = 2; i < P.length; i += 3) t = Math.max(t, P[i]); return t; },
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        g.setIndex(I);
        return g;
      } };
  }

  /** A box outline w by h: at(d) gives its points d further in, each with its outward normal. r = 0 keeps sharp corners. */
  function boxOutline(w, h, r = 0, steps = 6) {
    return (d) => {
      const out = [], a = w / 2 - d, b = h / 2 - d, q = Math.max(0, r - d), n = r > 0 ? steps : 1;
      for (let k = 0; k < 4; k++) {
        const sx = k === 0 || k === 3 ? 1 : -1, sy = k < 2 ? 1 : -1;
        for (let i = 0; i <= n; i++) {
          const t = (k + i / n) * 90 * DEG, c = Math.cos(t), s = Math.sin(t);
          out.push([sx * (a - q) + q * c, sy * (b - q) + q * s, c, s]);
        }
      }
      return out;
    };
  }
  /** Sweep a profile round an outline. Profile points: [inset, height, tilt], tilt 0 = facing out, 90 = facing up. */
  function sweep(m, put, outline, profile) {
    const rows = profile.map(([d, z, tilt]) => outline(d).map(([x, y, nx, ny]) => {
      const c = Math.cos(tilt * DEG), s = Math.sin(tilt * DEG);
      return m.v(...put([x, y, z], [nx * c, ny * c, s]));
    }));
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i], n = a.length;
      for (let j = 0; j < n; j++) m.quad(a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]);
    }
  }
  /** Flat ring facing up between two outlines (the inner optional). */
  function flat(m, put, outer, inner, z) {
    const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
    const dedupe = (l) => l.filter((p, i) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
    const o = dedupe(outer), h = inner ? dedupe(inner) : [];
    const ids = [...o, ...h].map(p => m.v(...put([p[0], p[1], z], [0, 0, 1])));
    for (const f of THREE.ShapeUtils.triangulateShape(V(o), h.length ? [V(h)] : [])) m.tri(ids[f[0]], ids[f[1]], ids[f[2]]);
  }
  /** Placement at `deg` clockwise from 12, `r` out, `side` along the edge; +y of the shape points outward. */
  const putAt = (deg, r, side = 0) => {
    const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
    return ([x, y, z], [a, b, n]) => [[(x + side) * c + (y + r) * s, -(x + side) * s + (y + r) * c, z + D.dialZ], [a * c + b * s, -a * s + b * c, n]];
  };

  const TOP = D.markerTop - D.dialZ;
  const LUME_Z = TOP - 0.065;   // the lume's height
  // w: a single one's width, pair: of each at 3, 6 and 9. bevel: how wide its long sides are bevelled, end: its two ends; rim and rimEnd: the flat
  // frame left round the lume's opening, whose corners are round. tilt: how far those bevels look up, long and end; tone: how light the
  // ends and the frame are beside the long sides. The first reference's are bevelled all round.
  const BATON = size.own('dial', 'BATON', { w: 1.28, pair: 1.29, bevel: 0.12, end: 0.12, rim: 0.085, rimEnd: 0.085, round: 0.1, drop: 0.13, tilt: [47, 72], tone: [0.55, 0.72] });
  /** Every baton of the dial: its hour's direction, the middle of its length and how far it stands to the side, its width and length. */
  const BATONS = [];
  for (let h = 1; h < 12; h++) {
    if (h % 3 === 0) {
      const w = BATON.pair, len = D.doubleR1 - D.doubleR0, mid = (D.doubleR0 + D.doubleR1) / 2;
      for (const side of [-w / 2, w / 2]) BATONS.push({ deg: h * 30, r: mid, side, w, len });
    } else BATONS.push({ deg: h * 30, r: (D.batonR0 + D.batonR1) / 2, side: 0, w: BATON.w, len: D.batonR1 - D.batonR0 });
  }
  function baton(gold, lume, put, w, len) {
    const box = boxOutline(w, len), foot = TOP - BATON.drop, { bevel, end: nip } = BATON, [END_TONE, RIM_TONE] = BATON.tone;
    gold.tone(0.8);
    sweep(gold, put, box, [[0, -0.05, 0], [0, foot, 0]]);
    // the four bevels: the long sides shade as they lie, the ends as if lower, so they stay light grey whichever way they point
    const lo = box(0), hi = boxOutline(w - 2 * bevel, len - 2 * nip)(0);
    for (let k = 0; k < 8; k += 2) {
      const a = lo[k + 1], b = lo[(k + 2) % 8], c = hi[(k + 2) % 8], d = hi[k + 1], end = Math.abs(a[1] - b[1]) < 1e-6;
      const nx = end ? 0 : Math.sign(a[0]), ny = end ? Math.sign(a[1]) : 0, t = BATON.tilt[end ? 1 : 0] * DEG;
      gold.tone(end ? END_TONE : 1);
      const v = (q, z) => gold.v(...put([q[0], q[1], z], [nx * Math.cos(t), ny * Math.cos(t), Math.sin(t)]));
      gold.quad(v(a, foot), v(b, foot), v(c, TOP), v(d, TOP));
    }
    const hole = boxOutline(w - 2 * (bevel + BATON.rim), len - 2 * (nip + BATON.rimEnd), BATON.round, 6);
    gold.tone(RIM_TONE);
    flat(gold, put, hi, hole(0), TOP);
    sweep(gold, put, hole, [[0, TOP, 90], [0.008, TOP - 0.006, 100], [0.02, TOP - 0.03, 110], [0.026, LUME_Z - 0.03, 120]]);
    gold.tone(1);
    // the pad, greyer where the frame shades it
    const rows = [[-0.01, 0.5], [0.035, 0.68], [0.075, 0.93], [0.11, 1]].map(([d, t]) => { lume.tone(t); return hole(d).map(q => lume.v(...put([q[0], q[1], LUME_Z], [0, 0, 1]))); });
    for (let i = 1; i < rows.length; i++) for (let j = 0, n = rows[i].length; j < n; j++) lume.quad(rows[i - 1][j], rows[i - 1][(j + 1) % n], rows[i][(j + 1) % n], rows[i][j]);
    flat(lume, put, hole(0.11), null, LUME_Z);
  }
  /** A square pip: a very low pyramid with round corners, frosted. */
  const PIP = size.own('dial', 'PIP', { side: 0.8, round: 0.13 });
  function pip(m, put) {
    const o = boxOutline(PIP.side, PIP.side, PIP.round, 6), wall = 0.06, peak = 0.15, tilt = Math.atan2(PIP.side / 2 - 0.04, peak - wall) / DEG;
    sweep(m, put, o, [[0, -0.05, 0], [0, wall - 0.03, 0], [0.012, wall - 0.01, 40], [0.04, wall, tilt]]);
    const ring = o(0.04), n = ring.length, s = Math.sin(tilt * DEG), c = Math.cos(tilt * DEG);
    const at = (p, z) => put([p[0], p[1], z], [p[2] * c, p[3] * c, s]);
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n], l = Math.hypot(a[2] + b[2], a[3] + b[3]);
      m.tri(m.v(...at(a, wall)), m.v(...at(b, wall)), m.v(...at([0, 0, (a[2] + b[2]) / l, (a[3] + b[3]) / l], peak)));
    }
  }

  // --------------------------------------------------------------------------------------------------------------- rooms
  const step = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  /** White ahead of the watch; round its horizon white on one side of a line and black on the other, so of a frame's two
   *  long bevels one is white and one black whichever hour it stands at. h: toward the bright side, z: toward the viewer. */
  const goldLight = (x, y, z) => {
    const h = x * Math.cos(105 * DEG) + y * Math.sin(105 * DEG);
    const side = 0.02 + 1.25 * step(-0.12, 0.12, h);
    const ahead = 0.92 + 0.35 * h;
    return z < -0.3 ? 0.35 : Math.max(0.01, side + (ahead - side) * step(0.3, 0.62, z));
  };
  /**
   * The applied coronet, pillowed. On a fine grid, u solves lap(u) = -1 inside the outline with u = 0 on it, and sqrt(2u) is
   * a half-round over a prong and a dome over a ball; tanh flattens the broad foot. The rim is cut where the signed distance
   * to the outline is zero, and a wall drops from it to the plate.
   */
  const CREST = size.own('dial', 'CREST', { h: 3.71, y: 11.855 });   // the coronet's height, and where its middle stands
  function coronet(m, h, cy) {
    const { body, hole } = coronetOutline(h, 0, 0, { nBall: 26, nOval: 60 });
    const segs = [body, hole].flatMap(p => p.map((a, i) => [a, p[(i + 1) % p.length]]));
    const step = 0.027, x0 = -1.8, y0 = -h / 2 - 0.08, nx = Math.ceil(3.6 / step) + 1, ny = Math.ceil((h + 0.16) / step) + 1;
    const sd = new Float64Array(nx * ny), u = new Float64Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const px = x0 + i * step, py = y0 + j * step;
      let best = 1e9, inside = false;
      for (const [a, b] of segs) {
        const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        best = Math.min(best, (px - a[0] - t * dx) ** 2 + (py - a[1] - t * dy) ** 2);
        if ((a[1] > py) !== (b[1] > py) && px < a[0] + (py - a[1]) / dy * dx) inside = !inside;
      }
      const d = Math.sqrt(best);
      sd[j * nx + i] = (inside ? 1 : -1) * Math.max(d, 1e-4);
    }
    const near = [1, -1, nx, -nx];
    const inner = []; sd.forEach((d, k) => { if (d > 0) inner.push(k); });
    const ratio = (k, q) => Math.max(-4, sd[q] / sd[k]);   // the value just outside, carried through zero at the rim
    for (let it = 0; it < 260; it++) for (const k of inner) {
      let sum = step * step, diag = 4;
      for (const o of near) { const q = k + o; if (sd[q] > 0) sum += u[q]; else diag -= ratio(k, q); }
      u[k] += 1.6 * (sum / diag - u[k]);
    }
    const FOOT = 0.08, RISE = 0.2, SOFT = 0.2, EASE = 0.05;   // EASE keeps the flank from starting upright
    const s = (k) => Math.sqrt(Math.max(0, 2 * u[k]) + EASE * EASE), height = (v) => FOOT + RISE * Math.tanh((v - EASE) / SOFT);
    const val = (k, q) => (sd[q] > 0 ? u[q] : u[k] * ratio(k, q));
    const put = ([x, y, z], n) => [[x, y + cy, z + D.dialZ], n];
    const xy = (k) => [x0 + (k % nx) * step, y0 + Math.floor(k / nx) * step];
    const node = new Map(), cut = new Map();
    const vNode = (k) => {
      if (!node.has(k)) {
        const v = s(k), dh = RISE / SOFT * (1 - Math.tanh((v - EASE) / SOFT) ** 2) / v;
        const gx = (val(k, k + 1) - val(k, k - 1)) / (2 * step) * dh, gy = (val(k, k + nx) - val(k, k - nx)) / (2 * step) * dh;
        const [px, py] = xy(k);
        node.set(k, m.v(...put([px, py, height(s(k))], [-gx, -gy, 1])));
      }
      return node.get(k);
    };
    const outward = (k) => [sd[k - 1] - sd[k + 1], sd[k - nx] - sd[k + nx]];
    const vCut = (a, b) => {
      const id = Math.min(a, b) * 4 + (Math.abs(a - b) === 1 ? 0 : 1);
      if (!cut.has(id)) {
        const t = sd[a] / (sd[a] - sd[b]), p = xy(a), q = xy(b), na = outward(a), nb = outward(b);
        const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, gx = na[0] * (1 - t) + nb[0] * t, gy = na[1] * (1 - t) + nb[1] * t, l = Math.hypot(gx, gy) || 1;
        const n = [gx / l, gy / l, 0];
        cut.set(id, { rim: m.v(...put([x, y, FOOT], [n[0], n[1], 0.7])), up: m.v(...put([x, y, FOOT], n)), low: m.v(...put([x, y, -0.05], n)) });
      }
      return cut.get(id);
    };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const k = j * nx + i, c = [k, k + 1, k + 1 + nx, k + nx], ins = c.map(q => sd[q] > 0);
      if (!ins.some(Boolean)) continue;
      const poly = [], cuts = [];
      for (let e = 0; e < 4; e++) {
        const a = c[e], b = c[(e + 1) % 4];
        if (ins[e]) poly.push(vNode(a));
        if (ins[e] !== ins[(e + 1) % 4]) { const v = ins[e] ? vCut(a, b) : vCut(b, a); poly.push(v.rim); cuts.push(v); }
      }
      for (let e = 1; e < poly.length - 1; e++) m.tri(poly[0], poly[e], poly[e + 1]);
      if (cuts.length === 2) m.quad(cuts[0].up, cuts[1].up, cuts[1].low, cuts[0].low);
    }
  }

  // -------------------------------------------------------------------------------------------------------------- plates
  /** A canvas in the dial's millimetres, painted by paint(x, k) (k: its dots to a mm), as a texture. */
  function canvas(M, dots, paint, colour) {
    const { c, x, k } = mmCanvas(dots, HALF);
    paint(x, k);
    const t = new THREE.CanvasTexture(c); t.anisotropy = M.maxAniso; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // How much of the mirrored markers comes through a gloss lacquer: a few hundredths square on, more towards a low angle.
  const MIRROR = (sh, low = '0.05', more = '0.45') => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      `diffuseColor.a = 1.0 - (${low} + ${more} * pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.5));\n#include <opaque_fragment>`);
  };

  /** The first reference's gloss green. */
  function glossPlate({ M, F, face, dots }) {
    // the studio lights a matt body brighter than the maker's picture shows it, so the green is painted darker by this much
    const ground = `#${new THREE.Color(face.ground).multiplyScalar(0.74).getHexString()}`;
    const map = canvas(M, dots, (x) => paintDial(x, ground, face.print), true);
    const surface = canvas(M, 2048, (x) => paintDial(x, 'rgb(0,140,0)', 'rgb(255,120,0)'));   // red: height, green: roughness
    const lacquer = F.lacquer.clone();
    Object.assign(lacquer, { map, bumpMap: surface, bumpScale: 1.2, roughnessMap: surface, roughness: 1, transparent: true, envMapIntensity: 0.4, specularIntensity: 0.1, clearcoatRoughness: 0.2 });
    // The clear coat's reflections (room and lamps together) are held under SHEEN, softly: left alone they reach many times
    // the green's own light at a low angle and wash the whole dial out to pale grey green. Weak ones pass unchanged.
    lacquer.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 coat = (clearcoatSpecularDirect + clearcoatSpecularIndirect) * material.clearcoat;
          float hold = ${SHEEN} / (${SHEEN} + max(coat.r, max(coat.g, coat.b)));
          clearcoatSpecularDirect *= hold; clearcoatSpecularIndirect *= hold; }`);
      MIRROR(sh);
    };
    return { lacquer, floor: new THREE.Color(face.ground) };
  }

  // The shadow the bezel's edge throws on the dial, a sickle from 10 to 1: a circle a little wider than the crystal, moved off the middle. [R] twelve
  // fronts, within 0.01 mm; what the ground keeps of its light in it, and how soft its edge is, differ with the lacquer.
  const RIM = size.own('dial', 'RIM', { r: 17.29, high: 3, key: 'vec3( -0.2740, 0.5963, 0.5714 )' });
  const RIM_ON = {
    lacquer: { soft: 0.03, ground: 0.53, ink: 0.43 }, matt: { soft: 0.1, ground: 0.77, ink: 0.6 }, sunray: { soft: 0.12, ground: 0.55, ink: 0.6 }, mosaic: { soft: 0.03, ground: 0.6, ink: 0.6 },
  };
  /** groundAt() of rolex-sunray.js for a lacquer: one colour, lighter toward the lamp, with the fine grain of a matt one. */
  const lacquerGround = (matt) => `uniform vec3 uGround; uniform float uFall;${matt ? `
    float grit( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 43.7 ); }
    float grain( vec2 p ) {
      vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
      return mix( mix( grit( i ), grit( i + vec2( 1, 0 ) ), f.x ), mix( grit( i + vec2( 0, 1 ) ), grit( i + vec2( 1, 1 ) ), f.x ), f.y ) - 0.5;
    }` : ''}
    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
      float tone = max( 0.15, 1.0 + uFall * dot( lamp.xy, at ) / ${(0.866 * D.dialR).toFixed(3)} );${matt ? `
      vec2 q = ( at + 40.0 ) * 22.0;                                                        // [R] specks of about 0.05 mm
      tone *= 1.0 + 0.14 * grain( q ) * ( 1.0 - smoothstep( 0.35, 0.9, length( fwidth( q ) ) * 0.7071 ) );` : ''}
      return uGround * tone;
    }`;
  // The studio's lamps are warm: a dial that is lit by them would come out yellower than it is named.
  const COOL = new THREE.Color(0.985, 1.02, 1.06);

  /** Every other dial. */
  function plateSeen({ M, F, face, dots }) {
    const plan = canvas(M, dots, (x, k) => paintPlan(x, k, face)), colour = (hex) => ({ value: new THREE.Color(hex) });
    const uniforms = { uInk: { value: sent(face.print) } }, sunray = face.finish === 'sunray', dark = new THREE.Color(face.print).g < 0.2;
    let glsl, own = null;
    if (sunray) { glsl = sunrayGround(D.dialR); Object.assign(uniforms, { uDark: colour(face.dark), uPale: colour(face.pale), uFan: { value: face.fan } }); }
    else if (face.finish === 'mosaic') {
      own = canvas(M, dots, (x) => paintMosaic(x, (D.dialR + 0.15) / 6, size.own('dial', 'INKS', {})), true);     // [R] twelve squares across the whole plate
      uniforms.uPicture = { value: own };
      glsl = `uniform sampler2D uPicture;\n    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) { return texture2D( uPicture, at / ${(2 * HALF).toFixed(4)} + 0.5, - 0.5 ).rgb; }`;
    } else { glsl = lacquerGround(face.matt); Object.assign(uniforms, { uGround: colour(face.ground), uFall: { value: face.fall || 0 } }); }
    if (face.hundred) uniforms.uBig = { value: sent(face.hundred) };
    const m = F.lacquer.clone();
    const kind = [face.finish, face.matt ? 'matt' : '', face.mirror ? 'mirror' : '', face.hundred ? 'hundred' : ''].join(' ');
    seenPlate(m, {
      map: plan, sunray, dark, half: HALF, dialZ: D.dialZ, key: `op dial ${D.dialR}`,
      ground: { name: kind, uniforms, glsl: `uniform vec3 uInk;\n${face.hundred ? 'uniform vec3 uBig;\n' : ''}${SENT}\n${glsl}\n` },
      rim: { ...RIM, ...RIM_ON[face.matt ? 'matt' : face.finish] }, ink: face.hundred ? 'mix( uBig, uInk, plan.b )' : 'uInk',
    });
    // the print stands a little proud: the plan's red falls from the ground to it
    Object.assign(m, { bumpMap: plan, bumpScale: -1, envMapIntensity: 0.6 });
    m.color.copy(COOL);
    if (face.mirror) {
      const seen = m.onBeforeCompile;
      m.transparent = true;
      m.onBeforeCompile = (sh, r) => { seen(sh, r); MIRROR(sh, '0.05', '0.3'); };
    }
    return { lacquer: m, floor: sent(face.ground), dispose: () => own && own.dispose() };
  }

  // --------------------------------------------------------------------------------------------------------------- build
  async function buildDial({ M, F, renderer, report, model }) {
    const face = size.own('faces', model.dial, FACES[model.dial]);
    const group = new THREE.Group();
    const began = performance.now();
    const add = (g, mat, name, { cast = false, receive = true } = {}) => {
      const o = new THREE.Mesh(g, mat); o.name = name; o.castShadow = cast; o.receiveShadow = receive; group.add(o); return o;
    };

    const dots = Math.min(4096, renderer.capabilities.maxTextureSize);
    const { lacquer, floor: below, dispose } = (face.finish === 'gloss' ? glossPlate : plateSeen)({ M, F, face, dots });
    const disc = new THREE.RingGeometry(HOLE, D.dialR + 0.2, 160, 1), p = disc.attributes.position, uv = disc.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF));
    const plate = add(disc, lacquer, 'plate');
    plate.position.z = D.dialZ;
    plate.renderOrder = -1;   // before the crystal, which is see-through too

    // markers, pips, coronet
    const gold = mesher(), lume = mesher(), pips = mesher();
    for (const { deg, r, side, w, len } of BATONS) baton(gold, lume, putAt(deg, r, side), w, len);
    for (let h = 0; h < 12; h++) if (h !== 6) pip(pips, putAt(h * 30, D.pipMid));
    coronet(gold, CREST.h, CREST.y);
    const goldGeo = gold.geometry(), lumeGeo = lume.geometry(), pipGeo = pips.geometry();
    const goldRoom = F.room('markers', goldLight, 192, 128);
    const metal = F.goldOf ? F.goldOf(face.metal) : F.gold, frame = metal.clone(), pad = grain(F.lume.clone());
    Object.assign(frame, { envMap: goldRoom.texture, envMapIntensity: 1, vertexColors: true });
    let frost;
    if (face.pips === 'metal' || new THREE.Color(face.pips).g > 0.5) {
      frost = (face.pips === 'metal' ? metal : F.gold).clone();
      Object.assign(frost, { envMap: goldRoom.texture, envMapIntensity: 0.95, roughness: 0.38 });
      frost.color.set(0xf6f6f4);
    } else frost = new THREE.MeshPhysicalMaterial({ color: face.pips, metalness: 0, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.25 });
    pad.color.set(0xeef2f7); pad.vertexColors = true;
    add(goldGeo, frame, 'markers', { cast: true });
    add(pipGeo, frost, 'pips', { cast: true });
    add(lumeGeo, pad, 'marker-lume');

    // their reflection in a gloss lacquer, on a dark floor
    if (lacquer.transparent) {
      const under = (g) => {
        const q = g.clone(), P = q.attributes.position, N = q.attributes.normal, ix = q.index;
        for (let i = 0; i < P.count; i++) { P.setZ(i, 2 * D.dialZ - P.getZ(i)); N.setZ(i, -N.getZ(i)); }
        for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
        return q;
      };
      const glint = new THREE.MeshBasicMaterial({ color: 0xc9cdcb }), glow = new THREE.MeshBasicMaterial({ color: 0xeef0ec });
      add(under(goldGeo), glint, 'markers-mirrored', { receive: false });
      add(under(pipGeo), glow, 'pips-mirrored', { receive: false });
      add(under(lumeGeo), glow, 'lume-mirrored', { receive: false });
      const floor = add(new THREE.CircleGeometry(D.dialR + 0.2, 96), new THREE.MeshBasicMaterial({ color: below }), 'floor', { receive: false });
      floor.position.z = D.dialZ - TOP - 0.05;
    }

    let triangles = 0;
    group.traverse(o => { if (o.geometry) triangles += o.geometry.index.count / 3; });
    report.dial = { triangles, calls: group.children.length, ms: Math.round(performance.now() - began), minuteMarks: PRINTED.length };
    if (PRINTED.length !== 46) report.warnings.push(`dial: ${PRINTED.length} minute marks, not 46`);
    if (gold.top > D.markerTop + 1e-4) report.warnings.push(`dial: markers reach ${gold.top.toFixed(3)}, over D.markerTop`);
    return { group, dispose };
  }

  return { buildDial };
};
