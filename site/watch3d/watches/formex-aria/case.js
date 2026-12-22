// The Aria's mid-case with its lugs, and the crown. The body is a brushed titanium block with polished chamfers: its faces
// are made in case-shapes.js, a quarter at a time. The crown is built along +Z about its own axis and then laid along +X.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU, bevelPlate, flatRing, lathe, merge, roundPoly } from '../../kit/geo.js';
import { D } from './dims.js';
import { LOGO } from './logo.js';
import { mirrored, quarter } from './case-shapes.js';

// --- the crown, read off Worn & Wound 05 and ardesia-12; NOT IN DIMS ---
const TEETH = 40;                // counted where they are clear: 40 to 41 round the rim
const ROOT = 2.37;               // [R] radius between two teeth; their points stand at crownR
const LONG = D.crownX1 - D.crownX0;
const FACE = { teeth: 1.86, step: 2.35, ringOut: 2.08, ringIn: 1.8, sunk: 0.2, ease: 0.12 };   // length of the toothed part; radii of the polished step, the satin ring and the sunk disc [R]; its depth [E]
const FIELD = 0.5;               // [E] the sunk disc's colour against the kit's blasted titanium, from ardesia-12
const LOGO_SIZE = 1.0;           // [R] the logo is as large as the one on the dial

/** The toothed rim: every tooth is two flat facets, cut off slantwise at both ends. */
function teeth() {
  const P = [], N = [], U = [], c = 0.16;                              // the slant takes the points off over the last 0.16
  const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
  const tri = (a, b, d) => {
    const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n);
    if (l < 1e-9) return;
    n = n.map(v => v / l);
    for (const p of [a, b, d]) { P.push(...p); N.push(...n); U.push(p[2] / BRUSH_TILE, Math.atan2(p[1], p[0]) * ROOT / BRUSH_TILE); }
  };
  const quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); };
  for (let i = 0; i < TEETH; i++) {
    const s = TAU / TEETH, a0 = i * s, m = a0 + s / 2, a1 = a0 + s, z0 = 0, z1 = FACE.teeth, R = D.crownR;
    for (const [a, b, ra, rb] of [[a0, m, ROOT, R], [m, a1, R, ROOT]]) {
      const ca = ra > ROOT ? c : 0, cb = rb > ROOT ? c : 0;
      quad(at(ra, a, z0 + ca), at(rb, b, z0 + cb), at(rb, b, z1 - cb), at(ra, a, z1 - ca));
    }
    tri(at(ROOT, a0, z1), at(R, m, z1 - c), at(ROOT, a1, z1));         // the slanted ends, front and back
    tri(at(ROOT, a1, z0), at(R, m, z0 + c), at(ROOT, a0, z0));
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.computeBoundingSphere();
  return g;
}

/** Splits a flat-shaded plate into its top and its sides. */
function split(g) {
  const parts = [[[], [], []], [[], [], []]], p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const t = parts[n.getZ(i) > 0.99 ? 0 : 1]; t[0].push(p.getX(i), p.getY(i), p.getZ(i)); t[1].push(n.getX(i), n.getY(i), n.getZ(i)); t[2].push(u.getX(i) / BRUSH_TILE, u.getY(i) / BRUSH_TILE); }
  return parts.map(([P, N, U]) => { const o = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) o.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); return o; });
}

