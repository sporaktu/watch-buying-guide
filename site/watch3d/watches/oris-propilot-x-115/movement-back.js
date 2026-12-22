// Calibre 115 from the back: the skeletonised ratchet wheel with its core and click, the crown wheel, the blasted bridges with
// their bright bevels, slotted screws and rubies, the uneven reserve wheels, the gilt train, and the whole balance with its
// index, spring, pallet fork and escape wheel. Outlines and heights: movement-back-shapes.js, traced on the photographs.
// Drawn as you look at the back: x to the right, y up (12), z toward you, z = 0 the bridges' face. The group is turned over as a
// whole, so the watch's z is 0.2 minus the z here. The barrel drum itself (z under -0.8) is movement-front.js's.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, rng, BRUSH_TILE, DEG, TAU } from '../../kit/geo.js';
import { plate as faceAndEdge, jewel, screw, crossings, hairspring, gearOutline, beat } from '../../kit/finishes.js';
import { D, BACK_AT } from './dims.js';
import * as S from './movement-back-shapes.js';
import { arcSwiss } from './swiss.js';

const { AX, circle } = S;
const BEVEL = 0.055;                 // [R] the bright line along every edge of the bridges, 0.05 to 0.07 on the close pictures
const PITS = 2.2 / BRUSH_TILE;       // [R] the blasting is finer than the kit's pits at their own size
const HZ = 3;                        // [M] 21,600 an hour
const SLOTS = [50, 42, -74, 62, 43, 63];                         // [R] how the six large screws' slots stand on the maker's picture (g11371)
// NOT IN DIMS: heights of the six heads. dims.js has them all in the bridges' face; the one on the balance cock lies on the cock's lower face.
const SCREW_Z = [-0.07, -0.07, -0.5, -0.1, -0.08, -0.08], SCREW_R = 0.88, SCREW_SINK = [1.34, 1.34, 1.21, 1.34, 1.34, 1.27];   // [R] radius of the head and of the sunk rings

const loose = g => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o; };
const join = list => merge(list.map(loose));
const move = (g, at, turn = 0) => { if (turn) g.rotateZ(turn); return g.translate(at[0], at[1], 0); };

/** The kit's plate with an underside as well: from the dial's side one looks through the watch at the backs of these parts. */
function plate(outline, o) {
  // the underside reaches the full outline: only the upper edge is bevelled
  const p = faceAndEdge(outline, o), under = faceAndEdge(outline, { ...o, bevel: 0, holeBevel: 0 }).top, a = p.top.attributes, f = under.attributes, n = a.position.count, m = f.position.count, g = new THREE.BufferGeometry(), foot = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) {
    const s = a[k].itemSize, v = new Float32Array((n + m) * s); v.set(a[k].array);
    for (let i = 0; i < m; i++) { const j = i - (i % 3) + [0, 2, 1][i % 3]; for (let c = 0; c < s; c++) v[(n + i) * s + c] = c < 2 ? f[k].array[j * s + c] : k === 'position' ? o.z0 : -1; }
    g.setAttribute(k, new THREE.BufferAttribute(v, s)); foot.setAttribute(k, new THREE.BufferAttribute(v.slice(n * s), s));
  }
  return { top: g, edge: p.edge, foot };
}

/** Collects geometry by material: bin.add('steel', g). */
class Bin {
  constructor() { this.of = {}; }
  add(k, ...g) { (this.of[k] ||= []).push(...g); return this; }
  /** A plate: its face to `face`, its bright bevel to `bevel`, its upright walls to `wall`. */
  slab(p, { z1, bevel = BEVEL }, face = 'bridge', edge = 'bevel', wall = 'wall') {
    this.add(face, p.top);
    const a = p.edge.attributes, up = [], side = [];
    for (let i = 0; i < a.position.count; i += 3) (Math.min(a.position.getZ(i), a.position.getZ(i + 1), a.position.getZ(i + 2)) >= z1 - bevel - 1e-6 && a.normal.getZ(i) > 0.05 ? up : side).push(i, i + 1, i + 2);
    const pick = ids => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const s = a[k], n = s.itemSize, out = new Float32Array(ids.length * n); ids.forEach((id, j) => { for (let c = 0; c < n; c++) out[j * n + c] = s.array[id * n + c]; }); g.setAttribute(k, new THREE.BufferAttribute(out, n)); } return g; };
    if (up.length) this.add(edge, pick(up));
    if (side.length) this.add(wall, pick(side));
  }
}

/** A wheel's teeth as they are cut: slim, all but upright flanks that round over to a narrow tip. `phase`: where a tooth stands, degrees. */
function teeth(r, root, n, phase = 0) {
  const out = [], p = TAU / n, d = r - root, form = [[0, 0.3], [0.12, 0.25], [0.6, 0.2], [0.86, 0.13], [1, 0.05]];
  for (let i = 0; i < n; i++) { const a = phase * DEG + i * p; for (const [h, w] of form) out.push([(root + d * h) * Math.cos(a - p * w), (root + d * h) * Math.sin(a - p * w)]); for (const [h, w] of [...form].reverse()) out.push([(root + d * h) * Math.cos(a + p * w), (root + d * h) * Math.sin(a + p * w)]); }
  return out;
}
/** A wheel's face with its uv about its own axis, for the rings of its finish. */
const spun = (g, r) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / (2 * r), 0.5 + p.getY(i) / (2 * r)); return g; };
/** Where a tooth of the second wheel must stand for its teeth to lie in the gaps of the first, degrees. */
function meshed(at1, n1, phase1, at2, n2) {
  const line = Math.atan2(at2[1] - at1[1], at2[0] - at1[0]) / DEG, u = (line - phase1) * n1 / 360;
  return line + 180 + (u - Math.floor(u) + 0.5) * 360 / n2;
}
/** Openings between arms that widen at both ends, about the origin; the first arm stands at `at` degrees. */
function openings(rIn, hub, n, w, at, flare = 0.12) {
  return crossings(hub, rIn, n, w, { phase: at * DEG, steps: 10 }).map(h => { const q = h.map(p => [...p]), m = 11; for (const i of [0, m - 1, m, q.length - 1]) q[i][2] = flare; return S.round(q); });
}
/** A gilt or steel wheel with its arms, as one plate. */
const gear = (o, { thick = 0.14, bevel = 0.018, at = o.at0 ?? 0, phase = 0 } = {}) => plate(teeth(o.r, o.root, o.teeth, phase), {
  holes: [...(o.spokes ? openings(o.rimIn, o.hub, o.spokes, o.spokeW, at) : []), ...(o.bore ? [circle(0, 0, o.bore + 0.03, 24)] : [])], z0: o.z - thick, z1: o.z, bevel });
