// The Oyster Perpetual 41's mid-case, lugs, bezel seat and crown. No crown guards, no date: nothing moves.
//
// The case is two rails (crown side and the other) with a flat wall between the lugs at 12 and 6. Each rail is
// built from grids that share their edge points, so there are no seams or slivers:
//   - a brushed top following lugTop(), grain along the lug, rolling over at the tip onto the underside;
//   - a narrow polished bevel along its outer edge;
//   - one curved polished flank from tip to tip, widest on flankX(y);
//   - a brushed underside and, inside the lug gap, a satin lug face.
// At each tip the top rounds over into a short flat cut, closed by a face that uses the grids' own end points.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, faceted, BRUSH_TILE, TAU } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX } from './dims.js';
import { brightSteel } from './finish.js';
import { tentSteel, flankRoom } from './tent.js';
import { coronet } from './coronet.js';

// NOT IN DIMS: measured on the side and front reference pictures, or estimated by eye from them.
const TIP_BOW = 0.4;        // the flat-cut lug tip slants: its outer corner is this much lower than its inner one
const END_ROLL = 1.3;       // length over which the lug top rolls down to the underside at the tip
const END_ROUND = 2;        // a quarter ellipse: the top arrives upright, so it runs into the tip with no edge
const END_KEEP = 0.5;       // share of the thickness left at the very tip
const NOSE_SIDE = 0.55, NOSE_SIDE_LEN = 1.1;     // the flank rounds in at the very tip,
const NOSE_UNDER = 0.28, NOSE_UNDER_LEN = 0.8;   // and the underside rounds up to meet it
const NOSE_POLISH = 0.55;   // this much of the lug top at the tip is polished, not brushed
const WALL_Y = 19.6;        // flat case wall between the lugs; the end link should run at least 0.2 into it
const BEVEL_IN = 0.62;      // polished bevel: inset on the brushed top,
// NOT IN DIMS: the crown face looks into the dim side walls of the studio, so its reflection is turned up.
const FLANK_GAIN = 2.1;
const BEVEL_OUT = 0.42;     //   inset on the flank (its upper part rolls in this far),
const BEVEL_DROP = 0.27;    //   drop
const WIDE_AT = 0.56;       // height of the flank's widest line, as a share of bevel foot to underside
const ROLL_BOT = 1.2;       // how far the flank rolls in at its foot
const TOP_R = 18.7;         // inner edge of the top faces (under the bezel)
const UNDER_R = 17.8;       // inner edge of the underside (under the case back, backR 18)
const LEDGE_R = 19.5;       // polished ledge under the dark gap
const LEDGE_Z = 5.95;      // leaves a dark gap of 0.45 under the bezel, as in the side picture
const BORE_R = 15.97;       // bore wall under the dial
const TEETH = D.crownTeeth;
const TOOTH_DEPTH = 0.33;
const CROWN_TUBE_R = 1.95;
const CROWN_FACE_R = 2.32;
const EMBLEM_W = 2.65, EMBLEM_Y = 0.3, BAR_Y = -1.47, BAR_L = 1.3, BAR_H = 0.32, RELIEF = 0.11;

const IN_X = D.lugGap / 2;
const TIP = D.lugTipY;
const TIP_W = flankX(TIP - TIP_BOW) - IN_X;
const FULL_H = D.caseTop - D.caseBottom;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const yEnd = (x) => TIP - TIP_BOW * clamp01((Math.abs(x) - IN_X) / TIP_W) ** 2;

/** Height of the top surface at (x, y), with the roll over the tip. */
function topZ(x, y) {
  const a = Math.abs(y), w = clamp01((a - (yEnd(x) - END_ROLL)) / END_ROLL);
  const zu = lugUnder(a), z = lugTop(a);
  return w <= 0 ? z : zu + (z - zu) * (END_KEEP + (1 - END_KEEP) * Math.pow(Math.max(0, 1 - Math.pow(w, END_ROUND)), 1 / END_ROUND));
}

/** Top of the flat cut at the tip. */
const endZ = (y) => lugUnder(y) + (lugTop(y) - lugUnder(y)) * END_KEEP;

/** 0 along the lug, rising on a quarter circle to 1 at the tip over the last `len`. */
const nose = (a, len) => 1 - Math.sqrt(Math.max(0, 1 - clamp01((Math.abs(a) - (TIP - len)) / len) ** 2));

