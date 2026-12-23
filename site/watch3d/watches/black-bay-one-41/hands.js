// The three hands of the Black Bay One 41: snowflake hour hand, pointed minute hand, seconds hand with its lume disc.
// Polished steel or yellow gold with bevelled edges and white or cream lume a hair below the rim. Each hand is a child of the group and turns
// about Z; the post they stand on is still.
// The front picture draws the hands about an axle 0.27 mm above the dial's centre (the camera looked from a little above),
// so every length here is taken from that axle, found by crossing the middle lines of the hour and minute hands.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, roundPoly, merge } from '../../kit/geo.js';
import { beat } from '../../kit/finishes.js';
import { D } from './dims.js';

// Outlines as [half width, distance out, corner radius], right side, from the hub outward. [R] front picture.
const HOUR = [[0.74, 0, 0], [0.74, 5.56, 0.04], [2.1, 6.95, 0.05], [0.74, 8.33, 0.04], [0.74, D.hourLen, 0.04]];
const MINUTE = [[0.3, 0, 0], [0.3, 1.35, 0.1], [0.59, 2.3, 0.12], [0.59, 13.42, 0.05], [0, D.minuteLen, 0.03]];
// NOT IN DIMS: the snowflake's corners are 2.1 out at r 6.95 (4.1 across once rounded), its necks at r 5.56 and 8.33;
// the brief gave 1.95 at 7.1 and 5.7, 8.5
const HOUR_LUME = { rim: 0.34, from: 2.62 };      // NOT IN DIMS: the hour hand's rim reads 0.34 to 0.36, not 0.2
const MINUTE_LUME = { rim: 0.22, from: 2.55 };
// NOT IN DIMS: from the axle the lume disc is at 9.02, the round tail at 4.9 and the point at 14.6 (from the dial's centre: 8.8, 5.15, 14.4)
const SECONDS = { half: 0.12, len: 14.6, disc: 9.02, discR: 0.84, lumeR: 0.66, tail: 4.9, tailR: 0.53 };
const PIN_R = 0.2;

const BEVEL = 0.07, BEVEL_DROP = 0.06;            // [R] the bright line along each edge
const ROUND_BEVEL = 0.08, ROUND_DROP = 0.07;      // [E] the hubs' and discs' edges are a quarter round
const LIP = 0.05, LUME_SINK = 0.03;               // the step down to the lume
const MIN_AIR = 0.1;

const both = (right) => [...right, ...right.filter((p) => p[0]).reverse().map(([x, y, r]) => [-x, y, r])];

/** A closed outline as a function of how far it is drawn in: at(d) has as many points for every d. pts: [x, y, radius], anticlockwise. */
function outline(pts, steps = 5) {
  const n = pts.length;
  return (d) => roundPoly(corners(pts, d).map((c, i) => [c[0], c[1], Math.max(0.012, pts[i][2] - c[2] * d)]), 0, steps);
}
/** The corners of an outline with every side moved in by d, and which way each turns (1 out, -1 in). */
function corners(pts, d) {
  const n = pts.length;
  const side = pts.map((p, i) => {
    const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = (q[0] - p[0]) / l, v = (q[1] - p[1]) / l;
    return [p[0] - v * d, p[1] + u * d, u, v];
  });
  return pts.map((p, i) => {
    const a = side[(i + n - 1) % n], b = side[i], turn = a[2] * b[3] - a[3] * b[2];
    const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / turn;
    return [a[0] + a[2] * t, a[1] + a[3] * t, Math.sign(turn)];
  });
}
const round = (r, y = 0, segs = 72) => (d) => Array.from({ length: segs }, (_, i) => [(r - d) * Math.cos(TAU * i / segs), y + (r - d) * Math.sin(TAU * i / segs)]);

/** The outline of a hand's lume: the body's own, a rim's width in, cut off square at `from`. */
function filling(right, { rim, from }) {
  const pts = both(right), moved = corners(pts, rim).map(([x, y], i) => [x, y, 0.02]);
  // the sides that start in the hub now start at `from`, straight below their next corner
  const kept = moved.filter((p) => p[1] > from + 0.01);
  const half = Math.max(...kept.filter((p) => p[1] === Math.min(...kept.map((q) => q[1]))).map((p) => Math.abs(p[0])));
  return outline([[-half, from, 0.02], [half, from, 0.02], ...kept].filter((p, i, all) => i < 2 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-3));
}

/** A quarter round for a profile, from the wall at `d0` up to the top at `d1`, or (down) from the top at `d0` into an opening
 *  at `d1`. A straight bevel round a circle shows each lamp as one short dash; a round one shows it as a long arc. */
