// Calibre 7121 as the sapphire back shows it: the plate and its rim, the big striped bridge with its jewels and winding
// wheels, the barrel under its skeleton bridge of pink gold, the balance under its full bridge, and the gold rotor
// (rotor.js). Outlines in movement-shapes.js, engraving in movement-glyphs.js.
// Everything is built as you look at the back: x to the right, y up (12), z towards you; the inner group turns it round, so
// z here is minus the watch's z and lettering reads the right way. The movement is 3.2 thick [M]; where each part stands in
// that is [E], from how parts cover and shade each other in the slanted pictures.
import * as THREE from '../../vendor/three.module.js';
import { merge, lathe, BRUSH_TILE } from '../../kit/geo.js';
import { makeFinishes, plate, wheel, gearOutline, screw, centred, domed, hairspring, beat, rotorSwing } from '../../kit/finishes.js';
import { D } from './dims.js';
import * as S from './movement-shapes.js';
import { wordmark, onArc, engraved, penArc, penLine } from './movement-glyphs.js';
import { rotorParts } from './rotor.js';

const { AT, R, DEG, TAU, ring, ribbon, ccw } = S;
const Z = {
  floor: -2.85, shelf: -2.5, edge: -2.35, escape: -2.45, escapeBridge: -2.25, lever: -2.05, barrel: -2.0, balance: -1.87,
  tap: -2.05, rim: -1.76, foot: -1.7, stud: -1.62, ratchet: -1.62, wheel: -1.8, well: -1.77, winding: -1.42, bridge: -1.2, bridgeFoot: -1.74,
  gold: -1.05, goldFoot: -1.48, rotorFoot: -0.92, rotor: -0.58, rotorTop: -D.moveZ0, weightFoot: -1.45,
};
const REST = 15 * DEG;   // where the rotor hangs: a little off straight down, as an oiled bearing leaves it, so that the balance shows

const loose = (g) => (g.index ? g.toNonIndexed() : g);
const both = (p) => [p.top, p.edge];
const disc = (r, z, at = [0, 0], n = 48) => plate(ring(r, at, n), { z0: z - 0.01, z1: z, bevel: 0 }).top;
const washer = (r1, r0, z, at = [0, 0], n = 48) => plate(ring(r1, at, n), { holes: [ring(r0, at, n)], z0: z - 0.01, z1: z, bevel: 0 }).top;
/** UVs for the kit's brushed metals: the grain runs along `deg`, its scratches `fine` times closer than on a case. */
function grainUV(g, deg, fine = 1.7) {
  const p = g.attributes.position, uv = g.attributes.uv, c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) * c + p.getY(i) * s) / BRUSH_TILE, (p.getY(i) * c - p.getX(i) * s) * fine / BRUSH_TILE);
  return g;
}

// --- shade -----------------------------------------------------------------------------------------------------------------
// No lamp throws shadows inside the movement, and without them the bridges float. Four soft shadow pictures share one canvas,
// a quarter each, 30 mm across: 0 on the plate, 1 on the barrel and rim, 2 on the bridges, 3 under the rotor.
const HALF = 15;
function shadePicture(tiles, aniso, size = 2048) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), q = size / 2, k = q / (2 * HALF), AWAY = 3 * size;
  tiles.forEach((layers, t) => {
    const ox = (t % 2) * q, oy = t < 2 ? 0 : q;
    x.save(); x.beginPath(); x.rect(ox, oy, q, q); x.clip();
    // the shape itself is drawn far outside and only its blurred shadow falls on the tile
    for (const { shapes, holes = [], blur, dark, shift = [0, 0] } of layers) {
      x.shadowColor = `rgba(8,8,11,${dark})`; x.shadowBlur = 2 * blur * k; x.shadowOffsetX = AWAY; x.fillStyle = '#000';
      for (const s of shapes) {
        x.beginPath();
        for (const l of [s, ...holes]) { l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](ox + (p[0] + shift[0] + HALF) * k - AWAY, oy + (HALF - p[1] - shift[1]) * k)); x.closePath(); }
        x.fill('evenodd');
      }
    }
    x.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}
