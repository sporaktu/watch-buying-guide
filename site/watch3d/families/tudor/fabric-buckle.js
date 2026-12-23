// The fabric strap's buckle and its two keepers, on the path fabric-line.js solves (fabric-strap.js builds the cloth from the same).
//
//   frame    satin plate with the shield-shaped top bar and two side arms, a narrow polished bevel outside
//   bars     the bottom bar under the tail, the round middle bar the tongue turns on, the thin bar in the cloth's fold
//   tongue   flat, polished, rounded tip; up through the third hole and into the slot in the top bar
//   keepers  two bars round both layers of cloth, satin with bevelled ends and edges
// No engraving is readable on any of the Ranger's in Tudor's pictures, so all are plain. A watch whose buckle differs gives its own('buckle', 'FRAME'):
// the Black Bay Pro's has straight shoulders and, on the top bar, a raised plate with the shield engraved in it (strapsize.js there).
//
// Local axes of each piece: x across the strap, a along it (towards the shield edge), o outward from the wrist, all mm;
// o = 0 is the middle of the cloth. Marks as in fabric-line.js: [R] measured on Tudor's pictures, [E] estimated.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, merge, roundPoly } from '../../kit/geo.js';
import strapband from './fabric-line.js';
import { shield } from '../ranger/emblem.js';

