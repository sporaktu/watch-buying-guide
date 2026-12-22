// The three black hands and the steel tube they turn round. Each hand is one plate with its hub: a flat top, narrow bevels, a small fillet
// where the hand leaves the hub. Round the hubs the foot of the bevel is left bright, which draws the fine rings between the discs
// ([R] quillandpad-1 flattened: a pale line 0.03 wide round the seconds and minute hubs that runs a little way out along the hands).
import * as THREE from '../../vendor/three.module.js';
import { lathe, roundPoly } from '../../kit/geo.js';

const BEAT = 6;                          // 21,600 an hour: six steps a second [P]
// NOT IN DIMS: the bevels. [R] quillandpad-17: about a tenth of the minute hand's width each side; they narrow with the hand
const BEVEL = 0.085, FALL = 0.06, RING = 0.032;
const FILLET = 0.16;                     // NOT IN DIMS: where a hand meets its hub [R] quillandpad-1 flattened
const BORE = 0.105;                      // NOT IN DIMS: the dark hole in the tube [R] quillandpad-1 flattened: 0.1 to 0.11
const BRIGHT = [26, 26, 25.5];           // how many times lighter than the black the bright line is

/** Collects triangles with true normals: smooth along an outline's curves, sharp at its corners and at every edge of the profile. */
export class Skin {
  constructor() { this.P = []; this.N = []; this.C = []; }

  put(p, z, n, c) { this.P.push(p[0], p[1], z); this.N.push(...n); this.C.push(...c); }

  /**
   * The bands a closed anticlockwise outline sweeps. rows: [points, height(point), colour(point)?], every row with as many points.
   * smooth: rows are joined into one rounded profile; otherwise each band is flat across.
   */
  sweep(rows, { smooth = false, crease = 0.5 } = {}) {
    const n = rows[0][0].length, base = rows[0][0], WHITE = [1, 1, 1];
    const dir = base.map((p, i) => { const q = base[(i + 1) % n], x = q[1] - p[1], y = p[0] - q[0], l = Math.hypot(x, y) || 1; return [x / l, y / l, l]; });     // outward
    // the outward direction at a point, for the side before it and the side after it
    const out = base.map((_, i) => {
      const a = dir[(i + n - 1) % n], b = dir[i];
      if (a[0] * b[0] + a[1] * b[1] < Math.cos(crease)) return [a, b];
      const x = a[0] * b[2] + b[0] * a[2], y = a[1] * b[2] + b[1] * a[2], l = Math.hypot(x, y) || 1, m = [x / l, y / l]; return [m, m];
    });
    const lift = rows.map(([pts, z, c]) => pts.map((p) => [p, z(p), c ? c(p) : WHITE]));
    const lean = (k, i) => { const [p, z0] = lift[k][i], [q, z1] = lift[k + 1][i], d = Math.hypot(q[0] - p[0], q[1] - p[1]), h = z1 - z0, l = Math.hypot(d, h) || 1; return [h / l, d / l]; };   // [out, up]
    const slope = (k, i, end) => {
      if (!smooth) return lean(k, i);
      const a = lean(k, i), o = end ? k + 1 : k - 1; if (o < 0 || o > rows.length - 2) return a;
      const b = lean(o, i), l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
    };
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, at = (row, v, side) => { const [p, z, c] = lift[row][v], s = slope(k, v, row > k), o = out[v][side]; return [p, z, [o[0] * s[0], o[1] * s[0], s[1]], c]; };
      const A = at(k, i, 1), B = at(k, j, 0), C = at(k + 1, j, 0), E = at(k + 1, i, 1);
      this.put(...A); this.put(...B); this.put(...C); this.put(...A); this.put(...C); this.put(...E);
    }
    return this;
  }

  /** A flat face at height z, looking up or down. */
  face(poly, z, up = true, colour = [1, 1, 1]) {
    for (const t of THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
      const [A, B, C] = t.map((i) => poly[i]), left = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      for (const p of left === up ? [A, B, C] : [A, C, B]) this.put(p, z, [0, 0, up ? 1 : -1], colour);
    }
    return this;
  }

  /** Adds an indexed or plain geometry in one colour. */
  add(g, colour = [1, 1, 1]) {
    const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position.array, n = q.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) this.put([p[i], p[i + 1]], p[i + 2], [n[i], n[i + 1], n[i + 2]], colour);
    return this;
  }

  geometry(colours = true) {
    const g = new THREE.BufferGeometry(), set = (name, list, size) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)), uv = [];
    for (let i = 0; i < this.P.length; i += 3) uv.push(this.P[i] / 9, this.P[i + 1] / 9);
    set('position', this.P, 3); set('normal', this.N, 3); set('uv', uv, 2); if (colours) set('color', this.C, 3);
    return g;
  }
}

