// The clasp, folded shut: the level cover with CASIO stamped in and its two push tabs, the half outer links beside it with their hinge
// ears, and on the wrist side the two folded blades with their hinge roller, stud and square hole. Pictures: Helveti's 78120
// (closed) and 78121 (open). Everything stands on solveBand(), so it follows the bracelet's own loop.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, polyArea } from '../../kit/geo.js';
import { roundCorners, densify, normals2 } from '../../kit/link.js';
import { solveBand, widthsAt, overhang } from './band.js';
import { BRACELET, steel, sweep, addLink, frameOf, dark } from './bracelet.js';
import { casio } from './logo.js';

const C = {
  top: 1.12, under: -0.9,    // the cover's outer face, 0.07 proud of the links; its lower edge [E]
  edgeR: 0.7,                // NOT IN DIMS: [R] the rolled long edges (78120: about 1 wide, foreshortened)
  endR: 0.1,                 // its ends
  word: [10.4, 2.0], deep: 0.16, slope: 0.09,       // [R] CASIO; [E] the stamp's depth
  tab: { long: 4.3, out: 1.5, z: [-0.55, 0.2] },     // [R], [E] its height
  ear: 0.42,                 // NOT IN DIMS: [R] the half links stand back this far for the hinge ears (78120: 25 px at 46.7 px/mm)
  hinge: 17,                 // [R] the roller, beyond the cover
  blade: [[1.13, 1.55], [1.62, 2.04]],   // [E] the two sheets, inwards from the line of the pins (the links end at 1.05)
  bladeHalf: 6.8,            // [R] 78121: a little narrower than the band
  rollerR: 0.62, rollerAt: 1.72,
};

export async function buildClasp({ F }) {
  const o = BRACELET, B = solveBand(o), S = steel(), half = o.cover / 2, wide = o.widthClasp / 2;
  // Drawn facing +Z with the word upright, then turned half a turn about X: the word still reads from 9 to 3, its tops now towards 6.
  const M = new THREE.Matrix4().makeTranslation(0, B.shift, B.seamZ).multiply(new THREE.Matrix4().makeRotationX(Math.PI));

  // ---- the cover: its section across the band, swept along the band; the flat top is left out for the stamped plate
  {
    const prof = densify(roundCorners([[-wide, C.under, 0.25, 5], [wide, C.under, 0.25, 5], [wide, C.top, C.edgeR, 12], [-wide, C.top, C.edgeR, 12]]), 1.5, 0.05, 0.4);
    const flat = (i) => prof[i % prof.length][1] > C.top - 1e-6, first = prof.findIndex((_, i) => flat(i)), last = prof.length - 1 - [...prof].reverse().findIndex(p => p[1] > C.top - 1e-6);
    const low = prof.findIndex((p) => p[0] > 0 && p[1] > C.under + 0.2);
    const turn = M.clone().multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)), end = { r: C.endR, n: 3, edge: 'cover polished', face: 'cover polished' };
    sweep(S, { prof, mid: (i) => [prof[i][0] * 0.8, 0.1], x0: () => -half, x1: () => half, a: end, b: end, dome: 0.06, nTop: 8, across: true,
      skins: [['cover satin', 0, low], ['cover polished', low, first], ['cover polished', last, prof.length]] }, turn);
    stamp(S, wide - C.edgeR, half - C.endR, M);
  }
  // ---- the push tabs: a half-round plate in the middle of each long edge
  {
    const { long, out, z: [z0, z1] } = C.tab, h = long / 2, w = wide - 0.3;
    // plan: canonical y along the band, z outwards
    const prof = roundCorners([[-h, w, 0], [h, w, 0], [h, wide + out, 1.25, 12], [-h, wide + out, 1.25, 12]]);
    const side = { r: 0.2, n: 5, edge: 'cover polished', face: 'cover polished' };
    for (const s of [0, Math.PI]) {
      const m = M.clone().multiply(new THREE.Matrix4().makeRotationZ(s)).multiply(new THREE.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
      sweep(S, { prof: densify(prof, 0.6, 0.05, 0.4), mid: () => [0, wide + 0.5], x0: () => z0, x1: () => z1, a: side, b: side, dome: 0.1, nTop: 2, skins: [['cover polished', 0, densify(prof, 0.6, 0.05, 0.4).length]] }, m);
    }
  }
  // ---- the half links, their hinge ears with round pin ends, and the dark behind the gaps beside the cover
  for (const [H, down] of [[B.up, false], [B.down, true]]) {
    const p = H.pieces.find(q => q.rigid === 'clasp'), m = frameOf(p, down), over = overhang(o);
    addLink(S, p, H, down, { narrow: C.ear });
    const w = widthsAt(p.s, H.length, o), x = w.band / 2, r = 0.62, zc = -0.25, a = -0.62, b = 0.75, prof = [];
    for (let i = 0; i <= 12; i++) { const t = -Math.PI / 2 + Math.PI * i / 12; prof.push([b + r * Math.cos(t), zc + r * Math.sin(t)]); }
    for (let i = 0; i <= 12; i++) { const t = Math.PI / 2 + Math.PI * i / 12; prof.push([a + r * Math.cos(t), zc + r * Math.sin(t)]); }
    const side = { r: 0.12, n: 4, edge: 'cover polished', face: 'cover polished' };
    for (const s of [-1, 1]) {
      const inn = s * (x - C.ear - 0.25), out = s * (x - 0.04);
      sweep(S, { prof, mid: (i) => [Math.min(b, Math.max(a, prof[i][0])), zc], x0: () => Math.min(inn, out), x1: () => Math.max(inn, out), a: side, b: side, nTop: 1, skins: [['cover polished', 0, prof.length]] }, m);
      const pin = [[0, 0.15], [0.2, 0.14], [0.32, 0.09], [0.37, 0], [0.37, -0.2]].map(([u, v]) => new THREE.Vector2(u, v)).reverse();
      S.add('cover polished', new THREE.LatheGeometry(pin, 24).rotateZ(-s * Math.PI / 2).translate(out, 0, zc), m);
    }
    dark(S, -x + 0.7, x - 0.7, over - 0.5, over + o.gap + 0.5, -0.55, 0.35, m);
    for (const s of [-1, 1]) dark(S, s * (w.mid / 2 + 0.05) - 0.2, s * (w.mid / 2 + 0.05) + 0.2, -0.1, over + 0.3, -0.45, 0.4, m);
  }
  blades(S, B, o);
  return { group: S.meshes(F) };
}

