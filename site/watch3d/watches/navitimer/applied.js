// The applied parts of the dial: ridged bars with a block of lume at the outer end, and the pierced wings under 12.
// Outlines are read off Breitling's front picture of the AB0139241C1A1 (23.3 pixels a millimetre); heights are
// estimated from its three-quarter picture and aBlogtoWatch's macro. All in millimetres, z = 0 on the dial.
import * as THREE from '../../vendor/three.module.js';
import { DEG, bevelPlate, merge, xform } from '../../kit/geo.js';

/** Flat-shaded solid from convex faces, each a list of [x, y, z] anticlockwise seen from outside. */
export function facets(faces) {
  const P = [];
  for (const f of faces) for (let i = 2; i < f.length; i++) P.push(...f[0], ...f[i - 1], ...f[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  g.computeVertexNormals();
  return g;
}

/**
 * The steel of everything applied to the dial, the hands included. A flat facet shows one spot of the room, and in the
 * display case most of the room is dark, so bars and hands went grey where the photographs show them bright. They take
 * that room at 1.6 times its strength: a stated trick, as a real dial also gets light back from the glass and the flange.
 */
export function dialSteel(M) {
  const m = M.rhodium.clone();
  m.roughness = 0.1;
  m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: 1.6 } };
  return m;
}

// ---------------------------------------------------------------------------------------------
// bars

const BAR = { half: 0.39, y0: 10.05, y1: 12.87, lume: 13.8, wall: 0.4, ridge: 0.64, block: 0.54 };
const TWIN = { half: 0.375, off: 0.5, y0: 10.1, y1: 11.86, lume: 12.8 };
const SQUARE = { half: 0.375, y0: 12.95, y1: 13.8, block: 0.42 };
const FOOT = -0.05;

const rect = (cx, half, y0, y1) => [[cx - half, y0], [cx + half, y0], [cx + half, y1], [cx - half, y1]];
const turned = (pts, hour) => {
  const c = Math.cos(-hour * 30 * DEG), s = Math.sin(-hour * 30 * DEG);
  return pts.map(([x, y]) => [x * c - y * s, x * s + y * c]);
};

/** A bar with a ridge along it: two upright sides, two sloping faces, and square ends. */
function roof(cx, half, y0, y1, wall, ridge) {
  const l = cx - half, r = cx + half, z = FOOT;
  return facets([
    [[r, y0, z], [r, y1, z], [r, y1, wall], [r, y0, wall]],
    [[l, y1, z], [l, y0, z], [l, y0, wall], [l, y1, wall]],
    [[cx, y0, ridge], [r, y0, wall], [r, y1, wall], [cx, y1, ridge]],
    [[l, y0, wall], [cx, y0, ridge], [cx, y1, ridge], [l, y1, wall]],
    [[l, y0, z], [r, y0, z], [r, y0, wall], [cx, y0, ridge], [l, y0, wall]],
    [[r, y1, z], [l, y1, z], [l, y1, wall], [cx, y1, ridge], [r, y1, wall]],
  ]);
}

const HOURS = [1, 2, 4, 5, 7, 8, 10, 11];
export const bars = {
  outlines: () => [
    ...HOURS.map(h => turned(rect(0, BAR.half, BAR.y0, BAR.lume), h)),
    ...[-1, 1].map(s => rect(s * TWIN.off, TWIN.half, TWIN.y0, TWIN.lume)),
    ...[3, 6, 9].map(h => turned(rect(0, SQUARE.half, SQUARE.y0, SQUARE.y1), h)),
  ],
  build() {
    const metal = [], lume = [];
    const place = (g, hour) => xform(g, { rz: -hour * 30 * DEG });
    const block = (cx, half, y0, y1, top) => bevelPlate(rect(cx, half, y0, y1), FOOT, top, 0.07, { drop: 0.05 });
    for (const h of HOURS) {
      metal.push(place(roof(0, BAR.half, BAR.y0, BAR.y1, BAR.wall, BAR.ridge), h));
      lume.push(place(block(0, BAR.half, BAR.y1 + 0.01, BAR.lume, BAR.block), h));
    }
    for (const s of [-1, 1]) {
      metal.push(roof(s * TWIN.off, TWIN.half, TWIN.y0, TWIN.y1, BAR.wall, BAR.ridge));
      lume.push(block(s * TWIN.off, TWIN.half, TWIN.y1 + 0.01, TWIN.lume, BAR.block));
    }
    for (const h of [3, 6, 9]) lume.push(place(block(0, SQUARE.half, SQUARE.y0, SQUARE.y1, SQUARE.block), h));
    return { metal: merge(metal), lume: merge(lume) };
  },
};