/** The kit's screw heads are domed; these are flat, with only a trace of it. */
const flat = g => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getZ(i) > 0.93) { const x = n.getX(i) * 0.3, y = n.getY(i) * 0.3, l = Math.hypot(x, y, 1); n.setXYZ(i, x / l, y / l, 1 / l); } return g; };
const disc = (r, z, at = [0, 0], n = 40) => plate(circle(at[0], at[1], r, n), { z0: z - 0.01, z1: z, bevel: 0 }).top;
/** The same facing the dial only: the foot of a screw or a stone. */
const sole = (r, z, at = [0, 0], n = 32) => plate(circle(at[0], at[1], r, n), { z0: z, z1: z + 0.01, bevel: 0 }).foot;
/** Turned parts: a profile of [r, z] walked from the outside in, so that its faces look up and out. */
const turned = (runs, at = [0, 0], segs = 40) => { const g = lathe(runs, { segs }); g.translate(at[0], at[1], 0); return g; };

/** A small tiling picture made of numbers: at(u, v) gives red, green and blue, 0 to 1. */
function picture(size, at) {
  const d = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const c = at((i + 0.5) / size, (j + 0.5) / size), k = 4 * (j * size + i); for (let n = 0; n < 3; n++) d[k + n] = Math.round(255 * Math.min(1, Math.max(0, c[n]))); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const lean = (x, y) => { const l = Math.hypot(x, y, 1); return [x / l / 2 + 0.5, y / l / 2 + 0.5, 1 / l / 2 + 0.5]; };

/** The materials this half adds to F: clones that take maps of their own and keep F's colours, so nothing another part uses is changed. */
function makeOwn(F) {
  const o = {}, R = rng(115), G = 192, grit = Float32Array.from({ length: G * G }, () => R());
  // Blasted metal close by: most of the little pits lie in their own shade, some faces flash. Red dims (aoMap), green is the roughness.
  o.grit = picture(G, (u, v) => { const g = grit[Math.floor(v * G) * G + Math.floor(u * G)]; return g > 0.93 ? [1, 0.62, 0] : [0.7 + 0.2 * g, 1, 0]; });
  o.bridge = F.bridge.clone(); o.bridge.aoMap = o.bridge.roughnessMap = o.grit;
  // the ratchet and crown wheels: satin steel, finer than the bridges
  o.ratchet = F.steel.clone(); o.ratchet.roughness = 0.4; o.ratchet.normalMap = F.tooth; o.ratchet.normalScale = new THREE.Vector2(0.14, 0.14); o.ratchet.aoMap = o.grit; o.ratchet.aoMapIntensity = 0.65;
  // Wheels are finished turning: fine rings about the axis, and light and dark that change as one goes round. uv: see spun().
  o.rings = picture(256, (u, v) => { const x = u - 0.5, y = v - 0.5, a = Math.atan2(y, x), q = Math.hypot(x, y), t = 0.15 * Math.sin(2 * a + 0.7) + 0.1 * Math.sin(9 * a + 1.9), n = 0.01 * Math.sin(q * 230) + 0.12 * Math.sin(3 * a); return lean(n * Math.cos(a) - t * Math.sin(a), n * Math.sin(a) + t * Math.cos(a)); });
  o.gilt = F.gilt.clone(); o.gilt.normalMap = o.rings; o.gilt.roughness = 0.2;
  // the index and the stud's arm: polished steel, never quite level, so light runs along them
  o.waves = picture(64, (u, v) => lean(0.035 * Math.sin(TAU * (u + v)) + 0.02 * Math.sin(TAU * (2 * u - v)), 0.035 * Math.cos(TAU * (u - v)) + 0.02 * Math.sin(TAU * 2 * v)));
  o.polish = F.steel.clone(); o.polish.normalMap = o.waves; o.polish.roughness = 0.15;
  // the train's rubies are a purple; the balance's is a clear red
  const gem = (name, color, glow, much) => Object.assign(new THREE.MeshPhysicalMaterial({ color, emissive: glow, emissiveIntensity: much, metalness: 0, roughness: 0.1, ior: 1.77, clearcoat: 0.35, clearcoatRoughness: 0.05, specularIntensity: 0.6 }), { name });
  o.ruby = gem('ruby', 0x5a0f3c, 0x3a0a2a, 0.34); o.red = gem('ruby red', 0x9c0a33, 0x7a0a2a, 0.36);
  // the bevels: cut smooth, close to a mirror
  o.bevel = Object.assign(new THREE.MeshPhysicalMaterial({ color: 0xd4d3cf, metalness: 1, roughness: 0.2 }), { name: 'edge' });
  return o;
}

/** Engraving: dark letters on one clear canvas over the whole calibre, laid just above the faces that carry it. */
function buildText(aniso) {
  const half = 17, size = 4096, K = size / (2 * half);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const ink = (draw) => { x.save(); x.setTransform(K, 0, 0, -K, size / 2, size / 2); x.fillStyle = x.strokeStyle = '#1b1b1d'; draw(); x.restore(); };
  const quads = [];
  const patch = (pts, z) => { for (let i = 0; i + 1 < pts.length; i++) quads.push([pts[i][0], pts[i + 1][0], pts[i + 1][1], pts[i][1], z]); };
  // Thin cut lines, dark inside, with a faint bright line where the lower edge catches the light. A bent line is a wide arc.
  const cut = (line) => { x.save(); x.translate(0.006, -0.026); x.fillStyle = 'rgba(226,225,220,0.5)'; line(); x.restore(); x.fillStyle = '#26262a'; line(); };
  for (const o of S.TEXT) ink(() => {
    const cap = o.cap, h = cap / 2 + 0.14; let c = o.c, r = o.r, a0 = o.a0, a1 = o.a1, inward = false;
    if (!c) {
      const [a, b] = o.line, L = Math.hypot(b[0] - a[0], b[1] - a[1]), up = Math.sign(o.bend), n = [-(b[1] - a[1]) / L * up, (b[0] - a[0]) / L * up], sag = Math.abs(o.bend);
      r = L * L / (8 * sag) + sag / 2; c = [(a[0] + b[0]) / 2 + n[0] * (sag - r), (a[1] + b[1]) / 2 + n[1] * (sag - r)]; inward = up < 0;
      const mid = Math.atan2(n[0], n[1]) / DEG, half = Math.asin(L / 2 / r) / DEG; a0 = mid - half; a1 = mid + half;
    }
    cut(() => { x.save(); x.translate(c[0], c[1]); arcSwiss(x, o.t, r, (a0 + a1) / 2, cap, { weight: 0.095, fit: (a1 - a0) * DEG * r, inward }); x.restore(); });
    const n = 14, more = 0.15 / r / DEG, pts = [], side = inward ? -1 : 1;
    for (let i = 0; i <= n; i++) { const f = i / n, a = (inward ? a1 + more - (a1 - a0 + 2 * more) * f : a0 - more + (a1 - a0 + 2 * more) * f) * DEG, q = d => [c[0] + (r + d * side) * Math.sin(a), c[1] + (r + d * side) * Math.cos(a)]; pts.push([q(-h), q(h)]); }
    patch(pts, 0.008);
  });
  // plus, minus and five dots on the balance cock, cut with a round tool; turned with the index
  ink(() => {
    const k = S.MARKS; x.lineWidth = 0.13; x.lineCap = 'round';
    const bar = (p, deg, l) => { x.beginPath(); x.moveTo(p[0] - l * Math.cos(deg * DEG), p[1] - l * Math.sin(deg * DEG)); x.lineTo(p[0] + l * Math.cos(deg * DEG), p[1] + l * Math.sin(deg * DEG)); x.stroke(); };
    bar(k.plus, 72, 0.26); bar(k.plus, -18, 0.26); bar(k.minus, 84, 0.17);
    for (const p of k.dots) { x.beginPath(); x.arc(p[0], p[1], 0.075, 0, TAU); x.fill(); }
    patch([[[3.5, -13.5], [3.5, -11.5]], [[4.8, -13.5], [4.8, -11.5]]], k.z + 0.008);
  });
  const P = [], N = [], U = [];
  for (const [a, b, d, e, z] of quads) for (const p of [a, b, d, a, d, e]) { P.push(p[0], p[1], z); N.push(0, 0, 1); U.push(0.5 + p[0] / (2 * half), 0.5 + p[1] / (2 * half)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.75, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 1; mesh.name = 'calibre engraving';
  return mesh;
}

export function buildRear({ M, F, renderer, frozen, report, state }) {
  const group = new THREE.Group(); group.name = 'calibre back';
  group.rotation.y = Math.PI; group.position.z = D.bridgeZ;
  const own = makeOwn(F), b = new Bin();
  const mats = { bridge: own.bridge, wall: F.bridgeWall, bevel: own.bevel, steel: F.steel, polish: own.polish, dark: F.steelDark, gilt: own.gilt, giltEdge: F.giltEdge, ruby: own.ruby, red: own.red, ratchet: own.ratchet, gap: F.gap };

  // --- bridges: a face with its bevel, then the depth below it wherever nothing turns underneath ---
  const rubyHole = (p, r = 0.57) => circle(p[0], p[1], r, 28), sinkHole = i => circle(BACK_AT.screws[i][0], BACK_AT.screws[i][1], SCREW_SINK[i], 44);
  const sE = BACK_AT.screws[4], J = BACK_AT.rubies;
  const slab = (outline, holes, z0, z1, bevel = BEVEL) => b.slab(plate(outline, { holes, z0, z1, bevel }), { z1, bevel });
  slab(S.BARREL_BRIDGE, [sinkHole(0), sinkHole(5)], -0.74, 0);
  slab(S.LEFT_BRIDGE, [rubyHole(J[0], 0.66), circle(-13.22, 7.42, 0.36, 24)], -0.74, 0);
  slab(S.TRAIN_BRIDGE, [S.OPENING, S.WINDOW, sinkHole(1), sinkHole(3), ...J.slice(1).map(p => rubyHole(p)), circle(-10.15, -8.84, 0.14, 16)], -0.27, 0);
  slab(S.ARM_PLATE.outline, S.ARM_PLATE.holes, -0.72, S.ARM_PLATE.z, 0.04);
  slab(S.SINK_FLOOR.outline, S.SINK_FLOOR.holes, -0.9, S.SINK_FLOOR.z, 0.03);
  slab(S.CROWN_FLOOR.outline, [], -1.0, S.CROWN_FLOOR.z, 0);
  slab(S.CLICK_FLOOR.outline, [], -0.72, S.CLICK_FLOOR.z, 0.03);
  for (const at of [AX.giltL, AX.giltR]) slab(circle(at[0], at[1], S.GILT_FLOOR.r, 56), [], -0.77, S.GILT_FLOOR.z, 0);
  slab(S.LOW_BRIDGE.outline, [circle(...S.LOW_SCREW.at, S.LOW_SCREW.sink, 36), circle(...S.LOW_RUBY.at, 0.62, 28), circle(...S.BIG_RUBY.at, 1.12, 40)], -2.35, S.LOW_BRIDGE.z);
  for (const o of S.STANDS) slab(circle(...o.at, o.r, 40), [circle(...o.at, o.r * 0.55, 28)], -3.2, o.z, 0.05);
  slab(S.COCK_STEP.outline, [], -1.3, S.COCK_STEP.z);
  slab(circle(...AX.balance, 1.8, 56), [circle(...AX.balance, 1.05, 36)], -1.28, -1.12, 0.03);
  slab(S.COCK_FOOT.outline, [sinkHole(2)], -1.3, S.COCK_FOOT.z);
  slab(S.PALLET.bridge, [circle(...S.PALLET.at, 0.42, 24)], -2.75, S.PALLET.z, 0.04);
  slab(S.BASE.outline, S.BASE.holes, -3.45, S.BASE.z, 0.05);
  // The bridges stand on the plate below on deep walls: seen through the openings, never from above. [R] on 10037; their inner sides [E].
  const deep = (outline, z0, z1) => { const p = plate(outline, { z0, z1, bevel: 0 }); b.add('wall', p.edge); b.add('bridge', p.foot); };
  const ringPart = (c, r0, r1, a0, a1) => [...S.arc(c[0], c[1], r1, a0, a1), ...S.arc(c[0], c[1], r0, a1, a0)];
  deep(ringPart([0, 0], 16.22, 16.6, -12, 131), -3.4, -0.5);                                       // the arched frame
  deep([[13.2, -0.9], [13.15, 1.4], [12.82, 3.2], [14.7, 4.6], [14.05, 6.8], [14.6, 7.9], ...S.arc(0, 0, 16.55, 28, -12, 8), [15.0, -3.2], [11.2, -1.78], [11.5, -0.6]], -3.4, -0.5);
  deep([...S.arc(-12.35, 11.1, 1.4, 42, -22), [-9.6, 10.72], [-8.2, 11.1], [-7.4, 12.5], [-8.6, 13.5], [-8.7, 14.1]], -3.4, -0.5);
  deep([...S.arc(0, 0, 16.55, 143.5, 154, 4), [-14.35, 7.2], [-13.4, 8.4], [-12.95, 9.5], [-13.0, 9.9]], -3.4, -0.5);
  deep([...S.arc(0, 0, 16.55, 162, 170, 4), [-14.6, 3.1], [-14.2, 3.9], [-14.4, 5.3], [-14.9, 5.5]], -3.4, -0.5);
  deep(ringPart(AX.barrel, 9.6, 10.47, 226, 304), -0.78, -0.2);                                    // the ring round the ratchet wheel, clear of the drum's teeth
  deep([[12.5, -4.2], [11.75, -5.9], [11.05, -7.27], [9.9, -9.0], [9.3, -9.55], [10.72, -10.36], [11.66, -9.33], [12.3, -9.14], [13.3, -9.6], ...S.arc(0, 0, 16.55, -35, -19.5, 5), [15.0, -5.1], [14.75, -4.5], [14.9, -3.6], [12.6, -2.8]], -3.4, -0.2);
  deep([...S.arc(AX.balance[0], AX.balance[1], 5.06, 40, 176), ...S.arc(AX.balance[0], AX.balance[1], 6.48, 150, 43), [6.38, -8.17], [9.2, -9.1], [9.2, -9.63], [5.6, -8.76]], -2.4, -0.2);     // the arch over the balance
  deep([[-3.95, -12.6], [-3.78, -13.4], [-5, -14.36], ...S.arc(0, 0, 16.55, 248.5, 237, 4), [-7.7, -12.3], [-6.4, -11.2], [-4.6, -11.0], [-3.98, -11.6]], -3.4, -0.2);
  deep([[8.3, -10.25], [7.3, -11.1], [8.3, -12.4], [7.8, -13.5], [6.5, -14.6], [6.3, -15.3], ...S.arc(0, 0, 16.55, -67.5, -44.5, 6), [9.4, -10.22]], -3.4, -1.2);

  // --- screws, each in its sunk ring ---
  const sunk = (p, z, r, R, deg, floor, top = 0) => {
    b.add('wall', turned([[[R + 0.02, floor], [r * 0.6, floor]], [[R + 0.01, top - 0.05], [R + 0.01, floor]]], p, 48), sole(R + 0.02, floor - 0.04, p));
    const s = screw(p, r, floor - 0.02, z, deg, { slot: 0.2 }); b.add('steel', flat(s.head)); b.add('wall', s.slot);
  };
  b.add('wall', turned([[[1.39, -0.6], [1.39, -0.05], [1.36, -0.05]]], sE));      // this ring stands free toward the slit
  BACK_AT.screws.forEach((p, i) => { sunk(p, SCREW_Z[i], SCREW_R, SCREW_SINK[i], SLOTS[i], SCREW_Z[i] - 0.4, i === 2 ? S.COCK_FOOT.z : 0); });
  sunk(S.LOW_SCREW.at, S.LOW_SCREW.z - 0.05, S.LOW_SCREW.r, S.LOW_SCREW.sink, -50, S.LOW_SCREW.z - 0.4, S.LOW_BRIDGE.z);
  // two more screw heads far down in the bites of the right edge
  for (const [p, r, deg] of [[[12.05, -10.62], 0.72, 78], [[15.3, -4.4], 0.45, 60]]) { const s = screw(p, r, -3.2, -2.4, deg, { slot: 0.2 }); b.add('dark', s.head, sole(r, -3.22, p)); b.add('gap', s.slot); }
  b.add('gap', disc(0.36, -0.7, [-13.22, 7.42], 20), disc(0.5, -0.88, [-14.42, -1.68], 20), disc(0.6, -0.88, [-14.12, -3.56], 20), disc(0.14, -0.26, [-10.15, -8.84], 12), disc(1.7, -0.88, [-12.4, -2.58], 32));

  // dark under the slits between the bridges, where nothing is seen
  b.add('gap', ...[[[-16.6, 3.2], [-16.6, 1.6], [-14, 0.4], [-13.4, -1.2], [-12.4, -1.2], [-13.2, 1.8], [-14.6, 3.2]], [[-9.6, 1.2], [-9.6, -0.4], [-8.6, 0.0], [-7.0, 0.5], [-7.0, 1.2]], [[10.9, -1.6], [16.3, -3.6], [16.2, -4.3], [10.8, -2.4]]].flatMap(o => { const p = plate(o, { z0: -1.3, z1: -1.2, bevel: 0 }); return [p.top, p.edge]; }));

  // --- rubies, sunk a little, with the pivot in the middle ---
  const stone = (p, r, z, o = {}) => { const j = jewel(p, r, z, { segs: 28, ...o }); b.add('ruby', j.stone); if (j.pivot) b.add('steel', j.pivot); b.add('gap', disc(r * 0.3, z - r * 0.45, p, 14)); b.add('ruby', sole(r, z - r * 0.52, p, 28)); };
  J.forEach((p, i) => stone(p, i ? 0.555 : 0.645, -0.07));
  b.add('steel', turned([[[0.26, -0.3], [0.26, -0.03], [0.2, 0.0], [0.001, 0.02]]], J[0], 20));      // the first shows a broad steel pivot
  stone(S.LOW_RUBY.at, S.LOW_RUBY.r, S.LOW_RUBY.z);
  stone(S.PALLET.at, 0.4, S.PALLET.z - 0.05);
  // the big ruby round a pinion: a broad ring, dark at its foot
  b.add('ruby', turned([[[1.1, -2.3], [1.1, S.BIG_RUBY.z], [1.02, S.BIG_RUBY.z + 0.05], [0.86, S.BIG_RUBY.z + 0.05]], [[0.86, S.BIG_RUBY.z + 0.05], [0.6, S.BIG_RUBY.z - 0.3], [0.45, S.BIG_RUBY.z - 0.42]]], S.BIG_RUBY.at, 40));
  b.add('ruby', sole(1.1, -2.3, S.BIG_RUBY.at)); b.add('gap', disc(0.62, -2.2, S.BIG_RUBY.at, 24));
  { const p = plate(teeth(0.44, 0.3, 10), { z0: -2.2, z1: S.BIG_RUBY.z - 0.1, bevel: 0.02 }); b.add('giltEdge', move(p.top, S.BIG_RUBY.at), move(p.edge, S.BIG_RUBY.at)); b.add('steel', disc(0.12, S.BIG_RUBY.z - 0.08, S.BIG_RUBY.at, 12)); }

  // --- the reserve's wheels, posed as on the maker's picture. How they are geared to the drum is not known, so they stand still. ---
  const steelPlate = (outline, holes, z0, z1, bevel = 0.02, k = 'steel') => { const p = plate(outline, { holes, z0, z1, bevel }); b.add(k, p.top, p.edge); };
  for (const [at, turn, phase] of [[AX.giltL, S.GILT.atL, 0], [AX.giltR, S.GILT.atR, meshed(AX.giltL, S.GILT.teeth, 0, AX.giltR, S.GILT.teeth)]]) {
    const o = S.GILT, p = gear(o, { thick: 0.16, at: turn, phase });
    b.add('gilt', move(spun(p.top, o.r), at)); b.add('giltEdge', move(p.edge, at), turned([[[1.22, o.z - 0.01], [1.17, o.z + 0.035], [1.05, o.z + 0.035]]], at));
    b.add('steel', turned([[[1.05, o.z + 0.02], [1.02, o.z + 0.045], [o.bore, o.z + 0.045]], [[o.bore, o.z + 0.045], [o.bore, o.z - 0.3]]], at)); b.add('gap', disc(o.bore, o.z - 0.28, at, 20));
  }
  for (const [o, at] of [[S.SECOND, AX.second], [S.LOW, AX.low], [S.THIRD, S.THIRD.at]]) { const p = gear(o, { at: o.at?.length ? 25 : o.at }); b.add('gilt', move(spun(p.top, o.r), at)); b.add('giltEdge', move(p.edge, at)); }
  steelPlate(teeth(S.DARK_WHEEL.r, S.DARK_WHEEL.root, S.DARK_WHEEL.teeth).map(p => [p[0] + S.DARK_WHEEL.at[0], p[1] + S.DARK_WHEEL.at[1]]), [], S.DARK_WHEEL.z - 0.13, S.DARK_WHEEL.z, 0.02, 'dark');
  const own2 = (o, at, thick, k, k2 = k) => { const p = plate(teeth(o.r, o.root, o.teeth), { z0: o.z - thick, z1: o.z, bevel: 0.02 }); b.add(k, move(spun(p.top, o.r), at)); b.add(k2, move(p.edge, at)); };
  const C = S.CARRIER, P = C.planet, pAt = [C.at[0] + P.orbit * Math.cos(P.deg * DEG), C.at[1] + P.orbit * Math.sin(P.deg * DEG)];
  own2(C, C.at, 0.14, 'gilt', 'giltEdge'); own2(C.sun, C.at, 0.14, 'gilt', 'giltEdge'); own2(P, pAt, 0.12, 'gilt', 'giltEdge');
  { const p = plate(teeth(P.pinion, 0.44, P.leaves), { z0: P.z, z1: P.pz, bevel: 0.03 }); b.add('steel', move(p.top, pAt), move(p.edge, pAt), turned([[[0.34, P.pz], [0.32, P.pz + 0.06], [0.2, P.pz + 0.06]], [[0.2, P.pz + 0.06], [0.16, P.pz - 0.1]]], pAt, 24)); b.add('gap', disc(0.17, P.pz + 0.01, pAt, 14)); }
  // the two uneven steel wheels in their sink, the screw in its collar, and the thin spring across the left one
  steelPlate(S.SET_L.outline, [S.SET_L.hole], S.SET_L.z - 0.13, S.SET_L.z); steelPlate(S.SET_R.outline, [S.SET_R.hole], S.SET_R.z - 0.13, S.SET_R.z);
  own2(S.SET_L.under, S.SET_L.at, 0.14, 'steel');
  b.add('steel', turned([[[1.0, S.SET_L.z], [1.0, S.SET_L.z + 0.09], [0.96, S.SET_L.z + 0.12], [0.84, S.SET_L.z + 0.12]], [[0.84, S.SET_L.z + 0.12], [0.8, S.SET_L.z + 0.02]]], S.SET_L.at));
  { const s = screw(S.SET_L.at, S.SET_L.screw, S.SET_L.z, S.SET_L.z + 0.15, -54, { slot: 0.18 }), t = screw(S.SET_R.at, S.SET_R.screw, S.SET_R.z, S.SET_R.z + 0.12, 30, { slot: 0.16 }); b.add('steel', flat(s.head), flat(t.head)); b.add('wall', s.slot, t.slot); }
  const wire = (pts, w, z0, z1) => { const n = pts.length, side = d => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] - (c[1] - a[1]) / l * d, p[1] + (c[0] - a[0]) / l * d]; }); steelPlate([...side(w / 2), ...side(-w / 2).reverse()], [], z0, z1, 0.012); };
  wire([[-13.25, -1.75], [-12.95, -1.42], [-12.3, -1.42], [-11.68, -1.68], [-11.35, -2.2], [-11.2, -2.7], [-11.5, -3.1], [-11.75, -3.3]], 0.1, S.SET_L.z - 0.01, S.SET_L.z + 0.07);

  // --- the crown wheel's screw and what lies under the crown wheel and its pinion ---
  own2(S.CROWN_UNDER, S.CROWN_UNDER.at, 0.2, 'steel');

  // --- the balance cock: shock setting, index, arms ---
  const bz = S.SHOCK.z, bal = AX.balance;
  b.add('steel', turned([[[S.SHOCK.r, bz - 0.35], [S.SHOCK.r, bz - 0.03], [S.SHOCK.r - 0.05, bz], [1.02, bz]], [[1.02, bz], [0.84, bz - 0.12], [0.8, bz - 0.3]]], bal, 56));
  // the lyre: a gilt ring whose spring turns in twice, over and under the stone, with a lug on either side
  const off = (a, c) => Math.abs(((a - c + 540) % 360) - 180), ease = (d, w0, w1) => { const t = Math.min(1, Math.max(0, (w1 - d) / (w1 - w0))); return t * t * (3 - 2 * t); };
  const lyre = [], rimL = [];
  for (let a = 0; a < 360; a += 4) {
    const turn = Math.min(off(a, 80), off(a, 262)), lug = Math.min(off(a, 8), off(a, 188));
    const q = 0.67 - 0.17 * ease(turn, 12, 38), o = 0.82 - 0.16 * ease(turn, 6, 30) + (lug < 13 ? 0.26 : 0);
    lyre.push([q * Math.cos(a * DEG), q * Math.sin(a * DEG)]); rimL.push([o * Math.cos(a * DEG), o * Math.sin(a * DEG)]);
  }
  { const p = plate(rimL, { holes: [lyre], z0: bz - 0.2, z1: bz + 0.02, bevel: 0.04 }); b.add('giltEdge', move(p.top, bal), move(p.edge, bal)); }
  b.add('red', turned([[[0.76, bz - 0.2], [0.7, bz - 0.12], [0.55, bz - 0.06], [0.35, bz - 0.02], [0.001, bz]]], bal, 36));
  steelPlate(S.STUD_ARM.outline, [...S.STUD_ARM.holes, S.STUD_ARM.ring], -1.08, S.STUD_ARM.z + 0.06, 0.025, 'polish');
  { const p = plate(S.INDEX.outline, { holes: [S.INDEX.hole], z0: S.INDEX.z - 0.09, z1: S.INDEX.z, bevel: 0.03 }); b.slab(p, { z1: S.INDEX.z, bevel: 0.03 }, 'polish', 'bevel', 'polish'); }
  { const p = plate(S.STUD.outline, { z0: -1.35, z1: S.STUD.z + 0.05, bevel: 0.05 }); b.add('gilt', p.top); b.add('giltEdge', p.edge, turned([[[0.16, S.STUD.z + 0.05], [0.12, S.STUD.z + 0.09], [0.06, S.STUD.z + 0.06]]], S.STUD.at, 16)); }
  steelPlate(S.PIN_BLOCK.outline, [], -1.35, S.PIN_BLOCK.z + 0.04, 0.05, 'polish');
  { const o = S.REG_WHEEL, at = AX.regulator, p = plate(teeth(o.r, o.root, o.teeth, 3), { z0: o.z - 0.1, z1: o.z, bevel: 0.02 }); b.add('steel', move(p.top, at), move(p.edge, at), turned([[[0.72, o.z], [0.7, o.z + 0.05], [0.62, o.z + 0.05]]], at)); const s = screw(at, o.screw, o.z, o.z + 0.12, -55, { slot: 0.17 }); b.add('steel', flat(s.head)); b.add('wall', s.slot); }
  // the stop lever and its pin
  steelPlate(S.LEVER.outline, [], S.LEVER.z - 0.15, S.LEVER.z, 0.04);
  { const l = S.LEVER.pin; b.add('steel', turned([[[l.ring, S.LEVER.z], [l.ring, S.LEVER.z + 0.12], [l.r, S.LEVER.z + 0.12]], [[l.r, S.LEVER.z + 0.12], [l.r, l.z - 0.05], [l.r - 0.05, l.z], [0.001, l.z]]], l.at, 28)); }

  for (const [k, list] of Object.entries(b.of)) {
    const g = join(list);
    if (k === 'bridge') { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * PITS, u.getY(i) * PITS); }
    if (k === 'polish') { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 5, u.getY(i) / 5); }
    const o = new THREE.Mesh(g, mats[k]); o.name = `calibre ${k}`; o.receiveShadow = true; o.castShadow = k === 'bridge' || k === 'wall'; group.add(o);
  }
  const text = buildText(renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4); group.add(text);

  // --- what turns: a group for each axis, its parts drawn about the axis itself ---
  const turning = (name, at, parts, shadow = false) => {
    const o = new THREE.Group(); o.name = name; o.position.set(at[0], at[1], 0); group.add(o);
    for (const [k, list] of Object.entries(parts)) { const g = join(list); if (k === 'ratchet') { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * PITS, u.getY(i) * PITS); } const m = new THREE.Mesh(g, mats[k]); m.name = `${name} ${k}`; m.receiveShadow = true; m.castShadow = shadow; o.add(m); }
    return o;
  };
  // the ratchet wheel: teeth on a lower step, the matt face above them, the core with its three cuts
  const PIN = 54, CW = meshed(AX.crownPinion, S.CROWN_PINION.teeth, PIN, AX.crown, S.CROWN.teeth), RW = meshed(AX.crown, S.CROWN.teeth, CW, AX.barrel, S.RATCHET.teeth);
  const R = S.RATCHET, low = plate(teeth(R.r, R.root, R.teeth, RW), { holes: [circle(0, 0, 8.6, 72)], z0: -0.09, z1: 0.03, bevel: 0.02 });
  const face = plate(circle(0, 0, R.rimOut, 180), { holes: [...S.RATCHET_HOLES, circle(0, 0, R.sink, 64)], z0: -0.09, z1: R.z, bevel: 0.03 });
  const core = [turned([[[R.sink + 0.02, 0.06], [2.0, 0.0], [1.86, 0.0]], [[1.86, 0.0], [1.84, 0.12], [1.78, 0.16], [1.5, 0.16]], [[1.5, 0.16], [1.42, 0.08], [1.3, 0.08]], [[1.3, 0.08], [1.26, 0.15], [1.12, 0.15]], [[1.12, 0.15], [1.08, -0.05]]], [0, 0], 72)];
  for (let i = 0; i < 6; i++) { const a = (18 + 60 * i) * DEG, p = plate([[1.8, -0.2], [2.16, -0.12], [2.16, 0.12], [1.8, 0.2]], { z0: 0.0, z1: 0.15, bevel: 0.03 }); core.push(p.top.rotateZ(a), p.edge.rotateZ(a)); }     // the lugs that lock the wheel to its arbor
  for (const [a0, a1] of [[23, 143], [143, 263], [263, 383]]) {                                      // the core's head, cut in three
    const q = 1.06, w = 0.055, s = a => [Math.cos(a * DEG), Math.sin(a * DEG)], d = w / Math.sin(60 * DEG), m = s((a0 + a1) / 2), e = Math.asin(w / q) / DEG;
    const p = plate([[m[0] * d, m[1] * d], ...S.arc(0, 0, q, a0 + e, a1 - e, 16)], { z0: -0.1, z1: 0.12, bevel: 0.03 }); core.push(p.top, p.edge);
  }
  const ratchet = turning('ratchet wheel', AX.barrel, { ratchet: [face.top], steel: [low.top, low.edge, face.edge, ...core], gap: [disc(1.09, -0.06, [0, 0], 32)] }, true);
  // the crown wheel with its screw, and the pinion that drives it
  const cw = plate(teeth(S.CROWN.r, S.CROWN.root, S.CROWN.teeth, CW), { holes: [circle(0, 0, S.CROWN.sink, 40)], z0: -0.33, z1: S.CROWN.z, bevel: 0.03 });
  const cs = screw([0, 0], 0.76, -0.3, -0.06, 5, { slot: 0.17 });
  const crown = turning('crown wheel', AX.crown, { ratchet: [cw.top], steel: [cw.edge, turned([[[S.CROWN.sink + 0.02, -0.02], [S.CROWN.sink - 0.02, -0.22]], [[S.CROWN.sink - 0.02, -0.22], [0.7, -0.22]]]), flat(cs.head)], dark: [cs.slot] });
  const cp = plate(teeth(S.CROWN_PINION.r, S.CROWN_PINION.root, S.CROWN_PINION.teeth, PIN), { holes: [circle(0, 0, 0.17, 16)], z0: -0.33, z1: S.CROWN_PINION.z, bevel: 0.03 });
  const crownPinion = turning('crown pinion', AX.crownPinion, { ratchet: [cp.top], steel: [cp.edge, turned([[[0.17, -0.04], [0.12, 0.0], [0.001, 0.02]]], [0, 0], 14)] });
  // the click, about its own screw
  const local = (pts, at) => pts.map(p => [p[0] - at[0], p[1] - at[1]]), ck = plate(local(S.CLICK.outline, AX.click), { z0: 0.0, z1: S.CLICK.z, bevel: 0.05 }), ks = screw([0, 0], 0.62, 0.1, S.CLICK.z + 0.1, -40, { slot: 0.15 });
  const click = turning('click', AX.click, { steel: [ck.top, ck.edge, turned([[[0.94, S.CLICK.z], [0.92, S.CLICK.z + 0.06], [0.74, S.CLICK.z + 0.06]], [[0.74, S.CLICK.z + 0.06], [0.68, S.CLICK.z + 0.01]]]), ks.head], dark: [ks.slot, disc(0.09, S.CLICK.z + 0.064, [-0.84, 0.02], 12)] });

  // the balance: gilt rim and four flared arms, steel staff and roller
  const Q = S.BALANCE, arms = plate(circle(0, 0, Q.rimIn + 0.06, 96), { holes: openings(Q.rimIn - 0.02, Q.hub, Q.spokes, 0.52, Q.at, 0.5), z0: Q.armZ - 0.2, z1: Q.armZ, bevel: 0.03 });
  const rim = turned([[[Q.r, Q.z - Q.thick], [Q.r, Q.z - 0.09]], [[Q.r, Q.z - 0.09], [Q.r - 0.09, Q.z]], [[Q.r - 0.09, Q.z], [Q.rimIn + 0.05, Q.z]], [[Q.rimIn + 0.05, Q.z], [Q.rimIn, Q.z - 0.05]], [[Q.rimIn, Q.z - 0.05], [Q.rimIn, Q.z - Q.thick]], [[Q.rimIn, Q.z - Q.thick], [Q.r, Q.z - Q.thick]]], [0, 0], 128);
  const staff = turned([[[0.2, -2.16], [0.75, -2.16], [0.75, -1.9], [0.7, -1.86], [0.34, -1.86]], [[0.34, -1.86], [0.34, -1.24], [0.12, -1.2]], [[0.001, -4.95], [0.12, -4.95], [0.2, -4.9], [0.2, -2.9]], [[0.2, -2.9], [0.8, -2.9]], [[0.8, -2.9], [0.8, -2.65], [0.2, -2.65]], [[0.2, -2.65], [0.2, -2.16]]], [0, 0], 36);
  const balance = turning('balance', bal, { giltEdge: [rim, arms.edge], gilt: [spun(arms.top, Q.r)], steel: [staff] }, true);
  // the balance spring, from the staff to the stud; it winds and unwinds as the balance swings
  const spring = hairspring({ r0: 0.42, r1: Q.spring, turns: 13, width: 0.024, height: 0.12, z: Q.springZ, segs: 44 });
  spring.position.set(bal[0], bal[1], 0); spring.rotation.z = Math.atan2(S.STUD.at[1] - bal[1], S.STUD.at[0] - bal[0]); group.add(spring);

  // pallet fork and escape wheel: only a tooth and the ruby are seen on the pictures, so both are laid out by the rules of a lever escapement [E]
  const pal = S.PALLET.at, esc = S.ESCAPE, toBal = Math.atan2(bal[1] - pal[1], bal[0] - pal[0]), reach = Math.hypot(bal[0] - pal[0], bal[1] - pal[1]);
  const lever = [[-0.35, -0.16], [reach - 1.1, -0.1], [reach - 0.95, -0.34], [reach - 0.62, -0.36], [reach - 0.72, -0.1], [reach - 0.86, 0], [reach - 0.72, 0.1], [reach - 0.62, 0.36], [reach - 0.95, 0.34], [reach - 1.1, 0.1], [-0.35, 0.16]];
  const toEsc = Math.atan2(esc.at[1] - pal[1], esc.at[0] - pal[0]), bar = [], fz = -2.86;
  for (const s of [1, -1]) { const p = plate([[-0.1, 0.2 * s], [0.15, 0.95 * s], [0.75, 1.3 * s], [0.9, 1.08 * s], [0.5, 0.75 * s], [0.3, 0.1 * s]], { z0: fz - 0.12, z1: fz, bevel: 0.02 }); bar.push(p.top.rotateZ(toEsc), p.edge.rotateZ(toEsc)); }
  const lp = plate(lever, { z0: fz - 0.12, z1: fz, bevel: 0.02 });
  const fork = turning('pallet fork', pal, { steel: [lp.top.rotateZ(toBal), lp.edge.rotateZ(toBal), ...bar, turned([[[0.001, fz - 0.4], [0.24, fz - 0.4], [0.24, fz + 0.03], [0.001, fz + 0.05]]], [0, 0], 16)] });
  const ew = plate(gearOutline(esc.r, esc.teeth, 0.5, { club: true }), { holes: openings(esc.r - 0.72, 0.42, 5, 0.2, 20, 0.08), z0: esc.z - 0.13, z1: esc.z, bevel: 0.015 });
  const escape = turning('escape wheel', esc.at, { steel: [ew.top, ew.edge, turned([[[0.001, esc.z - 0.6], [0.22, esc.z - 0.6], [0.22, esc.z + 0.08], [0.07, esc.z + 0.1], [0.07, esc.z + 0.3], [0.001, esc.z + 0.3]]], [0, 0], 16)] });
  // the wheel on the small seconds' axis, once round in a minute
  const fo = S.FOURTH, fw = gear({ ...fo, at: null }, { thick: 0.16, at: 10 });
  const fourth = turning('fourth wheel', fo.at, { gilt: [spun(fw.top, fo.r), fw.edge, turned([[[0.3, fo.z], [0.3, fo.z + 0.2], [0.001, fo.z + 0.22]]], [0, 0], 16)] });

  // --- checks and counts ---
  let tris = 0, calls = 0, top = -9, foot = 9, bad = 0;
  group.traverse(o => { if (!o.isMesh) return; const g = o.geometry, p = g.attributes.position; calls += 1; tris += (g.index ? g.index.count : p.count) / 3; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (!Number.isFinite(z)) bad++; top = Math.max(top, z); foot = Math.min(foot, z); } });
  if (report) {
    report.calibreBack = { triangles: Math.round(tris), meshes: calls };
    if (bad) report.warnings.push(`movement: ${bad} points of the back half are not numbers`);
    if (tris > 240000 || calls > 40) report.warnings.push(`movement: the back half has ${Math.round(tris)} triangles in ${calls} meshes, over its budget`);
    if (D.bridgeZ - top < D.backZ + 0.9) report.warnings.push(`movement: the back half stands ${top.toFixed(2)} over the bridges, into the back glass`);
    if (foot < -5.2) report.warnings.push(`movement: the balance reaches ${(D.bridgeZ - foot).toFixed(2)}, into the dial side`);
  }

  const tick = date => {
    const k = beat(date, HZ), done = k.beats + k.step - 1;                    // beats let through so far; six to a second
    const swing = Q.amp * DEG * k.swing;
    balance.rotation.z = swing; spring.userData.wind(swing);
    fork.rotation.z = (k.beats % 2 ? 1 : -1) * (1 - 2 * k.step) * 5 * DEG;
    const minute = ((done % 360) + 360) % 360, turnE = ((done % (2 * esc.teeth)) + 2 * esc.teeth) % (2 * esc.teeth);
    fourth.rotation.z = minute / 360 * TAU;                                   // the seconds hand goes clockwise in front, so this way round from the back
    escape.rotation.z = -turnE / (2 * esc.teeth) * TAU;                       // half a tooth a beat, twelve turns a minute
    // winding: the crown's pinion, the crown wheel and the ratchet wheel, by their numbers of teeth; the click rides over each tooth
    const w = state ? state.turn : 0, teethPast = w * S.CROWN_PINION.teeth / TAU, f = teethPast - Math.floor(teethPast);
    crownPinion.rotation.z = w; crown.rotation.z = -w * S.CROWN_PINION.teeth / S.CROWN.teeth; ratchet.rotation.z = w * S.CROWN_PINION.teeth / R.teeth;
    click.rotation.z = -(f < 0.85 ? f / 0.85 : (1 - f) / 0.15) * 4 * DEG;
  };
  tick(new Date(0));
  return {
    group, tick,
    dispose() {
      group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
      for (const m of Object.values(own)) m.dispose();
      text.material.map.dispose(); text.material.dispose(); spring.material.dispose();
    },
  };
}
