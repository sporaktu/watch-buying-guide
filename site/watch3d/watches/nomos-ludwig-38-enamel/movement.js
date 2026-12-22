// The hand-wound NOMOS DUW 4001 through the glass back of ref. 237, as real separate parts: main plate, the layer over it, the
// three-quarter bridge and the balance cock with their bevels, the click and its cover, ratchet and crown wheel, screws, jewels, the
// regulator, and a balance that swings on its spring. movement-parts.js has every outline and height and says how they were read;
// movement-finish.js has the ribbing, the sunburst, the perlage and the engraving. This file gives the outlines their bodies.
//
// Built in the movement's own millimetres, facing +Z in a group turned half a turn about Y: x is right and y up as the back shows it
// with 12 up, z 0 is the bridges' ribbed face (D.moveBottom, nothing stands above it) and z -2.6 the dial side (D.moveTop).
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, merge, polyArea } from '../../kit/geo.js';
import { screw, centred, beat } from '../../kit/finishes.js';
import { COL } from './finish.js';
import * as P from './movement-parts.js';
import { engravingMap, ribbed, swirled, brushed, turned, spotted, struck, blasted, plain } from './movement-finish.js';

const Z = P.Z, UP = [0, 0, 1];

// ---------------------------------------------------------------- solids
/** Every piece carries the same attributes, so that whatever shares a material can be drawn at once. */
const loose = (g) => {
  const o = g.index ? g.toNonIndexed() : g, p = o.attributes.position, n = p.count, uv = new Float32Array(n * 2);
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'finCentre', 'color'].includes(k)) o.deleteAttribute(k);
  for (let i = 0; i < n; i++) { uv[i * 2] = p.getX(i) + p.getZ(i) * 0.7; uv[i * 2 + 1] = p.getY(i) + p.getZ(i) * 0.4; }      // never flat: the grain's frame is built from it
  o.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (!o.attributes.finCentre) o.setAttribute('finCentre', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!o.attributes.color) o.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return o;
};
/** Paints a part's own shade: k(x, y, z, normal z) is 0..1. */
const shaded = (g, k) => {
  const o = loose(g), p = o.attributes.position, m = o.attributes.normal, c = o.attributes.color;
  for (let i = 0; i < p.count; i++) { const v = k(p.getX(i), p.getY(i), p.getZ(i), m.getZ(i)); c.setXYZ(i, v, v, v); }
  return o;
};
const mesh3 = (pos, nor) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };

/** Runs of [bevel width, points] as one loop: the points, and for every edge the width of its bevel. */
function outline(runs) {
  const pts = [], wide = [];
  runs.forEach(([w, list], k) => list.forEach((p, i) => {
    const last = pts[pts.length - 1];
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.004) return;
    pts.push(p); wide.push(i === list.length - 1 ? Math.min(w, runs[(k + 1) % runs.length][0]) : w);
  }));
  while (Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.004) { pts.pop(); wide.pop(); }
  return { pts, wide };
}
const turnRound = ({ pts, wide }, ccw) => {
  if (polyArea(pts) > 0 === ccw) return { pts, wide };
  const n = pts.length;
  return { pts: pts.slice().reverse(), wide: wide.map((_, i) => wide[(2 * n - 2 - i) % n]) };
};
/**
 * A flat part whose edges have bevels of differing widths, 45 degrees and a little round. Returns the flat top, the bevels and the
 * upright walls apart, as each takes its own finish. holes: loops with one hair of a bevel.
 */
