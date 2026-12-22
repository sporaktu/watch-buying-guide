// The closed titanium back of the Seamaster 007 Edition: everything below z = 0 inside backR. From the edge inwards: a dark
// gap, blasted ground, a raised ring brushed in circles whose outer edge is cut by sixteen round hollows, a step down to
// the blasted ring that carries the words and the 007, a groove, and the centre disc, brushed straight up and down, with
// the broad arrow and three lines of numbers sunk in it.
//
// The marks are cut for real: the faces have holes in their shape, with leaning walls and floors below, so they catch the
// light as engraving does from any side. Their outlines are in back-marks.js.
//
// Built facing +Z, as if it were a dial, in a group turned half a turn about Y, so x to the right and y up are what one
// sees from behind (crown on the left). Heights are measured down from the mid-case: h = -z.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, insetPoly, polyArea } from '../../kit/geo.js';
import { D } from './dims.js';
import { faces } from './bezel.js';
import { discShapes, wordShapes, gunShapes } from './back-marks.js';

// NOT IN DIMS, or measured again on Omega's picture of the back straightened round its own centre (26.1 px/mm).
const B = {
  hollows: 16,          // [R] counted: peaks every 22.5 degrees...
  peakAt: 12.75,        // [R] ...the first at 12.75 degrees clockwise from the top, seen from behind
  peakR: 18.6,          // [R] the ring's points, 0.5 wide (dims.js has 18.0)...
  hollowR: 17.52,       // [R] ...and the middle of its hollows (dims.js has 16.4)...
  hollowRho: 8.1,       // [R] ...which are round, of this radius
  innerR: 16.03,        // [R] the ring's inner edge (dims.js has 15.9)
  textH: 1.98,          // [E] the ring of words lies this low: in the slanted pictures its step is a third of the outer one
  discH: 2.0,           // [E] the centre disc
  grooveR: 12.61,       // [R] outer edge of the groove round the disc...
  grooveH: 1.86,        // [E] ...and its floor
  gapR: 19.08,          // [R] the dark gap outside backR
  ease: 0.05,           // [E] radius on the edges
  wallLean: 0.1,        // [E] how far the hollows' walls spread down to the ground
  digit: { depth: 0.09, lean: 0.05 },    // [R] walls about 0.05 wide in the picture; [E] depth
  word: { depth: 0.13, lean: 0.045 },     // [E]
  gun: { depth: 0.13, lean: 0.022 },      // [E] steeper: the pistol's trigger guard is only 0.09 wide
};

const unit = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
// Everything round has its corners at the same angles, so parts that meet share them and no light shows between.
const PER = 26, SEGS = B.hollows * PER, STEP = 360 / B.hollows;
const FIRST = 90 - B.peakAt - STEP / 2;                                             // middle of a hollow, degrees anticlockwise from +x
const corner = i => (FIRST + i / PER * STEP) * DEG;
const circle = (r, ccw = true) => Array.from({ length: SEGS }, (_, i) => { const a = corner(ccw ? i : -i); return [r * Math.cos(a), r * Math.sin(a)]; });
const turned = (p, ccw) => ((polyArea(p) > 0) === ccw ? p : [...p].reverse());

/** Radius of the raised ring's outer edge at an angle `a` (degrees from the middle of a hollow). */
function waveR(a) {
  const t = Math.abs(a) * DEG, c = B.hollowR + B.hollowRho, s = c * Math.sin(t);
  return s >= B.hollowRho ? B.peakR : Math.min(B.peakR, c * Math.cos(t) - Math.sqrt(B.hollowRho ** 2 - s * s));
}

/** Fills a flat face at height h: a closed outline with holes in it. */
function sheet(f, outer, holes, h, uv, ao = 1) {
  const v = p => p.map(q => new THREE.Vector2(q[0], q[1])), all = [outer, ...holes].flat(), n = [0, 0, 1];
  const at = p => ({ p: [p[0], p[1], h], n, uv: uv(p[0], p[1]), ao });
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(outer), holes.map(v))) f.tri(at(all[a]), at(all[b]), at(all[c]));
}

/**
 * Cuts shapes into a face at height h and returns what the face needs: `holes`, to be left open in it, and `islands`, to
 * be filled at its own height. The walls go to `walls`, leaning in to the floor, which goes to `floor`.
 */
