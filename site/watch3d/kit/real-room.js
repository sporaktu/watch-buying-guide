// Real room: the second light of the watch-only view and the comparison (kit/display.js has the first, the jewel box). What the
// watch mirrors is a room of true proportions, 4.4 by 6 m and 2.4 m high: windows of panes on one side, light panels in a darker
// ceiling, dark doors, a floor and a table top. So polished metal has blacks beside whites, and brushed metal a soft band of light
// that moves over it. docs/watch3d-display-case.md has the reasons and what to do for a watch that needs more.
//
// Watches shown side by side here must differ by their shape and finish alone. So one rule, putOn(), takes off what each has been
// given of its own to look right in the jewel box: rooms, floors and glows written into a metal's shader, a glow (emissive), the
// strength of a sparkle tag. The metal is then the kit's own of its class, polished or brushed. What stays is what is no light:
// a metal's colour, gold's curve (golden() in families/datejust/finish.js), colours painted in a shader on white metal (the Tank's
// blued hands), cut stones, lume, and everything on the dial that is not a hand or a marker.

import * as THREE from '../vendor/three.module.js';
import { BrushedMaterial } from './brushed.js';

const f = (x) => x.toFixed(3);
const VERTEX = 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
// The watch's axes: +Z the viewer, +Y the ceiling; metres from the watch. 1 is a white wall in daylight.
const FRAGMENT = `varying vec3 vDir;
  const vec3 DAY = vec3( 0.96, 1.0, 1.05 ), LAMP = vec3( 1.08, 0.98, 0.84 );
  const float WALL = 0.42, CEILING = 0.18, PANEL = 2.2, SUN = 0.6, TABLE = 1.1;
  float box( vec2 p, vec2 a, vec2 b ) { vec2 s = smoothstep( a - 0.015, a + 0.015, p ) * ( 1.0 - smoothstep( b - 0.015, b + 0.015, p ) ); return s.x * s.y; }
  // a tall window of n panes, with dark bars between them and one across
  float panes( vec2 p, vec2 a, vec2 b, float n ) {
    vec2 q = ( p - a ) / ( b - a ); float at = fract( q.x * n ), w = 0.035 * n / ( b.x - a.x );
    return box( p, a, b ) * smoothstep( w * 0.6, w, min( at, 1.0 - at ) ) * ( 1.0 - smoothstep( 0.03, 0.015, abs( p.y - mix( a.y, b.y, 0.62 ) ) ) );
  }
  void main() {
    vec3 d = normalize( vDir ), t = vec3( 2.2, 1.2, 3.0 ) / max( abs( d ), vec3( 1e-4 ) ), c;
    float k = min( t.x, min( t.y, t.z ) ); vec3 p = d * k;
    if ( k == t.y ) {
      if ( d.y > 0.0 ) {      // the ceiling: rows of light panels across it, so that a curved link or bezel shows bands
        // the middle row stands three quarters of a step off, so a link seen from the front has a light in it too
        float mid = box( p.xz, vec2( - 0.45, - 2.8 ), vec2( 0.45, 2.8 ) ), row = fract( ( p.z + 3.0 ) / 1.3 + 0.75 * mid );
        c = vec3( CEILING ) + LAMP * PANEL * smoothstep( 0.06, 0.085, row ) * smoothstep( 0.48, 0.455, row ) * ( box( p.xz, vec2( - 1.6, - 2.8 ), vec2( - 0.62, 2.8 ) ) + mid + box( p.xz, vec2( 0.62, - 2.8 ), vec2( 1.6, 2.8 ) ) );
      } else c = vec3( 0.10, 0.09, 0.08 ) + DAY * 1.2 * smoothstep( 1.0, 2.6, p.z ) * smoothstep( - 2.1, - 1.9, p.x ) * smoothstep( - 0.5, - 0.7, p.x );      // the floor, with daylight from the glazed door
    } else {
      c = vec3( WALL ) * mix( 0.45, 1.15, smoothstep( - 1.2, 0.8, p.y ) );
      if ( k == t.x && d.x < 0.0 ) c = mix( c, DAY * SUN * mix( 5.0, 11.0, smoothstep( - 0.5, 0.9, p.y ) ), panes( p.zy, vec2( - 0.2, - 0.7 ), vec2( 1.7, 1.05 ), 3.0 ) + panes( p.zy, vec2( - 2.6, - 0.7 ), vec2( - 0.9, 1.05 ), 3.0 ) );      // the big windows
      else if ( k == t.x ) {      // a dark door, a standing lamp and a smaller window
        c = mix( c, vec3( 0.03 ), box( p.zy, vec2( - 1.6, - 1.2 ), vec2( - 0.6, 0.85 ) ) ) + LAMP * 25.0 * box( p.zy, vec2( - 0.2, - 0.35 ), vec2( - 0.06, 0.6 ) );
        c = mix( c, DAY * SUN * 7.0, panes( p.zy, vec2( 0.9, - 0.6 ), vec2( 2.2, 1.0 ), 2.0 ) );
      } else if ( d.z < 0.0 ) {      // the wall behind the watch: a window, a door and a lamp
        c = mix( c, DAY * SUN * 8.0, panes( p.xy, vec2( 0.4, - 0.8 ), vec2( 1.9, 1.0 ), 3.0 ) );
        c = mix( c, vec3( 0.03 ), box( p.xy, vec2( - 1.9, - 1.2 ), vec2( - 1.0, 0.8 ) ) ) + LAMP * 25.0 * box( p.xy, vec2( - 0.5, - 0.2 ), vec2( - 0.36, 0.7 ) );
      } else {      // the wall behind the viewer: the glazed door, a lamp, the viewer's own shape and a dark door
        c = mix( c, DAY * SUN * 6.0, panes( p.xy, vec2( - 2.0, - 1.12 ), vec2( - 0.6, 1.02 ), 3.0 ) ) + LAMP * 25.0 * box( p.xy, vec2( 0.62, - 0.5 ), vec2( 0.76, 0.5 ) );
        float viewer = max( smoothstep( 0.42, 0.36, abs( p.x ) ) * smoothstep( 0.05, 0.0, p.y ), smoothstep( 0.2, 0.17, length( ( p.xy - vec2( 0.0, 0.2 ) ) * vec2( 1.2, 1.0 ) ) ) );
        c = mix( mix( c, vec3( 0.12 ), viewer ), vec3( 0.03 ), box( p.xy, vec2( 1.05, - 1.2 ), vec2( 1.8, 0.8 ) ) );
      }
    }
    if ( d.y < 0.0 ) {      // a pale table top before the viewer, 45 cm under the watch, with a dark book on it
      float h = 0.45 / - d.y; vec2 q = d.xz * h;
      if ( h < k ) { float on = box( q, vec2( - 1.25, 0.28 ), vec2( 1.25, 1.3 ) ); c = mix( mix( c, DAY * TABLE * mix( 1.0, 0.45, smoothstep( 0.35, 0.55, q.x ) ), on ), vec3( 0.09 ), on * box( q, vec2( - 0.2, 0.42 ), vec2( - 0.02, 0.7 ) ) ); }
    }
    gl_FragColor = vec4( c * GAIN, 1.0 );
  }`;