function slab(runs, z0, z1, { holes = [], hair = 0.03, wallShade = 0.5 } = {}) {
  const loops = [turnRound(outline(runs), true), ...holes.map((h) => turnRound(outline([[hair, h]]), false))], inner = [], out = [];
  for (const { pts, wide } of loops) {
    const n = pts.length, N = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
    const top = pts.map((p, i) => {
      const h = (i + n - 1) % n, a = N[h], b = N[i], wa = wide[h], wb = wide[i], s = a[0] * b[1] - a[1] * b[0];
      let x, y;
      if (Math.abs(s) < 0.12) { const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1, w = (wa + wb) / 2; x = -(a[0] + b[0]) / l * w; y = -(a[1] + b[1]) / l * w; }
      else { x = -(wa * b[1] - wb * a[1]) / s; y = -(a[0] * wb - b[0] * wa) / s; }
      const l = Math.hypot(x, y), most = 2.2 * Math.max(wa, wb); if (l > most) { x *= most / l; y *= most / l; }
      return [p[0] + x, p[1] + y];
    });
    for (let pass = 0; pass < 12; pass++) for (let i = 0; i < n; i++) {        // where a tight corner folds the inner line over itself, draw it together
      const j = (i + 1) % n; if ((top[j][0] - top[i][0]) * (pts[j][0] - pts[i][0]) + (top[j][1] - top[i][1]) * (pts[j][1] - pts[i][1]) >= 0) continue;
      const m = [(top[i][0] + top[j][0]) / 2, (top[i][1] + top[j][1]) / 2]; top[i] = m; top[j] = m;
    }
    inner.push(top); out.push(N);
  }
  const T = [], TN = [], E = [], EN = [], W = [], WN = [], flat = inner.flat();
  const v2 = (l) => l.map((p) => new THREE.Vector2(p[0], p[1]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(inner[0]), inner.slice(1).map(v2))) {
    const [A, B, C] = [flat[a], flat[b], flat[c]], s = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(s) < 1e-9) continue;
    for (const v of s > 0 ? [A, B, C] : [A, C, B]) { T.push(v[0], v[1], z1); TN.push(...UP); }
  }
  loops.forEach(({ pts, wide }, li) => {
    const n = pts.length, top = inner[li], N = out[li];
    const share = (e, o) => { const a = N[e], b = N[(o + n) % n]; if (a[0] * b[0] + a[1] * b[1] < 0.75) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    const deep = pts.map((_, i) => Math.min((wide[(i + n - 1) % n] + wide[i]) / 2, (z1 - z0) * 0.8));
    const put = (P3, N3, i, t, nn, lean) => {
      const bulge = 0.1 * Math.sin(Math.PI * Math.max(0, t)), k = Math.max(0, t) - bulge * 0.7, h = Math.max(0, t) + bulge * 0.7, d = deep[i];
      P3.push(pts[i][0] + (top[i][0] - pts[i][0]) * k, pts[i][1] + (top[i][1] - pts[i][1]) * k, t < 0 ? z0 : z1 - d + d * h);
      N3.push(nn[0] * Math.cos(lean), nn[1] * Math.cos(lean), Math.sin(lean));
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = share(i, i - 1), b = share(i, i + 1);
      const strip = (P3, N3, t0, t1, l0, l1) => { put(P3, N3, i, t0, a, l0); put(P3, N3, j, t0, b, l0); put(P3, N3, j, t1, b, l1); put(P3, N3, i, t0, a, l0); put(P3, N3, j, t1, b, l1); put(P3, N3, i, t1, a, l1); };
      strip(W, WN, -1, 0, 0, 0);
      if (wide[i] > 0) { strip(E, EN, 0, 0.5, 26 * DEG, 45 * DEG); strip(E, EN, 0.5, 1, 45 * DEG, 64 * DEG); }
    }
  });
  return { top: mesh3(T, TN), bevel: E.length ? mesh3(E, EN) : null, wall: shaded(mesh3(W, WN), (x, y, z) => (z > z0 + 1e-6 ? 1 : wallShade)) };
}
/** A turned part about `at`: runs of [radius, z] from the middle outward, faces up and out; every run ends in a crease. */
const lathe = (at, runs, segs = 48) => merge(runs.map((run) => {
  const g = new THREE.LatheGeometry(run.map((p) => new THREE.Vector2(p[0], p[1])).reverse(), segs);
  g.rotateX(Math.PI / 2); g.translate(at[0], at[1], 0);
  return centred(loose(g), at);
}));
const face = (loop, z) => slab([[0, loop]], z - 0.01, z).top;
/** Teeth with rounded tips and hollow gaps, as both winding wheels have them; from and to, in degrees, for part of a wheel. */
const TOOTH = [[-0.5, 0], [-0.44, 0.03], [-0.38, 0.14], [-0.335, 0.36], [-0.28, 0.64], [-0.2, 0.88], [-0.08, 1], [0.08, 1], [0.2, 0.88], [0.28, 0.64], [0.335, 0.36], [0.38, 0.14], [0.44, 0.03]];
const POINTED = [[-0.5, 0], [-0.3, 0.1], [-0.08, 0.95], [0.08, 0.95], [0.3, 0.1]];
const gear = (tip, root, teeth, at, turn = 0, form = TOOTH, from = 0, to = 360) => {
  const o = [], step = 360 / teeth;
  for (let i = 0; i * step < to - from - 1e-6; i++) for (const [t, d] of form) o.push(P.polar(root + (tip - root) * d, turn + from + (i + t) * step, at));
  return o;
};
/** A flat strip bent along a line in the plane. */
function strip(line, w) {
  const p = P.smooth(line, 5), n = p.length, side = (s) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] - (b[1] - a[1]) / l * w / 2 * s, q[1] + (b[0] - a[0]) / l * w / 2 * s]; });
  return [...side(1), ...side(-1).reverse()];
}

