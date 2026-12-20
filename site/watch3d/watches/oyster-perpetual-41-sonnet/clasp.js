// The Rolex Oysterclasp of the Oyster Perpetual 41, drawn closed, across the seam at the bottom of the bracelet loop
// (band.js solveBand().L.seam). ONE rigid part between the two last screws (y = -BAND.head and +BAND.head): the polished and
// brushed Oystersteel cover, the safety catch with the raised coronet, the outer knuckles that hold the screws, the hinge
// barrels and the folded blades with the Easylink piece, and ROLEX engraved on the inner blade.
//
// Which end carries the catch: the 6 o'clock end (y < 0), as in the picture of the clasp on the wrist
// (ablogtowatch-clasp-wrist-124300.jpg): the cover is a long brushed plate with a polished chamfer round it, and at its
// end a cap with the coronet in the middle sits over a stepped-down end.
//
// What the pictures show: [R] the cover's brushed face and polished edge chamfers, the coronet on the catch (the brief asks
// for it raised, about 6 mm tall), the catch cap's curved nose. Everything on the wrist side (blades, Easylink piece, hinge
// barrels, the ROLEX on the inner blade) is [E]: no picture of the open or the underside of this clasp was found.
//
// Frame while building: x across, y along the bracelet (as in the watch), `o` outward from the pin line, which is the
// OUTSIDE of the bracelet and faces -Z in the watch. Every geometry is made with o as z, then turned half a turn about Y and
// set down on the seam (that turn flips x and o; the clasp is symmetric across x).
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, extrude, bevelPlate, insetPoly, gridGeo } from '../../kit/geo.js';
import { mmCanvas, letters } from '../../kit/type.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { coronetShapes, coronetHoles } from './emblem.js';

/** The clasp's own figures, mm. Rows and pin positions come from band.js. */
export const CLASP = {
  half: 8.1,            // half the cover's width: 16.2 across, a hair over the 16 of the band at the clasp [E]
  bandHalf: 3.85,       // the raised centre band of the cover: 7.7 wide, the width of the centre row [R]
  chamfer1: 0.45,       // polished chamfer between the centre band and the side strips
  wallIn: 7.4,          // inside of the cover's side walls
  bulge: 0.14,          // the walls bow out by this much
  // The cover.
  cover: { ya: -7.3, yb: 15.6, R0: 0.5, R1: 0.45, face: 2.0, band: 2.3, lip: -0.8, floor: 1.2, bow: 0.26 },
  // The catch cap over the stepped-down end of the cover (6 o'clock end).
  cap: { ya: -15.6, yb: -7.7, R0: 1.5, R1: 0.4, face: 2.2, band: 2.5, lip: 0.2, floor: 1.65, bow: 0 },
  tongue: { y0: -15.0, y1: -6.6, o0: 0.55, o1: 1.4, half: 7.2 },   // the cover's stepped-down end under the cap [E]
  coronet: 6.0,         // height of the raised coronet: about 6 mm on the real catch (brief); width 5.8 with it
  coronetRelief: 0.45,
  // Outer knuckles, in the two outer rows, holding the screws at y = +-19. Each ends in a round of the bracelet's own radius
  // about its screw, as every link's outer bars do (band.js), so the last link's centre bar turns inside it and its
  // outer bars stop a hairline short of it.
  knuckle: { top: BAND.thicknessUp, bottom: -BAND.thicknessDown, round: BAND.thicknessUp, hingeY0: 12.2, catchY0: -15.1 },
  screwR: 0.5,
  // The wrist side. ALL [E].
  blade1: { y0: -12.6, y1: 13.4, o0: -0.75, o1: -0.05, half: 4.2 },     // middle blade, hinged to the cover
  blade2: { y0: -12.6, y1: 11.8, o0: -2.0, o1: -1.3, half: 5.5 },       // inner blade, against the wrist
  easylink: { y0: 11.6, y1: 18.3, o0: -2.05, o1: -1.45, half: 4.0 },    // the 5 mm Easylink piece under the last link's tip
  foldY: -12.6,         // the fold between the two blades
  hingeY: 13.8,         // the cover's hinge barrel
};
const C = CLASP;

