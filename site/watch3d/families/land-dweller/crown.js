// The screw-down crown. Its teeth are flat polished facets that meet in a line; at each end one smooth turned surface cuts them, which gives them their
// pointed ends and runs on, in front, as the hollow shoulder round the smooth cap. On the cap stands the coronet, and under it the mark of the metal:
// one bar on steel, two dots on Everose gold, one dot on platinum. Read off the maker's side view (S), front view (F), the 36's front view and the
// close pictures of the Everose 36 and the platinum 40 [R]. Nothing here moves: the crown is screwed down.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe, merge } from '../../kit/geo.js';
import { coronet, coronetSolid } from '../datejust/coronet.js';
import { twin } from './finish.js';

/** The part file for one size of the Land-Dweller (size.js). */
export default (size) => {
  const { D } = size, TAU = 2 * Math.PI, DEG = TAU / 360;
  // The outline is the 40's. The 36's crown is slimmer but no shorter [R] F of both: radii go by SLIM, places along the axis by the two ends in dims.js.
  const R0 = 3.0, SLIM = D.crownR / R0;
  // NOT IN DIMS: 22 teeth [R] S: 22 tips, all round, each within 1.2 degrees of an even step, with one 4 degrees off the dial's side toward 12. The 36's
  // were not counted: [E] the same.
  const TEETH = size.own('crown', 'TEETH', 22), PHASE = 4 * DEG;
  const VALLEY = 2.67;            // NOT IN DIMS: the valleys [R] S: 0.89 of the crest's radius
  const LAND = 0.045;             // [E] the worn line along a crest
  // NOT IN DIMS: the turned ends, [radius, x], off the outline of F; x counted from dims.js's crownX0 behind and crownX1 in front.
  const BACK = [[2.2, -0.08], [2.4, -0.07], [2.55, -0.04], [VALLEY, 0.01], [2.84, 0.09], [R0, 0.17]].map(([r, x]) => [r, D.crownX0 + x]);
  const FRONT = [[R0, -1.03], [2.83, -0.86], [VALLEY, -0.7], [2.55, -0.57], [2.46, -0.46], [2.42, -0.38], [2.36, -0.32], [2.26, -0.27], [2.1, -0.235], [1.9, -0.21], [1.65, -0.19]].map(([r, x]) => [r, D.crownX1 + x]);
  // The cap goes on from there in a shallow dome. NOT IN DIMS: it ends 0.15 short of crownX1, and the coronet's balls stand 0.1 past it.
  const [FACE_R, FACE_X] = FRONT.at(-1), TOP = D.crownX1 - 0.15, X1 = D.crownX1 + 0.1;
  // NOT IN DIMS: coronet, bar and dots on S and the platinum's picture: 45.5 degrees clockwise, its middle 0.33 up its own axis, a little wider than the dial's.
  const LEAN = 45.5 * DEG, CREST_H = 3.0, CREST_UP = 0.33, WIDE = 1.06, BALL_R = 0.24, BAR = { up: -1.83, half: 0.66, r: 0.12, corner: 0.06 };
  const DOTS = { up: -1.78, x: 0.626, r: 0.235 };
  const MARK = { everose: [-DOTS.x, DOTS.x], platinum: [0] };

  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
  const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([r, x]) => new THREE.Vector3(r, x, 0)), false, 'centripetal').getPoints(n).map((p) => [p.x, p.y]);

  /** Rows of { p, n, c } to a mesh, wound to agree with the normals. c is the shading. */
  function skin(rows) {
    const nj = rows[0].length, P = [], N = [], C = [], U = [], idx = [];
    for (const row of rows) for (const { p, n, c } of row) { P.push(...p); N.push(...n); C.push(c, c, c); U.push(p[0] / BRUSH_TILE, p[1] / BRUSH_TILE); }
    const tri = (a, b, c) => {
      const e = (i, j, k) => P[3 * i + k] - P[3 * j + k];
      const f = [e(b, a, 1) * e(c, a, 2) - e(b, a, 2) * e(c, a, 1), e(b, a, 2) * e(c, a, 0) - e(b, a, 0) * e(c, a, 2), e(b, a, 0) * e(c, a, 1) - e(b, a, 1) * e(c, a, 0)];
      if (Math.hypot(...f) < 1e-9) return;
      let s = 0; for (const k of [a, b, c]) s += f[0] * N[3 * k] + f[1] * N[3 * k + 1] + f[2] * N[3 * k + 2];
      if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < nj; j++) { const a = i * nj + j, b = a + nj; tri(a, b, b + 1); tri(a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    g.setIndex(idx); return g;
  }

  /** Height along the axis at the radius r on a turned end. */
  const heightOn = (line) => (r) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
      if (r >= lo - 1e-9 && r <= hi + 1e-9 && hi > lo) return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]);
    }
    return Math.abs(r - line[0][0]) < Math.abs(r - line.at(-1)[0]) ? line[0][1] : line.at(-1)[1];
  };

  /** { flats: the teeth's flat sides, turned: everything the lathe cut }: two meshes, because the flats want a room with bars in it, or they are one gray. */
  function body() {
    const back = curve(BACK, 40), front = curve(FRONT, 80), zb = heightOn(back), zf = heightOn(front), out = [], flats = [];
    const pitch = TAU / TEETH, w = LAND / R0 / 2, depth = (r) => 0.55 + 0.45 * Math.min(1, Math.max(0, (r - VALLEY) / (R0 - VALLEY)));
    const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
    // the outline of one tooth, valley to valley, about its crest: [angle, radius]
    const tooth = [[-pitch / 2, VALLEY], [-w, R0], [w, R0], [pitch / 2, VALLEY]], STEPS = 4, edge = [];
    for (let s = 0; s < 3; s++) for (let i = s ? 1 : 0; i <= STEPS; i++) {
      // points on the straight line between two corners, so that the flank is flat
      const [a, b] = [tooth[s], tooth[s + 1]], t = i / STEPS, p = at(a[1], a[0], 0), q = at(b[1], b[0], 0), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
      edge.push({ a: Math.atan2(y, x), r: Math.min(R0, Math.hypot(x, y)) });
    }
    const root = VALLEY - 0.02;
    for (let k = 0; k < TEETH; k++) {
      const mid = k * pitch;    // a crest at angle 0, which buildCrown() turns to the dial's side
      for (let s = 0; s < 3; s++) {
        const part = edge.slice(s * STEPS, (s + 1) * STEPS + 1), a = part[0], b = part[STEPS], p = at(a.r, mid + a.a, 0), q = at(b.r, mid + b.a, 0), n = unit([q[1] - p[1], p[0] - q[0], 0]);
        flats.push(skin([zb, zf].map((z) => part.map((e) => ({ p: at(e.r, mid + e.a, z(e.r)), n, c: depth(e.r) })))));
      }
      // the turned ends run out to the tooth's own outline
      for (const [z, dir] of [[zb, -1], [zf, 1]]) {
        const slope = (r) => (z(Math.min(R0, r + 0.02)) - z(r - 0.02)) / (Math.min(R0, r + 0.02) - r + 0.02);
        out.push(skin(Array.from({ length: 6 }, (_, i) => edge.map((e) => { const r = root + (e.r - root) * i / 5, m = slope(r), a = mid + e.a; return { p: at(r, a, z(r)), n: unit([-dir * m * Math.cos(a), -dir * m * Math.sin(a), dir]), c: 1 }; }))));
      }
    }
    const cut = (line) => line.filter((p) => p[0] <= root - 1e-6), rear = [...cut(back), [root, zb(root)]], fore = [[root, zf(root)], ...cut(front)];
    // the cap: the shoulder's curve and the shallow dome are one run, so no line shows between them
    const cap = Array.from({ length: 10 }, (_, i) => { const r = FACE_R * (1 - (i + 1) / 10); return [r, TOP - (TOP - FACE_X) * (r / FACE_R) ** 2]; });
    out.push(lathe([[[0.5, rear[0][1]], rear[0]], rear, [...fore, ...cap]], { segs: 176, shade: () => 1 }));
    return { flats: merge(flats), turned: merge(out) };
  }

  /** The coronet with full balls, and under it the bar or the dots, about the cap's middle with +Y up. */
  function emblem(material) {
    const z0 = FACE_X - 0.08, z1 = X1 - 0.04, list = [], plain = (g) => (g.index ? g.toNonIndexed() : g);
    list.push(coronetSolid({ h: CREST_H, z0, z1: z1 - 0.05, shoulder: 0.09, grow: 0.045, n: 8, steps: 3 }).scale(WIDE, 1, 1).translate(0, CREST_UP, 0));
    const ball = curve([[BALL_R, z0], [BALL_R * 0.99, z0 + 0.12], [BALL_R * 0.9, z1 - 0.07], [BALL_R * 0.68, z1 - 0.005], [BALL_R * 0.36, X1 - 0.005], [0, X1]], 14), round = (x, y, r) => list.push(plain(lathe([ball], { segs: 28 })).scale(r / BALL_R, r / BALL_R, 1).translate(x, y, 0));
    for (const [x, y] of coronet(CREST_H).balls) round(x * WIDE, y + CREST_UP, BALL_R);
    if (MARK[material]) for (const x of MARK[material]) round(x, DOTS.up, DOTS.r);
    else {
      // the bar: straight sides, small round corners, a rounded upper edge; each row is the outline drawn in by `inset`
      const rows = [[0, z0, 0], [0, z1 - 0.1, 0], [0.012, z1 - 0.07, 0.4], [0.035, z1 - 0.052, 0.75], [0.055, z1 - 0.046, 1], [BAR.r, z1 - 0.046, 1]].map(([inset, z, up]) => Array.from({ length: 33 }, (_, i) => {
        const a = TAU * (i + 0.5) / 32, c = Math.cos(a), s = Math.sin(a), k = Math.max(0, BAR.corner - inset), x = Math.max(0, BAR.half - BAR.corner - Math.max(0, inset - BAR.corner)), y = Math.max(0, BAR.r - BAR.corner - Math.max(0, inset - BAR.corner));
        return { p: [Math.sign(c) * x + k * c, BAR.up + Math.sign(s) * y + k * s, z], n: unit([c * (1 - up), s * (1 - up), up]), c: 1 };
      }));
      list.push(plain(skin(rows)));
    }
    // the shadow where the relief meets the cap
    for (const g of list) {
      const p = g.attributes.position, c = new Float32Array(3 * p.count);
      for (let i = 0; i < p.count; i++) c.fill(0.4 + 0.6 * Math.min(1, Math.max(0, (p.getZ(i) - FACE_X) / (0.7 * (z1 - FACE_X)))), 3 * i, 3 * i + 3);
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    return merge(list).rotateZ(-LEAN);
  }

  /** From +Z to +X. Seen from outside, the build's +Y is toward the dial and its +X toward 12. */
  const place = (g) => g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))).scale(1, SLIM, SLIM).translate(0, 0, D.crownZ);

  async function buildCrown({ M, F, report, model }) {
    const group = new THREE.Group(); group.name = 'crown';
    const material = model?.material, mark = material === 'everose' ? 'coronet and two dots' : material === 'platinum' ? 'coronet and one dot' : 'coronet and bar';
    const { flats, turned } = body(), set = (g) => g.rotateZ(TAU / 4 - PHASE);
    // The teeth's flats: light and dark by turns [R] F. In the display case the rows' room does that, in the studio the polish's.
    const sides = twin(F.rowsAO); sides.envMap = F.polishAO.envMap; sides.onBeforeRender = F.rowsAO.onBeforeRender;
    const parts = [[set(flats), sides, 'crown, teeth'], [set(turned), F.polishAO, 'crown, cap and shoulder'], [emblem(material), F.polishAO, `crown, ${mark}`], [lathe([[[2.05, D.crownX0 - 0.7], [2.05, D.crownX0]]], { segs: 72 }), M.dark, 'crown tube']];
    let triangles = 0;
    for (const [g, m, name] of parts) {
      const o = new THREE.Mesh(place(g), m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o);
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
      for (const key of ['position', 'normal']) if (g.attributes[key].array.some((v) => !Number.isFinite(v))) (report.warnings ||= []).push(`crown: ${name} has a ${key} that is not a number`);
    }
    report.crown = { teeth: TEETH, end: +X1.toFixed(2), triangles };
    return { group };
  }

  return { buildCrown };
};