/** The underside, rounded up at the tip. */
const under = (a) => lugUnder(Math.abs(a)) + NOSE_UNDER * nose(a, NOSE_UNDER_LEN);

/** The y stations of a half case from 0 to the tip, dense where the tip rolls over. */
function stations() {
  const out = [];
  const flat = TIP - END_ROLL;
  const span = (a, b, step) => { const n = Math.ceil((b - a) / step); for (let i = 0; i < n; i++) out.push(a + (b - a) * i / n); };
  span(0, 13, 0.9);
  span(13, WALL_Y, 0.4);
  span(WALL_Y, flat, 0.35);
  const N = 20;
  for (let k = 0; k <= N; k++) out.push(flat + END_ROLL * Math.sin((Math.PI / 2) * k / N));
  return out;
}

/** A grid turned so its normals face `want(point)`. pos returns [x, y, z]; uv returns [u, v] in mm. */
function sheet(ni, nj, pos, uv, want) {
  const P = (i, j, o) => { const p = pos(i, j); o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; };
  const U = (i, j, o) => { const t = uv(i, j); o[0] = t[0] / BRUSH_TILE; o[1] = t[1] / BRUSH_TILE; };
  let g = gridGeo(ni, nj, P, U);
  const p = g.attributes.position, n = g.attributes.normal;
  let score = 0;
  for (let k = 0; k < p.count; k++) {
    const w = want(p.getX(k), p.getY(k), p.getZ(k));
    score += w[0] * n.getX(k) + w[1] * n.getY(k) + w[2] * n.getZ(k);
  }
  if (score < 0) { g.dispose(); g = gridGeo(ni, nj, P, U, { flip: true }); }
  return g;
}

/** Exact normals on the part of a top or underside that is not rolled over the tip. */
function trueNormals(g, up) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let k = 0; k < p.count; k++) {
    const y = p.getY(k), a = Math.abs(y);
    let slope;
    if (up) {
      if (a > TIP - END_ROLL - TIP_BOW) continue;
      slope = lugSlope(a);
    } else {
      slope = (lugUnder(a + 0.001) - lugUnder(Math.max(0, a - 0.001))) / 0.002;
    }
    const s = up ? 1 : -1, l = Math.hypot(slope, 1);
    n.setXYZ(k, 0, -s * slope * Math.sign(y) / l, s / l);
  }
  return g;
}

/**
 * The flat cut at a lug tip (sy = +1 at 12, -1 at 6). `top` and `under` are the end rows of those two grids,
 * column for column, and are joined as a strip so that the face follows their slant exactly. `side` is the
 * flank's end points from its top down to its foot: they lie in one plane with the last top and under points.
 */
