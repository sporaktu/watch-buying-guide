// The screw-down Twinlock crown and the dark tube behind it, built about +Z and then laid along +X. Its teeth are straight
// facets that meet in a line; at each end they are cut by one smooth turned surface, which gives them their pointed ends and
// runs on as the shoulder. On the end stands the coronet over one bar. Nothing here moves: the crown is screwed down.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { coronet, coronetSolid } from './coronet.js';
import { toneOf } from './finish.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  // The one crown of the 36 and 41 mm cases, 5.94 across; the Explorer 40's is the next size up, SCALE times as large in every direction.
  const SCALE = size.own('crown', 'SCALE', 1);
  // How long it is along its axis beside the 36's and 41's: the smallest case's crown is slimmer but not shorter.
  const LONG = size.own('crown', 'LONG', SCALE);
  const TAU = 2 * Math.PI, R = D.crownR / SCALE;
  // NOT IN DIMS: 22 teeth, counted on the maker's side view (crests every 16.4 degrees, one of them at the top); the front view's
  // teeth are 0.83 apart at the middle, which gives 22 as well.
  const TEETH = size.own('crown', 'TEETH', 22);
  // NOT IN DIMS: the valleys, from the notches of the outline on the side view: 0.92 of the crest's radius.
  const VALLEY = 2.72;
  const LAND = 0.045;             // [E] the worn line along a crest
  // NOT IN DIMS: the turned ends, [radius, x], off the outline on the front view.
  // They are the 41's; another size has the same crown nearer the middle.
  const OUT = D.crownX1 / LONG - 22.45, moved = (rows) => rows.map(([r, x]) => [r, x + OUT]);
  const BACK = moved([[2.2, 19.95], [2.42, 19.95], [2.58, 19.97], [2.7, 20.02], [2.83, 20.09], [R, 20.19]]);
  const FRONT = moved([[R, 21.42], [2.84, 21.5], [2.72, 21.6], [2.6, 21.71], [2.5, 21.83], [2.42, 21.97], [2.375, 22.08], [2.33, 22.15], [2.26, 22.19], [2.17, 22.205]]);
  const FACE_R = 2.17, FACE_X = 22.205 + OUT, X1 = D.crownX1 / LONG, DOME = 0.05;
  // NOT IN DIMS: the coronet and the bar, off the side view: 25.5 degrees clockwise, its middle 0.4 up its own axis.
  const LEAN = 25.5 * Math.PI / 180, CREST_H = 3.0, CREST_UP = 0.4, BALL_R = 0.235, BAR = { up: -1.75, half: 0.62, r: 0.135 };
  // Under the coronet: one bar on a steel crown, two dots on a gold one [R, the side view of 126333-0010].
  const DOTS = { up: -1.58, x: 0.626, r: 0.235 };

  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
  const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([r, x]) => new THREE.Vector3(r, x, 0)), false, 'centripetal').getPoints(n).map(p => [p.x, p.y]);

  /** Rows of { p, n, c } to a mesh, wound to agree with the normals. c is the shading. */
  function skin(rows) {
    const nj = rows[0].length, P = [], N = [], C = [], idx = [];
    for (const row of rows) for (const { p, n, c } of row) { P.push(...p); N.push(...n); C.push(c, c, c); }
    const tri = (a, b, c) => {
      const e = (i, j, k) => P[3 * i + k] - P[3 * j + k];
      const f = [e(b, a, 1) * e(c, a, 2) - e(b, a, 2) * e(c, a, 1), e(b, a, 2) * e(c, a, 0) - e(b, a, 0) * e(c, a, 2), e(b, a, 0) * e(c, a, 1) - e(b, a, 1) * e(c, a, 0)];
      if (Math.hypot(...f) < 1e-10) return;
      let s = 0;
      for (const k of [a, b, c]) s += f[0] * N[3 * k] + f[1] * N[3 * k + 1] + f[2] * N[3 * k + 2];
      if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < nj; j++) { const a = i * nj + j, b = a + nj; tri(a, b, b + 1); tri(a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(idx);
    return g;
  }

  /** Height along the axis at the radius r on a turned end. */
  const heightOn = (line) => (r) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
      if (r >= lo - 1e-9 && r <= hi + 1e-9 && hi > lo) return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]);
    }
    return line[0][1];
  };

  function body() {
    const back = curve(BACK, 40), front = curve(FRONT, 60), zb = heightOn(back), zf = heightOn(front), out = [];
    const pitch = TAU / TEETH, w = LAND / R / 2, depth = (r) => 0.5 + 0.5 * Math.min(1, Math.max(0, (r - VALLEY) / (R - VALLEY)));
    const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
    // the outline of one tooth, valley to valley, about its crest: [angle, radius]
    const tooth = [[-pitch / 2, VALLEY], [-w, R], [w, R], [pitch / 2, VALLEY]];
    const STEPS = 4, edge = [];
    for (let s = 0; s < 3; s++) for (let i = s ? 1 : 0; i <= STEPS; i++) {
      // points on the straight line between two corners, so that the flank is flat
      const [a, b] = [tooth[s], tooth[s + 1]], t = i / STEPS, p = at(a[1], a[0], 0), q = at(b[1], b[0], 0), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
      edge.push({ a: Math.atan2(y, x), r: Math.hypot(x, y) });
    }
    for (let k = 0; k < TEETH; k++) {
      const mid = k * pitch;    // a crest at angle 0, which place() turns to the dial's side
      for (let s = 0; s < 3; s++) {
        const part = edge.slice(s * STEPS, (s + 1) * STEPS + 1), a = part[0], b = part[STEPS];
        const p = at(a.r, mid + a.a, 0), q = at(b.r, mid + b.a, 0), n = unit([q[1] - p[1], p[0] - q[0], 0]);
        out.push(skin([zb, zf].map(z => part.map(e => ({ p: at(e.r, mid + e.a, z(e.r)), n, c: depth(e.r) })))));
      }
      // the turned ends run out to the tooth's own outline
      for (const [line, z, dir] of [[back, zb, -1], [front, zf, 1]]) {
        const slope = (r) => (z(Math.min(R, r + 0.02)) - z(r - 0.02)) / (Math.min(R, r + 0.02) - r + 0.02);
        out.push(skin(Array.from({ length: 6 }, (_, i) => edge.map((e) => {
          const r = VALLEY - 0.02 + (e.r - VALLEY + 0.02) * i / 5, m = slope(r), ang = mid + e.a;
          return { p: at(r, ang, z(r)), n: unit([-dir * m * Math.cos(ang), -dir * m * Math.sin(ang), dir]), c: 1 };
        }))));
      }
    }
    const ends = [back, front].map(line => line.filter(p => p[0] <= VALLEY - 0.02));
    for (const [line, z] of [[ends[0], zb], [ends[1], zf]]) {
      const p = [VALLEY - 0.02, z(VALLEY - 0.02)];
      if (line === ends[0]) line.push(p); else line.unshift(p);
    }
    out.push(lathe([[[0.5, ends[0][0][1]], ends[0][0]], ends[0], ends[1]], { segs: 176, shade: () => 1 }));
    return merge(out);
  }

  /** The coronet with full balls, and under it the bar or the two dots, about the face's middle with +Y up. */
  function emblem(gold) {
    const z0 = FACE_X - 0.03, z1 = X1 - 0.03, list = [], plain = (g) => (g.index ? g.toNonIndexed() : g);
    list.push(coronetSolid({ h: CREST_H, z0, z1: z1 - 0.05, shoulder: 0.09, grow: 0.045, n: 8, steps: 3 }).translate(0, CREST_UP, 0));
    const dome = [[BALL_R, z0], [BALL_R * 0.99, z0 + 0.1], [BALL_R * 0.9, z1 - 0.07], [BALL_R * 0.68, z1 - 0.01], [BALL_R * 0.36, X1 - 0.005], [0, X1]];
    const ball = curve(dome, 14);
    for (const [x, y] of coronet(CREST_H).balls) list.push(plain(lathe([ball], { segs: 28 })).translate(x, y + CREST_UP, 0));
    if (gold) for (const side of [-1, 1]) list.push(plain(lathe([ball], { segs: 28 })).scale(DOTS.r / BALL_R, DOTS.r / BALL_R, 1).translate(side * DOTS.x, DOTS.up, 0));
    else {
      // the bar: a rounded profile swept round a slot-shaped outline
      const side = curve([[BAR.r, z0], [BAR.r, z1 - 0.09], [BAR.r * 0.75, z1 - 0.02], [BAR.r * 0.4, z1], [0, z1]], 12), rows = [];
      for (const [r, z] of side) {
        const row = [];
        for (let i = 0; i <= 48; i++) {
          const a = TAU * i / 48, c = Math.cos(a), s = Math.sin(a), end = i === 12 || i === 36 ? 0 : Math.sign(c) * (BAR.half - BAR.r);
          row.push({ at: [end + r * c, BAR.up + r * s, z], c, s });
        }
        rows.push(row);
      }
      list.push(plain(skin(rows.map((row, i) => {
        const [a, b] = [side[Math.max(0, i - 1)], side[Math.min(side.length - 1, i + 1)]], dr = b[0] - a[0], dz = b[1] - a[1];
        return row.map(({ at, c, s }) => ({ p: at, n: unit([dz * c, dz * s, -dr]), c: 1 }));
      }))));
    }
    // the shadow where the relief meets the face
    for (const g of list) {
      const p = g.attributes.position, c = new Float32Array(3 * p.count);
      for (let i = 0; i < p.count; i++) c.fill(0.4 + 0.6 * Math.min(1, Math.max(0, (p.getZ(i) - FACE_X) / (0.7 * (z1 - FACE_X)))), 3 * i, 3 * i + 3);
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    return merge(list).rotateZ(-LEAN);
  }

  /** From +Z to +X. Seen from outside, the build's +Y is toward the dial and its +X toward 12. */
  const place = (g) => g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))).scale(LONG, SCALE, SCALE).translate(0, 0, D.crownZ);

  async function buildCrown({ M, F, report, model }) {
    const group = new THREE.Group();
    group.name = 'crown';
    const gold = !!model && ['yellow', 'everose'].includes(toneOf(model.material));     // white Rolesor wears the steel crown
    const face = lathe([Array.from({ length: 13 }, (_, i) => { const r = FACE_R * (1 - i / 12); return [r, FACE_X + DOME * (1 - (r / FACE_R) ** 2)]; })], { segs: 120 });
    const tube = lathe([moved([[2.3, 19.3], [2.3, 20]])], { segs: 72 });
    // the teeth start from a crest on the build's +X, so a quarter turn puts one toward the dial
    const parts = [[body().rotateZ(TAU / 4), F.crownAO, 'crown, teeth and shoulder'], [face, F.crown, 'crown, end face'], [emblem(gold), F.crownAO, gold ? 'crown, coronet and dots' : 'crown, coronet and bar'], [tube, M.dark, 'crown tube']];
    let triangles = 0;
    for (const [g, material, name] of parts) {
      const m = new THREE.Mesh(place(g), material);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      group.add(m);
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
      for (const key of ['position', 'normal']) if (g.attributes[key].array.some(v => !Number.isFinite(v))) (report.warnings ||= []).push(`crown: ${name} has a ${key} that is not a number`);
    }
    report.crown = { teeth: TEETH, triangles };
    return { group };
  }

  return { buildCrown };
};