// ---------------------------------------------------------------- what stands still
function buildStill(add) {
  const put = (s, top, { bevel = 'bevel', wall = 'wall' } = {}) => { add(top, s.top); if (s.bevel) add(bevel, s.bevel); add(wall, s.wall); };
  const along = (g, deg) => centred(loose(g), [Math.cos(deg * DEG), Math.sin(deg * DEG)]);      // which way brushed() runs
  const jewel = (at, r, z) => {                          // a flat stone with a hollow cup, the pivot in it
    add('jewel', shaded(lathe(at, [[[r * 0.2, z - r * 0.3], [r * 0.34, z - r * 0.2], [r * 0.5, z - r * 0.06]], [[r * 0.5, z - r * 0.06], [r * 0.56, z - 0.005], [r * 0.84, z], [r * 0.95, z - 0.02], [r, z - 0.08]]], 40), (x, y) => { const q = Math.hypot(x - at[0], y - at[1]) / r; return q < 0.36 ? 0.4 : q < 0.52 ? 1 : 0.78 - 0.35 * Math.max(0, (q - 0.6) / 0.4); }));
    add('steel', lathe(at, [[[0, z - r * 0.1], [r * 0.08, z - r * 0.12], [r * 0.15, z - r * 0.2], [r * 0.2, z - r * 0.34]]], 18));
  };
  const well = (at, r, z, d) => add('dark', lathe(at, [[[0, z - d], [r, z - d]]], 32));
  const setScrew = (s, r, z, key, { slot = 0.15, deep = 0.35, bevel = 0.04 } = {}) => { const g = screw(s.at, r, z - deep, z, s.deg, { slot, bevel }); add(key, g.head); add(key === 'blue' ? 'blue' : 'steel', shaded(g.slot, () => (key === 'blue' ? 0.22 : 0.45))); };

  // ---- the main plate: rim, strip and field at the right, the ground under the balance, the drum to the dial side
  put(slab(P.RIM, Z.drum, Z.plate), 'blast');
  put(slab(P.STRIP, Z.drum, Z.plate), 'ground', { bevel: 'wall' });
  put(slab(P.MADEFIELD, Z.drum, Z.made), 'field', { bevel: 'wall' });
  put(slab(P.GROUND, Z.drum, Z.ground, { holes: [P.ring(P.ESCAPE.r, P.ESCAPE.at), P.ring(P.STUDSCREW.r + 0.05, P.STUDSCREW.at), ...P.PLATEPINS.map((p) => P.ring(p.r + 0.035, p.at, 36))] }), 'ground', { bevel: 'wall' });
  put(slab(P.LAND, Z.ground - 0.02, Z.ground + 0.05), 'ground', { bevel: 'wall' });
  put(slab(P.PALLETCOCK, Z.ground - 0.02, Z.pallet, { holes: [P.ring(P.PALLETJEWEL.r + 0.03, P.PALLETJEWEL.at, 36)] }), 'ground');
  add('fine', lathe(P.PALLETJEWEL.at, [[[P.PALLETJEWEL.r + 0.03, Z.pallet + 0.02], [P.PALLETJEWEL.ring, Z.pallet + 0.02]]], 48)); jewel(P.PALLETJEWEL.at, P.PALLETJEWEL.r, Z.pallet - 0.02);
  for (const p of P.PLATEPINS) { add('ground', lathe(p.at, [[[0, Z.ground + 0.04], [p.r - 0.03, Z.ground + 0.04]]], 36)); add('steel', lathe(p.at, [[[p.r - 0.03, Z.ground + 0.04], [p.r, Z.ground + 0.01], [p.r, Z.ground - 0.2]]], 36)); }
  setScrew(P.STUDSCREW, P.STUDSCREW.r, Z.ground + 0.04, 'blue');
  add('dark', lathe([0, 0], [[[0, Z.made - 0.03], [11.1, Z.made - 0.03]]], 96));
  add('drum', lathe([0, 0], [[[11.35, Z.drum], [11.35, Z.back + 0.05], [11.3, Z.back]]], 144), new THREE.CircleGeometry(11.3, 96).rotateX(Math.PI).translate(0, 0, Z.back), new THREE.RingGeometry(11.0, P.R0 - 0.005, 144).rotateX(Math.PI).translate(0, 0, Z.drum));
  put(slab([[0.02, P.PALLETS]], Z.ground - 0.12, Z.ground + 0.06), 'shadow', { bevel: 'steel' }); { const s = slab([[0.02, P.PALLETSTONE]], Z.ground - 0.1, Z.ground + 0.02); add('jewel', s.top, s.bevel, s.wall); }
  add('gilt', shaded(lathe([2.6, -3.9], [[[0.2, Z.made - 0.01], [1.3, Z.made - 0.01]]], 40), () => 0.3));      // the escape wheel, deep in its opening

  // ---- the layer under the bridges, and the gilt wheel that runs between them out over the balance
  put(slab(P.MID, Z.plate - 0.05, Z.mid), 'blast');
  const T = P.THIRD, tz = Z.third, wheel = slab([[0, [...gear(T.tip, T.root, T.teeth, [0, 0], 0, POINTED, T.from, T.to), ...P.bow(T.rin, T.to, T.from)]]], tz - 0.12, tz);
  put(wheel, 'gilt', { wall: 'giltEdge' });
  put(slab([[0.015, [[1.0, -T.spokeW / 2], [T.rin + 0.06, -T.spokeW / 2], [T.rin + 0.06, T.spokeW / 2], [1.0, T.spokeW / 2]].map(([x, y]) => P.polar(Math.hypot(x, y), T.spoke + Math.atan2(y, x) / DEG))]], tz - 0.12, tz - 0.004), 'gilt', { bevel: 'giltEdge', wall: 'giltEdge' });

  // ---- the three-quarter bridge, the cock and the click's cover
  const holes = [...P.BLUE.map((s) => P.ring(P.BLUESCREW.sink, s.at)), ...P.JEWELS.map((j) => P.ring(j.sink, j.at)), P.ring(P.STEMSCREW.sink, P.STEMSCREW.at)], on = (list) => list.filter((_, i) => i !== 1);
  put(slab(P.MAIN, Z.slab, Z.face, { holes: on(holes) }), 'ribs');
  put(slab(P.COCK, Z.slab, Z.face, { holes: [holes[1]] }), 'ribs');
  const cover = slab(P.COVER, Z.slab, Z.face - 0.004, { holes: [P.ring(P.SCREWS[0].r + 0.03, P.SCREWS[0].at)] });
  add('grain', along(cover.top, 24)); add('bevel', cover.bevel); add('wall', cover.wall);
  // their outer walls run on down to that layer; between the wells and the rim nothing shows
  const skirt = (a0, a1) => { const n = Math.ceil((a1 - a0) / 1.5); add('wall', shaded(gridGeo(2, n + 1, (i, j, o) => { const p = P.polar(11.4, a0 + (a1 - a0) * j / n); o[0] = p[0]; o[1] = p[1]; o[2] = i ? Z.slab + 0.02 : Z.mid - 0.02; }, null, { flip: true }), (x, y, z) => (z > Z.slab ? 1 : 0.6))); };
  for (const [a, b] of [[148.4, 212.3], [221.7, 253.4], [267, 323], [54.9, 70], [83.6, 140.6], [23, 44.1]]) skirt(a, b);
  const pocket = (loop) => add('wall', shaded(slab([[0, loop]], Z.mid, Z.slab + 0.01).wall, () => 0.55));   // and round the pockets of the rim
  for (const k of [1, 3, 5, 10]) pocket(P.smooth(P.MAIN[k][1], 1).concat([P.polar(9.5, Math.atan2(P.MAIN[k][1][8][1], P.MAIN[k][1][8][0]) / DEG)]));

  // ---- the wells for the winding wheels, the click's pocket, and what lies open under the wheels
  const V = P.RATCHET, K = P.CROWN, low = (g, k = 0.85) => shaded(g, () => k);
  add('blast', low(lathe(V.at, [[[3.2, Z.floor], [V.well + 0.1, Z.floor]]], 96)), low(lathe(K.at, [[[2.2, Z.floor - 0.004], [K.well + 0.08, Z.floor - 0.004]]], 96)));
  add('blast', low(face([[-4.7, 9.05], [-5.45, 9.7], [-7.45, 8.3], [-7.6, 7.6], [-8.3, 7.1], [-8.85, 7.25], ...P.bow(11.38, 141, 148, [0, 0], 0.3), [-9.65, 5.5], [-9.2, 4.7], [-8.5, 4.4], [-7.6, 4.7], [-6.9, 5.9], [-6.3, 6.8], [-6.1, 6.3], ...P.bow(V.well - 0.3, 170, 130, V.at, 0.4)], Z.floor + 0.02)));
  for (const g of P.GAPS) add('wall', shaded(face(g, Z.floor + 0.03), () => 0.2));
  add('dark', face([...P.bow(0.38, 270, 180, [-8.9, -1.09], 0.06), ...P.bow(0.38, 180, 0, [-8.9, 1.15], 0.06), ...P.bow(0.38, 0, -90, [-8.9, -1.09], 0.06)], Z.floor + 0.035));
  for (const [a, b] of P.GLINTS) add('gilt', centred(shaded(face([...P.bow(4.24, a - 3, b - 4, V.at), ...P.bow(3.3, b + 5, a + 3, V.at)], Z.floor + 0.07), (x, y) => 0.9 - 0.75 * Math.max(0, Math.hypot(x - V.at[0], y - V.at[1]) - 3.4)), V.at));
  add('gilt', centred(loose(face([...P.bow(3.37, -33, -9, K.at), ...P.bow(3.16, -9, 24, K.at), ...P.bow(2.5, 24, -33, K.at)], Z.floor + 0.09)), K.at));
  add('blast', shaded(face([...P.bow(3.36, -9, 4, K.at), ...P.bow(3.04, 4, -9, K.at)], Z.floor + 0.12), () => 0.45));
  const N = P.SLOTPINION;                                // the winding pinion: only its back shows, as ridges in the slot
  { const n = Math.round(2 * N.half / N.pitch) * 8; add('steel', shaded(gridGeo(n + 1, 2, (i, j, o) => { const y = -N.half + 2 * N.half * i / n; o[0] = j ? N.x1 : N.x0; o[1] = N.y + y; o[2] = -0.25 - N.r + Math.sqrt(N.r * N.r - y * y) - 0.05 * Math.abs(Math.sin(Math.PI * y / N.pitch)) ** 0.7; }, null, { flip: true }), (x, y, z) => 1 - 0.7 * Math.min(1, Math.max(0, (-0.25 - z - (y - N.y) ** 2 / (2 * N.r)) / 0.05)))); }
  add('fine', new THREE.CylinderGeometry(0.45, 0.45, 2.1, 28, 1, true).rotateZ(Math.PI / 2).translate(-10.35, N.y, Z.plate - 0.2));      // the stem, seen only at the plate's side

  // ---- ratchet wheel, its screw; crown wheel with its cap and two screws
  const face2 = Math.atan2(K.at[1] - V.at[1], K.at[0] - V.at[0]) / DEG, teeth = (w, turn) => put(slab([[0.03, gear(w.tip, w.root, w.teeth, w.at, turn)]], Z.tooth - 0.2, Z.tooth, { holes: [P.ring(w.root - 0.25, w.at, 60)] }), 'fine', { bevel: 'steel', wall: 'dull' });
  teeth(V, face2); teeth(K, face2 + 180 + 180 / K.teeth);
  const dish = (r0, z0, r1, z1, sag) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [r0 + (r1 - r0) * t, z0 + (z1 - z0) * t - sag * Math.sin(Math.PI * t)]; });
  add('ratchet', lathe(V.at, [dish(V.bore, Z.disc - 0.075, V.bowl, Z.disc - 0.012, 0.008), dish(V.bowl, Z.disc - 0.012, V.disc - 0.05, Z.disc, 0.045)], 128));
  add('steel', lathe(V.at, [[[V.disc - 0.05, Z.disc], [V.disc - 0.015, Z.disc - 0.015], [V.disc, Z.disc - 0.05], [V.disc, Z.tooth - 0.02]]], 128));
  add('wall', shaded(lathe(V.at, [[[0.9, -0.2], [V.bore + 0.03, -0.2]]], 48), () => 0.12)); setScrew({ at: V.at, deg: P.RATCHETSCREW.deg }, P.RATCHETSCREW.r, Z.disc - 0.005, 'fine', { slot: 0.1, bevel: 0.05, deep: 0.25 });
  add('crown', lathe(K.at, [[[K.cap + 0.05, Z.crown - 0.01], [K.ring, Z.crown - 0.01]]], 128));
  add('steel', lathe(K.at, [[[K.ring, Z.crown - 0.01], [K.ring + 0.03, Z.crown - 0.025], [K.disc, Z.crown - 0.07], [K.disc, Z.tooth - 0.02]]], 128)); well(K.at, K.cap + 0.07, 0, 0.12);
  const cap = slab([[0.035, P.ring(K.cap, K.at, 128)]], Z.crown - 0.1, Z.crown, { holes: P.CAPSCREWS.map((s) => P.ring(P.CAPSCREW.sink, s.at, 44)) }); put(cap, 'fine', { bevel: 'steel', wall: 'dull' });
  for (const s of P.CAPSCREWS) { well(s.at, P.CAPSCREW.sink + 0.02, Z.crown, 0.09); setScrew(s, P.CAPSCREW.r, Z.crown - 0.004, 'fine', { slot: 0.14, bevel: 0.025, deep: 0.085 }); }

  // ---- click, screws, jewels
  const click = slab(P.CLICK, Z.floor + 0.05, Z.tooth + 0.05, { holes: [P.CLICKSLOT] }); add('grain', along(click.top, 50)); add('steel', click.bevel); add('dull', click.wall);
  const step = slab([[0, P.CLICKSLOT]], Z.floor, Z.floor + 0.06, { holes: [P.CLICKSLOT.map(([x, y]) => { const c = [-8.365, 5.755]; return [c[0] + (x - c[0]) * 0.8, c[1] + (y - c[1]) * 0.8]; })] }); add('dull', step.top, step.wall);
  P.SCREWS.forEach((s, i) => { setScrew(s, s.r, Z.steel + 0.02, 'fine', { deep: 0.3 }); if (!i) well(s.at, s.r + 0.05, 0, 0.3); });
  for (const s of P.BLUE) { setScrew(s, P.BLUESCREW.r, Z.blue, 'blue', { slot: 0.155, bevel: 0.03 }); add('wall', shaded(lathe(s.at, [[[P.BLUESCREW.r - 0.05, -0.42], [P.BLUESCREW.sink + 0.01, -0.4]]], 40), () => 0.22)); }
  const sink = (at, r, R, d) => { const s = [[r, -d], [r + (R - r) * 0.4, -d * 0.8], [R - 0.01, -0.03]]; add('wall', lathe(at, [s], 44)); };
  for (const j of P.JEWELS) { jewel(j.at, j.r, Z.jewel); sink(j.at, j.r * 0.99, j.sink, -Z.jewel + 0.06); }
  { const s = P.STEMSCREW; setScrew(s, s.r, -0.18, 'fine'); add('blast', low(lathe(s.at, [[[s.r + 0.02, -0.3], [s.sink, -0.28]]], 40), 0.7)); well(s.at, s.r + 0.04, 0, 0.34); }
  for (const s of P.LOWSCREWS) { setScrew(s, s.r, -0.42, 'fine'); add('steel', lathe(s.at, [[[s.r + 0.03, -0.62], [s.r + 0.05, -0.5], [s.r + 0.13, -0.5], [s.r + 0.16, -0.56], [s.r + 0.16, Z.mid]]], 44)); well(s.at, s.r + 0.05, 0, 0.62); }
  for (const s of P.CASESCREWS) { setScrew(s, s.r, -0.24, 'fine', { slot: 0.1, bevel: 0.05, deep: 0.35 }); add('steel', shaded(lathe(s.at, [[[0.6, -0.58], [0.6, Z.mid]]], 32), () => 0.5)); }

  // ---- the cock's seat, the shock setting and the two rings of the regulator
  const B = P.BAL, H = P.SHOCK, zs = Z.shock, zb = Z.boss;
  add('blast', low(lathe(B, [[[H.r - 0.1, zb], [2.07, zb]]], 80), 0.8), low(face([...P.bow(2.17, 42, 152, B), ...P.bow(2.0, 152, 42, B)], zb), 0.8)); add('wall', shaded(lathe(B, [[[2.07, zb], [2.08, Z.foot]]], 80), () => 0.5));
  const notch = (r) => { const h = Math.asin(H.slot / r) / DEG; return [H.tilt, H.tilt + 180].map((a) => [a - h, a + h]); };
  const [[a0, a1], [b0, b1]] = notch(H.land), [[c0, c1], [d0, d1]] = notch(H.bore), rot = (a) => a + 360;
  const half = (o0, o1, i0, i1) => [[0, P.bow(H.r, o0, o1, B, 0.1)], [0.012, P.bow(H.bore, i1, i0, B, 0.1)]];
  for (const h of [half(a1, b0, c1, d0), half(b1, rot(a0), d1, rot(c0))]) {
    const s = slab([[0.13, h[0][1]], [0.015, h[1][1]]], zb - 0.02, zs); add('ringed', centred(loose(s.top), B)); add('steel', s.bevel); add('dull', s.wall);
  }
  add('dull', lathe(B, [[[H.setting - 0.02, zb + 0.03], [H.bore + 0.02, zb + 0.03]], [[H.bore, zb + 0.06], [H.r - 0.03, zb + 0.06]]], 60));
  add('steel', lathe(B, [[[H.stone + 0.01, Z.ruby - 0.08], [H.stone + 0.03, Z.ruby - 0.02], [H.setting - 0.02, Z.ruby - 0.02], [H.setting, Z.ruby - 0.05], [H.setting, zb]]], 60));
  add('jewel', shaded(lathe(B, [[[0, Z.ruby - 0.05], [0.1, Z.ruby - 0.05]], [[0.1, Z.ruby - 0.05], [0.14, Z.ruby - 0.02], [0.22, Z.ruby - 0.03]], [[0.22, Z.ruby - 0.03], [0.24, Z.ruby], [0.42, Z.ruby - 0.005], [H.stone, Z.ruby - 0.06]]], 48), (x, y) => { const q = Math.hypot(x - B[0], y - B[1]); return q < 0.21 ? 0.5 : 1; }));
  const spring = (loop) => { const s = slab([[0.02, loop]], Z.ruby + 0.02, Z.ruby + 0.075); add('gilt', s.top); add('giltEdge', s.bevel, s.wall); };
  for (const l of P.LYRE) spring(strip(l, 0.125)); spring(P.LYRETAB);
  const plateOf = (loop, z, t, o) => { const s = slab([[0.025, loop]], z - t, z, o); add('steel', s.top); add('steel', s.bevel); add('dull', s.wall); };
  plateOf(P.FORK, Z.index2, 0.12); plateOf(P.INDEX, Z.index, 0.09, { holes: [P.INDEXHOLE] });
  plateOf(P.STUDLOOP, Z.cap - 0.002, 0.24); add('steel', shaded(lathe(P.STUDCAP.at, [[[0, -0.012], [0.05, 0 - 0.004], [0.09, -0.02], [0.17, 0 - 0.001]]], 28), (x, y) => { const q = Math.hypot(x - P.STUDCAP.at[0], y - P.STUDCAP.at[1]); return q < 0.12 ? 0.6 : 1; }));
  add('steel', lathe([8.25, -3.02], [[[0.14, -0.2], [0.17, -0.24], [0.17, Z.spring - 0.06], [0.1, Z.spring - 0.14], [0.001, Z.spring - 0.16]].slice(0, 3)], 24));
  { const s = slab([[0.03, P.BLOCKLOOP]], Z.block - 0.3, Z.block); add('gilt', centred(loose(s.top), P.GILTBLOCK.at)); add('giltEdge', s.bevel, s.wall, lathe(P.GILTBLOCK.at, [[[0, Z.block + 0.012], [0.05, Z.block + 0.01], [0.09, Z.block + 0.002], [0.13, Z.block + 0.004], [0.17, Z.block + 0.003]]], 28)); }
  for (const x of [-0.09, 0.09]) add('giltEdge', lathe([P.GILTBLOCK.at[0] + x * 0.28, P.GILTBLOCK.at[1] - 0.08 + x], [[[0.04, Z.block - 0.3], [0.04, Z.spring]]], 12));      // the two pins that hold the spring
}

