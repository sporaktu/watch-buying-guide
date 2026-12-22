// The Essence 39's upper case: the bezel with a pocket cut through its slope about each of four socket screws, the
// screws, the bezel's inner wall down to the minute ring, and the flat front crystal.
//
// The bezel is a ring in four quarters, each from one pocket to the next. Its section is a list of [r, z]; at radius r a
// quarter starts where the pocket's circle crosses that radius (pocketAt), so the cut is a true round hole, down to the
// two fine points where it leaves the slope. The flat is brushed straight from 12 to 6, not round the ring.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, arc, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, bezelZ, caseTopZ } from './dims.js';

const Q = 100;                   // columns to a quarter
const EASE = 0.05;               // NOT IN DIMS: [R] the bright line along each edge of the flat and the pockets
const CROWN = 0.045;             // NOT IN DIMS: [E] the polished slope stands this much proud of a straight cone in its middle
const TURN = { '-1,1': 30, '1,1': 17, '-1,-1': 30, '1,-1': 12 };   // NOT IN DIMS: [R] each socket's corner, degrees, on the maker's front
const SOCKET = 0.62;             // NOT IN DIMS: [E] depth of the hexagon
// NOT IN DIMS: how strongly each face of the crystal reflects: the kit's 0.2 lays a veil over a flat dial
const GLASS = { top: 0.022, inner: 0.006, bevel: 0.3 };

const AT = D.screwXY * Math.SQRT2;   // the screws' distance from the centre
/** Angle from a pocket's middle at which its circle (radius p) crosses radius r; 0 inside of it. */
const pocketAt = (r, p) => (r <= AT - p ? 0 : Math.acos(Math.min(1, (r * r + AT * AT - p * p) / (2 * r * AT))));

/** One quarter of the ring, from the pocket at 45 degrees on: runs of [r, z], outward normals for a run that goes in and up. */
function quarter(run, straight) {
  const p = D.screwPocketR + EASE, len = [0];
  for (let i = 1; i < run.length; i++) len.push(len[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]));
  const a = (i, j) => {   // columns crowd towards both ends
    const e = pocketAt(run[i][0], p), t = j / Q, s = t - Math.sin(2 * Math.PI * t) / (2 * Math.PI) * 0.72;
    return 45 * DEG + e + (90 * DEG - 2 * e) * s;
  };
  return gridGeo(run.length, Q + 1, (i, j, o) => { const f = a(i, j), r = run[i][0]; o[0] = r * Math.cos(f); o[1] = r * Math.sin(f); o[2] = run[i][1]; },
    (i, j, o) => {
      const f = a(i, j), r = run[i][0];
      if (straight) { o[0] = r * Math.sin(f) / BRUSH_TILE; o[1] = r * Math.cos(f) / BRUSH_TILE; } else { o[0] = D.bezelOut * f / BRUSH_TILE; o[1] = len[i] / BRUSH_TILE; }
    }, { flip: true });
}
/** The ring's four quarters. The straight grain is given to each where it ends up, so it runs on across the pockets. */
function ring(runs, straight = false) {
  const out = [];
  for (const run of runs) for (let k = 0; k < 4; k++) {
    const g = quarter(run, straight); g.rotateZ(k * 90 * DEG);
    if (straight) { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getY(i) / BRUSH_TILE, P.getX(i) / BRUSH_TILE); }
    out.push(g);
  }
  return merge(out);
}

