// The calibre's metals and stones. The grounds are the kit's (kit/finishes.js: every pixel works out its own grooves), except the Geneva stripes, which
// are Patek's own here: on the maker's pictures each band is a slope, not a trough. It goes evenly from light to dark and starts light again at a crisp
// edge, and one fine graining runs across all bands at 95 degrees while the bands lie at 55. Patterns are laid out in the mesh's own x and y, so a static
// striped part is built where it lies (u, v) and its mesh never moved: then the stripes run on from bridge to bridge as they do on the watch.
//   S.stripes   striped bridges          S.steel(angle)  levers and springs, straight grain (degrees)     S.perlage  the main plate
//   S.bevel     polished anglage, countersinks, pins     S.mirror   polished screw heads, pins, arbors     S.cap  the wide black-polished caps     S.rim  the plate's rim
//   S.gilt      wheels, grained round their own middle (kit centred())     S.giltEdge  their teeth and bevels     S.giltFlat(angle)  the gilt cocks
//   S.cut       engraving, gilt          S.roseSteel  the red gold levers' grained tops     S.rose      chatons and the red gold springs     S.ruby     S.cream  the counter's wheel     S.pit  gilt recesses
//   S.blast     the clamps that hold the calibre in the case
//   S.dark      floors of slots and holes
import * as THREE from '../../vendor/three.module.js';
import { DEG } from '../../kit/geo.js';
import { makeFinishes, finishMaterial } from '../../kit/finishes.js';
import { STRIPE } from './movement-data.js';
import { shaded } from './movement-shade.js';

const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
/** Stripes as slopes: finishMaterial's 'stripes' with its band exchanged. measures: width, angle, slope, unused. */
function patekStripes(o) {
  const m = finishMaterial('stripes', { roughness: 0.27, anisotropy: 0.62, relief: 0.06, tone: 0.17, ...o, measures: [STRIPE.width, STRIPE.angle * DEG, 0.085, 0.62] });
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.fragmentShader = s.fragmentShader
      .replace('void finishAt(', /* glsl */`void patekBand( vec2 d, float px, out vec2 dir, out float ani, out vec2 grad, out float tone ) {
        vec2 b = vec2( ${f(-Math.sin(STRIPE.angle * DEG))}, ${f(Math.cos(STRIPE.angle * DEG))} );
        vec2 g = vec2( ${f(Math.cos(STRIPE.grain * DEG))}, ${f(Math.sin(STRIPE.grain * DEG))} ), gx = vec2( - g.y, g.x );
        float u = ( dot( d, b ) - ${f(STRIPE.at)} ) / uFinP.x, t = fract( u );
        float soft = max( px / uFinP.x, 0.012 ), far = 1.0 - smoothstep( 0.22, 0.6, px / uFinP.x );
        // from -1 to 1 across the band, back again within the soft edge
        float w = mix( t * 2.0 - 1.0, 1.0 - 2.0 * smoothstep( 0.0, soft, t ), 1.0 - smoothstep( 0.0, soft, t ) );
        // each band has its own fine wander, as the hand-fed cutter leaves it
        float k = floor( u );
        float x = dot( d, gx ) + finHash( k ) * 5.0;
        vec2 s = finGrooves( x, 0.02, px );
        // and its scratches are short: each one is a little brighter or darker than the next along the same line
        float line = floor( x / 0.045 ), run = dot( d, g ) / 0.9 + finHash( line ) * 9.0, piece = floor( run ), q = run - piece;
        s.x += ( finHash( line * 1.37 + piece * 7.7 ) - 0.5 ) * 3.4 * q * ( 1.0 - q ) * ( 1.0 - smoothstep( 0.25, 0.7, px / 0.045 ) );
        dir = g; ani = 1.0;
        grad = b * w * uFinP.z * far + gx * s.y * uFinG.x;
        tone = ( 1.0 + s.x * uFinG.y ) * ( 1.0 - 0.19 * w * far );
      }
      void finishAt(`)
      .replace('finBand( dot( d, b ) / uFinP.x, dot( d, a ), 0.0, a, b, uFinP.x, px, dir, ani, grad, tone );', 'patekBand( d, px, dir, ani, grad, tone );');
    if (!s.fragmentShader.includes('patekBand( d, px')) console.error('movement: the stripes did not take');
  };
  m.customProgramCacheKey = () => `${key}-patek`;
  return m;
}