/** UVs of a film into tile t. */
function filmUV(g, t) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, ((t % 2) + (p.getX(i) + HALF) / (2 * HALF)) / 2, ((t < 2 ? 1 : 0) + (p.getY(i) + HALF) / (2 * HALF)) / 2);
  return g;
}

export async function buildMovement({ M, F, V = {}, frozen = false, report = { warnings: [] } }) {
  const group = new THREE.Group(), calibre = new THREE.Group(); calibre.name = 'calibre 7121'; calibre.rotation.y = Math.PI; group.add(calibre);
  const K = makeFinishes(M), own = [K.gold, K.rose, K.blued, K.ruby, K.shadow], keep = (m) => { own.push(m); return m; };
  const tinted = (m, [color, k = 1]) => { const c = keep(m.clone()); c.color.set(color).multiplyScalar(k); return c; };   // k: the room's light made up for
  // Seen from behind a flat face mirrors the floor of the room, about half as bright as the walls: gold given the tone it
  // has in the pictures would come out brown. So the movement has lighter copies of its own, and a calmer grain.
  // The numbers are solved from the pictures: the maker's middle tone, over the room as a render measured it (0.51).
  const glare = 0.2, steel = 0xdedbd3, GOLD = { pink: [0xffc69e, 1.58], yellow: [0xffd08b, 1.26] }, LETTER = { pink: [0xffd9b8, 1.95], yellow: [0xffe6b4, 1.7] }, EDGE = { pink: [0x6e3f20], yellow: [0x66491c] }, yellow = V.rotor === 'yellow';
  const calm = (m, color, k) => { const c = tinted(m, color); c.normalScale = new THREE.Vector2(k, k); return c; };
  const mirror = (m, color) => Object.assign(tinted(m, color), { vertexColors: true });   // with walled() below
  /**
   * The maker's stripes climb across each band and drop sheer at its edge: 115 to 230 of 255 in the picture. The kit's
   * hollow gives about half of that and moves with the light; the rest is laid into the metal here.
   */
  const sawtooth = (m, { width, deg, edge }) => {
    const kit = m.onBeforeCompile, key = m.customProgramCacheKey(), n = [-Math.sin(deg * DEG), Math.cos(deg * DEG)].map(x => (x / width).toFixed(6));
    m.onBeforeCompile = (shader, renderer) => {
      kit.call(m, shader, renderer);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSaw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSaw = position.xy;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSaw;').replace('#include <color_fragment>', `#include <color_fragment>
{
  float u = dot( vSaw - vec2( ${edge.map(x => x.toFixed(4)).join(', ')} ), vec2( ${n.join(', ')} ) ), px = max( fwidth( u ), 1e-5 ), f = fract( u );
  float ramp = mix( 1.0 - f, f / px, 1.0 - smoothstep( 0.0, px, f ) );   // the drop, one pixel wide
  diffuseColor.rgb *= mix( mix( 0.56, 1.1, clamp( ramp, 0.0, 1.0 ) ), 0.83, smoothstep( 0.2, 0.6, px ) );
}`);
    };
    m.customProgramCacheKey = () => `${key}-sawtooth`;
    return m;
  };
  const mats = {
    stripes: sawtooth(keep(K.stripes({ width: S.STRIPE.width, angle: S.STRIPE.deg * DEG, centre: S.STRIPE.edge, dish: -0.26, arc: 0.9, color: steel, roughness: 0.27, relief: 0.07, tone: 0.2, glare })), S.STRIPE),
    perlage: keep(K.perlage({ pitch: 0.74, spot: 0.64, color: 0xd6d3cc, glare })),
    grain: keep(K.grain({ color: steel, ownCentre: true, glare })),
    rays: keep(K.sunburst({ rays: 420, color: 0xccc9c2, ownCentre: true, glare, tone: 0.2 })),
    satin: calm(M.brushed, [0xd8d6d0], 0.2), dark: calm(M.satin, [0x92918e], 0.16), steel: F.white, ruby: K.ruby, shadow: K.shadow,
    pink: mirror(F.pink, GOLD.pink), pinkSatin: calm(F.pinkBrushed, GOLD.pink, 0.2), wheels: keep(K.grain({ color: new THREE.Color(0xffc69e).multiplyScalar(1.2), ownCentre: true, glare })),
    gilt: keep(new THREE.MeshPhysicalMaterial({ color: 0xf6c09a, metalness: 1, roughness: 0.42, envMap: F.pink.envMap || null, envMapIntensity: 1.3 })),
    giltWall: keep(new THREE.MeshPhysicalMaterial({ color: 0x8a5732, metalness: 1, roughness: 0.32 })),
    cut: keep(new THREE.MeshPhysicalMaterial({ color: 0x4b4d52, metalness: 1, roughness: 0.35 })),
  };
  Object.assign(mats.ruby, { envMapIntensity: 0.9, specularIntensity: 1, clearcoat: 0.6 }); mats.ruby.color.set(0xa8407a); mats.ruby.emissive.set(0x3a0a26);   // purple rather than red, as pictured
  const lists = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const add = (g, mat, name, to = calibre) => { const m = new THREE.Mesh(g, mat); m.name = name; to.add(m); return m; };
  const join = (l) => merge(l.map(loose));
  /** The deep tone of polished gold's upright walls, which see only the parts beside them: by the lean of the face. */
  const walled = (g) => {
    const n = g.attributes.normal, c = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) c.fill(0.3 + 0.7 * Math.min(1, Math.max(0, (n.getZ(i) - 0.05) / 0.35)), i * 3, i * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  };
  // --- small helpers that put a part into the lists
  const put = (p, top, { edge = 'steel', grain = null, centre = null } = {}) => {
    if (grain !== null) grainUV(p.top, grain); if (centre) centred(p.top, centre);
    lists[top].push(p.top); lists[edge].push(p.edge); return p;
  };
  const turned = (g, at, to = 'grain') => lists[to].push(centred(loose(g), at));
  const gap = (g) => lists.shadow.push(g);
  /** A slotted screw standing at z in a sunk ring of shadow on the face at `on`. */
  const fix = (at, r, z, deg, on = z - 0.1) => { const s = screw(at, r, z - 0.24, z, deg, { slot: 0.15 }); lists.steel.push(s.head); gap(washer(r + 0.075, r - 0.02, on + 0.006, at, 36)); lists.dark.push(grainUV(disc(r * 0.98, on + 0.004, at, 28), deg)); };
  /** A ruby in its countersink: r the stone, z its top, pivot the radius of a big pivot (0 for a small one). */
  const stone = (at, r, z, pivot = 0) => {
    const p = pivot || r * 0.1, cup = Math.max(p + r * 0.12, r * 0.34);
    const g = lathe([[[r, z - 0.3], [r, z - 0.07], [r * 0.93, z - 0.015], [r * 0.82, z], [cup + r * 0.1, z - 0.01], [cup, z - 0.05], [p, z - 0.14]]], { segs: 32 }); g.translate(at[0], at[1], 0); lists.ruby.push(loose(g));
    lists.steel.push(domed(disc(p, z - (pivot ? 0.03 : 0.1), at, 18), at, p, 0.35));
    if (pivot) { const e = plate(ring(p, at, 24), { z0: z - 0.14, z1: z - 0.03, bevel: 0.03 }); lists.steel.push(e.edge); }
  };
  const gear = (at, r, teeth, depth, z0, z1, to, edge) => { const p = plate(gearOutline(r, teeth, depth).map(q => [q[0] + at[0], q[1] + at[1]]), { z0, z1, bevel: 0 }); turned(p.top, at, to); if (edge === to) turned(p.edge, at, to); else lists[edge].push(p.edge); };

  // ---- the main plate: a floor, the shelf round the balance with its number, the stepped edge
  lists.perlage.push(disc(14.42, Z.floor, [0, 0], 96));
  put(plate(ccw([...S.arcPts(14.4, 186, 245), ...S.arcPts(14.72, 246, 280), ...S.arcPts(14.4, 281, 290), [2.2, -9.2], [1.4, -7.6], [0.9, -5.6], [-0.6, -3.2], [-3.4, -2.2], [-6.5, -2.2], [-9, -2.4]]), { holes: [ring(4.42, AT.balance, 72)], z0: Z.floor, z1: Z.shelf, bevel: 0.05 }), 'perlage');
  put(plate(S.EDGE, { holes: [S.EDGE_IN], z0: Z.floor, z1: Z.edge, bevel: 0.05 }), 'grain', { centre: [0, 0] });
  put(plate(S.SHELF, { z0: Z.floor, z1: -1.95, bevel: 0.05 }), 'satin', { grain: 25 });
  fix([10.98, 7.76], 0.58, -1.86, 14, -1.95); gap(disc(0.4, -1.944, [10.56, 8.75], 28)); lists.steel.push(washer(0.46, 0.39, -1.942, [10.56, 8.75], 28));
  { const n = penLine(S.WORDS.number, Z.shelf); lists.cut.push(n.cut); lists.shadow.push(n.shade); }

  // ---- the rim plates, their screws, and the threaded holes for the case screws in their pockets
  put(plate(S.RIM_RIGHT, { z0: Z.edge - 0.1, z1: Z.rim, bevel: 0.07 }), 'satin', { grain: 128 });
  for (const l of S.RIM_LEFT) put(plate(l, { z0: Z.edge - 0.1, z1: Z.rim, bevel: 0.07 }), 'satin', { grain: 40 });
  for (const [at, r, deg] of S.RIM_SCREWS) fix(at, r, Z.rim + 0.1, deg, Z.rim);
  for (const at of S.TAPS) {
    turned(disc(0.93, Z.tap, at, 40), at);
    put(plate(ring(0.54, at, 36), { holes: [ring(0.34, at, 28)], z0: Z.tap - 0.05, z1: Z.tap + 0.08, bevel: 0.06 }), 'steel'); gap(disc(0.36, Z.tap + 0.004, at, 28));
  }
  for (const w of [penArc(S.WORDS.jewels, Z.rim), penArc(S.WORDS.swiss, Z.rim)]) { lists.gilt.push(w.cut); lists.giltWall.push(w.shade); }

  // ---- the barrel with its toothed edge, and the ratchet wheel on it
  gear(AT.barrel, R.barrel, 122, 0.3, Z.barrel - 0.3, Z.barrel, 'grain', 'grain');
  { const p = plate(ring(5.92, AT.barrel, 110), { z0: Z.barrel - 0.05, z1: Z.barrel + 0.05, bevel: 0.05 }); turned(p.top, AT.barrel, 'rays'); lists.steel.push(p.edge); }
  gear(AT.barrel, R.ratchet, 52, 0.36, Z.barrel, Z.ratchet, 'grain', 'grain');
  gap(washer(3.08, 2.95, Z.ratchet + 0.005, AT.barrel, 80));
  { const p = plate(ring(2.98, AT.barrel, 80), { z0: Z.ratchet, z1: Z.ratchet + 0.035, bevel: 0.035 }); turned(p.top, AT.barrel, 'rays'); lists.steel.push(p.edge); }

  // ---- the gilt wheels that look out from under the bridge
  for (const [at, r, teeth] of [[S.JEWELS[1][0], 3.2, 46], [S.JEWELS[0][0], 2.5, 60], [S.JEWELS[5][0], 2.95, 72], [[-1.2, -1.7], 2.1, 54]]) gear(at, r, teeth, r > 3 ? 0.38 : 0.2, Z.wheel - 0.12, Z.wheel, 'wheels', 'wheels');

  // ---- the striped bridge: jewels in their countersinks, the brand's name
  const fourthWell = ring(1.5, AT.fourth, 40);
  put(plate(S.BRIDGE, { holes: [...S.JEWELS.map(([at, , r]) => ring(r, at, 40)), fourthWell], z0: Z.bridgeFoot, z1: Z.bridge, bevel: 0.1, holeBevel: 0.12 }), 'stripes');
  for (const [at, r, sunk, pivot] of S.JEWELS) { lists.steel.push(washer(sunk + 0.02, r - 0.03, Z.bridge - 0.2, at, 32)); gap(washer(r + 0.06, r - 0.02, Z.bridge - 0.192, at, 32)); stone(at, r, Z.bridge - 0.06, pivot); }
  for (const [at, r] of S.PINS) { gap(disc(r + 0.05, Z.bridge + 0.005, at, 24)); const p = plate(ring(r, at, 24), { z0: Z.bridge - 0.02, z1: Z.bridge + 0.06, bevel: 0.04 }); lists.steel.push(p.top, p.edge); }
  { const w = engraved(wordmark(onArc(S.WORDS.bridge)), Z.bridge); lists.gilt.push(...w.floor); lists.giltWall.push(...w.wall); }

  // ---- the winding wheels in their recess
  lists.dark.push(grainUV(disc(3.55, Z.well, [-7.9, 0.5], 48), 60));
  for (const w of S.WINDING) {
    gear(w.at, w.r, w.teeth, 0.3, Z.well, Z.winding, 'grain', 'grain');
    gap(washer(w.cap + 0.07, w.cap - 0.05, Z.winding + 0.006, w.at, 48));
    const p = plate(ring(w.cap, w.at, 56), { z0: Z.winding - 0.02, z1: Z.winding + 0.13, bevel: 0.05 }); turned(p.top, w.at); lists.steel.push(p.edge);
    fix(w.screw, 0.46, Z.winding + 0.19, w.deg, Z.winding + 0.13);
    if (w.hole) { lists.steel.push(washer(0.19, 0.1, Z.winding + 0.135, w.hole, 24)); gap(disc(0.11, Z.winding + 0.137, w.hole, 20)); }
  }
  // the fourth of them, half under the rotor's hub, and the steel seat of the bearing
  lists.dark.push(grainUV(disc(1.55, Z.well, AT.fourth, 36), 60)); gear(AT.fourth, 1.28, 22, 0.28, Z.well, Z.winding, 'grain', 'grain'); fix(AT.fourth, 0.5, Z.winding + 0.12, 12, Z.winding);
  { const p = plate(ring(3.3, [0, 0], 80), { z0: Z.bridge, z1: Z.gold, bevel: 0.08 }); turned(p.top, [0, 0]); lists.steel.push(p.edge); }
  fix([3.3, -2.35], 0.62, Z.gold + 0.03, 48, Z.bridge); fix([1.9, -2.6], 0.62, Z.gold + 0.03, 100, Z.gold);

  // ---- the two gold bridges with their feet
  for (const [b, grain] of [[S.BARREL_BRIDGE, -9], [S.BALANCE_BRIDGE, -8]]) {
    const barrel = b === S.BARREL_BRIDGE, extra = barrel ? [ring(0.99, AT.barrel, 40), ...b.jewels.map(p => ring(0.43, p, 28))] : [ring(0.95, AT.balance, 40)];
    put(plate(b.outline, { holes: [...b.holes, ...extra], z0: Z.goldFoot, z1: Z.gold, bevel: 0.09, holeBevel: 0.07 }), 'pinkSatin', { edge: 'pink', grain });
    for (const f of b.feet) {
      put(plate(f.shape, { z0: Z.edge - 0.1, z1: Z.foot, bevel: 0.07 }), 'pinkSatin', { edge: 'pink', grain: grain + 45 });
      const rim = plate(ring(0.78, f.screw, 40), { holes: [ring(0.67, f.screw, 40)], z0: Z.foot - 0.05, z1: Z.foot + 0.012, bevel: 0.03 }); lists.pink.push(rim.top, rim.edge); fix(f.screw, 0.63, Z.foot + 0.1, f.deg, Z.foot + 0.004);
    }
  }
  for (const at of S.BARREL_BRIDGE.jewels) { lists.ruby.push(domed(disc(0.37, Z.gold - 0.05, at, 28), at, 0.37, 0.25)); gap(disc(0.42, Z.gold - 0.1, at, 28)); }
  { const p = plate(ring(0.93, AT.barrel, 48), { z0: Z.goldFoot, z1: Z.gold + 0.03, bevel: 0.05 }); turned(p.top, AT.barrel, 'rays'); lists.steel.push(p.edge); gap(disc(0.12, Z.gold + 0.034, AT.barrel, 20)); lists.steel.push(washer(0.2, 0.11, Z.gold + 0.036, AT.barrel, 20)); }

  // ---- the balance's shock setting: a steel cup in a gold ring, the lyre spring, the stone
  { const at = AT.balance, wave = (r, d) => Array.from({ length: 60 }, (_, i) => { const a = TAU * i / 60; return S.polar(r + d * Math.cos(3 * (a - 0.5)), a / DEG, at); });
    const cup = plate(ring(0.93, at, 48), { holes: [ring(0.8, at, 44)], z0: Z.goldFoot, z1: Z.gold + 0.05, bevel: 0.05 }); lists.pink.push(cup.top, cup.edge);
    turned(disc(0.82, Z.gold - 0.05, at, 40), at); gap(disc(0.5, Z.gold - 0.044, at, 32));
    const lyre = plate(wave(0.52, 0.07), { holes: [wave(0.38, 0.09)], z0: Z.gold - 0.05, z1: Z.gold + 0.02, bevel: 0.025 }); lists.steel.push(lyre.top, lyre.edge);
    for (const a of [35, 150, 275]) gap(plate(ribbon([S.polar(0.56, a, at), S.polar(0.8, a + 8, at)], 0.03, 1), { z0: 0, z1: Z.gold - 0.045, bevel: 0 }).top);
    stone(at, 0.36, Z.gold - 0.02); }

  // ---- steel round the balance: the long lever, the stud's holder with its finger, the escapement
  { const l = S.LEVER; put(plate(l.outline, { holes: [l.hole], z0: Z.shelf, z1: Z.lever, bevel: 0.07 }), 'dark', { grain: -48 });
    for (const [at, r, deg] of l.screws) fix(at, r, Z.lever + 0.12, deg, Z.lever);
    for (const at of l.pins) { gap(disc(0.25, Z.lever + 0.005, at, 24)); const p = plate(ring(0.2, at, 24), { z0: Z.lever, z1: Z.lever + 0.07, bevel: 0.04 }); lists.steel.push(p.top, p.edge); } }
  { const s = S.STUD; put(plate(s.plate, { z0: Z.shelf, z1: Z.stud, bevel: 0.07 }), 'dark', { grain: 15 }); put(plate(ribbon(s.finger, 0.44), { z0: Z.stud - 0.14, z1: Z.stud + 0.02, bevel: 0.06 }), 'dark', { grain: -30 });
    fix(s.screw[0], s.screw[1], Z.stud + 0.12, s.screw[2], Z.stud); const p = plate(ring(0.18, s.pin, 24), { z0: Z.stud, z1: Z.stud + 0.06, bevel: 0.04 }); lists.steel.push(p.top, p.edge); }
  turned(disc(3.3, -2.72, AT.balance, 64), AT.balance); fix([-3.45, -9.4], 0.6, -2.5, 0, -2.72);
  put(plate(S.ESCAPE_BRIDGE, { z0: Z.floor, z1: Z.escapeBridge, bevel: 0.06 }), 'satin', { grain: 80 }); stone(AT.pallet, 0.43, Z.escapeBridge + 0.05);
  { const bar = plate(ribbon([S.PALLETS[0][0], [-0.5, -6.1], [-0.35, -7.0], S.PALLETS[1][0]], 0.36), { z0: Z.escape - 0.12, z1: Z.escape + 0.02, bevel: 0.05 }); lists.steel.push(bar.top, bar.edge);
    for (const [at, deg] of S.PALLETS) { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), box = [[-0.24, -0.12], [0.24, -0.12], [0.24, 0.12], [-0.24, 0.12]].map(([x, y]) => [at[0] + x * c - y * s, at[1] + x * s + y * c]), p = plate(box, { z0: Z.escape, z1: Z.escape + 0.12, bevel: 0.03 }); lists.ruby.push(p.top, p.edge); } }
  stone([1.14, -6.9], 0.2, Z.escape + 0.12);

  // ---- the bearing's middle, which the rotor turns round
  { const b = S.BEARING, z = Z.rotor - 0.2, p = plate(ring(b.r, [0, 0], 96), { holes: [ring(0.62, [0, 0], 48)], z0: z - 0.4, z1: z, bevel: 0.07, holeBevel: 0.05 }); turned(p.top, [0, 0], 'rays'); lists.steel.push(p.edge);
    const pin = plate(ring(0.56, [0, 0], 48), { z0: z - 0.3, z1: z - 0.05, bevel: 0.05 }); lists.steel.push(domed(pin.top, [0, 0], 0.56, 0.1), pin.edge); gap(disc(0.64, z - 0.2, [0, 0], 36));
    for (const at of b.holes) { gap(disc(0.31, z + 0.004, at, 28)); lists.steel.push(domed(disc(0.21, z + 0.006, at, 24), at, 0.21, 0.2)); }
    for (const [at, deg] of b.screws) fix(at, 0.36, z + 0.05, deg, z + 0.002); }

  // ---- one mesh for each finish
  const fixed = new THREE.Group(); fixed.name = 'plates and bridges'; calibre.add(fixed);
  for (const [k, l] of Object.entries(lists)) if (l.length) add(k === 'pink' ? walled(join(l)) : join(l), mats[k], `movement ${k}`, fixed);

  // ---- what moves: balance and spring, escape wheel
  const turning = (at, name) => { const g = new THREE.Group(); g.position.set(at[0], at[1], 0); g.name = name; calibre.add(g); return g; };
  const balance = turning(AT.balance, 'balance');
  { const w = plate(ring(R.balance, [0, 0], 128), { holes: S.BALANCE_HOLES, z0: Z.balance - 0.28, z1: Z.balance, bevel: 0.05 }), shine = [w.edge], gaps = [];
    S.WEIGHTS.forEach((at, i) => { const s = screw(at, 0.36, Z.balance - 0.1, Z.balance + 0.02, 60 * i + 75, { slot: 0.13, bevel: 0.03 }); shine.push(s.head); gaps.push(s.slot, washer(0.42, 0.35, Z.balance + 0.005, at, 28), disc(0.09, Z.balance + 0.024, at, 12)); });
    add(centred(loose(w.top), [0, 0]), mats.wheels, 'balance', balance); add(walled(join(shine)), mats.pink, 'balance edges and weights', balance); add(join(gaps), K.shadow, 'balance gaps', balance); }
  const spring = hairspring({ r0: 0.55, r1: 2.62, turns: 14, width: 0.03, height: 0.12, z: Z.balance + 0.05, color: 0x5a6068 }); own.push(spring.material);
  spring.position.set(...AT.balance, 0); spring.rotation.z = Math.atan2(S.STUD.finger[3][1] - AT.balance[1], S.STUD.finger[3][0] - AT.balance[0]); calibre.add(spring);   // its outer end is at the stud's finger
  const TEETH = 20, escape = turning(AT.escape, 'escape wheel');
  { const w = wheel({ r: 1.35, teeth: TEETH, depth: 0.26, club: true, spokes: 4, rim: 0.13, hub: 0.32, spokeW: 0.16, z0: Z.escape - 0.12, z1: Z.escape }); add(centred(join(both(w)), [0, 0]), mats.grain, 'escape wheel', escape); }

  // ---- the rotor
  const rotor = new THREE.Group(); rotor.name = 'rotor'; calibre.add(rotor);
  { const p = rotorParts(Z, grainUV);
    const tone = yellow ? 'yellow' : 'pink';
    add(join(p.brushed), yellow ? calm(F.pinkBrushed, GOLD.yellow, 0.2) : mats.pinkSatin, 'rotor brushed', rotor);
    add(walled(join(p.polished)), yellow ? mirror(F.pink, GOLD.yellow) : mats.pink, 'rotor polished', rotor);
    add(join(p.letters), tinted(mats.gilt, LETTER[tone]), 'rotor letters', rotor); add(join(p.walls), tinted(mats.giltWall, EDGE[tone]), 'rotor engraving', rotor);
    add(join(p.steel), F.white, 'rotor race', rotor); add(join(p.gaps), K.shadow, 'rotor gaps', rotor); }

  // ---- shade: films a hair above the faces they darken
  let picture = null;
  if (typeof document !== 'undefined') {
    const golds = [S.BARREL_BRIDGE.outline, S.BALANCE_BRIDGE.outline], feet = [...S.BARREL_BRIDGE.feet, ...S.BALANCE_BRIDGE.feet].map(f => f.shape), down = [0.08, -0.12];
    const teeth = S.WINDING.map(w => ring(w.r, w.at)), weight = ccw([...S.arcPts(14.5, 185, 355), ...S.arcPts(12.6, 358, 182)]);
    picture = shadePicture([
      [{ shapes: [S.BRIDGE], blur: 0.55, dark: 0.75 }, { shapes: [...golds, S.RIM_RIGHT, ...S.RIM_LEFT, ring(R.barrel, AT.barrel)], blur: 0.4, dark: 0.55 }, { shapes: [ring(R.balance, AT.balance)], blur: 0.35, dark: 0.45 }],
      [{ shapes: [S.BRIDGE], blur: 0.3, dark: 0.7, shift: down }, { shapes: [golds[0]], holes: S.BARREL_BRIDGE.holes, blur: 0.22, dark: 0.7, shift: down }, { shapes: [ring(R.ratchet + 0.1, AT.barrel)], blur: 0.25, dark: 0.5 }, { shapes: feet, blur: 0.2, dark: 0.5 }],
      [{ shapes: golds, blur: 0.22, dark: 0.55, shift: down }, { shapes: teeth, blur: 0.12, dark: 0.75 }, { shapes: [ring(3.35)], blur: 0.3, dark: 0.5 }],
      [{ shapes: [S.ROTOR.outline], holes: [S.ROTOR.opening, ...S.ROTOR.windows], blur: 0.3, dark: 0.62 }, { shapes: [weight], blur: 0.3, dark: 0.5 }],
    ], M.maxAniso || 8);
    const film = keep(new THREE.MeshBasicMaterial({ map: picture, transparent: true, depthWrite: false, toneMapped: false }));
    const flat = (l, z, holes = []) => plate(l, { holes, z0: z - 0.01, z1: z + 0.012, bevel: 0.1, holeBevel: 0.12 }).top;
    const still = [
      filmUV(disc(14.3, Z.floor + 0.012, [0, 0], 96), 0), filmUV(flat(ccw([...S.arcPts(14.3, 186, 290), [2.2, -9.2], [1.4, -7.6]]), Z.shelf, []), 0),
      filmUV(disc(5.85, Z.barrel + 0.062, AT.barrel, 64), 1), filmUV(washer(R.barrel - 0.3, 5.9, Z.barrel + 0.012, AT.barrel, 96), 1), filmUV(disc(3.4, Z.ratchet + 0.047, AT.barrel, 64), 1), filmUV(flat(S.RIM_RIGHT, Z.rim), 1),
      filmUV(flat(S.BRIDGE, Z.bridge, S.JEWELS.map(([at, , r]) => ring(r, at, 40))), 2), filmUV(disc(3.5, Z.well + 0.012, [-7.9, 0.5]), 2),
    ];
    const a = add(join(still), film, 'shade'), b = add(filmUV(disc(14.6, Z.rotorFoot - 0.02, [0, 0], 96), 3), film, 'shade under the rotor', rotor);
    a.renderOrder = 2; b.renderOrder = 3;
  }

  // ---- motion: the escapement keeps the clock's time; the rotor hangs towards whatever is down on the screen
  const hang = rotorSwing({ heavy: -Math.PI / 2 - REST, rest: REST, pull: 16, drag: 1.7, rotor, clear: 126, bare: [] }), SWING = 1.25, sit = (s, step) => { balance.rotation.z = S.BALANCE_TURN * DEG + SWING * s; spring.userData.wind(SWING * s); escape.rotation.z = -step * TAU / (TEETH * 2); };
  rotor.rotation.z = REST; sit(0, 0);
  const tick = (date, dt, camera) => {
    rotor.rotation.z = hang.step(dt, camera, calibre, frozen);
    if (frozen) return;
    const b = beat(date, 4); sit(b.swing, (b.beats % (TEETH * 2)) - 1 + b.step);
  };
  // the seams: nothing may leave the room dims.js gives the movement
  const box = new THREE.Box3().setFromObject(group, true), out = [];
  if (box.min.z < D.moveZ0 - 0.005 || box.max.z > D.moveZ1) out.push(`it runs from ${box.min.z.toFixed(2)} to ${box.max.z.toFixed(2)}, not within ${D.moveZ0} to ${D.moveZ1}`);
  if (Math.max(-box.min.x, box.max.x, -box.min.y, box.max.y) > D.moveR + 0.005) out.push('it is wider than the case allows');
  for (const t of out) report.warnings.push(`movement: ${t}`);
  const dispose = () => { calibre.traverse(o => o.geometry && o.geometry.dispose()); for (const m of own) m.dispose(); if (picture) picture.dispose(); };
  return { group, tick, dispose };
}