function quarter(d0, d1, top, drop, { down = false, steps = 7 } = {}) {
  const w = d1 - d0;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
    const [d, z, h, v] = down ? [d0 + w * s, top - drop * (1 - c), -s / w, c / drop] : [d1 - w * c, top - drop * (1 - s), c / w, s / drop];
    const l = Math.hypot(h, v);
    return [d, z, [h / l, v / l]];
  });
}

/** Collects faces; normals are true: smooth round an outline's curves, sharp at every edge of the profile. */
class Faces {
  constructor() { this.P = []; this.N = []; this.U = []; }

  put(p, z, n) { this.P.push(p[0], p[1], z); this.N.push(n[0], n[1], n[2]); this.U.push(p[0], p[1]); }

  /** The band an outline sweeps along a profile of [drawn in by, height, normal [out, up] where the profile is round]. */
  sweep(at, profile) {
    const base = at(0), n = base.length;
    const edge = base.map((p, i) => { const q = base[(i + 1) % n]; return [q[1] - p[1], p[0] - q[0]]; });   // outward, as long as the side
    const out = base.map((_, i) => {        // the longer side counts for more, so a straight side stays flat
      const a = edge[(i + n - 1) % n], b = edge[i], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
      return [x / l, y / l];
    });
    for (let k = 1; k < profile.length; k++) {
      const [d0, z0, r0] = profile[k - 1], [d1, z1, r1] = profile[k], l = Math.hypot(d1 - d0, z1 - z0), flat = [(z1 - z0) / l, (d1 - d0) / l];
      const [na, nb] = r0 && r1 ? [r0, r1] : [flat, flat];       // between two points of a rounding the normal turns
      const lo = at(d0), hi = at(d1), a = out.map((o) => [o[0] * na[0], o[1] * na[0], na[1]]), b = out.map((o) => [o[0] * nb[0], o[1] * nb[0], nb[1]]);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.put(lo[i], z0, a[i]); this.put(lo[j], z0, a[j]); this.put(hi[j], z1, b[j]);
        this.put(lo[i], z0, a[i]); this.put(hi[j], z1, b[j]); this.put(hi[i], z1, b[i]);
      }
    }
    return this;
  }

  /** A flat face looking up or down, with an opening if `hole` is given. */
  face(poly, z, { hole = null, up = true } = {}) {
    const n = [0, 0, up ? 1 : -1], v = (list) => list.map(([x, y]) => new THREE.Vector2(x, y)), all = hole ? [...poly, ...hole] : poly;
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(poly), hole ? [v(hole)] : [])) {
      const A = all[a], B = all[b], C = all[c], left = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      this.put(A, z, n); this.put(left === up ? B : C, z, n); this.put(left === up ? C : B, z, n);
    }
    return this;
  }

  /** A plate with bevelled edges (round ones on a circle), its top at `top`; `lume` is the outline of an opening filled into `fill`. */
  plate(at, top, { lume = null, fill = null, thick = D.handThick, circle = false } = {}) {
    const foot = top - thick, edge = circle ? ROUND_BEVEL : BEVEL, sunk = LUME_SINK + 0.01;
    this.sweep(at, [[0, foot], ...(circle ? quarter(0, edge, top, ROUND_DROP) : [[0, top - BEVEL_DROP], [edge, top]])]);
    this.face(at(0), foot, { up: false }).face(at(edge), top, { hole: lume && lume(0) });
    if (lume) {
      this.sweep(lume, circle ? quarter(0, LIP, top, sunk, { down: true, steps: 4 }) : [[0, top], [LIP, top - sunk]]);
      fill.face(lume(LIP / 2), top - LUME_SINK);
    }
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    return g;
  }
}