/** The pocket's wall about the screw at (AT, 0), with its eased rim: from where the slope ends round to the other side. */
function pocketWall() {
  const p = D.screwPocketR, zAt = (r) => (r >= D.bezelOut - EASE ? D.bezelChamferZ : slopeZ(r)), n = 72, rows = [];
  const end = Math.acos(Math.min(1, (D.bezelOut ** 2 - AT * AT - p * p) / (2 * AT * p)));   // about the screw's axis, from straight out
  const at = (j) => end + (360 * DEG - 2 * end) * j / n;
  const top = (j, q) => zAt(Math.hypot(AT + q * Math.cos(at(j)), q * Math.sin(at(j))));
  const rim = gridGeo(4, n + 1, (i, j, o) => {
    const u = i / 3 * Math.PI / 2, q = p + EASE - EASE * Math.sin(u);
    o[0] = AT + q * Math.cos(at(j)); o[1] = q * Math.sin(at(j)); o[2] = top(j, p + EASE) - EASE * (1 - Math.cos(u));
  }, (i, j, o) => { o[0] = p * at(j) / BRUSH_TILE; o[1] = i * 0.02 / BRUSH_TILE; }, { flip: true });
  const wall = gridGeo(5, n + 1, (i, j, o) => {
    const t = i / 4, z1 = top(j, p + EASE) - EASE, z0 = D.shoulderZ - 0.08, q = p + 0.02 * 4 * t * (1 - t);
    o[0] = AT + q * Math.cos(at(j)); o[1] = q * Math.sin(at(j)); o[2] = z1 + (z0 - z1) * t;
  }, (i, j, o) => { o[0] = p * at(j) / BRUSH_TILE; o[1] = i * 0.4 / BRUSH_TILE; }, { flip: true });
  rows.push(rim, wall);
  return merge(rows);
}
/** Height of the slope with its crown. */
function slopeZ(r) {
  if (r <= D.bezelFlat) return D.bezelTopZ;
  const t = (r - D.bezelFlat) / (D.bezelOut - D.bezelFlat);
  return bezelZ(r) + 4 * CROWN * t * (1 - t);
}

/** A socket screw standing at the origin with its corner at `turn` degrees: { head, wall, floor }. */
function socketScrew(turn) {
  const n = 96, R = D.screwR, z1 = D.screwTopZ, h = D.screwHex / 2, w = 0.035;
  const ang = (j) => (turn + 360 * j / n) * DEG;
  const hex = (j, d) => (h + d) / Math.cos(((360 * j / n) % 60 - 30) * DEG);   // corners fall on whole columns
  const dome = (r) => z1 - 0.05 * (r / R) ** 2;
  const head = [];
  // the face from the socket's eased edge out to the chamfer, very slightly domed, then chamfer and side
  head.push(gridGeo(5, n, (i, j, o) => { const a = ang(j), r = hex(j, w) + (R - 0.16 - hex(j, w)) * i / 4; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = dome(r); }, () => {}, { closedJ: true }));
  const zc = dome(R - 0.16);
  head.push(lathe([[[R, D.shoulderZ - 0.12], [R, zc - 0.16]], [[R, zc - 0.16], [R - 0.02, zc - 0.09], [R - 0.08, zc - 0.025], [R - 0.16, zc]]], { segs: n }));
  const flatSides = (g) => { const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
  const lip = flatSides(gridGeo(2, n, (i, j, o) => { const a = ang(j), r = hex(j, i ? w : 0); o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = i ? dome(r) : z1 - 0.05; }, () => {}, { closedJ: true }));
  const wall = flatSides(gridGeo(2, n, (i, j, o) => { const a = ang(j), r = hex(j, 0); o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = i ? z1 - 0.05 : z1 - SOCKET; }, () => {}, { closedJ: true }));
  const floor = gridGeo(4, n, (i, j, o) => { const a = ang(j), t = i / 3, r = hex(j, 0) * t; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z1 - SOCKET - 0.05 * (1 - t * t); },
    (i, j, o) => { const a = ang(j), r = hex(j, 0) * i / 3; o[0] = r * Math.sin(a) / BRUSH_TILE; o[1] = r * Math.cos(a) / BRUSH_TILE; }, { closedJ: true });
  { const N = floor.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 0, 1); }   // a level floor: the dish's own normals drew a star
  return { head: merge(head), lip: merge([lip, wall]), floor };
}

/** The dark ground of a pocket: under the slope it fills the pocket, on the shoulder it is the thin ring about the head. */
function ground(sx, sy) {
  const n = 96, x0 = sx * D.screwXY, y0 = sy * D.screwXY;
  const edge = (a) => { let q = D.screwPocketR + 0.02; const under = (r) => Math.hypot(x0 + r * Math.cos(a), y0 + r * Math.sin(a)) < D.bezelOut - 0.03; while (q > D.screwR + 0.085 && !under(q)) q -= 0.01; return q; };
  return gridGeo(5, n, (i, j, o) => { const a = 2 * Math.PI * j / n, r = D.screwR - 0.1 + (edge(a) - D.screwR + 0.1) * i / 4, x = x0 + r * Math.cos(a), y = y0 + r * Math.sin(a); o[0] = x; o[1] = y; o[2] = caseTopZ(x, y) + 0.015; }, null, { closedJ: true });
}