function cut(shapes, h, { depth, lean }, walls, floor, uv, [low, high], floorAO) {
  const holes = [], islands = [], up = lean / Math.hypot(lean, depth), out = depth / Math.hypot(lean, depth);
  for (const shape of shapes) {
    const loops = shape.map((l, i) => turned(l, i === 0)), feet = loops.map(l => insetPoly(l, lean));     // the cut lies on the left of every loop
    loops.forEach((l, i) => {
      const n = l.length, foot = feet[i];
      const side = l.map((p, k) => { const q = l[(k + 1) % n]; return unit([p[1] - q[1], q[0] - p[0]]); });    // into the cut
      const at = (k, j, down) => {                                                                              // corner k as seen from side j
        const a = side[(k + n - 1) % n], b = side[k], own = side[j], m = a[0] * b[0] + a[1] * b[1] > 0.75 ? unit([a[0] + b[0], a[1] + b[1]]) : own, p = down ? foot[k] : l[k];
        return { p: [p[0], p[1], down ? h - depth : h], n: [m[0] * out, m[1] * out, up], uv: uv(p[0], p[1]), ao: down ? low : high };
      };
      for (let k = 0; k < n; k++) { const j = (k + 1) % n; walls.quad(at(k, k, false), at(j, k, false), at(j, k, true), at(k, k, true)); }
    });
    sheet(floor, feet[0], feet.slice(1), h - depth, uv, floorAO);
    holes.push(loops[0]); islands.push(...loops.slice(1));
  }
  return { holes, islands };
}