export async function buildHands({ M, gold, lume: glow = M.lume, frozen = false, report }) {
  const group = new THREE.Group(), own = [], metal = (gold || M).polished;
  group.name = 'hands';
  // the opening is a LIP wider than the lume, so that the step down ends where the lume was measured to begin
  const opening = (right, l) => filling(right, { rim: l.rim - LIP, from: l.from - LIP });

  const hand = (name, draw) => {
    const g = new THREE.Group(), steel = new Faces(), lume = new Faces();
    g.name = name;
    const extra = draw(steel, lume) || [];
    for (const [part, geometry, material] of [['steel', merge([steel.geometry(), ...extra]), metal], ['lume', lume.geometry(), glow]]) {
      const m = new THREE.Mesh(geometry, material);
      m.name = `${name} ${part}`;
      m.castShadow = part === 'steel';
      m.receiveShadow = part === 'lume';       // the shadow map is too coarse for rims this narrow
      g.add(m);
      own.push(geometry);
    }
    group.add(g);
    return g;
  };

  // A hub lies in the same plane as its hand, so the two faces run into one and only the outer bevels show.
  const hour = hand('hour hand', (steel, lume) => {
    steel.plate(outline(both(HOUR)), D.hourZ, { lume: opening(HOUR, HOUR_LUME), fill: lume }).plate(round(D.hourHubR, 0, 144), D.hourZ, { circle: true });
  });
  const minute = hand('minute hand', (steel, lume) => {
    steel.plate(outline(both(MINUTE)), D.minuteZ, { lume: opening(MINUTE, MINUTE_LUME), fill: lume }).plate(round(D.minuteHubR, 0, 144), D.minuteZ, { circle: true });
  });
  const second = hand('seconds hand', (steel, lume) => {
    const s = SECONDS, z = D.secondsZ;
    // the needle in two lengths, each ending inside the rim of the disc, so nothing crosses its lume
    for (const [from, to] of [[-s.tail, s.disc - s.lumeR - 0.09], [s.disc + s.lumeR + 0.09, s.len]]) {
      steel.plate(outline([[-s.half, from, 0.02], [s.half, from, 0.02], [s.half, to, 0.02], [-s.half, to, 0.02]]), z);
    }
    steel.plate(round(s.discR, s.disc, 96), z, { lume: round(s.lumeR + LIP, s.disc, 96), fill: lume, circle: true });
    steel.plate(round(s.tailR, -s.tail, 96), z, { circle: true }).plate(round(D.secondsHubR, 0, 128), z, { circle: true });
    // the pin: a short polished post with a round shoulder and a small dimple
    const r = PIN_R, c = D.capZ, turn = [[r, z - 0.02], [r, c - 0.07]], dome = [];
    for (let i = 0; i <= 5; i++) dome.push([r - 0.07 + 0.07 * Math.cos(i * Math.PI / 10), c - 0.07 + 0.07 * Math.sin(i * Math.PI / 10)]);
    return [lathe([turn, dome, [[r - 0.07, c], [0.08, c]], [[0.08, c], [0, c - 0.05]]], { segs: 40 }).toNonIndexed()];
  });
  // The post and the pipes between the hubs, so the stack is solid from the side.
  const post = new THREE.Mesh(lathe([
    [[1.15, D.dialZ - 0.05], [1.15, D.hourZ - D.handThick + 0.02]],
    [[0.95, D.hourZ - 0.02], [0.95, D.minuteZ - D.handThick + 0.02]],
    [[0.6, D.minuteZ - 0.02], [0.6, D.secondsZ - D.handThick + 0.02]],
  ], { segs: 64 }), metal);
  post.name = 'hand post';
  group.add(post);
  own.push(post.geometry);

  if (report) {
    let triangles = 0;
    for (const g of own) {
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
      for (const key of ['position', 'normal']) if (!g.attributes[key].array.every(Number.isFinite)) report.warnings.push(`hands: a broken ${key}`);
    }
    const under = (z) => z - D.handThick;
    const air = { 'hour hand over the markers': under(D.hourZ) - D.dialZ - D.markerH, 'minute hand over the hour hand': under(D.minuteZ) - D.hourZ,
      'seconds hand over the minute hand': under(D.secondsZ) - D.minuteZ, 'crystal over the pin': D.glassUnder - D.capZ };
    for (const [what, mm] of Object.entries(air)) if (mm < MIN_AIR - 1e-6) report.warnings.push(`hands: ${what}: ${mm.toFixed(3)} mm of air`);
    if (SECONDS.len > D.trackR1 - D.trackRing) report.warnings.push('hands: the seconds hand reaches over the minute ring');
    if (triangles > 40000) report.warnings.push(`hands: ${triangles} triangles, over its 40,000`);
    report.hands = { triangles, meshes: own.length, angles: {} };
  }

  const turn = (g, degrees) => {
    g.rotation.z = -degrees * DEG;
    if (report) report.hands.angles[g.name] = +(((degrees % 360) + 360) % 360).toFixed(3);
  };
  const tick = (date) => {
    const { beats, step } = beat(date, 4);
    const min = date.getMinutes() + (date.getSeconds() + date.getMilliseconds() / 1000) / 60;
    turn(hour, ((date.getHours() % 12) + min / 60) * 30);
    turn(minute, min * 6);
    // 480 beats a minute; a frozen clock shows the beat it is in, a running one eases into it
    turn(second, (((beats % 480) + 480) % 480 + (frozen ? 0 : step - 1)) * 0.75);
  };
  tick(new Date());
  return { group, tick, dispose() { for (const g of own) g.dispose(); } };
}
