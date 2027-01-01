// Calibre BVL 138 Finissimo as the sapphire back shows it: five rhodium plates in one plane with straight Geneva stripes and
// broad polished bevels, gilt wheels in the bays between them, sunk stones, the balance under its two-armed bridge, and the
// platinum micro-rotor in its recess with a perlage floor. Where everything lies: movement-parts.js (traced on the maker's
// picture). The solids and the rotor: rotor.js. This file gives the outlines their heights, edges, finishes and motion.
// Built facing +Z in a group turned half a turn about Y, so x is right and y up as the back shows it. Heights below are towards the
// glass, 0 at D.moveZ0. Levels marked [M] are measured on five slanted photographs of real watches, their cameras solved from the screws and
// stones of that plan; the rest are estimates [E] between them, inside the maker's 2.23 (NOTES.md, "The movement's heights").
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, merge } from '../../kit/geo.js';
import { makeFinishes, plate, gearOutline, jewel, screw, centred, hairspring, beat, rotorSwing } from '../../kit/finishes.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { letters, place } from './logo.js';
import * as P from './movement-parts.js';
import { deepWall } from '../../kit/deep-wall.js';
import { regions } from '../../kit/carve.js';
import { movementShade } from '../../kit/movement-shade.js';
import { cut, face, turned, ring, ccw, loose, inlay, buildRotor } from './rotor.js';

const { px, len } = P;
const FACE = -0.03;                  // the bridges' faces: the letters lie a hair higher
const UNDER = -0.62;                 // and their undersides where a wheel runs below [E]; elsewhere they stand on the main plate
const PLATE = -1.5;                  // the main plate under the bridges [E]
const FLOOR = -1.73;                 // [M] the floor of the rotor's recess
const PIT = -1.95;                   // the floor under the balance, and under the window in that recess [E]
const DIAL = -(D.moveZ1 - D.moveZ0); // the far side
const BEVEL = 0.2;                   // [R] 4 to 6 px of white along every edge
// The rotor: its face [M], its underside [E]; the thin plate in its hollow [M], and the bearing in that: its outer ring, the balls, its inner ring, its screw
// [M]; the toothed ring under it, top [M] and foot; the winding wheel that ring drives [M]; and the seat left when the bearing is off [E].
const Z = { face: -0.13, under: -1.13, hub: -0.83, race: -0.86, cage: -1.02, inner: -0.87, screw: -0.92, gear: -1.33, gearLow: -1.6, winder: -1.5, seat: -1.55 };
const COCK = -0.03, COCKLOW = -0.4;  // the balance bridge's face [M] and underside
const RIM = -0.73, BALANCE = -0.89;  // [M] the balance: its rim's top, and its arms, a step lower
const SPRING = -0.56;                // the hairspring lies between the two [P], its height is an estimate
const PALLETS = -1.21, ESCAPE = -1.33;   // the small bridge over the pallets, and the escape wheel: both pass under the balance's rim [P], heights [E]
const RHODIUM = 0xe2e3e4;            // [R] neutral: the maker's silver (red less blue: -2) lies between the display case's warm light and the studio's blue one
const SWING = 4.6;                   // radians either way [E]
const MIN = 60000;

/** Straight stripes as this maker cuts them: fine, close, nearly straight tool marks, 64 degrees down to the right at the left of a band
 *  and 56 at its right [R]; each band leans, so it
 *  is bright along one side and in shade along the other, and changes sides as the watch is turned. */
function stripesOf(K) {
  const m = K.stripes({ width: len(P.STRIPE.pitch), angle: -90 * DEG, centre: px([P.STRIPE.x, P.AXIS[1]]), dish: 0.09, arc: 14, roughness: 0.3, tone: 0.26, relief: 0.06, color: RHODIUM });
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    s.fragmentShader = s.fragmentShader.replace('float sn = clamp( f * w / rho, -0.96, 0.96 )', 'float sn = - clamp( ( 12.1 - f ) * w / rho, 0.0, 0.97 )').replaceAll('w / 26.0', 'w / 44.0')
      .replace('a.x * f1 * 0.6 + b.x * f2 * 0.8 + c.x * f3', 'a.x * f1 * 1.3 + b.x * f2 * 0.12').replace('b.y * f2 * 0.7 + c.y * f3 * 0.5', 'b.y * f2 * 0.12')   // fine, close lines, not broad ones
      .replace('diffuseColor.rgb *= finTone;', `
  float side = fract( ( vFinP.x - uFinC.x ) / uFinP.x );
  float lean = clamp( 0.85 + 2.4 * dot( normalize( vViewPosition ), normalize( vFinX ) ), -1.0, 1.0 );
  float open = 0.5 + ( 0.5 - smoothstep( 0.08, 1.0, side ) ) * lean;
  finTone *= mix( 0.28, 1.28, open );
  diffuseColor.rgb *= finTone;`);
  };
  m.customProgramCacheKey = () => `${key}-bvl138`;
  return m;
}
/** A clear stone: nearly black, with one lit crescent on the side the light leaves by, which moves round as the watch is turned.
 *  Its uv is the place in the stone, -1 to 1 from its middle. */