/** The cover's arch along its length: lifts a point at y; zero at both ends. */
const bowAt = (P, y) => {
  if (!P.bow) return 0;
  const c = (P.ya + P.yb) / 2, h = (P.yb - P.ya) / 2, u = (y - c) / h;
  return Math.abs(u) >= 1 ? 0 : P.bow * (1 - u * u) ** 2;
};
/** Quarter-round of an end: how far below the flat top the surface lies at distance d from an end of radius R. */
const rd = (d, R) => (d >= R ? 0 : -R + Math.sqrt(Math.max(0, R * R - (R - d) * (R - d))));

/** Join geometries of mixed kinds into one unindexed geometry with position, normal and uv. */
function join(geos) {
  const list = geos.flat(Infinity).filter(Boolean).map((g0) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    return g;
  });
  return list.length === 1 ? list[0] : mergeGeometries(list, false);
}

/**
 * A grid surface whose normal is turned to face away from the point `inside` (a point in the solid it bounds), so no
 * winding has to be reasoned out by hand. UVs are (y, x) / tile for the brushed grain.
 */
function mk(ni, nj, pos, inside, tile = BRUSH_TILE) {
  const uv = (i, j, out) => { const p = [0, 0, 0]; pos(i, j, p); out[0] = p[1] / tile; out[1] = p[0] / tile; };
  let g = gridGeo(ni, nj, pos, uv);
  const P = g.attributes.position, N = g.attributes.normal;
  let s = 0;
  for (let i = 0; i < P.count; i++) s += N.getX(i) * (P.getX(i) - inside[0]) + N.getY(i) * (P.getY(i) - inside[1]) + N.getZ(i) * (P.getZ(i) - inside[2]);
  if (s < 0) g = gridGeo(ni, nj, pos, uv, { flip: true });
  return g;
}

/** Sample positions along y: the quarter-rounds at both ends densely, the middle evenly. */
function ysOf(P, nMid = 16) {
  const ys = [];
  const n = 8;
  for (let k = 0; k <= n; k++) ys.push(P.ya + P.R0 * (1 - Math.cos((k / n) * Math.PI / 2)));
  for (let k = 1; k < nMid; k++) ys.push(P.ya + P.R0 + (P.yb - P.R1 - P.ya - P.R0) * (k / nMid));
  for (let k = n; k >= 0; k--) ys.push(P.yb - P.R1 * (1 - Math.cos((k / n) * Math.PI / 2)));
  return ys;
}

/**
 * The cover and the catch cap are the same kind of shell: a brushed centre band and side strips with polished chamfers,
 * tall polished walls that bow out, quarter-round ends, and underneath a floor and inner walls in satin.
 * Returns { brushed, polished, satin } lists of geometries (local frame).
 */