/**
 * A hub with one or two arms, as a function of how far it is drawn in: at(d) has as many points for every d.
 * arm: { deg, w0, w1, len, point }: its width at radius 1.4 and where the point begins, its length, the point's length (0: cut off square).
 */
function plan(R, arms) {
  const turned = (deg) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return ([x, y]) => [x * c - y * s, x * s + y * c]; };
  return (d) => {
    const r = R - d, f = FILLET + d, out = [];
    const half = arms.map(({ w0, w1, len, point, deg }) => {
      // the side as a line n.p = c, n pointing away from the hand
      const k = (w1 - w0) / 2 / (len - point - 1.4), l = Math.hypot(1, k), n = [1 / l, -k / l], c = (w0 / 2 - 1.4 * k) / l - d, up = [k / l, 1 / l];
      const h = Math.sqrt((r + f) ** 2 - (c + f) ** 2), m = [n[0] * (c + f) + up[0] * h, n[1] * (c + f) + up[1] * h];      // the fillet's middle
      const from = Math.atan2(-m[1], -m[0]), to = Math.atan2(-n[1], -n[0]); let turn = to - from; while (turn > Math.PI) turn -= 2 * Math.PI; while (turn < -Math.PI) turn += 2 * Math.PI;
      const arc = Array.from({ length: 8 }, (_, i) => { const a = from + turn * i / 7; return [m[0] + f * Math.cos(a), m[1] + f * Math.sin(a)]; });
      const cross = (y) => [(c - n[1] * y) / n[0], y];
      let tip;
      if (point) {      // the point's side, moved in by d, meets the hand's side at the shoulder and the middle line at the tip
        const q = Math.hypot(point, w1 / 2), a = [point / q, w1 / 2 / q], b = a[1] * len - d, det = n[0] * a[1] - n[1] * a[0];
        tip = [[(c * a[1] - n[1] * b) / det, (n[0] * b - c * a[0]) / det, Math.max(0.012, 0.06 - d)], [0, b / a[1], Math.max(0.012, 0.035 - d)]];
      } else tip = [[...cross(len - d), Math.max(0.01, 0.03 - d)], [0, len - d, 0]];
      const mirror = ([x, y, e]) => [-x, y, e], foot = arc[7];
      const top = roundPoly([[...foot, 0], ...tip, mirror(tip[0]), [-foot[0], foot[1], 0]], 0, 5);
      const line = [...arc, ...top.slice(1, -1), ...arc.map(mirror).reverse()], go = turned(deg);
      return line.map(go);
    });
    half.forEach((line, i) => {
      out.push(...line);
      const a = line[line.length - 1], b = half[(i + 1) % half.length][0], a0 = Math.atan2(a[1], a[0]); let a1 = Math.atan2(b[1], b[0]); while (a1 <= a0) a1 += 2 * Math.PI;
      const steps = Math.round(72 / arms.length); for (let s = 1; s < steps; s++) { const t = a0 + (a1 - a0) * s / steps; out.push([r * Math.cos(t), r * Math.sin(t)]); }
    });
    return out;
  };
}