/** The room round the origin, `gain` times too bright (kit/display.js, GAIN). */
export function buildRealRoom(gain) {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false, defines: { GAIN: gain.toFixed(1) }, vertexShader: VERTEX, fragmentShader: FRAGMENT,
  })));
  return scene;
}

// ---- The metals ------------------------------------------------------------------------------------------------------
const STEEL = new THREE.Color(0xc9cbce);        // the kit's (kit/materials.js)
const NEAR = 0.08;                              // a grey this close to it, in linear light, is steel; titanium is darker and keeps its own
const POLISHED = 0.055, BRUSHED = 0.24;         // the kit's roughness of each
const STREAK = 0.4;                             // how far brushing draws a light out, at most: at the kit's 0.56 the band covers a whole lug and reads matt
const TITANIUM = { roughness: 0.32, streak: 0.45 };      // brushed titanium is duller: its band is wider and softer

const HOOK = THREE.Material.prototype.onBeforeCompile, KIT = [THREE.MeshStandardMaterial, THREE.MeshPhysicalMaterial, BrushedMaterial];
const LIGHT_OF_ITS_OWN = /indirectSpecular|[rR]adiance|envMap|[rR]oom|directSpecular|[eE]missive|outgoingLight|light\b/;
const isMetal = (m) => m.isMeshStandardMaterial && m.metalness >= 0.5 && !m.transparent;
const shines = (m) => (m.userData && m.userData.lume) || m.emissiveMap;      // lume and lit displays