function shell(P) {
  const out = { brushed: [], polished: [], satin: [] };
  const ys = ysOf(P), ny = ys.length;
  const ym = (P.ya + P.yb) / 2;
  const edge = (y) => rd(y - P.ya, P.R0) + rd(P.yb - y, P.R1) + bowAt(P, y);
  // x pieces of the top, from the centre out: [xa, xb, oa, ob, material]; mirrored for x > 0 and x < 0
  const b = C.bandHalf, c1 = C.chamfer1, wi = C.wallIn, H = C.half;
  const pieces = [
    [0, b, P.band, P.band, 'brushed', true],            // centre band: one piece across x
    [b, b + c1, P.band, P.face, 'polished'],            // chamfer
    [b + c1, wi, P.face, P.face, 'brushed'],            // side strip
    [wi, H, P.face, P.face - 0.5, 'polished'],          // outer chamfer
  ];
  for (const [xa, xb, oa, ob, mat, both] of pieces) {
    const sides = both ? [1] : [1, -1];
    for (const s of sides) {
      const x0 = both ? -xb : s * xa, x1 = s * xb, o0 = oa, o1 = ob;
      const xlo = both ? -xb : (s > 0 ? xa : -xb), xhi = both ? xb : (s > 0 ? xb : -xa);
      // along the piece x runs from x0 to x1; for a chamfer o runs from oa (inner x) to ob (outer x)
      const topO = (u) => o0 + (o1 - o0) * u;
      const posTop = (i, j, p) => { p[0] = x0 + (x1 - x0) * j; p[1] = ys[i]; p[2] = topO(both ? 0.5 : j) + edge(ys[i]); };
      const mid = [(xlo + xhi) / 2, ym, P.floor];
      out[mat].push(mk(ny, 2, posTop, mid));
      // the end faces, vertical, down to the floor under the strips and to the lip under the walls
      const bottom = xa >= wi ? P.lip : P.floor;
      for (const [yEnd, R] of [[P.ya, P.R0], [P.yb, P.R1]]) {
        const posEnd = (i, j, p) => {
          const top = both ? topO(0.5) : topO(i);
          p[0] = x0 + (x1 - x0) * i; p[1] = yEnd; p[2] = bottom + (top - R - bottom) * j;
        };
        out.polished.push(mk(2, 2, posEnd, [(xlo + xhi) / 2, ym, (P.floor + P.face) / 2], 1));
      }
    }
  }
  // walls: outer faces bowing out, polished; inner faces and floor in satin; the lip under the wall polished
  const NW = 7;
  for (const s of [1, -1]) {
    const wallTop = (y) => P.face - 0.5 + edge(y);
    const posOut = (i, j, p) => {
      const t = j / (NW - 1);
      p[0] = s * (H + C.bulge * Math.sin(Math.PI * t)); p[1] = ys[i]; p[2] = P.lip + t * (wallTop(ys[i]) - P.lip);
    };
    out.polished.push(mk(ny, NW, posOut, [s * wi, ym, P.floor]));
    const posIn = (i, j, p) => { p[0] = s * wi; p[1] = ys[i]; p[2] = P.lip + (P.floor - P.lip) * j; };
    out.satin.push(mk(ny, 2, posIn, [s * (wi + 0.4), ym, P.floor - 0.5]));
    const posLip = (i, j, p) => { p[0] = s * (wi + (H - wi) * j); p[1] = ys[i]; p[2] = P.lip; };
    out.polished.push(mk(ny, 2, posLip, [s * (wi + 0.4), ym, P.lip + 0.8]));
  }
  const posFloor = (i, j, p) => { p[0] = -wi + 2 * wi * j; p[1] = ys[i]; p[2] = P.floor; };
  out.satin.push(mk(ny, 2, posFloor, [0, ym, P.floor + 0.4]));
  return out;
}

