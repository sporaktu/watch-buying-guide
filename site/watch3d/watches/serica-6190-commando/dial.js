// The 6190 Commando's dial: a gloss black enamel disc with a printed minute track and words in cold white, and on it the
// lume, standing up in blocks with rounded edges: twelve numerals, four bars and the two dots beside the 12 bar.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, merge, polyArea, polyNormals } from '../../kit/geo.js';
import { D, DIAL } from './dims.js';
import { NUMERALS, barPath, figure, points } from './numerals.js';
import { strokes } from './words.js';

const UNDER_WALL = 0.2;      // the disc runs this far under the bezel's wall, so that no light shows round it
const SINK = 0.02;           // the lume's foot goes this far into the enamel
const PRINT = 0.025;         // height of the print over the enamel [E]
const FLARE = 0.012;         // width of the print's sloping edge, half of it outside the stroke's own width [E]
const ROUND = 0.15;          // how far in from its edge a numeral goes on rising [R: film, frames-2/f-008.jpg]...
const RISE = 0.13;           // ...and by how much, over an upright side
const STEPS = 6;             // strips across that rounding

/** How far in from each point of an outline another part of it is as near: rounding must stop there, or it would fold. */
function reach(loops) {
  const all = loops.map(p => ({ p, n: polyNormals(p) }));
  return all.map(({ p, n }) => p.map(([x, y], i) => {
    let best = Infinity;
    for (const o of all) {
      for (const q of o.p) {
        const dx = q[0] - x, dy = q[1] - y, deep = -(dx * n[i][0] + dy * n[i][1]), far = dx * dx + dy * dy;
        if (deep > 1e-6 && far > 1e-8) best = Math.min(best, far / (2 * deep));
      }
    }
    return best;
  }));
}