/** The balance, about its own staff: the gilt rim with its step, three arms that widen into it, collet and staff. */
function buildBalance(add) {
  const N = P.BALANCE, o = [0, 0], z = Z.rim, f = Z.rimFoot;
  add('rim', lathe(o, [[[N.rin, z - 0.05], [N.rin + 0.03, z - 0.008], [N.rin + 0.07, z], [N.r - 0.06, z], [N.r - 0.02, z - 0.012], [N.r, z - 0.05]], [[N.r, z - 0.05], [N.r, f]]], 160));
  add('rim', shaded(lathe(o, [[[N.rin - 0.18, z - 0.17], [N.rin, z - 0.15]], [[N.rin, z - 0.15], [N.rin, z - 0.05]].reverse()], 160), (x, y, h) => (h > z - 0.06 ? 0.8 : 0.4)));
  add('rim', shaded(lathe(o, [[[N.rin - 0.18, f], [N.rin - 0.18, z - 0.17]].reverse()], 160), () => 0.4));
  for (const a of N.arms) {
    const s = slab([[0.025, [...N.arm.map(([x, y]) => [x, -y]), ...N.arm.slice().reverse()].map(([x, y]) => P.polar(Math.hypot(x, y), a + Math.atan2(y, x) / DEG))]], z - 0.27, z - 0.13);
    add('arm', s.top); add('rim', s.bevel, s.wall);
  }
  add('staff', lathe(o, [[[0.1, Z.foot - 0.02], [0.42, Z.foot - 0.02], [0.44, Z.foot - 0.05], [0.44, z - 0.1]], [[0.44, z - 0.1], [0.7, z - 0.1], [0.72, z - 0.13], [0.72, z - 0.25]]], 40));
  for (const a of [-86, -51, 34]) { const c = P.polar(N.r + 0.002, a), g = new THREE.CircleGeometry(0.045, 12).rotateY(Math.PI / 2).rotateZ(a * DEG).translate(c[0], c[1], (z + f) / 2); add('dark', g); }      // small bores in the rim's side
}

