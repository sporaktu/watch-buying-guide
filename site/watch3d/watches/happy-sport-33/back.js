// The case back: a polished ring sloping to the glass, six slotted screws in their seats, the engraving, the sapphire that shows the movement
// and the brushed ring under its edge. Built where it lies, facing -z. Measured on Chopard's pictures of the back (278608-3001_04): 47.2 px a mm.
//
// The engraving is laid on the ring as a grey floor with a dark line round it, 0.02 over the metal, which is how it looks in the pictures; it is
// not cut into it. What is engraved differs from version to version, each as its own picture shows it.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, flatRing, bevelPlate, merge, DEG, TAU } from '../../kit/geo.js';
import { D } from './dims.js';
import { HAPPY_SPORT, STEEL, N8608, AU750, MARKS } from './engrave.js';
import { CHOPARD } from './marks.js';

const [OUT, IN] = D.backCone, SLOPE = (IN[1] - OUT[1]) / (IN[0] - OUT[0]), coneZ = (r) => OUT[1] + (r - OUT[0]) * SLOPE;
const SEAT = 0.81, SEAT_Z = -1.3, SEAT_R = 14.71;                       // [R] half its width; [E] its floor, and where that meets the ring's outer slope
const HEAD = 0.65, HEAD_Z = -1.74, SLOT = 0.09, SLOTS = [24, -38, 41, -22, 33, -9];      // [R]; [E] top, half the slot, how each slot happens to stand (278608-3001)
const LAID = 0.018, LINE = 0.022;                                       // [E] over the metal; half the dark line

/** Half the width of a seat at radius r along its middle: straight out to the edge, round at the inner end. */
const seatHalf = (r) => (r >= D.screwR ? SEAT : r <= D.screwR - SEAT ? 0 : Math.sqrt(SEAT ** 2 - (D.screwR - r) ** 2));

/** The sloping ring between two seats. Its normals are the cone's own, so the mirror runs on from piece to piece. */
function conePiece(from, to) {
  const rs = [OUT[0], 14.45, 14.28, D.screwR]; for (let i = 1; i <= 12; i++) rs.push(D.screwR - SEAT * Math.sin(i / 12 * Math.PI / 2)); for (let i = 1; i <= 4; i++) rs.push(D.screwR - SEAT + (IN[0] - D.screwR + SEAT) * i / 4);
  const rows = [[SEAT_R, SEAT_Z], ...rs.map((r) => [r, coneZ(r)]), [IN[0] - 0.08, IN[1] - 0.01], [IN[0] - 0.14, IN[1] + 0.03]], n = 48;
  const g = gridGeo(rows.length, n + 1, (i, j, out) => {
    const [r, z] = rows[i], h = Math.asin(seatHalf(r) / r), a = from + h + (to - from - 2 * h) * j / n; out[0] = r * Math.sin(a); out[1] = r * Math.cos(a); out[2] = z;
  }, (i, j, out) => { out[0] = j / n; out[1] = i / rows.length; }, { flip: true });
  const P = g.attributes.position, N = g.attributes.normal, l = Math.hypot(SLOPE, 1), edge = [Math.hypot(OUT[1] - SEAT_Z, SEAT_R - OUT[0])];
  for (let i = 0; i < rows.length; i++) for (let j = 0; j <= n; j++) {
    const k = i * (n + 1) + j, r = Math.hypot(P.getX(k), P.getY(k)); let nr = -SLOPE / l * -1, nz = -1 / l;
    if (i === 0) { nr = (SEAT_Z - OUT[1]) / edge[0]; nz = -(SEAT_R - OUT[0]) / edge[0]; } else if (i === rows.length - 1) { nr = -0.7; nz = -0.7; }
    N.setXYZ(k, P.getX(k) / r * nr, P.getY(k) / r * nr, nz);
  }
  return g;
}

/** The upright wall of a seat, from the ring down to its floor, for the screw at angle a. */
function seatWall(a) {
  const path = []; for (let i = 0; i <= 3; i++) path.push([-SEAT, SEAT_R - 0.02 + (D.screwR - SEAT_R) * i / 3]); for (let i = 1; i < 14; i++) { const t = Math.PI * i / 14; path.push([-SEAT * Math.cos(t), D.screwR - SEAT * Math.sin(t)]); } for (let i = 0; i <= 3; i++) path.push([SEAT, D.screwR + (SEAT_R - 0.02 - D.screwR) * i / 3]);
  const c = Math.cos(a), s = Math.sin(a);
  return gridGeo(path.length, 2, (i, j, out) => { const [x, y] = path[i], r = Math.hypot(x, y); out[0] = x * c + y * s; out[1] = y * c - x * s; out[2] = j ? SEAT_Z : Math.min(SEAT_Z, r > OUT[0] ? SEAT_Z + (OUT[1] - SEAT_Z) * (SEAT_R - r) / (SEAT_R - OUT[0]) : coneZ(r)); }, null, { flip: true });
}

/** Turns a part built facing +z round to face -z. */
const over = (g) => { g.rotateY(Math.PI); return g; };

