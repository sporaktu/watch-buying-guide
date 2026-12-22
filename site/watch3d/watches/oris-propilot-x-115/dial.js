// The dial: one blasted, dark grey plate cut away to a web of struts, the small seconds' turned band sunk into it, the
// power reserve scale, all print and lume, and the power reserve hand (hands.js says why it is mounted here).
// Outlines: dial-shapes.js. Heights: dims.js.
import * as THREE from '../../vendor/three.module.js';
import { merge, lathe } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { letters, arcLetters, polar as polarAt } from '../../kit/type.js';
import { D } from './dims.js';
import { tile, COL } from './finish.js';
import { PLATE, SEC_PLATE, BAND, SEC, PWR, MINUTES, SECONDS, RESERVE, HOURS, ORIS, LINES, CURVED, FIGURES, FIGURE_CAP } from './dial-shapes.js';
import { reserveHand, reserveDeg } from './hands.js';

const Z = D.dialZ, BEVEL = 0.04;      // [M] the light line along every edge is 0.03 to 0.05 wide on the close pictures
const GRAIN = 2.6;                    // [E] the blasting is finer here than on the case: specks of about 0.05 on the close pictures
const INK = 0.02;                     // print stands this far off the plate, so that it never meets the plate's face

/** Lay the blasting's pits over a face, finer than tile() alone would. */
function blast(g) {
  tile(g);
  const u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * GRAIN, u.getY(i) * GRAIN);
  return g;
}
/** Take the bevels out of what plate() calls the edge: they get a brighter finish than the walls. */
function apart(edge) {
  const P = edge.attributes.position, N = edge.attributes.normal, out = [[], []];
  for (let i = 0; i < P.count; i += 3) out[N.getZ(i) + N.getZ(i + 1) + N.getZ(i + 2) > 0.3 ? 1 : 0].push(i, i + 1, i + 2);
  return out.map((list, k) => {
    const g = new THREE.BufferGeometry(), p = [], n = [], u = [];
    for (const i of list) {
      p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i));
      u.push(...(k ? [P.getX(i), P.getY(i)] : [P.getX(i) + P.getY(i), P.getZ(i)]));      // on a wall the pits run up it too
    }
    for (const [name, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
    return blast(g);
  });
}
/** A thin piece of print or lume from its outline: face and sides in one. */
const slab = (o, z0, z1, bevel = 0, holes = []) => { const s = plate(o, { holes, z0, z1, bevel, steps: 2 }); return merge([s.top, s.edge]); };