/** The balance spring as a ribbon. Its inner end turns with the balance and the last bow stands still, so the coils breathe between them. */
function balanceSpring(material) {
  const S = P.SPRING, a1 = S.kink, a0 = a1 - 360 * S.turns, end = S.stud, n = S.turns * 60, m = 40, wide = 0.026, tall = 0.13, pos = [], nor = [], hold = [];
  const at = (i) => { if (i <= n) { const t = i / n; return [a0 + (a1 - a0) * t, S.r0 + (S.r1 - S.r0) * t, 1 - t]; } const t = (i - n) / m, a = a1 + (end - a1) * t, k = Math.min(1, (a - a1) / 14); return [a, S.r1 + (S.out - S.r1) * k * k * (3 - 2 * k), 0]; };
  const side = [[-1, 0, -1, 0], [-1, 1, -1, 0], [-1, 1, 0, 1], [1, 1, 0, 1], [1, 1, 1, 0], [1, 0, 1, 0]];
  const push = (i, k) => { const [a, r, h] = at(i), [s, u, nr, nz] = side[k], c = Math.cos(a * DEG), d = Math.sin(a * DEG), R = r + s * wide / 2; pos.push(R * c, R * d, Z.spring + u * tall); nor.push(nr * c, nr * d, nz); hold.push(h); };
  for (let i = 0; i < n + m; i++) for (const k of [0, 2, 4]) { push(i, k); push(i, k + 1); push(i + 1, k + 1); push(i, k); push(i + 1, k + 1); push(i + 1, k); }
  const g = mesh3(pos, nor), twist = { value: 0 }, mat = material.clone(), base = material.onBeforeCompile, key = material.customProgramCacheKey();
  g.setAttribute('nvHold', new THREE.Float32BufferAttribute(hold, 1)); mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = (s, r) => {
    base.call(mat, s, r); s.uniforms.uTwist = twist;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTwist; attribute float nvHold;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat nvA = uTwist * nvHold; mat2 nvR = mat2( cos( nvA ), sin( nvA ), - sin( nvA ), cos( nvA ) ); objectNormal.xy = nvR * objectNormal.xy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xy = nvR * transformed.xy;');
  };
  mat.customProgramCacheKey = () => `${key} duw spring`;
  const o = new THREE.Mesh(g, mat); o.name = 'balance spring'; o.userData.wind = (a) => { twist.value = a; };
  return o;
}

