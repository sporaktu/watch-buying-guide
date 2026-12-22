// The 6190 Commando's dial: a gloss black enamel disc with a printed minute track and words in cold white, and on it the
// lume, standing up in blocks with rounded edges: twelve numerals, four bars and the two dots beside the 12 bar.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, merge, polyArea, polyNormals } from '../../kit/geo.js';
import { D, DIAL } from './dims.js';
import { NUMERALS, barPath, figure, points } from './numerals.js';

const UNDER_WALL = 0.2;      // the disc runs this far under the bezel's wall, so that no light shows round it
const SINK = 0.02;           // the lume's foot goes this far into the enamel
const PRINT = 0.025;         // height of the printed track over the enamel [E]
const ROUND = 0.15;          // how far in from its edge a numeral goes on rising [R: film, frames-2/f-008.jpg]...
const RISE = 0.13;           // ...and by how much, over an upright side
const STEPS = 6;             // strips across that rounding

/** How far in from each point of an outline another part of it is as near: rounding must stop there, or it would fold. */
function reach(loops) {
  const all = loops.map(p => ({ p, n: polyNormals(p) }));
  return all.map(({ p, n }) => p.map(([x, y], i) => {
    let best = Infinity;
    for (const o of all) for (let j = 0; j < o.p.length; j++) {
      const dx = o.p[j][0] - x, dy = o.p[j][1] - y, in_ = -(dx * n[i][0] + dy * n[i][1]);
      if (in_ > 1e-6 && dx * dx + dy * dy > 1e-8) best = Math.min(best, (dx * dx + dy * dy) / (2 * in_));
    }
    return best;
  }));
}

/** A block of lume on a figure's outlines (the outside, then its counters): an upright side, a rounded edge, a flat top. */
function block(loops, x0, y0, { round = ROUND, rise = RISE, z1 = D.lumeTop } = {}) {
  const rims = loops.map((p, i) => (polyArea(p) > 0) === (i === 0) ? p : p.slice().reverse());
  const P = [], N = [], idx = [], far = reach(rims), zs = z1 - rise, tops = [];
  rims.forEach((rim, l) => {
    const n = rim.length, nor = polyNormals(rim), first = P.length / 3;
    const row = (put) => rim.forEach((p, i) => { const [x, y, z, a, b, c] = put(p, nor[i], far[l][i]); P.push(x0 + x, y0 + y, z); N.push(a, b, c); });
    row((p, m) => [p[0], p[1], D.dialZ - SINK, m[0], m[1], 0]);
    for (let s = 0; s <= STEPS; s++) {
      row((p, m, most) => {
        const d = Math.min(round * (1 - Math.cos(s / STEPS * Math.PI / 2)), most * 0.96), c = 1 - d / round, sn = Math.sqrt(1 - c * c);
        const h = Math.hypot(c * rise, sn * round);
        return [p[0] - m[0] * d, p[1] - m[1] * d, zs + rise * sn, m[0] * c * rise / h, m[1] * c * rise / h, sn * round / h];
      });
    }
    for (let s = 0; s <= STEPS; s++) for (let i = 0; i < n; i++) {
      const a = first + s * n + i, b = first + s * n + (i + 1) % n;
      idx.push(a, b, b + n, a, b + n, a + n);
    }
    tops.push({ first: first + (STEPS + 1) * n, n });
  });
  const flat = tops.map(t => Array.from({ length: t.n }, (_, i) => new THREE.Vector2(P[(t.first + i) * 3], P[(t.first + i) * 3 + 1])));
  const all = tops.flatMap(t => Array.from({ length: t.n }, (_, i) => t.first + i));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat[0], flat.slice(1))) {
    const [A, B, C] = [all[a], all[b], all[c]], at = (i, k) => P[i * 3 + k];
    const up = (at(B, 0) - at(A, 0)) * (at(C, 1) - at(A, 1)) - (at(C, 0) - at(A, 0)) * (at(B, 1) - at(A, 1)) > 0;
    idx.push(A, up ? B : C, up ? C : B);
  }
  return solid(P, N, idx);
}

function solid(P, N, idx) {
  const g = new THREE.BufferGeometry(), U = new Float32Array(P.length / 3 * 2);
  for (let i = 0; i < U.length / 2; i++) { U[i * 2] = P[i * 3]; U[i * 2 + 1] = P[i * 3 + 1]; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** The printed track: 48 short ticks and 8 long ones (the bars and dots take the other four places). */
function track() {
  const P = [], N = [], idx = [], z0 = D.dialZ - 0.01, z1 = D.dialZ + PRINT;
  for (let m = 0; m < 60; m++) {
    if (m % 15 === 0) continue;
    const { r0, r1, width } = m % 5 ? DIAL.minutes : DIAL.fives, a = m / 60 * TAU, s = Math.sin(a), c = Math.cos(a), h = width / 2, e = 0.012;
    const at = (x, y, z) => { P.push(x * c + y * s, -x * s + y * c, z); N.push(0, 0, 1); };
    const first = P.length / 3;
    for (const [k, z] of [[0, z0], [e, z1]]) { at(-h + k, r0 + k, z); at(h - k, r0 + k, z); at(h - k, r1 - k, z); at(-h + k, r1 - k, z); }
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(first + i, first + j, first + 4 + j, first + i, first + 4 + j, first + 4 + i); }
    idx.push(first + 4, first + 5, first + 6, first + 4, first + 6, first + 7);
  }
  return solid(P, N, idx);
}

export function buildDial({ F, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const add = (g, m, name, cast = true) => {
    const o = new THREE.Mesh(g, m);
    o.name = name; o.castShadow = cast; o.receiveShadow = true;
    group.add(o);
  };
  const R = D.dialR + UNDER_WALL, z = D.dialZ;
  add(lathe([[[0, z - 0.4], [R, z - 0.4]], [[R, z - 0.4], [R, z]], [[R, z], [D.dialR * 0.66, z], [D.dialR * 0.33, z], [0, z]]], { segs: 128 }), F.dial, 'enamel');
  add(track(), F.print, 'minute track', false);

  const lume = [];
  for (const { at } of NUMERALS) for (const [name, x, y] of at) lume.push(block(figure(name), x, y));
  const { bars, dots } = DIAL, square = { round: 0.05, rise: 0.05 };
  for (const [sx, sy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const r1 = sy < 0 ? bars.r1Six : bars.r1, long = r1 - bars.r0, r = (r1 + bars.r0) / 2;
    lume.push(block([points(barPath(sx ? long : bars.width, sx ? bars.width : long, 0.04))], sx * r, sy * r, square));
  }
  for (const s of [-1, 1]) lume.push(block([points(barPath(2 * dots.r, 2 * dots.r, dots.r - 1e-4))], s * dots.x, dots.y, { round: 0.1, rise: 0.08 }));
  add(merge(lume), F.lume, 'lume');

  if (!F.lume.userData.lume) report.warnings.push('dial: the lume does not glow');
  return { group };
}