export function buildHands({ F, D, report }) {
  const group = new THREE.Group(), own = [], black = F.hand.clone(); group.name = 'hands'; black.vertexColors = true; black.color.lerp(new THREE.Color(0x1d1b1a), 0.7);      // [R] quillandpad-1: the hands are a plain black, not blue
  own.push(black);
  let triangles = 0;
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; own.push(g); triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; return o; };

  /** One hand from z0 to z1 with its pipe down to `foot`; ring: how bright the line round its hub is, 0 to 1. */
  const hand = (name, R, arms, z0, z1, foot, { bevel = BEVEL, ring = 1 } = {}) => {
    const at = plan(R, arms), s = new Skin(), thin = Math.min(...arms.map((a) => Math.min(a.w0, a.w1))), b = Math.min(bevel, thin * 0.3), fall = Math.min(FALL, (z1 - z0) * 0.5);
    const e = Math.min(RING, b * 0.45), low = z1 - fall, mid = low + fall * e / b, flat = (z) => () => z;
    const glow = (p) => { const t = Math.max(0, Math.min(1, (Math.hypot(p[0], p[1]) - R) / (1.6 * R))), g = ring * (1 - t) ** 2; return BRIGHT.map((v) => 1 + (v - 1) * g); };
    const outer = at(0), step = at(e), top = at(b);
    s.sweep([[outer, flat(z0)], [outer, flat(low)]]).sweep([[outer, flat(low), glow], [step, flat(mid), glow]]).sweep([[step, flat(mid)], [top, flat(z1)]]);
    s.face(top, z1).face(outer, z0, false);
    s.add(lathe([[[R - 0.1, foot], [R - 0.1, z0 + 0.02]]], { segs: 72 }));
    const o = new THREE.Group(); o.name = name; o.add(mesh(s.geometry(), black, `${name} hand`)); group.add(o);
    return o;
  };

  const top = { hour: D.hourZ + D.handT, minute: D.minuteZ + D.handT, seconds: D.secondsZ + D.secondsT };
  const hour = hand('hour', D.hourHub, [{ deg: 0, w0: D.hourW0, w1: D.hourW1, len: D.hourLen, point: D.hourPoint }], D.hourZ, top.hour, D.dialTop - 0.2, { ring: 0.12 });
  const minute = hand('minute', D.minuteHub, [{ deg: 0, w0: D.minuteW0, w1: D.minuteW1, len: D.minuteLen, point: D.minutePoint }], D.minuteZ, top.minute, top.hour - 0.2, { ring: 0.7 });
  const seconds = hand('seconds', D.secondsHub, [{ deg: 0, w0: D.secondsW0, w1: D.secondsW1, len: D.secondsLen, point: 0 }, { deg: 180, w0: D.tailW0, w1: D.tailW1, len: D.tailLen, point: D.tailPoint }],
    D.secondsZ, top.seconds, top.minute - 0.2, { bevel: 0.07 });

  // the tube: bare steel with a rolled lip and a dark bore
  const cap = new THREE.Group(), z = D.dialTop + D.pinTop, r = D.pinR, roll = (r - BORE) / 2; cap.name = 'cap';
  const lip = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [BORE + roll + roll * Math.cos(a), z - roll + roll * Math.sin(a)]; });
  cap.add(mesh(lathe([[[r, D.dialTop - 0.2], ...lip, [BORE, z - 0.1]]], { segs: 48 }), F.pin, 'tube'), mesh(lathe([[[BORE + 0.01, z - 0.08], [0.0005, z - 0.08]]], { segs: 32 }), F.dark, 'tube bore'));
  group.add(cap);

  for (const g of own) if (g.attributes) for (const key of ['position', 'normal']) if (!g.attributes[key].array.every(Number.isFinite)) report.warnings.push(`hands: a broken ${key}`);
  report.hands = { triangles };

  const turn = (g, share) => { g.rotation.z = -2 * Math.PI * share; };
  const tick = (date) => {
    const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT) / BEAT, m = date.getMinutes() + s / 60;
    turn(seconds, s / 60); turn(minute, m / 60); turn(hour, ((date.getHours() % 12) + m / 60) / 12);
  };
  return { group, tick, dispose() { for (const o of own) o.dispose(); } };
}