export default (size) => {
  const { STRAP, solveStrap } = size.part(strapband);

  const O = STRAP, T = O.thick, OWN = size.own('buckle', 'FRAME', null);
  const E = O.longer || 0;     // a longer frame than the Ranger's: everything from the middle bar to the shield edge lies this much further on
  const HALF = O.width / 2 + (OWN ? OWN.rim : O.rim ?? 1.86);    // [R] half the frame's width, px 446 to 746: 11.76 on the 20 mm strap, and the same rim on another
  const WINDOW = O.width / 2 + 0.2;   // [R] half the window's, px 467 to 726
  const CORNER = 1.3;           // [R] all four outer corners
  const BEVEL = 0.40;           // [R] the bright line down the sides, 5 px
  const FALL = 0.34;            // [E] and how far it drops
  const ARM_UNDER = -0.35;      // [E] the arms reach this low beside the cloth, to hold the bars
  const LIP = 0.52;             // [R] the top bar's inner wall leans this much, the grey line under it, py 460 to 467
  const SLOT = OWN ? OWN.slot : 1.15;            // [R] half the tongue's slot, 29 px
  const SLOT_END = OWN ? OWN.slotEnd : 25.1 + E;        // [R] py 438
  const TONGUE = OWN ? OWN.tongue : 1.05;          // [R] half the tongue, 27 px
  const TONGUE_T = 0.72;        // [E]
  const TIP = OWN ? OWN.tip : 24.92 + E;            // [R] its tip, a hair short of the slot's end
  const KEEPER = O.width / 2 + (O.keeperRim ?? 1.3);          // [R] half a keeper's width, px 454 to 740
  const KEEPER_EDGE = 0.38, KEEPER_END = 0.5; // [R] its bevels, along the strap and at the ends
  // [R] the shield edge: |x| mm, a mm. py 403 in the middle, 420 in the scoop, 416 at the shoulder
  const SHIELD = OWN ? OWN.edge : [[0, 403], [10, 405.3], [20, 409], [30, 412.5], [40, 415], [50, 417], [60, 418.5], [70, 419.7], [80, 420.2], [90, 420.2], [100, 419.8], [110, 419], [120, 417.5], [128, 416.4]]
    .map(([x, py]) => [x / 12.75 * HALF / 11.76, (758 - py) / 12.75 + E]);

  const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

  /** Vertex shading; the parts use the kit's steels that take it. */
  function shade(g, f) {
    const n = g.attributes.position.count, c = new Float32Array(3 * n);
    for (let k = 0; k < n; k++) c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = f(g.attributes.normal, k);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  }

  /** Collects faces in local [x, a, o] points. Grain runs along the strap on every face, as in the pictures. */
  function skin() {
    const P = [], N = [], U = [], C = [];
    const vert = (p, n, tone) => { C.push(tone); P.push(...p); N.push(...n); U.push(p[1] / BRUSH_TILE, (Math.abs(n[0]) > 0.7 ? p[2] : p[0]) / BRUSH_TILE + (Math.abs(n[1]) > 0.7 ? p[2] / BRUSH_TILE : 0)); };
    const api = {
      /** Quads between two lines of points of the same length; seen from outside, B lies above A when the line runs right. */
      band(A, B, closed = true, tone = 1) {
        const n = A.length, m = closed ? n : n - 1, Q = [];
        for (let i = 0; i < m; i++) {
          const k = (i + 1) % n, d1 = sub(B[k], A[i]), d2 = sub(B[i], A[k]);
          Q.push(unit(cross(d1, d2)));
        }
        const at = (i, side) => {                        // smooth over an arc's small steps, sharp over a real corner
          const q = Q[i], j = side ? i + 1 : i - 1, o = closed ? Q[(j + m) % m] : Q[j];
          return o && q[0] * o[0] + q[1] * o[1] + q[2] * o[2] > 0.82 ? unit([q[0] + o[0], q[1] + o[1], q[2] + o[2]]) : q;
        };
        for (let i = 0; i < m; i++) {
          const k = (i + 1) % n, n0 = at(i, 0), n1 = at(i, 1);
          for (const [p, nn] of [[A[i], n0], [A[k], n1], [B[k], n1], [A[i], n0], [B[k], n1], [B[i], n0]]) vert(p, nn, typeof tone === 'function' ? tone(p) : tone);
        }
        return api;
      },
      /** A flat-lying polygon, seen from outside (up) or from the wrist. */
      face(pts, up, tone = 1) {
        const all = pts;
        const tris = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []);
        for (const [i, j, k] of tris) {
          const a = all[i], b = all[j], c = all[k], n = unit(cross(sub(b, a), sub(c, a)));
          if (n[2] > 0 === up) for (const p of [a, b, c]) vert(p, n, tone); else for (const p of [a, c, b]) vert(p, [-n[0], -n[1], -n[2]], tone);
        }
        return api;
      },
      done() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        return shade(g, (_, k) => C[k]);
      },
    };
    return api;
  }

  /** Points added so that no step along the strap is longer than `step`. */
  function dense(poly, step) {
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.abs(q[1] - p[1]) / step));
      for (let k = 0; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
    });
    return out;
  }

  /** A round bar across the strap; ends stay inside the arms. */
  function barAcross(a, o, r, x0, x1) {
    const g = new THREE.CylinderGeometry(r, r, x1 - x0, 32, 1).toNonIndexed();
    g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, a, o);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / BRUSH_TILE, uv.getX(k) * 6.2832 * r / BRUSH_TILE);
    // [R] where a hole in the tail lies over it, the bar shows black: its outward side is under the cloth
    return shade(g, (nor, k) => (nor.getZ(k) > -0.2 ? 0.04 : 0.5));
  }

  function buildFrame() {
    const top = O.frameTop, out = skin(), shine = skin();
    // the outline, anticlockwise seen from outside: a U, open at the lower edge where the bottom bar joins the arms
    const right = SHIELD.slice(1).reverse(), left = SHIELD.slice(1).map(([x, a]) => [-x, a, 0]), in0 = O.topBar0;
    const shoulder = OWN ? OWN.shoulder : (758 - 416) / 12.75 + E;                // [R] top of the outer corners
    const bend = (sx, a, from) => Array.from({ length: 9 }, (_, k) => { const w = (from + 90 * k / 8) * Math.PI / 180; return [sx * (HALF - CORNER) + CORNER * Math.cos(w), (a ? a - CORNER : CORNER) + CORNER * Math.sin(w), 0]; });
    const raw = [
      [WINDOW, 0, 0.05], ...bend(1, 0, -90), ...bend(1, shoulder, 0), ...right.map(([x, a]) => [x, a, 0]), [0, SHIELD[0][1], 0], ...left,
      ...bend(-1, shoulder, 90), ...bend(-1, 0, 180), [-WINDOW, 0, 0.05], [-WINDOW, in0, 0.4], [-SLOT, in0, 0.08], [-SLOT, SLOT_END, 0.45], [SLOT, SLOT_END, 0.45], [SLOT, in0, 0.08], [WINDOW, in0, 0.4],
    ];
    const line = dense(roundPoly(raw, 0, 7), 1.2), n = line.length;
    // how far the satin face stands back from the outline: the bevel down the sides, a hair along the shield edge and
    // inside, and the leaning wall of the top bar
    const near = insetPoly(line, 1);
    const back = line.map(([x, a], i) => {
      const nx = line[i][0] - near[i][0], na = line[i][1] - near[i][1];
      const outer = Math.abs(x) > WINDOW + 0.3 || a > SLOT_END + 0.4;
      if (outer) return 0.10 + (BEVEL - 0.10) * smooth((Math.abs(nx) - 0.25) / 0.6) + (na < -0.3 && a < 1 ? (BEVEL - 0.1) * smooth((-na - 0.25) / 0.6) * (1 - smooth((Math.abs(nx) - 0.25) / 0.6)) : 0);
      return na < -0.5 && Math.abs(x) > SLOT + 0.05 && a > in0 - 0.5 ? LIP * smooth((-na - 0.4) / 0.5) : 0.05;
    });
    const isLip = back.map((b, i) => b > 0.06 && Math.abs(line[i][0]) < WINDOW + 0.3 && line[i][1] > in0 - 0.5 && line[i][1] < in0 + 0.6);
    const face = line.map((p, i) => [p[0] + (near[i][0] - p[0]) * back[i], p[1] + (near[i][1] - p[1]) * back[i], top]);
    const under = (a) => ARM_UNDER + (O.steelO - ARM_UNDER) * smooth((a - 19.5 - E) / 2.6);
    const drop = (i) => (isLip[i] ? top - under(line[i][1]) - 0.15 : back[i] * FALL / BEVEL);
    const rim = line.map((p, i) => [p[0], p[1], top - drop(i)]);
    const low = line.map((p) => [p[0], p[1], under(p[1]) + 0.1]);
    const foot = line.map((p, i) => [p[0] + (near[i][0] - p[0]) * 0.1, p[1] + (near[i][1] - p[1]) * 0.1, under(p[1])]);
    // [R] the walls round the window are in shade, and the slot round the tongue is a black line
    const inside = ([x, a]) => (Math.abs(x) < SLOT + 0.1 && a > in0 - 0.1 && a < SLOT_END + 0.1 ? 0.06 : Math.abs(x) < WINDOW + 0.05 && a > 0.1 && a < in0 + 0.6 ? 0.2 : 1);
    out.face(face, true).face(foot, false).band(foot, low, true, inside).band(low, rim, true, inside);
    // the polished bevel is everything the satin face stands back from, except the leaning wall
    const run = (ok, to, tone = 1) => {
      for (let i = 0; i < n; i++) { if (ok(i)) { let k = i; const A = [], B = []; while (k < n && ok(k)) { A.push(rim[k], rim[(k + 1) % n]); B.push(face[k], face[(k + 1) % n]); k++; } const a = A.filter((_, q) => q % 2 === 0), b = B.filter((_, q) => q % 2 === 0); a.push(A[A.length - 1]); b.push(B[B.length - 1]); to.band(a, b, false, tone); i = k; } }
    };
    const lip = (i) => isLip[i] || isLip[(i + 1) % n];
    run(i => !lip(i), shine, (p) => (inside(p) < 1 ? 0.25 : 1)); run(lip, out, 0.13);

    // the slot's floor, and the bottom bar, let into the arms
    const box = (x, a0, a1, o0, o1, c, tone = 1) => {
      const p = [[-x, a0], [x, a0], [x, a1], [-x, a1]], t = insetPoly(p, c), at = (q, o) => q.map(v => [v[0], v[1], o]);
      out.face(at(t, o1), true, tone).face(at(p, o0), false).band(at(p, o0), at(p, o1 - c), true, tone).band(at(p, o1 - c), at(t, o1), true, tone);
    };
    box(SLOT + 0.2, O.topBar0 + 0.02, SLOT_END + 0.3, O.steelO + 0.01, O.steelO + 0.55, 0.03, 0.06);
    box(WINDOW + 0.4, 0.06, O.bottomBar1, O.steelO, O.bottomTop, 0.15);
    if (OWN) buildPlate(out, shine, top);
    return { satin: out.done(), shine: shine.done() };
  }

  /** The raised plate on the top bar, open round the tongue, with the shield engraved: drawn as its darker floor on the satin face. */
  function buildPlate(out, shine, top) {
    const { half: x, a1, corner, up } = OWN.plate, a0 = O.topBar0 - 0.02, r = SLOT - 0.05, z = top + up, c = 0.12;
    const line = roundPoly([[-x, a0, 0.1], [-SLOT, a0, 0.05], [-SLOT, SLOT_END, r], [SLOT, SLOT_END, r], [SLOT, a0, 0.05], [x, a0, 0.1], [x, a1, corner], [-x, a1, corner]], 0, 8);
    const near = insetPoly(line, c), at = (q, o) => q.map(([u, a]) => [u, a, o]), dark = ([u, a]) => (Math.abs(u) < SLOT + 0.05 && a < SLOT_END + 0.05 ? 0.12 : 1);
    out.face(at(near, z), true).band(at(line, top - 0.3), at(line, z - c), true, dark);
    shine.band(at(line, z - c), at(near, z), true, (p) => 0.2 + 0.8 * dark(p));
    // where it stands out over the frame's edge its underside shows
    const over = line.filter(([, a]) => a > 26), foot = [...over, [over[over.length - 1][0], 26], [over[0][0], 26]];
    out.face(at(foot, top - 0.3), false, 0.6);
    const { outer, holes } = shield(1), k = [OWN.shield.w / 0.73, OWN.shield.h], put = (q) => q.map(([u, v]) => new THREE.Vector2(u * k[0], OWN.shield.a + v * k[1]));
    const s = new THREE.Shape(put(outer)); s.holes = holes.map((h) => new THREE.Path(put(h)));
    const g = new THREE.ShapeGeometry(s).toNonIndexed(), p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) out.face([0, 1, 2].map((q) => [p.getX(i + q), p.getY(i + q), z + 0.014]), true, 0.5);
  }

  /** The tongue's middle line from the middle bar to its tip, [a, o]; it climbs through the hole in the cloth. */
  const TONGUE_LINE = [[17.2, -0.24], [18.4, -0.27], [19.6, -0.36], [20.5, -0.28], [21.15, 0.08], [21.8, 0.72], [22.45, 1.32], [23.1, 1.66], [23.9, 1.78], [TIP, 1.80]].map(([a, o], i, all) => (i < all.length - 1 ? [a + E, o] : [a, o])); // [E]

  function buildTongue() {
    const lift = (a) => (OWN ? OWN.plate.up * smooth((a - 21.5) / 1.6) : 0);     // it lies in the raised plate's slot
    const curve = new THREE.CatmullRomCurve3(TONGUE_LINE.map(([a, o]) => new THREE.Vector3(0, a, o + lift(a))), false, 'centripetal'), n = 90, r = 0.14, rTip = 0.62;
    const rings = [], total = curve.getLength();
    for (let i = 0; i <= n; i++) {
      const s = i < n - 16 ? i / (n - 16) * (total - rTip) : total - rTip + rTip * Math.sin(Math.PI / 2 * (i - n + 16) / 16);
      const p = curve.getPointAt(Math.min(1, s / total)), t = curve.getTangentAt(Math.min(1, s / total)), e = Math.max(0, s - total + rTip);
      const w = TONGUE - rTip + Math.sqrt(Math.max(1e-6, rTip * rTip - e * e)), h = TONGUE_T / 2;
      const ring = [];
      for (const [sx, so] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (let k = 0; k <= 4; k++) {
        const q = Math.PI / 2 * ((sx > 0 ? (so > 0 ? 0 : 3) : (so > 0 ? 1 : 2)) + k / 4);
        const x = sx * (w - r) + r * Math.cos(q), o = so * (h - r) + r * Math.sin(q);
        ring.push([x, p.y - t.z * o, p.z + t.y * o]);
      }
      rings.push(ring);
    }
    // a smooth skin: normals from the grid of points
    const m = rings[0].length, P = [], N = [], U = [], idx = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) {
      const a = rings[Math.max(0, i - 1)][j], b = rings[Math.min(n, i + 1)][j], c = rings[i][(j + m - 1) % m], d = rings[i][(j + 1) % m];
      P.push(...rings[i][j]); N.push(...unit(cross(sub(d, c), sub(b, a)))); U.push(rings[i][j][1] / BRUSH_TILE, rings[i][j][0] / BRUSH_TILE);
      if (i < n) { const k = (j + 1) % m, q = i * m; idx.push(q + j, q + k, q + m + k, q + j, q + m + k, q + m + j); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(idx);
    // [R] it goes from black where it dives into the cloth to bright on the top bar
    const loose = g.toNonIndexed(), flat = shade(loose, (_, k) => 0.05 + 0.95 * smooth((loose.attributes.position.getY(k) - 21.7 - E) / 2.4)), cap = skin().band(rings[n], rings[n].map(() => curve.getPointAt(1).toArray())).done();
    // it is bent round the middle bar, between two sleeves
    return merge([flat, cap, barAcross(O.midBar, O.midO, O.midR, -TONGUE, TONGUE)]);
  }

  function buildKeeper() {
    const out = skin(), shine = skin(), l = O.keeperLen / 2, gap = 0.1;
    const in0 = -T / 2 - gap, in1 = O.lap + T / 2 + gap, topO = in1 + 0.92, base = topO - 0.32, bot = in0 - 0.45, w = O.width / 2 + 0.17;
    const rect = (x, a, o) => [[-x, -a, o], [x, -a, o], [x, a, o], [-x, a, o]];
    // the top: a satin face with a mitred bevel on all four sides
    const f = rect(KEEPER - KEEPER_END, l - KEEPER_EDGE, topO), b = rect(KEEPER, l, base);
    out.face(f, true); shine.band(b, f);
    // the ring under it: outer section and opening, [x, o], anticlockwise seen from the end that faces the tail
    const outer = [[KEEPER, base], [KEEPER, bot + 0.5], [KEEPER - 0.15, bot + 0.15], [KEEPER - 0.5, bot], [-KEEPER + 0.5, bot], [-KEEPER + 0.15, bot + 0.15], [-KEEPER, bot + 0.5], [-KEEPER, base]];
    const inner = [[w, in1], [w, in0 + 0.2], [w - 0.06, in0 + 0.06], [w - 0.2, in0], [-w + 0.2, in0], [-w + 0.06, in0 + 0.06], [-w, in0 + 0.2], [-w, in1]];
    const lay = (s, a) => s.map(([x, o]) => [x, a, o]);
    out.band(lay(outer, l), lay(outer, -l), false);
    out.band(lay(inner, -l), lay(inner, l), true);
    out.band(lay(outer, -l), lay(inner, -l), true); out.band(lay(inner, l), lay(outer, l), true);
    return { satin: out.done(), shine: shine.done() };
  }

  async function buildBuckle({ M, report }) {
    const L = solveStrap(), group = new THREE.Group();
    group.name = 'buckle';
    // a piece's place on the strap: x across, a along towards the shield edge, o away from the wrist
    const place = (g, u, a0) => {
      const p = L.loop(u), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, p.ty, p.tz), new THREE.Vector3(0, p.ny, p.nz));
      m.setPosition(0, p.y - p.ty * a0, p.z - p.tz * a0);
      return g.applyMatrix4(m);
    };
    const mid = L.half - L.uB, satin = [], shine = [];
    const put = (list, g, u, a0) => list.push(place(g, u, a0));
    const frame = buildFrame();
    put(satin, frame.satin, L.half, mid); put(shine, frame.shine, L.half, mid);
    put(shine, buildTongue(), L.half, mid);
    for (const s of [-1, 1]) put(satin, barAcross(O.midBar, O.midO, O.midR, Math.min(s * (TONGUE + 0.08), s * (WINDOW + 0.4)), Math.max(s * (TONGUE + 0.08), s * (WINDOW + 0.4))), L.half, mid);
    put(satin, barAcross(L.foldA, O.foldO, O.foldBarR, -WINDOW - 0.4, WINDOW + 0.4), L.half, mid);
    for (const a of O.keepers) { const k = buildKeeper(); put(satin, k.satin, L.uB + a, 0); put(shine, k.shine, L.uB + a, 0); }

    const add = (list, m, name) => { const mesh = new THREE.Mesh(merge(list), m); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); };
    add(satin, M.brushedAO, 'buckle satin');
    add(shine, M.polishedAO, 'buckle bevels and tongue');

    let triangles = 0;
    group.traverse(o => { if (o.isMesh) triangles += o.geometry.attributes.position.count / 3; });
    report.buckle = { triangles, draws: group.children.length, keepers: O.keepers.length, engraving: 'none readable, left plain' };
    return { group };
  }

  return { buildBuckle };
};