/** One screw's head: two half rounds with the slot between them. */
function screwHead(a, turn) {
  const out = [];
  for (const side of [1, -1]) {
    const pts = [], t0 = Math.asin(SLOT / HEAD); for (let i = 0; i <= 20; i++) { const t = t0 + (Math.PI - 2 * t0) * i / 20; pts.push([Math.cos(t) * HEAD, side * Math.sin(t) * HEAD]); }
    const g = bevelPlate(side > 0 ? pts : pts.reverse(), -SEAT_Z - 0.05, -HEAD_Z, 0.05); g.rotateZ(turn); over(g); g.translate(Math.sin(a) * D.screwR, Math.cos(a) * D.screwR, 0); out.push(g);
  }
  return out;
}

/** Runs of x, y as shapes { outer, holes } of Vector2, whichever way each was drawn. */
function nested(runs) {
  const holds = (a, p) => { let n = 0; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i].y > p.y) !== (a[j].y > p.y) && p.x < (a[j].x - a[i].x) * (p.y - a[i].y) / (a[j].y - a[i].y) + a[i].x) n++; return n % 2 === 1; };
  const depth = runs.map((r, i) => runs.filter((s, j) => j !== i && holds(s, r[0])).length);
  return runs.flatMap((r, i) => (depth[i] % 2 ? [] : [{ outer: r, holes: runs.filter((s, j) => depth[j] === depth[i] + 1 && holds(r, s[0])) }]));
}
const flat = (run, k) => { const p = []; for (let i = 0; i < run.length; i += 2) p.push(new THREE.Vector2(run[i] * k, run[i + 1] * k)); return p; };

/** Lays shapes on the ring. put(x, y): where a point of the drawing lies, as seen from behind with 12 up. Adds to fill and line. */
function lay(shapes, put, fill, line) {
  const P = [], L = [], drop = ([x, y], h) => [-x, y, coneZ(Math.hypot(x, y)) - h];
  const cut = (a, b, c, deep) => {         // small enough to follow the cone
    const ab = Math.hypot(a[0] - b[0], a[1] - b[1]), bc = Math.hypot(b[0] - c[0], b[1] - c[1]), ca = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.max(ab, bc, ca);
    if (m > 0.7 && deep < 9) { const h = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (m === ab) { const d = h(a, b); cut(a, d, c, deep + 1); cut(d, b, c, deep + 1); } else if (m === bc) { const d = h(b, c); cut(a, b, d, deep + 1); cut(a, d, c, deep + 1); } else { const d = h(c, a); cut(a, b, d, deep + 1); cut(d, b, c, deep + 1); } return; }
    const up = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0; for (const p of up ? [a, b, c] : [a, c, b]) P.push(...drop(p, LAID));
  };
  for (const { outer, holes } of shapes) {
    const o = THREE.ShapeUtils.isClockWise(outer) ? outer.slice().reverse() : outer, inner = holes.map((h) => (THREE.ShapeUtils.isClockWise(h) ? h : h.slice().reverse())), all = [o, ...inner].flat().map((p) => put(p.x, p.y));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(o, inner)) cut(all[a], all[b], all[c], 0);
    for (const ring of [outer, ...holes]) {
      const q = ring.map((p) => put(p.x, p.y)), n = q.length, off = q.map((p, i) => { const a = q[(i + n - 1) % n], b = q[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[1] - b[1]) / l * LINE, (b[0] - a[0]) / l * LINE]; });
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = [q[i][0] - off[i][0], q[i][1] - off[i][1]], b = [q[j][0] - off[j][0], q[j][1] - off[j][1]], c = [q[j][0] + off[j][0], q[j][1] + off[j][1]], d = [q[i][0] + off[i][0], q[i][1] + off[i][1]];
        for (const p of [a, b, c, a, c, d]) L.push(...drop(p, LAID + 0.007));
      }
    }
  }
  const made = (list) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); const N = [], l = Math.hypot(SLOPE, 1); for (let i = 0; i < list.length; i += 3) { const r = Math.hypot(list[i], list[i + 1]); N.push(list[i] / r * SLOPE / l, list[i + 1] / r * SLOPE / l, -1 / l); } g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(list.flatMap((v, i) => (i % 3 === 0 ? [v / 3, list[i + 1] / 3] : [])), 2)); return g; };
  fill.push(made(P)); line.push(made(L));
}

/** A line of lettering whose middle stands at deg (clockwise from 12, seen from behind), its feet at radius r; out: its tops point outward. */
const along = (deg, r, out) => { const u = [Math.sin(deg * DEG), Math.cos(deg * DEG)], s = out ? 1 : -1, up = [u[0] * s, u[1] * s], right = [up[1], -up[0]]; return (x, y) => [u[0] * r + right[0] * x + up[0] * y, u[1] * r + right[1] * x + up[1] * y]; };

// what each version's picture of its back shows beside HAPPY SPORT and the name. [R] The movement's own number, on two of them, is one watch's.
const STEELS = ['278608-3010', '278608-3012', '278608-6013', '278608-4001'], NUMBERED = ['278608-3012', '278608-6001', '278608-6013', '278608-4001'];