/** The two sloped sides of the small seconds' sunk band. The plate's rims stand on both sides of it. */
function secondsSides() {
  const top = Z - BEVEL + 0.004, floor = Z - BAND.depth;
  const side = (ra, rb) => Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [ra + (rb - ra) * t, floor + (top - floor) * (1 - t) ** 1.8]; });
  const g = lathe([side(BAND.out + 0.005, BAND.floorOut), side(BAND.in - 0.005, BAND.floorIn).reverse()], { segs: 144 }).toNonIndexed(), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i));
  return blast(g).translate(SEC[0], SEC[1], 0);
}
/** The band's floor: a flat ring, u round it, v from its inner edge to its outer one. */
function secondsFloor() {
  const N = 144, z = Z - BAND.depth, p = [], n = [], u = [];
  for (let i = 0; i < N; i++) {
    const at = (k, r) => [r * Math.sin(k / N * 2 * Math.PI), r * Math.cos(k / N * 2 * Math.PI)], [a, b, c, d] = [at(i, BAND.floorIn), at(i, BAND.floorOut), at(i + 1, BAND.floorOut), at(i + 1, BAND.floorIn)];
    for (const [q, x, y] of [[a, i, 0], [c, i + 1, 1], [b, i, 1], [a, i, 0], [d, i + 1, 0], [c, i + 1, 1]]) { p.push(q[0] + SEC[0], q[1] + SEC[1], z); n.push(0, 0, 1); u.push(x / N * 16, y); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
  return g;
}
/** Its turned grooves, as maps: drawn as shapes they broke into coarse rings from a little way off. */
function groovesOn(material, renderer) {
  const GROOVES = 12, PER = 40, H = GROOVES * PER, W = 4, w = BAND.floorOut - BAND.floorIn;      // [M] 0.08 from one to the next on a close picture
  const DEEP = 0.011, normal = new Uint8Array(W * H * 4), color = new Uint8Array(W * H * 4);     // [E] the depth
  for (let y = 0; y < H; y++) {
    const a = (y + 0.5) / PER * 2 * Math.PI, slope = DEEP * Math.sin(a) * Math.PI * GROOVES / w, l = Math.hypot(slope, 1);
    const tone = Math.round(255 * (0.8 + 0.2 * (0.5 - 0.5 * Math.cos(a)) ** 1.5));               // darker down in a groove
    for (let x = 0; x < W; x++) {
      normal.set([128, Math.round(127.5 - 127.5 * slope / l), Math.round(127.5 + 127.5 / l), 255], (y * W + x) * 4);
      color.set([tone, tone, tone, 255], (y * W + x) * 4);
    }
  }
  const maps = [normal, color].map((data, i) => {
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    if (i) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 1;
    t.needsUpdate = true;
    return t;
  });
  const m = material.clone();
  m.name = 'dial grooves'; m.normalMap = maps[0]; m.map = maps[1]; m.normalScale = new THREE.Vector2(1, 1);
  m.userData.free = () => { maps.forEach(t => t.dispose()); m.dispose(); };
  return m;
}

/** All words and figures on one texture, each on its own small sheet: [width, height, middle, turn (radians), z, draw]. */
function print(renderer) {
  const white = '#' + COL.print.toString(16).padStart(6, '0'), ink = '#' + COL.ink.toString(16).padStart(6, '0'), list = [];
  for (const l of LINES) list.push([l.fit + 0.4, l.cap + 0.3, l.at, 0, Z + INK, x => { x.fillStyle = white; letters(x, l.text, l.cap, { fit: l.fit, weight: 500 }); }]);
  for (const w of CURVED) {
    const at = polarAt(w.r, w.deg);
    list.push([w.fit + 0.5, w.cap + 0.7, at, 0, Z + INK, x => { x.fillStyle = white; x.translate(-at[0], -at[1]); arcLetters(x, w.text, w.r, w.deg, w.cap, { fit: w.fit, weight: 500, inward: true }); }]);
  }
  for (const [t, r, deg, black, flip] of FIGURES) {
    const p = polarAt(r, deg);
    // the figures on the watch are narrow: Jost's are drawn in to 0.74 of their width
    // the black ones bring a piece of the white under them along: on clear ground they went pale from a little way off
    const size = black ? [t.length > 1 ? 0.92 : 0.62, 0.98] : [1.3, 1.2];
    list.push([...size, [PWR[0] + p[0], PWR[1] + p[1]], -deg * Math.PI / 180 + (flip ? Math.PI : 0), Z + INK * (black ? 2 : 1), x => {
      if (black) { x.fillStyle = white; x.fillRect(-1, -1, 2, 2); }
      x.fillStyle = black ? ink : white; x.scale(0.74, 1); letters(x, t, FIGURE_CAP, { tracking: 0.02, weight: black ? 600 : 500 });
    }]);
  }
  const S = 2048, k = 300, c = document.createElement('canvas'), x = c.getContext('2d'), quads = [];
  c.width = c.height = S;
  // an almost clear white under everything keeps the letters' edges from going dark where the texture is blended
  x.fillStyle = 'rgba(255,255,255,0.004)'; x.fillRect(0, 0, S, S);
  let px = 4, py = 4, row = 0;
  for (const [w, h, at, turn, z, draw] of list) {
    const W = Math.ceil(w * k), H = Math.ceil(h * k);
    if (px + W + 4 > S) { px = 4; py += row + 6; row = 0; }
    x.save(); x.beginPath(); x.rect(px, py, W, H); x.clip(); x.setTransform(k, 0, 0, -k, px + W / 2, py + H / 2); draw(x); x.restore();
    const g = new THREE.PlaneGeometry(W / k, H / k), u = g.attributes.uv;
    for (let i = 0; i < 4; i++) u.setXY(i, (px + W * u.getX(i)) / S, 1 - (py + H * (1 - u.getY(i))) / S);
    quads.push(g.rotateZ(turn).translate(at[0], at[1], z));
    px += W + 6; row = Math.max(row, H);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 1;
  return { geometry: merge(quads), map, full: py + row > S };
}

export function buildDial({ F, renderer, report, state }) {
  const group = new THREE.Group();
  const add = (g, m, name, cast = false) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };

  const web = plate(PLATE.outline, { holes: PLATE.holes, z0: Z - D.dialThick, z1: Z, bevel: BEVEL });
  const block = plate(SEC_PLATE.outline, { holes: SEC_PLATE.holes, z0: Z - D.dialThick, z1: Z, bevel: BEVEL });
  const [walls, lines] = apart(web.edge), [walls2, lines2] = apart(block.edge);
  // the bevels: the plate's own grey cut smooth, so they draw a fine light line
  const bevel = new THREE.MeshPhysicalMaterial({ color: 0x8d8d90, metalness: 0.85, roughness: 0.34 });
  bevel.name = 'dial edge';
  add(merge([blast(web.top), blast(block.top), walls, walls2, secondsSides()]), F.dial, 'plate', true);
  add(merge([lines, lines2]), bevel, 'plate edges');
  const grooves = groovesOn(F.dial, renderer);
  add(secondsFloor(), grooves, 'small seconds band');

  const flat = o => slab(o, Z - 0.02, Z + INK);
  const floor = Z - BAND.depth;
  add(merge([...MINUTES.map(flat), ...RESERVE.map(flat), ...ORIS.map(o => slab(o.outline, Z - 0.02, Z + INK, 0, o.holes)), ...SECONDS.map(o => slab(o, floor - 0.03, floor + INK))]), F.print, 'print');
  // On both night pictures the hour blocks glow and nothing else of the dial does: not the reserve's white sector, not its line.
  add(merge(HOURS.map(o => slab(o, Z - 0.02, Z + 0.05, 0.035))), F.lume, 'hour blocks');

  const type = print(renderer);
  if (type.full) report.warnings.push('dial: the words do not fit their texture');
  const words = new THREE.MeshStandardMaterial({ map: type.map, transparent: true, depthWrite: false, metalness: 0, roughness: 0.55 });
  add(type.geometry, words, 'words').renderOrder = -1;    // before the crystal

  const hand = reserveHand(F);
  hand.position.set(PWR[0], PWR[1], 0);
  group.add(hand);
  const tick = () => { hand.rotation.z = -reserveDeg(state.days) * Math.PI / 180; };
  tick();
  return { group, tick, dispose() { type.map.dispose(); words.dispose(); bevel.dispose(); grooves.userData.free(); hand.userData.metal.dispose(); } };
}