/** The gold a material's shader lays over steel, as golden() writes it in the shader's key: four colours, or null. */
function goldOf(key) {
  const said = /\|gold ([-\d., e]+)/.exec(key), n = said ? said[1].split(/[ ,]+/).filter(Boolean).map(Number) : [];
  return n.length >= 12 && n.every(Number.isFinite) ? [0, 3, 6, 9].map((i) => n.slice(i, i + 3)) : null;
}
function gild(m, gold) {
  const [dark, low, high, from] = gold.map((a) => `vec3( ${a.map(f).join(', ')} )`);
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{
      float steelL = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) );
      outgoingLight *= mix( mix( ${dark}, ${low}, smoothstep( 0.03, 0.14, steelL ) ), ${high}, smoothstep( ${from}, vec3( 1.0 ), vec3( steelL ) ) );
    }
    #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `real room gold ${gold.join(' ')}`;
}

/** Fine grooves (userData.grooves, 0 to 1): a flank mirrors the flank across from it as much as the room, which evens out its light. */
function groove(m, share) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
    radiance = mix( radiance, getIBLRadiance( geometryViewDir, geometryNormal, 1.0 ), ${f(share)} );`); };
  m.customProgramCacheKey = () => `${key} grooves ${share}`;
}

/** What metal `m` is without light of its own: how it is made, or null when it has none and stays as it is. */
function kindOf(m) {
  const key = String(m.customProgramCacheKey()), gold = goldOf(key), c = m.color, hooked = m.onBeforeCompile !== HOOK;
  if (hooked && !gold && Math.min(c.r, c.g, c.b) > 0.98) return null;      // white metal whose colour is painted in its shader
  const own = hooked && LIGHT_OF_ITS_OWN.test(String(m.onBeforeCompile)) || !KIT.includes(m.constructor);
  const glows = Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * m.emissiveIntensity > 0.001;
  const steel = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 0.05 && Math.abs(c.g - STEEL.g) < NEAR;
  const grained = !!(m.defines && 'BRUSHED_ROOM' in m.defines) || m.anisotropy > 0.1;
  // Steel made paler to suit a light of its own. Not: a metal paler than steel (userData.alloy names it), ceramic (less than all metal), or
  // white with its colour in a picture or in the corners.
  const pale = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 0.05 && c.g > STEEL.g && c.g < 0.98 && m.metalness > 0.9 && !m.userData.alloy && !(m.map && !grained);
  const kept = hooked && !own;      // its shader does something else than light: a shape, a pattern
  return own || glows || steel || pale || grained || gold ? { key, gold, own, kept, steel, pale, grained, titanium: grained && !gold && m.roughness > 0.4 && c.g < 0.36, polished: !grained && m.roughness < 0.2 } : null;
}
const bodies = new WeakMap(), hands = new WeakMap(), originals = new WeakMap();      // a watch's metal -> its plain copy, kept for as long as the metal is, and back
/** The metal in the kit's finish of its class, with no light of its own. Set anew each time it is put on: the watch may have changed its own since. */
function plain(m, body) {
  const copies = body ? bodies : hands;
  if (!isMetal(m) || shines(m) || originals.has(m)) return m;
  const kind = kindOf(m); if (!kind) return m;
  const Kind = kind.grained ? BrushedMaterial : THREE.MeshPhysicalMaterial; let n = copies.get(m);
  if (!n || n.constructor !== Kind) {
    if (n) n.dispose();
    copies.set(m, n = new Kind()); originals.set(n, m); m.addEventListener('dispose', () => n.dispose());
  }
  if (m.isMeshPhysicalMaterial) Kind.prototype.copy.call(n, m); else { THREE.MeshStandardMaterial.prototype.copy.call(n, m); n.defines = { STANDARD: '', PHYSICAL: '', ...(kind.grained && { BRUSHED_ROOM: '' }) }; }
  if (m.defines && 'BAKED_SHADE' in m.defines) n.defines.BAKED_SHADE = '';      // the shade between the parts (kit/baked.js) is no light of its own
  delete n.onBeforeCompile; delete n.customProgramCacheKey;
  if (kind.kept) { n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; Object.assign(n.defines, m.defines); }
  const finish = m.userData.finish;      // a pattern of scratches (kit/finishes.js) is a shape: it stays, and the room is read along it
  if (kind.own && finish && finish.hook) { n.onBeforeCompile = finish.hook; n.customProgramCacheKey = () => finish.key; Object.assign(n.defines, m.defines, { BRUSHED_ROOM: '' }); }
  n.emissive.setScalar(0);
  if (kind.steel || kind.gold || body && kind.pale) n.color.copy(STEEL);
  if (kind.own && kind.polished) n.roughness = POLISHED;
  if (kind.own && kind.grained) { n.roughness = BRUSHED; n.anisotropy = STREAK; }
  if (kind.titanium) { n.roughness = TITANIUM.roughness; n.anisotropy = TITANIUM.streak; } else if (kind.grained) n.anisotropy = Math.min(n.anisotropy, STREAK);
  if (kind.gold) gild(n, kind.gold);
  if (m.userData.grooves) groove(n, m.userData.grooves);
  const made = `${m.version} ${kind.key} ${m.userData.grooves || 0}`; if (n.madeOf !== made) { n.madeOf = made; n.needsUpdate = true; }
  return n;
}
/** The watch's own material of one put on here, or undefined. */
export const originalOf = (m) => originals.get(m);

// The parts the rule reaches, by the names in their path: the case and the bracelet, the hands and what is applied to the dial.
// A part inside the watch is left alone, unless its material says userData.steel.
const BAND = /bracelet|band|clasp|buckle|strap|link|lug ?bar|spring/i, STONE = /^(stones?|diamonds?|gems?|cabochon)$/i;
const INSIDE = /dial(?!.*(hand|marker|index|indice|numeral|applied))|date|movement|rotor|lume|rehaut|inner wall|flange|calib|balance|wheel|bridge|screw|jewel|disc|moon|counter|pointer|letter|crown cap/i;

const HANDS = /hand|marker|index|indice|numeral|applied/i;      // rhodium is paler than steel, so these keep their tone

/** Puts the plain metals on a watch's parts, or on several watches'. Returns { metals: Set of the materials that take the room as metal, off() }. */
export function putOn(group) {
  const undo = [], metals = new Set();
  const path = (o) => { const p = []; for (; o && o !== group; o = o.parent) if (o.name) p.unshift(o.name); return p.join('/'); };
  group.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const name = path(o), band = BAND.test(name);
    if (STONE.test(o.name) && !/bracelet|band/.test(o.name) || !band && INSIDE.test(name) && !(o.material.userData && o.material.userData.steel)) return;
    const was = o.material, body = !HANDS.test(name), now = Array.isArray(was) ? was.map((m) => plain(m, body)) : plain(was, body);
    if (Array.isArray(was) ? now.some((m, i) => m !== was[i]) : now !== was) { o.material = now; undo.push(() => { if (o.material === now) o.material = was; }); }
    for (const m of [].concat(now)) if (isMetal(m)) metals.add(m);
  });
  return { metals, off() { for (const back of undo) back(); } };
}
/** How much of the room a metal mirrors. A tag's own strength was set for the watch's own room, so it is not read here. */
export const strengthOf = (m) => (m.anisotropy > 0.1 ? 0.8 : m.roughness < 0.2 || (m.userData.sparkle && m.userData.sparkle.room === 'sharp') ? 1 : 0.56);