/** The cover's flat top, z = C.top, with the word pressed into it: the letters' floors, and bright sloping walls. */
function stamp(S, w, h, m) {
  const T = BRUSH_TILE, V = (p) => p.map(q => new THREE.Vector2(q[0], q[1]));
  const ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
  const plate = (name, outline, holes, z) => {
    const g = new THREE.BufferGeometry(), all = [outline, ...holes].flat(), P = [], N = [], U = [], I = [];
    for (const [x, y] of all) { P.push(x, y, z); N.push(0.05 * x / w, 0.05 * y / h, 1); U.push(y / T, x / T); }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V))) {
      const s = (all[b][0] - all[a][0]) * (all[c][1] - all[a][1]) - (all[c][0] - all[a][0]) * (all[b][1] - all[a][1]);
      if (s > 0) I.push(a, b, c); else I.push(a, c, b);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    g.normalizeNormals();
    S.add(name, g, m);
  };
  // a wall from `line` at the top to `foot` below, facing `way` (+1 into the line, -1 out of it); both anticlockwise
  const wall = (line, foot, way) => {
    const nor = normals2(line), n = line.length;
    S.grid('cover edge', n + 1, 2, (i, j) => {
      const k = i % n, q = way > 0 ? j : 1 - j, p = q ? foot[k] : line[k];
      return { p: [p[0], p[1], C.top - (q ? C.deep : 0)], n: [-way * nor[k][0] * C.deep, -way * nor[k][1] * C.deep, C.slope], u: [0, 0] };
    }, m);
  };
  const letters = casio(C.word[1], { fit: C.word[0] }).letters, open = [];
  for (const l of letters) {
    const line = ccw(l.outline), foot = insetPoly(line, C.slope), isles = l.holes.map(ccw), feet = isles.map(p => insetPoly(p, -C.slope));
    open.push(line);
    plate('cover satin', foot, feet, C.top - C.deep);
    wall(line, foot, 1);
    isles.forEach((p, i) => { plate('cover brushed', p, [], C.top); wall(p, feet[i], -1); });
  }
  plate('cover brushed', [[-w, -h], [w, -h], [w, h], [-w, h]], open, C.top);
}