/** A mesh's data as it grows: points with their normals, and triangles. */
const start = () => ({ P: [], N: [], idx: [] });
const count = (m) => m.P.length / 3;
const put = (m, x, y, z, a = 0, b = 0, c = 1) => { m.P.push(x, y, z); m.N.push(a, b, c); };
const quad = (m, a, b, c, d) => { m.idx.push(a, b, c, a, c, d); };
function solid({ P, N, idx }) {
  const g = new THREE.BufferGeometry(), uv = [];
  for (let i = 0; i < P.length; i += 3) uv.push(P[i], P[i + 1]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** A block of lume on a figure's outlines (the outside, then its counters): an upright side, a rounded edge, a flat top. */
function block(loops, x0, y0, round = ROUND, rise = RISE) {
  const rims = loops.map((p, i) => ((polyArea(p) > 0) === (i === 0) ? p : p.slice().reverse()));
  const m = start(), far = reach(rims), z = D.lumeTop - rise, tops = [];
  rims.forEach((rim, l) => {
    const n = rim.length, nor = polyNormals(rim), first = count(m);
    rim.forEach(([x, y], i) => put(m, x0 + x, y0 + y, D.dialZ - SINK, nor[i][0], nor[i][1], 0));
    for (let s = 0; s <= STEPS; s++) {
      rim.forEach(([x, y], i) => {
        const [a, b] = nor[i], d = Math.min(round * (1 - Math.cos(s / STEPS * Math.PI / 2)), far[l][i] * 0.96);
        const c = 1 - d / round, up = Math.sqrt(1 - c * c), len = Math.hypot(c * rise, up * round);
        put(m, x0 + x - a * d, y0 + y - b * d, z + rise * up, a * c * rise / len, b * c * rise / len, up * round / len);
      });
    }
    for (let s = 0; s <= STEPS; s++) {
      for (let i = 0; i < n; i++) {
        const a = first + s * n + i, b = first + s * n + (i + 1) % n;
        quad(m, a, b, b + n, a + n);
      }
    }
    tops.push(Array.from({ length: n }, (_, i) => first + (STEPS + 1) * n + i));
  });
  const at = (i) => new THREE.Vector2(m.P[i * 3], m.P[i * 3 + 1]), flat = tops.map(t => t.map(at)), all = tops.flat();
  for (const t of THREE.ShapeUtils.triangulateShape(flat[0], flat.slice(1))) {
    const [a, b, c] = t.map(i => all[i]), up = at(b).sub(at(a)).cross(at(c).sub(at(a))) > 0;
    m.idx.push(a, up ? b : c, up ? c : b);
  }
  return solid(m);
}

/** A printed stroke from its left and right edges as points: a flat top and sloping sides. */
function ribbon(m, left, right) {
  const n = left.length, first = count(m);
  for (let i = 0; i < n; i++) {
    const l = left[i], r = right[i], k = FLARE / 2 / Math.hypot(l[0] - r[0], l[1] - r[1]);
    const a = (l[0] - r[0]) * k, b = (l[1] - r[1]) * k;
    put(m, l[0] - a, l[1] - b, D.dialZ + PRINT);
    put(m, r[0] + a, r[1] + b, D.dialZ + PRINT);
    put(m, l[0] + a, l[1] + b, D.dialZ - 0.01);
    put(m, r[0] - a, r[1] - b, D.dialZ - 0.01);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = first + i * 4, b = a + 4;
    quad(m, a, a + 1, b + 1, b);
    quad(m, a + 1, a + 3, b + 3, b + 1);
    quad(m, a + 2, a, b, b + 2);
  }
  const e = first + (n - 1) * 4;                              // both ends
  quad(m, first + 2, first + 3, first + 1, first);
  quad(m, e, e + 1, e + 3, e + 2);
}

/** The words. Strokes that cross end at one height and in one colour, so no join shows. */
function words(m) {
  for (const { w, at, level } of strokes()) {
    const n = at.length, ring = Math.hypot(at[0][0] - at[n - 1][0], at[0][1] - at[n - 1][1]) < 1e-6, left = [], right = [];
    const way = (i) => {
      const [[a, b], [c, d]] = [at[i], at[i + 1]], l = Math.hypot(c - a, d - b);
      return [(c - a) / l, (d - b) / l];
    };
    // the letters' own level, for strokes cut level: at the dial's foot it is square to the radius
    const [cx, cy] = at[0], foot = cy < -12 ? Math.atan2(-cx, -cy) : 0, side = [Math.cos(foot), -Math.sin(foot)];
    at.forEach(([x, y], i) => {
      const a = i ? way(i - 1) : ring ? way(n - 2) : way(0), b = i < n - 1 ? way(i) : ring ? way(0) : a;
      let [u, v] = [-(a[1] + b[1]), a[0] + b[0]], out = Math.min(1.5, 2 / Math.hypot(u, v));    // no long spikes at corners
      if (level) {
        const across = side[0] * -a[1] + side[1] * a[0];
        [u, v] = [side[0] * Math.sign(across), side[1] * Math.sign(across)];
        out = 1 / Math.abs(across);
      }
      const k = w / 2 * out / Math.hypot(u, v);
      left.push([x + u * k, y + v * k]);
      right.push([x - u * k, y - v * k]);
    });
    ribbon(m, left, right);
  }
}

/** The minute track: 46 short ticks and 8 long ones. The bars stand in the other four places, the dots at 59 and 1. */
function track(m) {
  for (let i = 0; i < 60; i++) {
    if (i % 15 === 0 || i === 1 || i === 59) continue;
    const { r0, r1, width } = i % 5 ? DIAL.minutes : DIAL.fives, s = Math.sin(i / 60 * TAU), c = Math.cos(i / 60 * TAU);
    const at = (x, y) => [x * c + y * s, y * c - x * s];
    ribbon(m, [at(-width / 2, r0), at(-width / 2, r1)], [at(width / 2, r0), at(width / 2, r1)]);
  }
}

export function buildDial({ F, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const add = (g, m, name, cast) => {
    const o = new THREE.Mesh(g, m);
    o.name = name; o.castShadow = cast; o.receiveShadow = true;
    group.add(o);
  };
  // Only the enamel's clear skin mirrors the lamps. A shine of the black under it would spread each lamp into a grey haze.
  const enamel = F.dial.clone();
  enamel.specularIntensity = 0;
  const R = D.dialR + UNDER_WALL, z = D.dialZ, r1 = D.dialR * 0.66, r2 = D.dialR * 0.33;
  const disc = [[[1, z - 0.4], [R, z - 0.4]], [[R, z - 0.4], [R, z]], [[R, z], [r1, z], [r2, z], [0.02, z]]];
  add(lathe(disc, { segs: 128 }), enamel, 'enamel', true);
  const print = start();
  track(print);
  words(print);
  add(solid(print), F.print, 'print', false);

  const lume = [];
  for (const { at } of NUMERALS) for (const [name, x, y] of at) lume.push(block(figure(name), x, y));
  const { bars, dots } = DIAL;
  for (const [sx, sy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const end = sy < 0 ? bars.r1Six : bars.r1, long = end - bars.r0, r = (end + bars.r0) / 2;
    const [w, h] = sx ? [long, bars.width] : [bars.width, long];
    lume.push(block([points(barPath(w, h, 0.04))], sx * r, sy * r, 0.05, 0.05));      // crisper edges than the numerals
  }
  const dot = Array.from({ length: 48 }, (_, i) => [dots.r * Math.cos(i / 48 * TAU), dots.r * Math.sin(i / 48 * TAU)]);
  for (const s of [-1, 1]) lume.push(block([dot], s * dots.x, dots.y, 0.1, 0.08));
  add(merge(lume), F.lume, 'lume', true);

  if (!F.lume.userData.lume) report.warnings.push('dial: the lume does not glow');
  return { group };
}