/** A relief plate like kit bevelPlate but with one hole cut through it (the oval in the coronet's bowl). */
function plateWithHole(outline, hole, z0, z1, bevel) {
  const ccw = (poly) => { let s = 0; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - b[0] * a[1]; }); return s > 0; };
  const o = ccw(outline) ? outline : outline.slice().reverse();
  const h = ccw(hole) ? hole : hole.slice().reverse();
  const topO = insetPoly(o, bevel), topH = insetPoly(h, -bevel);   // the hole opens out towards the top
  const zs = z1 - bevel;
  const Pp = [], U = [];
  const tri = (a, b, c) => { for (const v of [a, b, c]) { Pp.push(v[0], v[1], v[2]); U.push(v[0], v[1]); } };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const wall = (poly, top, flipFaces) => {
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const p = poly[i], q = poly[(i + 1) % n], s = top[i], t = top[(i + 1) % n];
      const A = [p[0], p[1], z0], B = [q[0], q[1], z0], Cc = [q[0], q[1], zs], Dd = [p[0], p[1], zs];
      const E = [s[0], s[1], z1], F = [t[0], t[1], z1];
      if (!flipFaces) { quad(A, B, Cc, Dd); quad(Dd, Cc, F, E); } else { quad(A, Dd, Cc, B); quad(Dd, E, F, Cc); }
    }
  };
  wall(o, topO, false);
  wall(h, topH, true);
  const pts = [...topO, ...topH];
  const faces = THREE.ShapeUtils.triangulateShape(topO.map(p => new THREE.Vector2(p[0], p[1])), [topH.map(p => new THREE.Vector2(p[0], p[1]))]);
  for (const [a, b, c] of faces) {
    const A = pts[a], B = pts[b], Cc = pts[c];
    const up = (B[0] - A[0]) * (Cc[1] - A[1]) - (Cc[0] - A[0]) * (B[1] - A[1]) > 0;
    if (up) tri([A[0], A[1], z1], [B[0], B[1], z1], [Cc[0], Cc[1], z1]); else tri([A[0], A[1], z1], [Cc[0], Cc[1], z1], [B[0], B[1], z1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/**
 * The raised coronet, the same outline as the one applied on the dial (emblem.js coronetShapes): the five prongs with their
 * balls as bevel plates, the bowl with its oval hole. Drawn as the emblem is, bowl at the bottom and prongs up, with up
 * towards +y here, which is towards the watch's head: the clasp seen as it is worn, from the outside, has it upright.
 */
function coronet(h, cx, cy, z0, z1) {
  const shapes = coronetShapes(h, cx, cy, 14);
  const bowl = shapes.pop();
  const geos = shapes.map((sh) => bevelPlate(sh, z0, z1, h * 0.007 + 0.02));
  geos.push(plateWithHole(bowl, coronetHoles(h, cx, cy, 24)[0], z0, z1, h * 0.014));
  return geos;
}

/** A box in (x, y, o) with softly eased edges: the skin and the two side faces come back separately. */
function box(x0, x1, y0, y1, o0, o1, edge = 0.12) {
  const e = extrude([[y0, o0], [y1, o0], [y1, o1], [y0, o1]], Math.abs(x1 - x0), { edge, center: (x0 + x1) / 2 });
  return { skin: e.skin, side: [e.capA, e.capB] };
}

/** A cylinder along x from x0 to x1, centre at (y, o). */
function cyl(r, x0, x1, y, o, seg = 20) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, seg);
  g.rotateZ(Math.PI / 2);
  g.translate((x0 + x1) / 2, y, o);
  return g;
}

export async function buildClasp({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const { L } = solveBand();
  const [seamY, seamZ] = L.seam;
  const W = BAND.widthClasp;
  const rows = rowsAt(W);
  const brushed = [], polished = [], satin = [], dark = [];

  // 1. The cover and the catch cap.
  for (const P of [C.cover, C.cap]) {
    const s = shell(P);
    brushed.push(...s.brushed); polished.push(...s.polished); satin.push(...s.satin);
  }
  // 2. The coronet plate in the cap's middle (relief on the centre band), and the raised coronet on it.
  const cy = (C.cap.ya + C.cap.yb) / 2 - 0.05;
  satin.push(...coronet(C.coronet, 0, cy, C.cap.band - 0.05, C.cap.band + C.coronetRelief));   // satin: polished, seen from here, mirrors the dark of the room and the emblem comes out black
  // 3. The stepped-down end of the cover under the cap, and the two thin rails from the cap to the screw it turns on.
  {
    const t = C.tongue;
    const b = box(-t.half, t.half, t.y0, t.y1, t.o0, t.o1, 0.1);
    brushed.push(b.skin); polished.push(...b.side);
    for (const s of [1, -1]) {
      const r = box(s * 7.0 - 0.45, s * 7.0 + 0.45, -19.4, -15.4, 1.4, 2.15, 0.15);
      polished.push(r.skin, ...r.side);
    }
  }
  // 4. The knuckles of the outer rows, at both ends, and the screws through them.
  {
    const K = C.knuckle;
    for (const [yIn, yScrew] of [[K.hingeY0, BAND.head], [K.catchY0, -BAND.head]]) {
      const d = Math.sign(yScrew);      // towards the bracelet
      for (const r of [rows[0], rows[2]]) {
        // flat underside to the screw, a half round about it, flat top back: one smooth curve, as the links' own
        const prof = [[yIn, K.bottom]];
        for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; prof.push([yScrew + d * K.round * Math.cos(a), K.round * Math.sin(a)]); }
        prof.push([yIn, K.top]);
        const e = extrude(prof, r.x1 - r.x0, { edge: 0.12, center: (r.x0 + r.x1) / 2 });
        brushed.push(e.skin); polished.push(e.capA, e.capB);
      }
    }
    for (const y of [BAND.head, -BAND.head]) {
      polished.push(cyl(C.screwR, -7.96, 7.96, y, 0, 18));
      for (const s of [1, -1]) {
        polished.push(cyl(0.62, s * 7.9, s * 8.12, y, 0, 18));
        dark.push(box(s * 8.1, s * 8.16, y - 0.07, y + 0.07, -0.5, 0.5, 0.01).skin);     // the screw's slot
      }
    }
  }
  // 5. The wrist side [E]: hinge barrels, the two blades folded one on the other, the Easylink piece.
  {
    const bl1 = C.blade1, bl2 = C.blade2, el = C.easylink;
    for (const [bb, mat] of [[bl1, satin], [bl2, satin], [el, satin]]) {
      const b = box(-bb.half, bb.half, bb.y0, bb.y1, bb.o0, bb.o1, 0.08);
      mat.push(b.skin, ...b.side);
    }
    polished.push(cyl(0.8, -C.wallIn + 0.3, C.wallIn - 0.3, C.hingeY, 0.4, 20));       // the cover's hinge barrel
    polished.push(cyl(0.55, -5.4, 5.4, C.foldY, -1.03, 18));                           // the fold between the blades
    polished.push(cyl(0.4, -4.2, 4.2, 11.7, -1.4, 14));                                // the pin joining blade and Easylink
  }

  // Put everything in the watch's frame: turned half a turn about Y, then set on the seam.
  const place = (g) => { g.rotateY(Math.PI); g.translate(0, seamY, seamZ); return g; };
  const mesh = (list, mat, name) => {
    if (!list.length) return null;
    const m = new THREE.Mesh(place(join(list)), mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    group.add(m);
    return m;
  };
  mesh(brushed, M.brushed, 'clasp-brushed');
  mesh(polished, M.polished, 'clasp-polished');
  mesh(satin, M.satin, 'clasp-satin');
  mesh(dark, M.dark, 'clasp-slots');

  // 6. ROLEX engraved small on the inner blade, facing the wrist (+Z in the watch), reading along the clasp: 1.1 mm capitals,
  // the size of a stamping, not a logo. The only photograph of the clasp (ref/ablogtowatch-clasp-wrist-124300.jpg) is of the
  // closed clasp and shows no inner lettering, so this is [E]: kept small and low in contrast.
  let tex = null, mat = null;
  if (typeof document !== 'undefined') {
    try { await document.fonts.load('600 40px Jost'); } catch (e) { /* the page falls back to its own face */ }
    const half = 5, { c, x } = mmCanvas(1024, half);
    x.fillStyle = 'rgba(255,255,255,0.45)';       // the lit lower lip of the cut
    x.save(); x.translate(0.025, -0.025); x.rotate(Math.PI / 2); letters(x, 'ROLEX', 1.1, { weight: 600, tracking: 0.3 }); x.restore();
    x.fillStyle = 'rgba(22,24,26,0.55)';           // the cut itself
    x.save(); x.rotate(Math.PI / 2); letters(x, 'ROLEX', 1.1, { weight: 600, tracking: 0.3 }); x.restore();
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = (M.maxAniso || 4);
    mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, metalness: 0.5, roughness: 0.4, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2 * half, 2 * half), mat);
    plane.name = 'clasp-rolex-engraving';
    const b = C.blade2;
    plane.position.set(0, seamY + (b.y0 + b.y1) / 2, seamZ - b.o0 + 0.03);   // faces +Z, just under the blade's inner face
    group.add(plane);
  }

  return { group, dispose() { if (tex) tex.dispose(); if (mat) mat.dispose(); } };
}