function buildBack({ M, F, metals, model }) {
  const { body } = metals(model), group = new THREE.Group(), own = []; group.name = 'back';
  const add = (list, mat, name, casts = false) => { const m = new THREE.Mesh(merge(list), mat); m.name = name; m.castShadow = casts; m.receiveShadow = true; group.add(m); return m; };
  const keep = (m) => { own.push(m); return m; };

  // --- the ring, its seats and the step to the glass ---
  const ring = [lathe([[[SEAT_R, SEAT_Z], [14.9, -0.96]], [[14.9, -0.96], [14.9, 0.05]]], { segs: 160 })];
  for (let i = 0; i < D.screws; i++) ring.push(conePiece(TAU * i / D.screws, TAU * (i + 1) / D.screws), seatWall(TAU * i / D.screws));
  ring.push(flatRing(13.2, SEAT_R, SEAT_Z, { segs: 160, down: true }));
  for (const g of ring) if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  add(ring, body.polished, 'back ring', true);
  // [R] a hollow of shaded metal, then the fine dark line the glass sits in
  add([lathe([[[D.backGlassR + 0.07, -2.3], [11.56, -2.3], [11.68, -2.33], [11.8, -2.4], [IN[0] - 0.14, IN[1] + 0.03]]], { segs: 160 })], body.groove, 'back step');
  add([lathe([[[D.backGlassR + 0.07, D.backRingZ + 0.02], [D.backGlassR + 0.07, -2.3]]], { segs: 128 }), lathe([[[D.backGlassR - 0.02, -2.28], [D.backGlassR + 0.07, -2.3]]], { segs: 128 })], F.gasket, 'back gasket');      // and the wall behind the glass's edge

  // --- under the glass: a brushed ring and its wall, down to the movement ---
  add([lathe([[[D.backRingR, D.backRingZ + 0.04], [D.backRingR + 0.05, D.backRingZ], [D.backGlassR + 0.1, D.backRingZ]]], { segs: 160 }), lathe([[[D.backRingR, D.moveLow + 0.1], [D.backRingR, D.backRingZ + 0.04]]], { segs: 160 })], body.satin, 'back inner ring');

  add([lathe([[[D.moveR + 0.04, 0.4], [D.moveR + 0.04, D.moveLow + 0.05]]], { segs: 96 }), lathe([[[D.moveR + 0.04, D.moveLow + 0.05], [D.backRingR, D.moveLow + 0.1]]], { segs: 96 })], F.dark, 'back holder');      // round the movement: what is seen past its edge from low down

  // --- the screws, always steel ---
  const heads = [], slots = [];
  SLOTS.forEach((deg, i) => { const a = TAU * i / D.screws; heads.push(...screwHead(a, deg * DEG)); const g = new THREE.CircleGeometry(HEAD - 0.02, 24); over(g); g.translate(Math.sin(a) * D.screwR, Math.cos(a) * D.screwR, HEAD_Z + 0.24); slots.push(g); });
  add(heads, F.steel.polished, 'back screws', true); add(slots, F.dark, 'back screw slots');

  // --- the engraving ---
  const fill = [], line = [], k = 1 / 1000, traced = (list) => list.map(([o, ...h]) => ({ outer: flat(o, k), holes: h.map((r) => flat(r, k)) }));
  lay(traced(HAPPY_SPORT), (x, y) => [x, y], fill, line);
  lay(nested(CHOPARD.map((r) => flat(r, 5.3 / 1810))), along(90, 13.33, true), fill, line);
  if (STEELS.includes(model.ref)) lay(traced(STEEL), along(269.5, 13.32, true), fill, line);
  if (NUMBERED.includes(model.ref)) lay(traced(N8608), along(213.2, 14.23, false), fill, line);
  if (model.metal === 'rose') { lay(traced(AU750), along(265.2, 13.25, true), fill, line); lay(traced(MARKS), along(278.5, 13.23, true), fill, line); }
  const grey = keep(F.copy(body.satin)); grey.color.multiplyScalar(model.metal === 'rose' ? 0.5 : 0.46); grey.roughness = 0.55;
  add(fill, grey, 'back engraving'); add(line, body.floor, 'back engraving edge');

  // --- the glass: its bright cut edge and two faces that hardly mirror, or a lamp would veil the movement ---
  const glass = (m, v) => { const c = keep(m.clone()); c.specularIntensity = v; return c; }, g0 = D.backGlassLow, R = D.backGlassR;
  add([lathe([[[0, g0], [R - 0.2, g0]]], { segs: 128 })], glass(M.crystal, 0.03), 'crystal back').renderOrder = 12;
  add([lathe([[[R - 0.2, g0], [R, g0 + 0.16]], [[R, g0 + 0.16], [R, -2.28]]], { segs: 160 })], glass(M.crystal, 0.5), 'crystal back edge').renderOrder = 12;
  add([lathe([[[R, D.backGlassUp], [0, D.backGlassUp]]], { segs: 96 })], glass(M.crystalInner, 0.015), 'crystal back inner').renderOrder = 11;
  for (const m of group.children) if (m.name.startsWith('crystal')) m.receiveShadow = false;
  return { group, dispose() { for (const m of own) m.dispose(); } };
}
export default { buildBack };