export async function buildMovement({ F, D, frozen = false, report }) {
  const group = new THREE.Group(), mv = new THREE.Group(); group.name = 'movement'; mv.name = 'DUW 4001'; group.add(mv);
  mv.rotation.y = Math.PI; mv.position.z = D.moveBottom; mv.scale.set(D.moveR / P.R0, D.moveR / P.R0, D.moveT / P.THICK);

  const map = engravingMap(report), gold = new THREE.Color(COL.gilt).toArray();
  const mat = {
    ribs: ribbed(F.rhodium, map, gold), ground: spotted(F.rhodium), field: struck(F.rhodium, map), blast: blasted(F.rhodium, 'blast'), wall: blasted(F.rhodium, 'wall', { rough: 1.2, depth: 0.05, tone: 0.9 }), drum: F.rhodium,
    bevel: blasted(F.bevel, 'bevel', { rough: 2.2, depth: 0.05, grain: 0.1, soft: 0.4 }), grain: brushed(F.rhodium, 'grain'),
    ratchet: swirled(F.rhodium, 'ratchet', { bend: 0.28, rays: 900, scratch: 0.3, soft: 0.3 }), crown: swirled(F.rhodium, 'crown', { rays: 520 }), ringed: turned(F.rhodium, 'ringed'),
    fine: plain(F.fine, 'fine', { soft: 0.22, box: 1 }), steel: plain(F.fine, 'steel', { soft: 0.05 }), dull: plain(F.fine, 'dull', { soft: 0.02 }), shadow: F.dark,
    blue: plain(F.screwBlue, 'blue', { soft: 0.3 }), dark: F.dark, jewel: plain(F.jewel, 'jewel', { soft: 0.3, pale: 0.55 }), gilt: turned(F.gilt, 'gilt', { depth: 0.03, scratch: 0.08, rough: 1.5, soft: 0.48, pale: 0.3 }), giltEdge: plain(F.gilt, 'giltEdge', { soft: 0.25, pale: 0.3 }),
    rim: plain(F.gilt, 'rim', { soft: 0.32, pale: 0.3 }), arm: plain(F.gilt, 'arm', { soft: 0.5, pale: 0.3 }), staff: F.fine,
  };
  const CASTS = /ribs|bevel|grain|ratchet|fine|gilt$|rim/;
  /** Meshes by material: parts added under names that share one are drawn together. */
  const gather = (into, build) => {
    const bags = new Map();
    build((key, ...gs) => { const m = mat[key]; if (!m) throw new Error(`no finish called ${key}`); if (!bags.has(m)) bags.set(m, { key, list: [] }); bags.get(m).list.push(...gs.map(loose)); });
    for (const [m, { key, list }] of bags) { const o = new THREE.Mesh(merge(list), m); o.name = `movement ${key}`; o.receiveShadow = true; o.castShadow = CASTS.test(key); into.add(o); }
    return into;
  };
  const still = gather(new THREE.Group(), buildStill), balance = gather(new THREE.Group(), buildBalance), spring = balanceSpring(F.screwBlue);
  still.name = 'plates, bridges and wheels'; balance.name = 'balance';
  for (const o of [balance, spring]) o.position.set(P.BAL[0], P.BAL[1], 0);
  mv.add(still, balance, spring);

  // ---- checks: inside the movement's own room. The two case screws reach past the plate, as they do on the watch
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group), warn = (text) => report.warnings.push(`movement: ${text}`), reach = Math.max(...P.CASESCREWS.map((s) => Math.hypot(...s.at) + s.r));
  if (![box.min.x, box.max.x, box.min.z, box.max.z].every(Number.isFinite)) warn('has a corner that is no number');
  if (box.min.z < D.moveBottom - 1e-3) warn(`stands ${(D.moveBottom - box.min.z).toFixed(3)} mm out towards the back's glass`);
  if (box.max.z > D.moveTop + 1e-3) warn(`stands ${(box.max.z - D.moveTop).toFixed(3)} mm into the dial`);
  if (Math.max(box.max.x, -box.min.x, box.max.y, -box.min.y) > reach + 1e-3) warn('is wider than its case screws reach');

  // ---- the motion: 21,600 beats an hour are three swings a second, about 270 degrees to either side
  const tick = (date) => { if (frozen) return; const a = beat(date, 3).swing * 270 * DEG; balance.rotation.z = a; spring.userData.wind(a); };
  return { group, tick, dispose: () => map.dispose() };
}