export async function buildBezel({ M, F }) {
  const group = new THREE.Group(), own = [];
  group.name = 'bezel';
  const add = (g, m, name, { cast = true, receive = true, order = 0 } = {}) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = receive; o.renderOrder = order; group.add(o); return o; };
  const { bezelIn: ri, bezelFlat: rf, bezelOut: ro, bezelTopZ: zt, bezelChamferZ: zc, bezelFootZ: zf } = D, e = EASE;

  // section of the ring, from the foot of the band up and in to the crystal
  const near = AT - D.screwPocketR - e;   // here the pockets begin: rows crowd where their circles open
  const flatR = [rf - e, rf - 0.12, near + 0.09, near + 0.035, near + 0.008, near, near - 0.1, 16.4, ri + 0.1];
  const slope = Array.from({ length: 17 }, (_, i) => { const r = ro - e * 0.6 + (rf + e - ro + e * 0.6) * i / 16; return [r, slopeZ(r)]; });
  const satin = [ring([flatR.map(r => [r, zt])], true), ring([[[ro - 0.6, zf], [ro - 0.03, zf]], [[ro, zf + 0.03], [ro, zc - 0.04]]])];
  const [s0] = slope, s1 = slope[slope.length - 1];
  const bright = [
    ring([slope]),
    ring([[[ro - 0.03, zf], [ro, zf + 0.03]], [[ro, zc - 0.04], [ro - 0.008, zc - 0.005 + 0.02], s0]]),
    ring([[s1, [rf + e * 0.35, zt - 0.018], [rf - e * 0.3, zt - 0.002], [rf - e, zt]]]),
    lathe([[[ri + 0.1, zt], [ri + 0.04, zt - 0.015], [ri + 0.01, zt - 0.05], [ri, zt - 0.1]]], { segs: 240 }),
  ];
  for (let k = 0; k < 4; k++) { const w = pocketWall(); w.rotateZ((45 + 90 * k) * DEG); bright.push(w); }
  add(merge(satin), M.brushed, 'bezel brushed');
  add(merge(bright), M.polished, 'bezel polished');

  const heads = [], floors = [], grounds = [];
  for (const [key, turn] of Object.entries(TURN)) {
    const [sx, sy] = key.split(',').map(Number), s = socketScrew(turn);
    for (const g of [s.head]) { g.translate(sx * D.screwXY, sy * D.screwXY, 0); heads.push(g.toNonIndexed()); }
    s.lip.translate(sx * D.screwXY, sy * D.screwXY, 0); heads.push(s.lip);
    s.floor.translate(sx * D.screwXY, sy * D.screwXY, 0); floors.push(s.floor); grounds.push(ground(sx, sy));
  }
  add(merge(heads), M.polished, 'case screws');
  const socket = M.satin.clone(); socket.roughness = 0.34; own.push(socket);
  add(merge(floors), socket, 'case screw sockets');
  add(merge(grounds), F.gap, 'case screw pockets', { cast: false });

  // the inner wall between the crystal and the minute ring: polished steel seen through the glass
  const wall = M.rehaut.clone(); wall.roughness = 0.12; wall.color.copy(M.polished.color);   // it mirrors the white dial, so it is as light as the rest
  own.push(wall);
  add(lathe([[[ri, zt - 0.1], [ri, D.glassLow], [ri, D.ringOutZ - 0.1]]], { segs: 240 }), wall, 'bezel inner wall', { cast: false });

  // the crystal: a flat disc with a small bevel
  const R = D.glassR, b = D.glassBevel, top = M.crystal.clone(), inner = M.crystalInner.clone(), rim = M.crystal.clone();
  top.specularIntensity = GLASS.top; inner.specularIntensity = GLASS.inner; rim.specularIntensity = GLASS.bevel; own.push(top, inner, rim);
  const bare = { cast: false, receive: false };
  add(lathe([[[R - b, D.glassTop], [0, D.glassTop]]], { segs: 160 }), top, 'crystal-front', { ...bare, order: 5 });
  add(lathe([[[0, D.glassLow], [R - 0.05, D.glassLow]]], { segs: 160 }), inner, 'crystal-front-inner', { ...bare, order: 4 });
  add(lathe([[[R, D.glassLow + 0.4], [R, D.glassTop - b]], [...arc(R - b, D.glassTop - b, b, 0, Math.PI / 2, 5)]], { segs: 200 }), rim, 'crystal-front-bevel', { ...bare, order: 5 });

  return { group, dispose: () => own.forEach(m => m.dispose()) };
}