export function buildBack({ F, report }) {
  const satin = faces(), blast = faces(), ink = faces();
  const planar = (x, y) => [x / BRUSH_TILE, y / BRUSH_TILE], upright = (x, y) => [y / BRUSH_TILE, x / BRUSH_TILE];   // the disc's grain runs up and down
  const top = -D.backZ, ground = -D.backGroundZ, laps = Math.round(TAU * 17 / BRUSH_TILE), e = B.ease, q = Math.SQRT1_2;

  // --- what is round, as rows [r, h, normal out, normal up, shade] swept round the axis ---
  const round = (a, r) => [a / TAU * laps, r / BRUSH_TILE];
  const spin = (f, rows) => {
    const at = (a, [r, h, nr, nh, ao = 1]) => { const c = Math.cos(a), s = Math.sin(a); return { p: [r * c, r * s, h], n: [nr * c, nr * s, nh], ao, uv: round(a, r - h) }; };
    for (let i = 0; i < SEGS; i++) for (let k = 0; k + 1 < rows.length; k += 2) {
      const a = corner(i), b = corner(i + 1);
      f.quad(at(a, rows[k]), at(b, rows[k]), at(b, rows[k + 1]), at(a, rows[k + 1]));
    }
  };
  // the rim: a wall up into the case and a softened corner to the ground
  spin(satin, [[D.backR, -0.25, 1, 0, 0.25], [D.backR, ground - 0.3, 1, 0, 0.4], [D.backR, ground - 0.3, 1, 0, 0.4], [D.backR, ground - 0.06, 1, 0, 0.9],
    [D.backR, ground - 0.06, 1, 0], [D.backR - 0.06, ground, 0.2, 0.98]]);
  spin(ink, [[D.backR - 0.05, 0.12, 0, 1], [B.gapR, 0.12, 0, 1]]);
  // the step down from the raised ring to the words, the groove, and the disc's edge
  spin(satin, [[B.innerR + e, top, 0, 1, 0.9], [B.innerR, top - e, -0.7, 0.7, 0.5], [B.innerR, top - e, -0.95, 0.3, 0.7], [B.innerR - 0.06, B.textH - 0.01, -0.95, 0.3, 0.35]]);
  spin(satin, [[B.grooveR, B.textH, -0.7, 0.7, 0.7], [B.grooveR - 0.03, B.grooveH, -1, 0.1, 0.25], [B.grooveR - 0.03, B.grooveH, 0, 1, 0.3], [D.backDiscR, B.grooveH, 0, 1, 0.3],
    [D.backDiscR, B.grooveH, 1, 0, 0.25], [D.backDiscR, B.discH - 0.03, 1, 0, 0.6], [D.backDiscR, B.discH - 0.03, q, q], [D.backDiscR - 0.04, B.discH, 0, 1]]);

  // --- the raised ring with its hollows, and the ground round it ---
  const edge = Array.from({ length: SEGS + 1 }, (_, i) => {
    const off = ((i / PER * STEP + STEP / 2) % STEP) - STEP / 2, d = 0.02;     // degrees from the nearest hollow's middle
    const slope = (waveR(off + d) - waveR(off - d)) / (2 * d * DEG), r = waveR(off), n = unit([r, -slope]);      // [outwards, along the ring]
    return { a: corner(i), r, n };
  });
  const point = ({ a, r, n }, out, h, up, ao, f) => {                                 // `out` mm square to the edge
    const c = Math.cos(a), s = Math.sin(a), x = r + n[0] * out, y = n[1] * out, l = Math.sqrt(1 - up * up), X = x * c - y * s, Y = x * s + y * c;
    return { p: [X, Y, h], n: [(n[0] * c - n[1] * s) * l, (n[0] * s + n[1] * c) * l, up], ao, uv: f ? planar(X, Y) : round(a, r + out - h) };
  };
  const flat = (a, r, h, f) => ({ p: [r * Math.cos(a), r * Math.sin(a), h], n: [0, 0, 1], uv: f ? planar(r * Math.cos(a), r * Math.sin(a)) : round(a, r - h) });
  for (let i = 0; i < SEGS; i++) {
    const A = edge[i], C = edge[i + 1], strip = (f, make) => { const u = make(A), v = make(C); for (let k = 0; k + 1 < u.length; k++) f.quad(u[k], v[k], v[k + 1], u[k + 1]); };
    strip(satin, p => [flat(p.a, B.innerR + e, top), flat(p.a, 16.8, top), point(p, -e, top, 1, 1)]);
    strip(satin, p => [point(p, -e, top, 1, 1), point(p, -e * 0.3, top - e * 0.3, q, 1), point(p, 0, top - e, 0.15, 1)]);
    strip(satin, p => [point(p, 0, top - e, 0.15, 0.95), point(p, B.wallLean * 0.6, ground + 0.12, 0.15, 0.6), point(p, B.wallLean, ground + 0.02, 0.6, 0.5)]);
    strip(blast, p => { const x = p.r + B.wallLean - 0.02; return [point(p, B.wallLean - 0.02, ground, 1, 0.55, true), flat(p.a, Math.max(x + 0.12, p.r + (D.backR - 0.06 - p.r) * 0.45), ground, true), flat(p.a, D.backR - 0.06, ground, true)]; });
  }

  // --- the faces that carry the marks ---
  const words = cut(wordShapes(), B.textH, B.word, blast, ink, planar, [0.25, 0.6], 1), gun = cut(gunShapes(), B.textH, B.gun, blast, ink, planar, [0.25, 0.6], 1);
  sheet(blast, circle(B.innerR), [circle(B.grooveR, false), ...words.holes, ...gun.holes], B.textH, planar);
  for (const l of [...words.islands, ...gun.islands]) sheet(blast, turned(l, true), [], B.textH, planar);
  const digits = cut(discShapes(), B.discH, B.digit, satin, blast, upright, [0.12, 0.3], 0.74);
  sheet(satin, circle(D.backDiscR - 0.04), digits.holes, B.discH, upright);
  for (const l of digits.islands) sheet(satin, turned(l, true), [], B.discH, upright);

  // --- meshes ---
  const group = new THREE.Group(), face = new THREE.Group();
  group.name = 'back'; face.name = 'case back, facing the wrist'; face.rotation.y = Math.PI; group.add(face);
  const pitted = F.blastTooth.clone(); pitted.name = 'case back blasted'; pitted.vertexColors = true; pitted.normalScale = pitted.normalScale.clone().multiplyScalar(0.6);
  let triangles = 0;
  for (const [f, m, name, cast] of [[satin, F.tiAO, 'case back, brushed', true], [blast, pitted, 'case back, blasted', false], [ink, F.ink, 'case back, dark', false]]) {
    const o = new THREE.Mesh(f.geo(m.vertexColors), m);
    o.name = name; o.castShadow = cast; o.receiveShadow = true; face.add(o);
    triangles += o.geometry.attributes.position.count / 3;
  }

  const fail = (ok, text) => { if (!ok) report.warnings.push(`back: ${text}`); };
  const box = new THREE.Box3(); face.children.forEach(o => { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); });
  fail(Math.abs(box.max.z - top) < 1e-3, `its lowest face is at z ${(-box.max.z).toFixed(3)}, not ${D.backZ}`);
  fail(waveR(STEP / 2) === B.peakR && waveR(0) < B.peakR && B.peakR + B.wallLean < D.backR - 0.1, 'the raised ring runs over the edge');
  fail(triangles <= 60000, `${triangles} triangles, over 60000`);
  report.back = { triangles, shapes: words.holes.length + gun.holes.length + digits.holes.length };
  return { group };
}