function endFace(top, under, side, sy) {
  const tris = [];
  for (let j = 0; j + 1 < top.length; j++) tris.push([top[j], top[j + 1], under[j + 1]], [top[j], under[j + 1], under[j]]);
  const ring = [top[top.length - 1], ...side, under[under.length - 1]].filter((p, k, all) => {
    const q = all[(k + 1) % all.length];
    return Math.hypot(p[0] - q[0], p[2] - q[2]) > 1e-4;
  });
  for (const t of THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(p[0], p[2])), [])) tris.push(t.map((k) => ring[k]));
  const P = [], U = [], I = [];
  for (let [a, b, c] of tris) {
    // y component of (b - a) x (c - a)
    if (((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) * sy < 0) [b, c] = [c, b];
    for (const p of [a, b, c]) { I.push(P.length / 3); P.push(...p); U.push(p[0] / BRUSH_TILE, p[2] / BRUSH_TILE); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  // one normal for the whole cut: its outline is not quite flat, and facets would show
  const n = g.attributes.normal, mean = new THREE.Vector3();
  for (let k = 0; k < n.count; k++) mean.x += n.getX(k), mean.y += n.getY(k), mean.z += n.getZ(k);
  mean.normalize();
  for (let k = 0; k < n.count; k++) n.setXYZ(k, mean.x, mean.y, mean.z);
  return g;
}

/** One side of the case, s = +1 the crown side. */
function rail(s, half) {
  const full = [...half.slice(1).reverse().map((a) => -a), ...half];   // -tip .. +tip
  const lead = (a) => TIP_BOW * clamp01((Math.abs(a) - WALL_Y) / (TIP - END_ROLL - WALL_Y));
  // what the flank and the outer edge of the faces share at a station
  const edge = (a) => {
    const sy = Math.sign(a) || 1, m = Math.abs(a), end = m > TIP - 1e-6;
    const y = sy * (m - lead(a)), X = flankX(Math.abs(y)) - NOSE_SIDE * nose(a, NOSE_SIDE_LEN), zu = under(a);
    const h = Math.max(0, (end ? endZ(Math.abs(y)) : topZ(X, y)) - zu);
    const sc = Math.min(1, h / 2), xe = X - BEVEL_IN * sc;
    const zt = end ? endZ(Math.abs(y)) : topZ(xe, y);
    const hf = Math.max(0, zt - zu);
    return { y, X, zu, sc, xe, zt, zf: zt - BEVEL_DROP * Math.min(sc, hf / BEVEL_DROP), rb: Math.min(ROLL_BOT * Math.min(1, h / FULL_H), (X - IN_X) * 0.45) };
  };
  const E = full.map(edge);
  const out = (x, y) => [s, Math.sign(y) * 0.45, 0];

  const NV = 18;
  const flankRoll = (e, v) => (v < WIDE_AT ? e.rb * ((WIDE_AT - v) / WIDE_AT) ** 2.2 : BEVEL_OUT * e.sc * ((v - WIDE_AT) / (1 - WIDE_AT)) ** 2);
  const flank = sheet(E.length, NV, (i, j) => {
    const e = E[i], v = j / (NV - 1);
    return [s * (e.X - flankRoll(e, v)), e.y, e.zu + (e.zf - e.zu) * v];
  }, (i, j) => [full[i], j * 0.3], out);

  const bevel = sheet(E.length, 2, (i, j) => {
    const e = E[i];
    return j === 0 ? [s * (e.X - BEVEL_OUT * e.sc), e.y, e.zf] : [s * e.xe, e.y, e.zt];
  }, (i, j) => [full[i], j * 0.4], (x) => [s * 0.6, 0, 1]);

  // the top and underside, in three runs: the body between the walls, and the two lugs beyond them
  const runs = [full.filter((a) => Math.abs(a) <= WALL_Y + 1e-9), full.filter((a) => a >= WALL_Y - 1e-9), full.filter((a) => a <= -WALL_Y + 1e-9)];
  const tops = [], unders = [], noses = [], ends = {};
  runs.forEach((rows, r) => {
    const K = r === 0 ? 4 : 6;
    for (const up of [true, false]) {
      const R = up ? TOP_R : UNDER_R;
      const at = (i, j) => {
        const a = rows[i], e = edge(a), w = j / (K - 1);
        const xin = r === 0 ? Math.sqrt(Math.max(0, R * R - a * a)) : IN_X;
        const xo = up ? e.xe : e.X - e.rb;
        const x = xin + (xo - xin) * w;
        // the rows shear so that the last one lies on the slanted tip
        const y = Math.sign(a) * (Math.abs(a) - lead(a) * w * w);
        const last = Math.abs(a) > TIP - 1e-6;
        return [s * x, y, up ? (last ? endZ(Math.abs(y)) : topZ(x, y)) : under(a)];
      };
      // the grain runs along the lug: u follows y and then on down the roll, so it does not stretch at the tip
      const uv = (i, j) => { const p = at(i, j); return [rows[i] + (up ? Math.sign(rows[i]) * (D.caseTop - p[2]) : 0), p[0]]; };
      const strip = (from, to) => trueNormals(sheet(to - from + 1, K, (i, j) => at(from + i, j), (i, j) => uv(from + i, j), () => [0, 0, up ? 1 : -1]), up);
      // keep each lug's end row, for the face that closes the tip
      if (r > 0) ends[`${r}${up}`] = Array.from({ length: K }, (_, j) => at(r === 1 ? rows.length - 1 : 0, j));
      const last = rows.length - 1;
      if (up && r > 0) {
        // the steep end of the top's roll is polished with the tip, so the flank runs on round the end of the lug
        const cut = rows.findIndex((a) => (r === 1 ? a >= TIP - NOSE_POLISH : a > -TIP + NOSE_POLISH));
        const [body, nose_] = r === 1 ? [[0, cut], [cut, last]] : [[cut, last], [0, cut]];
        tops.push(strip(...body));
        noses.push(strip(...nose_));
      } else (up ? tops : unders).push(strip(0, last));
    }
  });

  // the flat faces inside the lug gap
  const faces = [1, -1].map((sy) => {
    const rows = [WALL_Y - 0.15, ...half.filter((a) => a >= WALL_Y - 1e-9)];
    return sheet(rows.length, 2, (i, j) => {
      const a = rows[i], end = a > TIP - 1e-6;
      return [s * IN_X, sy * a, j === 0 ? under(a) : end ? endZ(a) : topZ(IN_X, a)];
    }, (i, j) => [rows[i], j * 3], () => [-s, 0, 0]);
  });
  // the flat cut at each tip: its outline is the end points of the top, bevel, flank and underside
  const caps = [[1, 1, E.length - 1], [2, -1, 0]].map(([r, sy, i]) => {
    const column = (g, n) => Array.from({ length: n }, (_, j) => {
      const e = E[i], v = j / (n - 1);
      return g(e, v);
    });
    const side = column((e, v) => [s * (e.X - flankRoll(e, v)), e.y, e.zu + (e.zf - e.zu) * v], NV);
    return endFace(ends[`${r}true`], ends[`${r}false`], side.reverse(), sy);
  });
  return { flank, bevel, tops, unders, faces, caps: [...caps, ...noses] };
}

/** The flat case wall between the lugs, at 12 and at 6. */
function walls() {
  const z0 = lugUnder(WALL_Y), z1 = lugTop(WALL_Y);
  return [1, -1].map((sy) => sheet(2, 2, (i, j) => [(i ? 1 : -1) * (IN_X + 0.02), sy * WALL_Y, j ? z1 : z0],
    (i, j) => [i * D.lugGap, j * (z1 - z0)], () => [0, sy, 0]));
}

function part(geo, mat, name, { cast = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

/** The step the bezel sits on: a polished ledge, and above it the wall that reads as a thin dark gap. */
function seat(M) {
  const top = D.bezelZ0 + 0.25;
  return [
    part(lathe([
      [[LEDGE_R, 4.6], [LEDGE_R, LEDGE_Z - 0.07]],
      [[LEDGE_R, LEDGE_Z - 0.07], [LEDGE_R - 0.07, LEDGE_Z]],
      [[LEDGE_R - 0.07, LEDGE_Z], [D.seatR - 0.03, LEDGE_Z]],
    ], { segs: 180 }), M.polished, 'case bezel ledge'),
    part(lathe([[[D.seatR, LEDGE_Z - 0.03], [D.seatR, top]]], { segs: 180 }), M.gasket, 'case shadow gap', { cast: false }),
    // the bore, seen from inside, so its section runs downwards
    part(lathe([[[BORE_R, D.dialZ - 0.08], [BORE_R, D.caseBottom - 0.02]]], { segs: 128 }), M.dark, 'case bore', { cast: false }),
  ];
}

/** The screw-down crown, built along +Z (x to the viewer's right, y to 12) and then turned to point at 3. */
function crown(M) {
  const L = D.crownX1 - D.crownX0, R = D.crownR, face = L - RELIEF;
  const group = new THREE.Group();
  group.name = 'crown';

  // pointed teeth: flat flanks, sharp tips
  const teeth = faceted(lathe([
    [[CROWN_TUBE_R - 0.1, 0.22], [R - 0.5, 0.22]],
    [[R - 0.5, 0.22], [R - 0.28, 0.27], [R, 0.58]],
    [[R, 0.58], [R, L - 0.6]],
    [[R, L - 0.6], [R - 0.42, L - 0.17]],
    [[R - 0.42, L - 0.17], [CROWN_FACE_R + 0.12, L - 0.15]],
  ], {
    // the whole profile is scaled, so each tooth flank stays flat; tips and valleys on alternate vertices
    segs: TEETH * 2,
    mod: (r, z, phi) => [r * (1 - (TOOTH_DEPTH / R) * (Math.round((phi / TAU) * TEETH * 2) % 2)), z],
  }));
  group.add(part(teeth, M.polished, 'crown teeth'));

  group.add(part(lathe([[[CROWN_TUBE_R, -2.0], [CROWN_TUBE_R, 0.3]]], { segs: 64 }), M.satin, 'crown tube'));
  group.add(part(lathe([[[CROWN_TUBE_R + 0.18, -0.95], [CROWN_TUBE_R + 0.18, -0.65]], [[CROWN_TUBE_R + 0.18, -0.65], [CROWN_TUBE_R - 0.02, -0.6]]], { segs: 64 }), M.polished, 'crown tube collar'));

  // the raised rim round the face, and the face
  group.add(part(lathe([
    [[CROWN_FACE_R + 0.2, L - 0.19], [CROWN_FACE_R + 0.17, L - 0.06], [CROWN_FACE_R + 0.09, L - 0.02], [CROWN_FACE_R, L - 0.05], [CROWN_FACE_R - 0.05, face]],
  ], { segs: 96 }), M.polished, 'crown rim'));
  group.add(part(lathe([[[CROWN_FACE_R - 0.05, face], [1.6, face + 0.03], [0, face + 0.05]]], { segs: 96 }), brightSteel(M, 'crownFaceSteel', FLANK_GAIN), 'crown face'));

  // the coronet over its short bar, in relief
  const { outline, hole } = coronet(EMBLEM_W);
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y + EMBLEM_Y)));
  shape.holes.push(new THREE.Path(hole.slice().reverse().map(([x, y]) => new THREE.Vector2(x, y + EMBLEM_Y))));
  const bar = new THREE.Shape();
  const hl = BAR_L / 2 - BAR_H / 2;
  bar.absarc(hl, BAR_Y, BAR_H / 2, -Math.PI / 2, Math.PI / 2, false);
  bar.absarc(-hl, BAR_Y, BAR_H / 2, Math.PI / 2, Math.PI * 1.5, false);
  const b = 0.05;
  const relief = (sh) => {
    const g = new THREE.ExtrudeGeometry(sh, { depth: RELIEF - b + 0.02, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 8 });
    // a quarter turn, so the coronet stands toward the crystal (+Z of the watch) with its bar toward the back
    g.rotateZ(Math.PI / 2);
    g.translate(0, 0, face - 0.02);
    return g;
  };
  group.add(part(merge([relief(shape), relief(bar)]), M.satin, 'crown coronet', { cast: false }));

  group.rotation.y = Math.PI / 2;
  group.position.set(D.crownX0, 0, D.crownZ);
  return group;
}

export async function buildCase({ M, report, renderer }) {
  const steel = tentSteel(M, 'caseFlankSteel', renderer ? flankRoom(renderer) : null);
  const group = new THREE.Group();
  group.name = 'case';
  const half = stations();
  const rails = [rail(1, half), rail(-1, half)];
  const all = (key) => merge(rails.flatMap((r) => r[key]));
  group.add(
    part(all('flank'), steel, 'case flanks'),
    part(all('bevel'), steel, 'case top bevels'),
    part(all('tops'), M.brushed, 'case and lug tops'),
    part(all('unders'), M.brushed, 'case underside'),
    part(all('faces'), M.satin, 'lug inner faces'),
    part(all('caps'), steel, 'lug tip cuts'),
    part(merge(walls()), M.brushed, 'case wall between the lugs'),
    ...seat(M),
    crown(M),
  );

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  const box = new THREE.Box3();
  group.children.filter((o) => o.isMesh).forEach((o) => box.union(new THREE.Box3().setFromObject(o)));
  const lugThickness = lugTop(TIP - END_ROLL) - lugUnder(TIP - END_ROLL);
  if (report) {
    report.case = {
      across9to3: +(box.max.x - box.min.x).toFixed(3), lugTipToLugTip: +(box.max.y - box.min.y).toFixed(3),
      tipWidth: +TIP_W.toFixed(2), thicknessAtRollStart: +lugThickness.toFixed(2), wallY: WALL_Y, crownTeeth: TEETH, triangles,
    };
    const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
    warn(Math.abs(box.max.x - box.min.x - 2 * D.caseR) <= 0.05, 'case width is not 2 x caseR');
    warn(Math.abs(box.max.y - box.min.y - 2 * D.lugTipY) <= 0.05, 'lug tip to lug tip is not 2 x lugTipY');
    warn(lugThickness >= 1.4, 'lugs too thin at the tip');
    warn(D.crownX0 - D.bezelR >= 0.2, 'crown runs into the bezel');
    warn(WALL_Y >= LEDGE_R, 'bezel ledge overhangs the wall between the lugs');
    warn(UNDER_R < D.backR, 'gap between the underside and the case back');
  }
  return { group };
}