/** The two folded sheets, along the wrist side of the cover and of the links on the 12 o'clock side, to the roller they turn on. */
function blades(S, B, o) {
  const pins = B.up.pins, n = pins.length - 1, half = o.cover / 2;
  const line = new THREE.CatmullRomCurve3([[B.shift - half, B.seamZ], [B.shift - 1.7, B.seamZ], [B.shift + 1.7, B.seamZ], [B.shift + half, B.seamZ], ...[0, 1, 2, 3, 4, 5, 6].map(k => pins[n - k])].map(([y, z]) => new THREE.Vector3(0, y, z)));
  line.arcLengthDivisions = 600;
  const total = line.getLength(), end = o.cover + C.hinge;
  const at = (s, b) => { const u = Math.min(1, Math.max(0, s / total)), p = line.getPointAt(u), t = line.getTangentAt(u); return [p.y - t.z * b, p.z + t.y * b]; };
  const frame = (s, b) => { const [y, z] = at(s, b), t = line.getTangentAt(s / total); return new THREE.Matrix4().makeTranslation(0, y, z).multiply(new THREE.Matrix4().makeRotationX(Math.atan2(t.z, t.y))); };
  const side = { r: 0.12, n: 4, edge: 'blade polished', face: 'blade polished' }, steps = 36;
  C.blade.forEach(([b0, b1], k) => {
    const s0 = k ? 0.1 : 0.5, s1 = end - 0.35, low = [], up = [];
    for (let i = 0; i <= steps; i++) { const s = s0 + (s1 - s0) * i / steps, r = i === 0 || i === steps ? 0.13 : 0; low.push([...at(s, b0), r, 4]); up.unshift([...at(s, b1), r, 4]); }
    const prof = roundCorners([...low, ...up]), centre = Array.from({ length: 120 }, (_, i) => at(s0 + 0.2 + (s1 - s0 - 0.4) * i / 119, (b0 + b1) / 2));
    const mid = (i) => centre.reduce((m, p) => { const d = Math.hypot(p[0] - prof[i][0], p[1] - prof[i][1]); return d < m.d ? { d, p } : m; }, { d: 9, p: null }).p;
    sweep(S, { prof, mid, x0: () => -C.bladeHalf, x1: () => C.bladeHalf, a: side, b: side, dome: 0.16, nTop: 8, skins: [['blade polished', 0, prof.length]] });
  });
  // the hinge: three knuckles on one pin
  const f = frame(end, C.rollerAt), R = C.rollerR, W = C.bladeHalf;
  for (const [a, b] of [[-W, -W * 0.52], [-W * 0.52 + 0.12, W * 0.52 - 0.12], [W * 0.52, W]]) {
    const e = 0.14, pts = [[0, a], [R - e, a], [R - e * 0.3, a + e * 0.3], [R, a + e], [R, (a + b) / 2], [R, b - e], [R - e * 0.3, b - e * 0.3], [R - e, b], [0, b]].map(([r, h]) => new THREE.Vector2(r, h));
    S.add('blade polished', new THREE.LatheGeometry(pts, 28).rotateZ(-Math.PI / 2), f);
  }
  S.add('gap dark', new THREE.CylinderGeometry(R - 0.15, R - 0.15, 2 * W - 0.4, 16).rotateZ(Math.PI / 2), f);
  // the stud stands on the sheet nearer the wrist and goes through the square hole in the other, up into the cover; its rivet shows
  const g = frame(3.1, C.blade[1][1]);
  const head = [[0, 0.24], [0.45, 0.22], [0.75, 0.14], [0.9, 0], [0.9, -0.1]].map(([r, h]) => new THREE.Vector2(r, h)).reverse();
  S.add('blade polished', new THREE.LatheGeometry(head, 28).rotateX(Math.PI / 2), g);
  S.add('blade polished', new THREE.CylinderGeometry(0.45, 0.45, 1.5, 16).rotateX(Math.PI / 2).translate(0, 0, -1), g);
  dark(S, -1, 1, -1, 1, -0.02, 0.0, frame(3.1, C.blade[0][1] + 0.03));
}