function stoneOf(K, color, glow) {
  const m = K.ruby.clone();
  m.color.setHex(color); m.emissive.setHex(glow); m.emissiveIntensity = 1; m.envMapIntensity = 0.55; m.clearcoat = 0.5;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vIn; varying vec3 vSx; varying vec3 vSy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = uv; vSx = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) ); vSy = normalize( normalMatrix * vec3( 0.0, 1.0, 0.0 ) );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vIn; varying vec3 vSx; varying vec3 vSy;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  vec3 eye = normalize( vViewPosition );
  vec2 out_ = normalize( vec2( 0.6, -0.55 ) - 2.2 * vec2( dot( eye, normalize( vSx ) ), dot( eye, normalize( vSy ) ) ) + 1e-4 );
  totalEmissiveRadiance *= 0.05 + 1.25 * smoothstep( -0.08, 0.5, length( vIn + 0.55 * out_ ) - 0.98 );`);
  };
  m.customProgramCacheKey = () => 'bvl138-stone';
  return m;
}
/** Straight into the lamp a ground face would burn out to plain white. This holds the light it throws back under a ceiling, before the
 *  pattern's own light and dark are laid on it, so the pattern and the words can still be read there. */
function calm(m, knee = 0.62, span = 0.3, tone = 'max( finTone, 0.05 )') {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
  {
    vec3 thrown = outgoingLight / ${tone};
    float top = max( thrown.r, max( thrown.g, thrown.b ) ), over = max( top - float( ${knee} ), 0.0 );
    if ( over > 0.0 ) outgoingLight *= ( float( ${knee} ) + float( ${span} ) * ( 1.0 - exp( - over / float( ${span} ) ) ) ) / top;
  }
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${key}-calm${knee}-${span}-${tone}`;
  return m;
}
/** Perlage struck in rings about a centre, as the floor round the rotor has it. */
function ringedPerlage(K, o) {
  const m = K.perlage(o), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    const f = s.fragmentShader, a = f.indexOf('vec2 base = floor( d / s );'), b = f.indexOf('vec2 q = d - centre;');
    if (a < 0 || b < a) return;
    s.fragmentShader = f.slice(0, a) + `
    float turnAt = atan( d.y, d.x ) / 6.2831853 + 0.5, row = floor( r / s );
    float best = 0.0, pick = -1e9; vec2 centre = d;
    for ( int dj = -1; dj <= 1; dj ++ ) {
      float j = row + float( dj ); if ( j < 0.0 ) continue;
      float R0 = ( j + 0.5 ) * s, n = floor( 6.2831853 * R0 / s + 0.5 );
      for ( int di = -2; di <= 1; di ++ ) {
        float i = floor( turnAt * n ) + float( di ), t = ( ( i + 0.5 + uFinP.w * mod( j, 2.0 ) ) / n - 0.5 ) * 6.2831853;
        vec2 c = R0 * vec2( cos( t ), sin( t ) );
        float order = - j * 256.0 + i;
        if ( distance( d, c ) < R && order > pick ) { pick = order; best = j * 64.0 + mod( i, n ); centre = c; }
      }
    }
    ` + f.slice(b);
  };
  m.customProgramCacheKey = () => `${key}-ringed`;
  return m;
}

/** Quiet perlage for the recesses: the spots lie a little out of line and out of true, with faint marks and hardly an edge. */
function softPerlage(K, color) {
  const m = K.perlage({ pitch: 0.58, spot: 0.78, dish: 0.09, color, tone: 0.11, relief: 0.03, roughness: 0.42, anisotropy: 0.5 }), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    s.fragmentShader = s.fragmentShader.replace('mod( ij.y, 2.0 ), 0.5 ) ) * s;', 'mod( ij.y, 2.0 ), 0.5 ) + 0.3 * ( vec2( finHash( ij.x * 17.0 + ij.y * 131.0 ), finHash( ij.x * 71.0 - ij.y * 29.0 ) ) - 0.5 ) ) * s;')
      .replace('1.0 - 0.12 * far * smoothstep', '1.0 - 0.04 * far * smoothstep');
  };
  m.customProgramCacheKey = () => `${key}-soft`;
  return m;
}