// ---------------------------------------------------------------------------------------------
// wings

/** A run of small scallops from a to b, `n` of them, bowed out by `d` (to the right of travel). */
function scallops(a, b, n, d) {
  const out = [], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), k = 5;
  for (let i = 0; i <= n * k; i++) {
    const t = i / (n * k), w = d * Math.abs(Math.sin(Math.PI * t * n));
    out.push([a[0] + dx * t + (dy / l) * w, a[1] + dy * t - (dx / l) * w]);
  }
  return out;
}
const mirrored = (pts) => pts.map(([x, y]) => [-x, y]).reverse();
/** A smooth line through the points. */
function smooth(pts, n = 6) {
  const c = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1])));
  return c.getPoints(n * (pts.length - 1)).map(p => [p.x, p.y]);
}

// The right wing, anticlockwise: along the feathers' foot to the tip, then back over the shoulder to the shield.
const FOOT_EDGE = [...scallops([0.3, 6.83], [0.95, 6.93], 2, 0.05), ...scallops([1.05, 6.95], [3.55, 6.86], 7, 0.05)];
const TIP = smooth([[3.7, 6.83], [3.86, 6.87], [3.97, 7.02], [3.98, 7.2], [3.9, 7.33]], 4);
const SHOULDER = smooth([[3.55, 7.42], [2.95, 7.63], [2.5, 7.88], [2.05, 8.24], [1.7, 8.43], [1.42, 8.46], [1.15, 8.36], [0.92, 8.12]], 5);
const RIGHT = [...FOOT_EDGE, ...TIP, ...SHOULDER];
// The shield in the middle: a slanted band between two openings.
const HEAD = [[0.83, 8.18], [0.8, 8.42], [0.42, 8.41], [0.2, 8.47], [0, 8.5], [-0.2, 8.47], [-0.42, 8.41], [-0.8, 8.42], [-0.83, 8.18]];
const OUTLINE = [[0, 6.66], [0.12, 6.7], ...RIGHT, ...HEAD, ...mirrored(RIGHT), [-0.12, 6.7]];

const LOWER_HOLE = [
  ...scallops([0.76, 7.08], [3.6, 7.03], 8, -0.045), [3.79, 7.06], [3.84, 7.17], [3.74, 7.25],
  ...smooth([[3.35, 7.33], [2.95, 7.42]], 2), ...scallops([2.6, 7.42], [0.95, 7.47], 5, 0.045), [0.72, 7.38], [0.6, 7.22], [0.63, 7.1],
];
const UPPER_HOLE = [
  ...scallops([0.86, 7.65], [2.3, 7.63], 4, -0.04), [2.45, 7.68], [2.43, 7.77],
  ...smooth([[2.2, 7.97], [1.85, 8.22], [1.55, 8.29], [1.28, 8.22], [1.0, 7.95], [0.83, 7.7]], 4),
];
const SHIELD_HOLES = [
  [[0.44, 7.8], [0.58, 7.82], [0.68, 8.24], [0.36, 8.29], [0.05, 8.37], [-0.36, 8.28], [-0.05, 8.08]],
  [[-0.03, 6.86], [0.12, 6.97], [0.32, 7.15], [0.05, 7.33], [-0.4, 7.54], [-0.5, 7.48], [-0.26, 7.1]],
];

export const wings = {
  outline: () => OUTLINE,
  /** The pierced plate as two geometries: its faces, and its walls with their bright eased edges. */
  build() {
    const v = (pts) => pts.map(p => new THREE.Vector2(p[0], p[1]));
    const shape = new THREE.Shape(v(OUTLINE));
    for (const h of [LOWER_HOLE, mirrored(LOWER_HOLE), UPPER_HOLE, mirrored(UPPER_HOLE), ...SHIELD_HOLES]) shape.holes.push(new THREE.Path(v(h)));
    const ease = 0.035;
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelThickness: ease, bevelSize: ease, bevelOffset: -ease, bevelSegments: 1, curveSegments: 1 });
    g.translate(0, 0, 0.04);
    const pick = (index) => {
      const out = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'uv']) {
        const a = g.attributes[name], parts = [];
        for (const r of g.groups) if (r.materialIndex === index) parts.push(...a.array.slice(r.start * a.itemSize, (r.start + r.count) * a.itemSize));
        out.setAttribute(name, new THREE.Float32BufferAttribute(parts, a.itemSize));
      }
      return out;
    };
    const sides = pick(1);
    sides.deleteAttribute('normal');
    sides.computeVertexNormals();
    return { face: pick(0), sides };
  },
};