/** The crown along +Z, its inner end at z = 0. Returns lists by metal. */
function crown() {
  const { teeth: zt, step, ringOut, ringIn, sunk, ease } = FACE, top = LONG, disc = LONG - sunk;
  const polished = lathe([
    [[ROOT + 0.01, zt], [step, zt]],                                   // the shelf the teeth end on
    [[step, zt - 0.02], [step, top - ease]],
    [[step, top - ease], [step - 0.02, top - ease * 0.45], [step - 0.07, top - 0.015], [ringOut + 0.03, top]],
    [[ringOut + 0.03, top], [ringOut, top - 0.04]],                    // a fine step down to the satin ring
    [[ringIn, top - 0.04], [ringIn - 0.05, disc]],
  ], { segs: 200 });
  const ring = flatRing(ringIn, ringOut, top - 0.04, { segs: 200, tile: BRUSH_TILE });
  const back = lathe([[[D.stemR - 0.2, 0], [ROOT, 0]]], { segs: 80 });
  const field = flatRing(0, ringIn - 0.04, disc, { segs: 96, tile: BRUSH_TILE, rings: 2 });
  // the second half of the logo's outline is the first turned round, and takes its corner radii from it
  const half = LOGO.bold.length / 2, outline = roundPoly(LOGO.bold.map(([x, y], i) => [x * LOGO_SIZE, y * LOGO_SIZE, LOGO.bold[i % half][2] * LOGO_SIZE]), 0, 4);
  const [face, sides] = split(bevelPlate(outline, disc - 0.02, top - 0.045, 0.07));
  const neck = lathe([[[D.stemR, -0.9], [D.stemR, 0.1]]], { segs: 64 });
  return { polished: [teeth(), polished, sides], brushed: [ring, face, back, neck], blasted: [field] };
}

export async function buildCase({ F, report }) {
  const group = new THREE.Group(), made = [];
  group.name = 'case';
  const add = (list, m, name, parent = group) => {
    const flat = list.map(g => (g.index ? g.toNonIndexed() : g)), o = new THREE.Mesh(merge(flat), m);
    o.name = name; o.castShadow = o.receiveShadow = true; made.push(o.geometry); parent.add(o);
    return o;
  };
  const q = quarter(), all = (list) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].flatMap(([sx, sy]) => list.map(g => mirrored(g, sx, sy)));
  const body = [add(all(q.brushed), F.ti, 'case brushed'), add(all(q.polished), F.pol, 'case polished')];

  // laid along +X with 12 o'clock up: seen from 3 o'clock the logo stands upright with its top towards 12
  const c = crown(), axis = new THREE.Group();
  axis.name = 'crown';
  axis.matrixAutoUpdate = false;
  axis.matrix.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(D.crownX0, 0, D.crownZ);
  group.add(axis);
  const field = F.blast.clone();                                       // the sunk disc looks darker than the logo in it
  field.name = 'crown field'; field.color.multiplyScalar(FIELD);
  add(c.polished, F.pol, 'crown polished', axis); add(c.brushed, F.ti, 'crown satin', axis); add(c.blasted, field, 'crown field', axis);

  for (const f of checkCase(body)) report.warnings.push(`case: ${f}`);
  return { group, dispose() { for (const g of made) g.dispose(); field.dispose(); } };
}

/** Bounds of the body, and that it keeps clear of the bezel. */
export function checkCase(meshes) {
  const bad = [], box = new THREE.Box3();
  for (const { geometry: g, name } of meshes) {
    const p = g.attributes.position; let high = -9;
    for (let i = 0; i < p.count; i++) { if (![p.getX(i), p.getY(i), p.getZ(i), g.attributes.normal.getX(i)].every(Number.isFinite)) { bad.push(`${name} has a point that is not a number`); break; } high = Math.max(high, p.getZ(i)); }
    if (high > D.bezelZ0) bad.push(`${name} stands ${high.toFixed(2)} high, into the bezel`);
    g.computeBoundingBox(); box.union(g.boundingBox);
  }
  if (Math.abs(box.max.x - D.caseR) > 0.01 || Math.abs(box.max.y - D.lugTipY) > 0.01) bad.push(`half size is ${box.max.x.toFixed(2)} by ${box.max.y.toFixed(2)}`);
  if (Math.abs(box.min.z - D.lugLowZ) > 0.03) bad.push(`lowest point is ${box.min.z.toFixed(2)}`);
  return bad;
}