export function buildMovement({ M, F, frozen = false, report }) {
  const group = new THREE.Group(), mv = new THREE.Group(), K = makeFinishes(M);
  mv.name = 'calibre BVL 138'; mv.rotation.y = Math.PI; mv.position.z = D.moveZ0; group.add(mv);
  const metal = (color, roughness, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...o });
  const onTop = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };
  const mat = {
    bridge: calm(stripesOf(K)),
    floor: calm(ringedPerlage(K, { pitch: 0.74, spot: 0.68, dish: 0.2, centre: px(P.ROTOR.at), color: 0xd6d7d9, tone: 0.24 })),
    perlage: softPerlage(K, 0xa6a7a9), pit: softPerlage(K, 0xa3a2a0),
    edge: F.polished, wall: metal(0x8e9094, 0.3),
    slate: K.brushed({ angle: 5 * DEG, color: 0xb4b5b7, tone: 0.26 }), satin: K.brushed({ angle: 5 * DEG, color: 0xc7c8ca, tone: 0.24 }),
    steel: K.grain({ ownCentre: true, color: 0xd2d3d5, anisotropy: 0.7 }),
    gilt: K.grain({ ownCentre: true, color: 0xffdf8e, roughness: 0.3 }),
    gold: F.polished.clone(), amber: F.polished.clone(), letters: calm(metal(0xdba94f, 0.36, onTop), 0.42, 0.16, '1.0'), shade: calm(metal(0x5d4320, 0.5, onTop), 0.1, 0.05, '1.0'),
    stone: stoneOf(K, 0x12060f, 0x6b3a66), violet: stoneOf(K, 0x0c0711, 0x5a3a7c), dark: stoneOf(K, 0x0a0508, 0x3a1c2c), slot: metal(0x8a8b8d, 0.42), shadow: F.shadow,
    dim: F.polished.clone(), side: metal(0xb6b7ba, 0.26),
  };
  mat.amber.color.setHex(0x94600a); mat.amber.roughness = 0.2;
  mat.dim.color.multiplyScalar(0.4); mat.gold.color.setHex(0xffdd8c); mat.gold.roughness = 0.13; mat.gold.envMapIntensity *= 1.3;
  const bag = {}, held = {}, middle = (g) => { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); return centred(g, [c.x, c.y]); };
  const own = (key, g) => {
    const o = loose(g);
    if (/stone|violet|dark/.test(key)) {
      o.computeBoundingBox(); const c = o.boundingBox.getCenter(new THREE.Vector3()), r = o.boundingBox.max.x - c.x, p = o.attributes.position, u = o.attributes.uv;
      for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - c.x) / r, (p.getY(i) - c.y) / r);
      return o;
    }
    return /gilt|steel/.test(key) && !o.attributes.finCentre ? middle(o) : o;
  };
  let into = bag;                    // what stays, or `held`: what comes off with the rotor
  const add = (key, ...gs) => { for (const g of gs) if (g) (into[key] ||= []).push(own(key, g)); };
  /** A screw's head is polished dead flat: the kit's domes a little too much for it. */
  const flat = (g) => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getZ(i) > 0.93) { const x = n.getX(i) * 0.3, y = n.getY(i) * 0.3, l = Math.hypot(x, y, 1); n.setXYZ(i, x / l, y / l, 1 / l); } return g; };
  /** Nothing may stand outside the ring. */
  const within = (g, R = 18.23) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const r = Math.hypot(a.getX(i), a.getY(i)); if (r > R) a.setXY(i, a.getX(i) * R / r, a.getY(i) * R / r); } return g; };
  const addCut = (key, c, wall = 'wall') => { add(key, c.top); add('edge', c.bevel); add(wall, c.wall); };
  const mesh = (list, m, name) => { const o = new THREE.Mesh(merge(list), m); o.name = name; o.receiveShadow = true; o.castShadow = /bridge|balance wheel$|winding wheel/.test(name); return o; };

  // ---- small parts let into a face at height z; each gives back the hole it needs
  const hole = (x, y, r, b = 0.045, n = 40) => ({ at: px([x, y]), loop: ring(len(r), n, px([x, y])), b });
  const sink = (at, r, R, z) => add('edge', turned(at, [[r, z - 0.13], [R - 0.02, z - 0.06], [R, z - 0.045]], 40));
  const flatStone = ([x, y, r, R], z = FACE) => {
    const at = px([x, y]), q = len(r);
    add('violet', turned(at, [[0, z - 0.13], [q * 0.45, z - 0.135], [q * 0.86, z - 0.155], [q, z - 0.21], [q, z - 0.4]], 36));
    sink(at, q * 0.99, len(R), z);
    return hole(x, y, R);
  };
  const cupStone = ([x, y, r, R], z = FACE, key = r < 10.5 ? 'dark' : 'stone') => {
    const at = px([x, y]), g = jewel(at, len(r), z - 0.07, { segs: 32 });
    add(key, g.stone); add('edge', g.pivot); sink(at, len(r) * 0.99, len(R), z);
    add('shadow', turned(at, [[0, z - 0.3], [len(r) * 0.6, z - 0.29]], 16));
    return hole(x, y, R);
  };
  const setScrew = ([x, y, R, deg], z = FACE, up = 0.012) => {
    const at = px([x, y]), q = len(R), r = q - 0.085, g = screw(at, r, z - 0.3, z + up, deg, { slot: 0.115, bevel: 0.04 });
    add('edge', flat(g.head)); add('slot', g.slot); add('shadow', turned(at, [[r * 0.9, z - 0.17], [q + 0.01, z - 0.16]], 32));
    return hole(x, y, R);
  };
  const post = ([x, y, R]) => {
    const at = px([x, y]), q = len(R), z = FACE;
    add('edge', turned(at, [[q * 0.42, z - 0.26], [q * 0.8, z - 0.1], [q, z - 0.045]], 36), turned(at, [[0, z - 0.03], [q * 0.22, z - 0.05], [q * 0.36, z - 0.12], [q * 0.36, z - 0.3]], 24));
    add('shadow', turned(at, [[q * 0.3, z - 0.25], [q * 0.5, z - 0.245]], 24));
    return hole(x, y, R);
  };
  const pin = ([x, y, R]) => {
    const at = px([x, y]), q = len(R), z = FACE;
    add('edge', turned(at, [[0, z - 0.02], [q * 0.55, z - 0.03], [q * 0.76, z - 0.07], [q * 0.76, z - 0.2]], 20)); add('shadow', turned(at, [[q * 0.6, z - 0.14], [q * 1.02, z - 0.13]], 20));
    return hole(x, y, R, 0.03, 24);
  };

  // ---- the plates. Every hole goes to the plate it lies in
  const holes = [...P.FLAT.map(s => flatStone(s)), ...P.CUP.map(s => cupStone(s, FACE, /812|960/.test(s[0]) ? 'violet' : undefined)), ...P.SCREWS.map(s => setScrew(s)), ...P.POSTS.map(post), ...P.PINS.map(pin), ...P.HOLES.map(h => hole(...h.at, h.r, 0.06))];
  {
    const [x, y, r, R] = P.RINGSTONE, at = px([x, y]), q = len(r), z = FACE;       // the barrel's arbor in its stone
    add('stone', turned(at, [[q * 0.5, z - 0.2], [q * 0.58, z - 0.12], [q * 0.85, z - 0.09], [q, z - 0.16]], 40)); sink(at, q * 0.99, len(R), z);
    add('edge', turned(at, [[0, z - 0.03], [q * 0.36, z - 0.035], [q * 0.42, z - 0.08], [q * 0.42, z - 0.3]], 28)); add('shadow', turned(at, [[q * 0.4, z - 0.21], [q * 0.6, z - 0.2]], 28));
    holes.push(hole(x, y, R));
  }
  const inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > p[1]) !== (l[j][1] > p[1]) && p[0] < (l[j][0] - l[i][0]) * (p[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
  // a bridge stands on the main plate, but is hollow over the wheels
  const near = Object.values(P.WHEELS).filter(w => w.z < 1.5).map(w => [...px(w.at), len(w.r) + 0.25]), foot = ([x, y]) => (near.some(([u, v, q]) => Math.hypot(x - u, y - v) < q) ? UNDER : PLATE);
  let placed = 0;
  for (const [name, o] of Object.entries(P.BRIDGES)) {
    const mine = holes.filter(h => inside(h.at, o)); placed += mine.length;
    addCut('bridge', cut(o, { holes: mine, z0: UNDER, z1: FACE, b: name === 'cover' ? 0.13 : BEVEL }));
    add('wall', deepWall(o, foot, UNDER));
  }

  // ---- the words
  const fit = (text, cap, width, o) => { const a = letters(text, cap, { ...o, gap: 0.2 }).width, b = letters(text, cap, { ...o, gap: 0.3 }).width; return letters(text, cap, { ...o, gap: 0.2 + 0.1 * (width - a) / (b - a) }); };
  const gild = (contours) => { const w = inlay(contours, FACE); add('letters', w.gilt); add('shade', w.shade); };
  for (const w of [P.WORDS.jewels, P.WORDS.calibre]) {
    const A = px(w.from), B = px(w.to), u = [Math.cos(w.a0 * DEG), Math.sin(w.a0 * DEG)], v = [Math.cos(w.a1 * DEG), Math.sin(w.a1 * DEG)], d = [B[0] - A[0], B[1] - A[1]];
    const k = (d[0] * v[1] - d[1] * v[0]) / (u[0] * v[1] - u[1] * v[0]), C = k > 0 && k < Math.hypot(...d) ? [A[0] + u[0] * k, A[1] + u[1] * k] : [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const t = fit(w.text, len(w.cap), Math.hypot(...d), { w: 0.145, space: 0.42, narrow: 0.8 });
    gild(t.list.flatMap(l => {
      const s = l.x / t.width + 0.5, at = [0, 1].map(m => (1 - s) ** 2 * A[m] + 2 * s * (1 - s) * C[m] + s * s * B[m]), g = [0, 1].map(m => (1 - s) * (C[m] - A[m]) + s * (B[m] - C[m]));
      return place(l.contours, { x: at[0], y: at[1], turn: Math.atan2(g[1], g[0]) / DEG });
    }));
  }
  {
    const w = P.WORDS.swiss, r = len(w.r), t = fit(w.text, len(w.cap), len(w.width), { w: 0.145, space: 0.42, narrow: 0.8 });
    gild(t.list.flatMap(l => { const a = (w.mid - 180) * DEG - l.x / r; return place(l.contours, { x: -r * Math.sin(a), y: -r * Math.cos(a), turn: -a / DEG }); }));
  }

  // ---- what lies under the plates: the main plate, the recess round the rotor, the pit under the balance, the ring that closes it all
  const clip = (l, R = 18.22) => l.map(([x, y]) => { const r = Math.hypot(x, y); return r > R ? [x * R / r, y * R / r] : [x, y]; });
  const bal = px(P.BAL.at), rot = px(P.ROTOR.at), pit = clip(ring(len(P.BAL.cut + 3), 90, bal), 18.0);
  // the rotor's recess goes deeper than the plate, and its floor has a window over a wheel of the winding train
  const recess = ring(len(P.ROTOR.recess) - 0.002, 140, rot), win = ring(len(P.WINDOW.r), 90, px(P.WINDOW.at)), base = regions([ring(18.24, 160), pit, recess, win]);
  for (const o of base.where((a, p, q, w) => a && !p && !q && !w)) addCut('perlage', cut(o.outer, { holes: o.holes.map(loop => ({ loop, b: 0.06 })), z0: PIT, z1: PLATE, b: 0 }));
  add('pit', turned([0, 0], [[0, PIT], [18.24, PIT]], 96));
  const deep = P.DEEP.map(s => cupStone(s, FLOOR, 'violet'));
  for (const o of base.where((a, p, q, w) => q && !w)) addCut('floor', cut(o.outer, { holes: [...o.holes.map(loop => ({ loop, b: 0.05 })), ...deep], z0: PIT, z1: FLOOR, b: 0 }));
  add('side', deepWall(recess, FLOOR, PLATE, { inside: true }));     // above the main plate the bridges' own walls stand round it
  for (const o of [P.LEDGE, ...P.FEET]) addCut(o === P.LEDGE ? 'satin' : 'steel', cut(o, { z0: PLATE - 0.05, z1: o === P.LEDGE ? -0.55 : -1.0, b: 0.1 }));
  for (const c of P.CLAMPS) {
    const at = px(c.at), r = len(c.r), z = FACE - 0.14, g = screw(at, r, -0.9, z, c.deg, { slot: 0.09, bevel: 0.07 });
    add('edge', within(flat(g.head))); add('slot', within(g.slot)); add('shadow', within(turned(at, [[r * 0.9, z - 0.4], [r + 0.2, z - 0.39]], 40)));
  }
  add('dim', turned([0, 0], [[18.24, PIT], [18.24, FACE - 0.02], [D.moveR, FACE - 0.02], [D.moveR, DIAL]], 160));
  { const back = new THREE.CircleGeometry(D.moveR, 96); back.rotateY(Math.PI); back.translate(0, 0, DIAL); add('shadow', back); }
  {
    const [a, b, c, d] = P.CASERING.map(len);
    add('dim', turned([0, 0], [[a, FACE], [a + 0.05, -0.006], [b, -0.006]], 160), turned([0, 0], [[c, -0.014], [d, -0.014]], 160)); add('edge', turned([0, 0], [[b, -0.006], [(b + c) / 2, -0.004], [c, -0.014]], 160));
  }
  // light steel seen in the seams near the rim: the winding stem's bed by the crown, and the ledge at the lower right
  for (const l of [[[376, 832], [492, 806], [500, 832], [380, 850]], [[958, 1078], [1105, 1090], [1100, 1122], [968, 1108]]]) add('satin', within(face(ccw(l.map(px)), [], -0.66)));
  add('shadow', face(ccw([[411, 822], [437, 817], [437, 843], [411, 847]].map(px)), [], -0.64)); add('edge', face(ccw([[415, 831], [428, 828], [428, 839], [415, 842]].map(px)), [], -0.62));
  for (const [x, y, r, deg] of [[595, 567, 19, 35], [981, 1020, 15, -62]]) { const g = screw(px([x, y]), len(r), -1.3, FACE - 0.3, deg, { slot: 0.14 }); add(r > 16 ? 'edge' : 'wall', g.head); add('slot', g.slot); }

  // ---- wheels. Those that move are their own meshes, centred on their arbors
  const moving = {};
  for (const [name, w] of Object.entries(P.WHEELS)) {
    const r = len(w.r), tooth = 0.19, r1 = w.r - len(1) - tooth * P.SCALE - w.rim, gaps = w.spokes ? P.spokeGaps(w.spokes, w.r * 0.2, r1, w.r * 0.16, w.phase, 6) : [];
    const g = plate(gearOutline(r, w.teeth, tooth, { phase: 0.02 }), { holes: gaps, z0: -w.z - w.h, z1: -w.z, bevel: 0, holeBevel: 0.03 }), at = px(w.at);
    const list = [g.top, g.edge].map(q => centred(loose(q), [0, 0]));
    if (/second|third|fourth/.test(name)) { const o = mesh(list, mat[w.key], `${name} wheel`); o.position.set(at[0], at[1], 0); mv.add(o); moving[name] = o; } else for (const q of list) { q.translate(at[0], at[1], 0); add(w.key, centred(q, at)); }
  }
  {
    const e = P.ESCAPE, at = px(e.at), r = len(e.r), g = plate(gearOutline(r, e.teeth, 0.5, { club: true }), { holes: P.spokeGaps(4, e.r * 0.22, e.r - 22, 7, 20, 5), z0: ESCAPE - 0.1, z1: ESCAPE, bevel: 0.015 });
    const o = mesh([g.top, g.edge].map(q => centred(loose(q), [0, 0])), mat.steel, 'escape wheel'); o.position.set(at[0], at[1], 0); mv.add(o); moving.escape = o;
  }

  // ---- the balance: a gilt wheel of four arms that broaden into the rim, its spring, the bridge over it, the regulator on that
  const balance = new THREE.Group(); balance.name = 'balance'; balance.position.set(bal[0], bal[1], 0); mv.add(balance);
  {
    const R = len(P.BAL.r), n = 128, w = plate(ring(R - 0.02, n), { holes: P.spokeGaps(4, 24, P.BAL.r - 11, 14, 17, 20), z0: BALANCE - 0.1, z1: BALANCE, bevel: 0.02, holeBevel: 0.03 });
    // the rim stands over the arms and hangs deep below them: a narrow bright top, and sides of darker gold that lean out a little
    const T = RIM, B = RIM - 0.46, q = len(P.BAL.r - 11), o = [0, 0];
    balance.add(mesh([centred(loose(w.top), o)], mat.gilt, 'balance wheel face'));
    balance.add(mesh([w.edge, turned(o, [[R - 0.27, T - 0.015], [R - 0.25, T], [R - 0.09, T], [R - 0.06, T - 0.02]], n), turned(o, [[0, COCKLOW + 0.1], [0.11, COCKLOW + 0.1], [0.11, SPRING - 0.1], [0.34, SPRING - 0.1], [0.34, BALANCE + 0.03], [0.3, BALANCE - 0.1], [0.3, BALANCE - 0.5]], 24)].map(loose), mat.gold, 'balance wheel'));
    balance.add(mesh([turned(o, [[R - 0.06, T - 0.02], [R, B]], n), turned(o, [[R - 0.3, BALANCE], [R - 0.27, T - 0.015]], n), turned(o, [[q - 0.07, B], [q, BALANCE - 0.09]], n)].map(loose), mat.amber, 'balance rim'));
  }
  // the hairspring, over the balance: its inner end turns with it, its outer end is held by a pin under the stud. Its outer coils show beside the
  // regulator on the maker's picture and aBlogtoWatch's, steel grey; how many there are is an estimate
  const SP = { r: 2.24, turns: 12, at: 73 * DEG }, spring = hairspring({ r0: 0.42, r1: SP.r, turns: SP.turns, width: 0.036, height: 0.1, z: SPRING, color: 0xb4b8be, segs: 72 });
  spring.position.set(bal[0], bal[1], 0); spring.rotation.z = SP.at - TAU * SP.turns; mv.add(spring);
  add('edge', turned([bal[0] + SP.r * Math.cos(SP.at), bal[1] + SP.r * Math.sin(SP.at)], [[0, COCK - 0.15], [0.08, COCK - 0.15], [0.08, SPRING - 0.06]], 16));
  const feet = P.COCKSCREWS.map(s => setScrew(s, COCK, 0.02));
  addCut('bridge', cut(P.COCK, { holes: [...feet, { loop: ring(len(P.REG.gold + 1), 56, bal), b: 0 }], z0: COCKLOW, z1: COCK, b: 0.12 }));
  for (const [x, y] of P.COCKSCREWS) add('wall', turned(px([x, y]), [[0, COCKLOW], [len(27), COCKLOW - 0.01], [len(27), PIT]], 40));
  {
    const top = -0.012, G = P.REG, r = len(G.stone), lyre = Array.from({ length: 72 }, (_, i) => { const a = TAU * i / 72, q = r * (1.15 + 0.42 * Math.max(0, Math.cos(3 * a - 0.5)) ** 2); return [bal[0] + q * Math.cos(a), bal[1] + q * Math.sin(a)]; });
    addCut('slate', cut(G.ring, { holes: [{ loop: ring(len(G.gold + 0.6), 56, bal), b: 0.03 }], z0: COCK, z1: top, b: 0.025 }));
    add('shadow', face(ccw(G.slot), [], top + 0.01), turned(bal, [[len(36), COCK + 0.012], [len(39.5), COCK + 0.012]], 64));
    const cap = plate(ring(len(G.gold), 60, bal), { holes: [lyre], z0: -0.3, z1: top - 0.03, bevel: 0.03 }); add('gold', cap.top, cap.edge);
    add('shadow', turned(bal, [[0, -0.2], [len(G.gold), -0.2]], 32));
    const j = jewel(bal, r, top - 0.07, { segs: 28 }); add('stone', j.stone); add('edge', j.pivot);
    for (const [a0, a1, q] of [[0.3, 1.9, 1.32], [2.4, 4.0, 1.32], [4.5, 6.0, 1.32]]) { const t = new THREE.TorusGeometry(r * q, 0.02, 6, 16, a1 - a0); t.rotateZ(a0); t.translate(bal[0], bal[1], top - 0.05); add('gold', t); }
    const stud = cut(G.stud, { z0: COCKLOW + 0.06, z1: COCK - 0.14, b: 0.04 }); add('edge', stud.top, stud.bevel); add('wall', stud.wall);
  }
  {
    const A = P.PALLET, [sx, sy, sr, sR] = A.stone, z = PALLETS;
    addCut('slate', cut(A.bridge, { holes: [cupStone([sx, sy, sr, sR], z, 'violet')], z0: z - 0.1, z1: z, b: 0.06 }));
    addCut('satin', cut(A.plate, { holes: [setScrew([...A.screw.slice(0, 3), A.screw[3]], z)], z0: PIT, z1: z, b: 0.06 }));
    // the pallets: a lever from the jewel towards the balance, and two arms to the escape wheel with their stones
    const at = px([sx, sy]), dir = Math.atan2(bal[1] - at[1], bal[0] - at[0]), q = (u, v) => [u * Math.cos(dir) - v * Math.sin(dir), u * Math.sin(dir) + v * Math.cos(dir)];
    const lever = plate([[-0.35, 1.25], [-0.75, 1.3], [-0.5, 0.3], [-0.5, -0.3], [-0.75, -1.3], [-0.35, -1.25], [-0.1, -0.3], [1.5, -0.1], [1.75, -0.22], [1.75, 0.22], [1.5, 0.1], [-0.1, 0.3]].map(v => q(...v)), { z0: ESCAPE - 0.12, z1: ESCAPE - 0.01, bevel: 0.02 });
    const o = mesh([lever.top, lever.edge].map(loose), F.polished, 'pallets'); o.position.set(at[0], at[1], 0); mv.add(o); moving.pallets = o;
  }

  // ---- the rotor, the still middle of its bearing, and the wheel it drives
  const rotor = buildRotor({ z: Z, mats: {
    sun: calm(K.sunburst({ color: 0xd9dadc, rays: 1300, tone: 0.2, relief: 0.055, roughness: 0.3 }), 0.55, 0.22), turned: K.grain({ color: 0xcfd0d2, tone: 0.24 }), edge: F.polished, mark: calm(metal(0x6f7074, 0.4, onTop), 0.16, 0.08, '1.0'), side: mat.side.clone(), gap: F.shadow, gilt: mat.letters, shade: mat.shade,
  } });
  mv.add(rotor);
  {
    // the seat the bearing is screwed to: seen only with the rotor off, and on no picture [E]
    const H = P.HUB, r = (k) => len(H[k]);
    addCut('steel', cut(ring(1.25, 64, rot), { holes: [{ loop: ring(0.36, 32, rot), b: 0.05 }], z0: FLOOR, z1: Z.seat, b: 0.05 })); add('shadow', turned(rot, [[0, Z.seat - 0.12], [0.4, Z.seat - 0.12]], 32));
    into = held;
    const g = screw(rot, r('screw'), Z.screw - 0.3, Z.screw, H.deg, { slot: 0.1, bevel: 0.05 }), h = Z.inner;
    add('edge', g.head); add('slot', g.slot);
    add('shadow', turned(rot, [[r('inner') - 0.02, Z.cage - 0.08], [r('race0') + 0.05, Z.cage - 0.075]], 60));
    add('steel', centred(loose(turned(rot, [[r('inner0'), h], [r('inner') - 0.03, h]], 60)), rot)); add('edge', turned(rot, [[r('inner') - 0.03, h], [r('inner'), h - 0.03], [r('inner'), Z.seat]], 60));
    { const inner = turned(rot, [[r('inner0'), Z.screw - 0.14], [r('inner0') + 0.005, h]], 48); inner.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; }); inner.index.array.reverse(); add('side', inner); }
    add('shadow', turned(rot, [[r('screw') * 0.9, Z.screw - 0.13], [r('inner0') + 0.02, Z.screw - 0.12]], 48));
    into = bag;
    // the winding wheel: its teeth stand in the gaps of the toothed ring, and stay there as the rotor turns
    const w = P.WINDER, at = px(w.at), z = Z.winder, to = Math.atan2(at[1] - rot[1], at[0] - rot[0]), phase = to + Math.PI - (0.5 - to * H.n / TAU) * TAU / w.teeth, q = plate(gearOutline(len(w.r), w.teeth, 0.2, { phase }), { z0: z - 0.14, z1: z, bevel: 0 });
    const parts = [q.top, q.edge];
    // its cap: a flat ring, and in that a disc with a shallow bite out of it, fine dark grooves round both
    const [b0, b1, deep] = w.bite, cap = (r) => [...Array.from({ length: 73 }, (_, i) => b0 + (360 - b0 + b1) * i / 72), ...Array.from({ length: 11 }, (_, i) => b1 + (b0 - b1) * (i + 1) / 12)].map((t, i) => { const u = i < 73 ? 0 : Math.min(1, 1.6 * Math.sin(Math.PI * (i - 72) / 12)), k = len(r - deep * u); return [at[0] + k * Math.cos(t * DEG), at[1] + k * Math.sin(t * DEG)]; });
    const rim = cut(ring(len(w.ring), 72, at), { holes: [{ loop: cap(w.stud), b: 0.015 }], z0: z - 0.02, z1: z + 0.02, b: 0.02 }), disc = cut(cap(w.stud - 0.9), { z0: z - 0.02, z1: z + 0.03, b: 0.025 });
    add('steel', centred(loose(rim.top), at)); add('edge', rim.bevel, disc.top, disc.bevel);
    add('shadow', turned(at, [[0, z + 0.004], [len(w.stud) + 0.01, z + 0.004]], 60), turned(at, [[len(w.ring) - 0.01, z + 0.004], [len(w.ring) + 0.03, z + 0.004]], 60));
    const o = mesh(parts.map(p => centred(loose(p), [0, 0])), mat.steel, 'winding wheel'); o.position.set(at[0], at[1], 0); mv.add(o); moving.winder = o;
    add('wall', turned(at, [[len(8), z - 0.13], [len(8), FLOOR]], 24));
  }

  const bare = [];
  for (const [k, list] of Object.entries(held)) { const o = mesh(list, mat[k], `bearing ${k}`); bare.push(o); mv.add(o); }
  for (const [k, list] of Object.entries(bag)) mv.add(mesh(list, mat[k], `movement ${k}`));

  // ---- the checks
  const warn = (t) => report && report.warnings && report.warnings.push(`movement: ${t}`), all = [];
  mv.traverse(o => { if (o.isMesh) all.push(o); });
  let tris = 0, hi = -1e9, lo = 1e9, far = 0;
  for (const o of all) { const a = o.geometry.attributes.position; tris += a.count / 3; for (let i = 0; i < a.count; i++) { const z = a.getZ(i); hi = Math.max(hi, z); lo = Math.min(lo, z); if (o.parent === mv && !o.position.x) far = Math.max(far, Math.hypot(a.getX(i), a.getY(i))); if (Number.isNaN(z)) { warn(`${o.name} has points that are not numbers`); break; } } }
  if (placed !== holes.length) warn(`${holes.length - placed} holes lie in no plate`);
  if (hi > 1e-4) warn(`stands ${hi.toFixed(3)} out over the bridges, towards the glass`);
  if (lo < DIAL - 1e-4) warn(`reaches ${lo.toFixed(3)}, into the dial's room`);
  if (far > D.moveR + 1e-3) warn(`is ${far.toFixed(2)} in radius, more than ${D.moveR}`);
  if (report) report.movement = { triangles: Math.round(tris), meshes: all.length };

  // ---- the shade: under the rotor, in the recess and the gaps, and round the rim where the case stands higher. It follows the rotor
  const plain = new Set(all.map(o => o.material)), still = all.filter(o => o !== spring && o.parent !== rotor), side = rotor.children.find(o => o.name === 'rotor side').material;
  const shade = movementShade({ frame: mv, still, rotor, bare, wall: { r: 18.1, h: D.moveZ0 - 0.1 }, floor: PIT });
  for (const o of all) if (o !== spring && o.material !== F.shadow) o.material = shade.on(o.material, o.material === side ? { as: 'side' } : {});

  // ---- the motion: the balance at 3 Hz and the train from the clock; the rotor hangs, and runs down when it is pushed
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 9, drag: 1.15, rotor, clear: 33, bare });
  const tick = (date, dt, camera) => {
    const ms = date.getTime(), b = beat(date, 3), s = SWING * b.swing, turn = (period) => TAU * (((ms % period) + period) % period) / period;
    balance.rotation.z = s; spring.userData.wind(s);
    const teeth = 2 * P.ESCAPE.teeth; moving.escape.rotation.z = -TAU * (((b.beats % teeth) + teeth) % teeth + b.step) / teeth;
    moving.pallets.rotation.z = 0.1 * (b.beats % 2 ? 1 : -1) * (2 * b.step - 1);
    moving.fourth.rotation.z = turn(MIN); moving.third.rotation.z = -turn(MIN * P.WHEELS.third.teeth / P.WHEELS.fourth.teeth); moving.second.rotation.z = turn(MIN * 60);
    const a = hang.step(dt, camera, mv, frozen); rotor.rotation.z = a; moving.winder.rotation.z = -a * P.HUB.n / P.WINDER.teeth; shade.update();
  };
  const spin = (v = 16) => { if (!frozen) hang.kick(v); };
  const kept = new Set(Object.values(F)), mine = new Set([...plain, ...all.map(o => o.material)].filter(m => !kept.has(m)));
  return { group, tick, spin, dispose() { shade.dispose(); for (const m of mine) m.dispose(); for (const m of Object.values(mat)) if (!kept.has(m)) m.dispose(); } };
}