export function makeCalibre(M) {
  const K = makeFinishes(M), S = { shade: { map: { value: null }, frame: { value: new THREE.Matrix4() } } }, own = [];
  const keep = (m, name) => { m.name = name; own.push(m); return shaded(m, S.shade); };
  S.stripes = keep(patekStripes({ color: 0xe9e9eb }), 'calibre stripes');
  const grains = new Map(), once = (k, make) => { if (!grains.has(k)) grains.set(k, make()); return grains.get(k); };
  S.steel = (angle = 95) => once(`s${angle}`, () => keep(K.brushed({ angle: angle * DEG, fine: 0.03, color: 0xd6d7da, roughness: 0.3, tone: 0.2, relief: 0.07 }), `calibre steel ${angle}`));
  S.giltFlat = (angle = 45) => once(`g${angle}`, () => keep(K.brushed({ angle: angle * DEG, fine: 0.03, color: 0xe6bf72, roughness: 0.28, tone: 0.16 }), `calibre gilt ${angle}`));
  S.perlage = keep(K.perlage({ pitch: 0.56, spot: 0.62, dish: 0.014, color: 0xe4e4e5, roughness: 0.38, anisotropy: 0.42, relief: 0.1, tone: 0.24 }), 'calibre pearled');
  S.bevel = keep(M.polished.clone(), 'calibre polish'); S.bevel.color.set(0xe9e9ec);
  S.mirror = keep(M.polished.clone(), 'calibre mirror'); S.mirror.color.set(0xeeeeef);
  S.cap = keep(M.polished.clone(), 'calibre cap'); S.cap.color.set(0xffffff); S.cap.roughness = 0.24;   // black polish as the maker shows it, white: it must not go black where the room is dark
  S.rim = keep(K.grain({ ownCentre: true, color: 0xe6e6e8, roughness: 0.32, tone: 0.1 }), 'calibre rim');
  S.gilt = keep(K.grain({ ownCentre: true, color: 0xf3c981, roughness: 0.27, tone: 0.16, fine: 0.028 }), 'calibre gilt wheel');
  S.giltEdge = keep(new THREE.MeshPhysicalMaterial({ color: 0xf0c56e, metalness: 1, roughness: 0.14 }), 'calibre gilt edge');
  S.cut = keep(new THREE.MeshPhysicalMaterial({ color: 0xffc658, metalness: 1, roughness: 0.27 }), 'calibre gilt engraving');
  S.rose = keep(new THREE.MeshPhysicalMaterial({ color: 0xdfa86c, metalness: 1, roughness: 0.16 }), 'calibre red gold');
  S.roseSteel = keep(K.brushed({ angle: -60 * DEG, fine: 0.03, color: 0xd8a66a, roughness: 0.3, tone: 0.16 }), 'calibre red gold, grained');
  S.cream = keep(K.grain({ ownCentre: true, color: 0xe9e1d2, roughness: 0.34, tone: 0.06 }), 'calibre counter wheel');
  S.ruby = keep(K.ruby.clone(), 'calibre ruby'); S.ruby.color.set(0x8e3a62); S.ruby.emissive.set(0x4c2a40); S.ruby.userData.sparkle = { strength: 0.8 }; S.ruby.clearcoat = 0.6;   // [R] crimson on the bare calibre's picture (168, 60, 118), violet on the macro (150, 70, 150): between them
  S.pit = keep(new THREE.MeshPhysicalMaterial({ color: 0xd29c44, metalness: 1, roughness: 0.46 }), 'calibre gilt recess');
  S.blast = keep(new THREE.MeshPhysicalMaterial({ color: 0xb9babd, metalness: 1, roughness: 0.52 }), 'calibre blasted steel');
  S.dark = keep(new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.6, roughness: 0.6 }), 'calibre shadow');
  // The display case holds grained and brushed parts back to about half its light (kit/display.js, CALM), so that bracelets stay quiet. Behind the glass
  // that left the bridges a third darker than on the maker's pictures, where the calibre stands in a bright white room: they take more of it.
  for (const m of own) if (/stripes|steel|pearled|rim|gilt|counter|red gold/.test(m.name) && m.roughness >= 0.2) m.userData.sparkle = { strength: 0.8 };
  S.dispose = () => { for (const m of own) m.dispose(); if (S.shade.map.value) S.shade.map.value.dispose(); };
  return S;
}
