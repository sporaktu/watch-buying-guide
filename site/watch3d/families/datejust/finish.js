// This watch's own finishes, made once by index.js and handed to every part as F. The rest (M) is the kit's: brushed steel,
// darks, glass. Colours were judged against the maker's pictures; see the research file. What the polish mirrors: rooms.js.
import * as THREE from '../../vendor/three.module.js';
import { LIGHTS } from './rooms.js';
import { keepLight } from './caselight.js';

export const WHITE = '#f8f8f6';   // the lacquer: the maker's picture has it at 253, 253, 253 beside a page of 231, 231, 226
export const PRINT = '#141414';   // the print
// The maker's own night layer is one flat colour, 0, 158, 167. The kit adds a halo to it: at full strength the two clip to plain cyan.
export const LUME = { color: '#009ea7', strength: 0.5 };

/** The studio's lamps glint less on this material by day (they have to burn a mirror white before it reads as steel). */
export function calm(m, cut, key = '') {
  const before = m.onBeforeCompile, k = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n  reflectedLight.directSpecular *= ${(1 - cut).toFixed(3)};`);
  };
  m.customProgramCacheKey = () => `${k}|dj41 calm ${cut}${key}`;
  return m;
}

/**
 * Gives a lume material the fine frosted grain the real one shows close up. It is worked out from the shape's own
 * coordinates, so it needs no picture and moves with a hand, and it fades out before it is finer than a screen dot.
 */
function grain(material, depth) {
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGrain;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = position.xy;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vGrain;
      float speck(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
      float specks(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(speck(i), speck(i + vec2(1, 0)), f.x), mix(speck(i + vec2(0, 1)), speck(i + vec2(1, 1)), f.x), f.y);
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = (vGrain + 40.0) * 15.0; float seen = 1.0 - smoothstep(0.35, 0.9, max(length(dFdx(q)), length(dFdy(q))));
        diffuseColor.rgb *= 1.0 - ${depth.toFixed(3)} * seen * (0.65 * specks(q) + 0.35 * specks(q * 2.1)); }`);
  };
  material.customProgramCacheKey = () => `dj41 lume grain ${depth}`;
  return material;
}

// A hand is a roof with two faces. On the maker's picture one is always white and the other black, the white one toward 12, and
// that is what makes a white-gold hand readable on a white dial [R]. In the studio both faces mirror the same lamp for many hours
// of the day and the hand is lost. So here the two are made to differ: which is pale goes by the hand's own direction, and they
// change places when the watch is tipped some 35 degrees to 12 or to 6. A drawing aid, and not a thing in the room; night dims it.
const TWO_TONE = `
#ifdef USE_ENVMAP
  {
    vec2 handUp = vec2( - 0.34, 0.94 );
    vec3 handEye = inverseTransformDirection( normalize( vViewPosition ), viewMatrix );
    float handLit = vHandSide * ( dot( vHandAcross, handUp ) < 0.0 ? - 1.0 : 1.0 ) * cos( 2.7 * dot( handEye.xy, handUp ) );
    vec3 handLight = diffuseColor.rgb * envMapIntensity;
    vec3 handTone = mix( min( outgoingLight, 0.012 * handLight ), max( outgoingLight, handLight * 0.95 ), smoothstep( - 0.05, 0.05, handLit ) );
    outgoingLight = mix( outgoingLight, handTone, smoothstep( 0.6, 0.9, abs( vHandSide ) ) );
  }
#endif
#include <opaque_fragment>`;
function twoTone(m) {
  const vary = 'varying float vHandSide;\nvarying vec2 vHandAcross;\n';
  m.onBeforeCompile = (s) => {
    // A roof face leans 13 degrees to its side of the ridge, which runs along Y; flat tops (hubs) do not lean and keep the studio.
    s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vHandSide = normal.z > 0.9 ? clamp( normal.x / 0.22, - 1.0, 1.0 ) : 0.0;
      vHandAcross = ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xy;`);
    s.fragmentShader = vary + s.fragmentShader.replace('#include <opaque_fragment>', TWO_TONE);
  };
  m.customProgramCacheKey = () => 'dj41 two tone';
  return m;
}

// The fluted bezel: 148 flat faces, each one tone, white beside black nearly all the way round. A room baked into a map is too
// soft for that, so the stripes are drawn here from the direction a face mirrors. Two tables, for the faces on either side of a
// ridge: 144 tones each round the compass, 0 to z, read off Rolex's front picture of the 126334-0001 [R]. Seen from there (6.2 degrees
// below square on) every face has the tone it has on the picture; as the watch turns the stripes run through the faces, as they do on the real one.
// Like the two tones of the hands this is a drawing aid. It is as strong as the room: night dims it, the display case all but hides it.
const STRIPES = [
  'sttuuuu000077ggllzzzzzyyzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzyyxxww000000zzzzzzzzzzxxwwvvqqqkkee000033777aaxxzzzzzzzzzzzssff7722000000kkkqqrs',
  'bbccbbaaffwuuxxyyzzzzzyyzzg0000iizvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvssmcc0000000sshh000000ccjjjoonnnnmmllkkkkkjj000000iiiiiii00llqqqqssuunnaa',
];
/** The light that the stage's tone curve turns into this tone of the picture, 0 to 35. */
function lightFor(tone) {
  const c = Math.min(0.96, tone / 35), v = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  const x = v < 0.04 ? Math.sqrt(v / 6.25) : v + 0.04;
  return v <= 0.76 ? x : 0.0576 / (1 - v) + 0.56;
}
function striped(m) {
  const before = m.onBeforeCompile, k = m.customProgramCacheKey();
  const table = (name, s) => `const float ${name}[ ${s.length} ] = float[ ${s.length} ]( ${[...s].map((h) => lightFor(parseInt(h, 36)).toFixed(3)).join(', ')} );\n`;
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    // flute: 1 on the faces clockwise of a ridge, -1 on the others (fluted.js)
    sh.vertexShader = 'attribute float flute;\nvarying float vFlute;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlute = flute;');
    sh.fragmentShader = `varying float vFlute;\n${table('STRIPE_A', STRIPES[0])}${table('STRIPE_B', STRIPES[1])}
float stripe( int i ) { i = ( i + 144 ) % 144; return vFlute > 0.0 ? STRIPE_A[ i ] : STRIPE_B[ i ]; }\n` + sh.fragmentShader.replace('#include <opaque_fragment>', `
#ifdef USE_ENVMAP
  {
    vec3 seen = inverseTransformDirection( reflect( - normalize( vViewPosition ), normal ), viewMatrix );
    float at = degrees( atan( seen.y, seen.x ) ) / 2.5 + 144.0, f = fract( at ), soft = clamp( fwidth( at ), 0.02, 0.2 );
    int i = int( floor( at ) );
    float tone = mix( stripe( i ), stripe( i + 1 ), 0.5 * smoothstep( 1.0 - soft, 1.0, f ) );
    tone = mix( tone, stripe( i - 1 ), 0.5 - 0.5 * smoothstep( 0.0, soft, f ) );
    tone = mix( tone, 1.2, smoothstep( 0.8, 0.95, seen.z ) ) * mix( 0.45, 1.0, smoothstep( - 0.7, - 0.1, seen.z ) );
    outgoingLight = max( outgoingLight, vec3( tone * envMapIntensity ) );
  }
#endif
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${k}|dj41 stripes`;
  return m;
}

/** Makes the watch's own materials from the kit's. Call once per build; rooms are rooms.js's. */
export function makeFinish(M, rooms) {
  const F = {};
  const steel = (base, room, more = {}) => Object.assign(base.clone(), { envMap: room, envMapIntensity: 1, roughness: 0.035, ...more });
  const tint = (m, hex) => { m.color.set(hex); return m; };
  // The kit's brushed steel, lit by this watch's own soft room. M is this build's own copy, so it is changed in place, here and
  // before any part has used it.
  // The case and its back stand in one room, the bracelet's rows (M.brushedAO) in another.
  for (const [m, room] of [[M.brushed, rooms.brush], [M.brushedAO, rooms.links], [M.satin, rooms.brush]]) calm(Object.assign(tint(m, 0xd6d7d8), { envMap: room, envMapIntensity: 1 }), 0.85);
  // --- case and crown: polished lug tops and flanks, both in the case's room ---
  F.case = tint(steel(M.polished, rooms.case), 0xf0f1f2);
  F.caseAO = tint(steel(M.polishedAO, rooms.case), 0xf0f1f2);       // the same, with vertex colours as shading
  F.backAO = tint(steel(M.polishedAO, rooms.back), 0xf0f1f2);       // the case back's polished cone and gutters
  F.lensRoom = rooms.lens; F.bezelRoom = rooms.bezel;       // for parts that give a material of theirs one of these rooms
  F.crown = tint(steel(M.polished, rooms.crown), 0xe9eaeb);
  F.crownAO = tint(steel(M.polishedAO, rooms.crown), 0xe9eaeb);
  // --- the bezel's smooth ring ---
  F.bezel = calm(tint(steel(M.polished, rooms.bezel, { roughness: 0.03 }), 0xf0f1f2), 1);
  // --- the fluted ring of the two-metal watches ---
  F.flutes = striped(calm(steel(M.polished, rooms.flutes, { roughness: 0.03 }), 1));
  // --- the bracelet: polished centre row (tops), polished sides of the outer rows ---
  F.linkTop = calm(tint(steel(M.polishedAO, rooms.band, { roughness: 0.05 }), 0xeff0f1), 0.7);
  F.linkSide = tint(steel(M.polishedAO, rooms.side), 0xf0f1f2);
  // --- the clasp ---
  F.claspTop = calm(tint(steel(M.polishedAO, rooms.clasp, { roughness: 0.05 }), 0xeff0f1), 0.7);     // the cover's polished centre strip
  F.claspEdge = calm(steel(M.polishedAO, rooms.clasp, { roughness: 0.06 }), 0.6);    // edges and flanks of blades
  F.claspBlade = calm(Object.assign(M.satin.clone(), { envMap: rooms.clasp, envMapIntensity: 1.1 }), 0.9);   // faces of the blades, the core
  F.claspInside = calm(Object.assign(M.brushedAO.clone(), { envMap: rooms.clasp, envMapIntensity: 0.9 }), 0.9);  // the cover's brushed inside
  // --- the dial's side of things ---
  F.rehaut = tint(Object.assign(M.polished.clone(), { roughness: 0.16, envMapIntensity: 1.0 }), 0xd6d8da);
  // 18 ct white gold: the coronet and the marker frames.
  F.gold = tint(Object.assign(M.rhodium.clone(), { roughness: 0.06 }), 0xeceded);
  // The hands: roofs with the ridge along Y, each face leaning 13 degrees (normal.x = +-0.225), and the flat hubs and cap.
  F.hand = twoTone(tint(Object.assign(M.polished.clone(), { roughness: 0.06 }), 0xf2f2f2));
  F.hub = tint(Object.assign(M.polished.clone(), { roughness: 0.12 }), 0xe8e8e8);
  // Gloss lacquer: a white body under a thin clear mirror. dial.js puts its painted canvas on it as the map.
  F.lacquer = calm(new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.6, specularIntensity: 0.35, clearcoat: 0.35, clearcoatRoughness: 0.04, envMapIntensity: 0.6,
  }), 0.6);
  // Chromalight: white by day, blue at night. The only lume material on the watch.
  F.lume = grain(M.lume.clone(), 0.09);
  F.lume.color.set(0xedf1f3);
  F.lume.userData.lume = { ...LUME };
  // In the display case these two went all but black (caselight.js). They are steel in every metal the watch is sold in.
  keepLight(F.case, ...rooms.caseLight);       // the flanks and the lugs' bright edges
  keepLight(F.linkSide, LIGHTS.side, 'side');   // the sides of the links and of the clasp
  return F;
}

// The gold of a two-metal watch. Rolex's pictures of the smooth-bezel watches are one and the same render in each metal: grey
// for grey, a steel pixel becomes a gold one along a single curve (bezel, correlation 1.0). The blackest places stay all but grey
// (`dark`), and up to the middle greys gold is steel times `low`; from there it pales, and the brightest places are steel times `high`. `from`: where each channel starts to pale.
// [R] 126303-0009 and 126301-0001 against 126300-0005 at 3840 pixels; white gold, 126334-0001's flutes against its own steel.
const GOLD = {
  white: { dark: [1.0, 0.99, 0.98], low: [1.04, 0.985, 0.97], high: [1.0, 0.985, 0.985], from: [0.2, 0.2, 0.2] },
  yellow: { dark: [0.98, 0.89, 0.77], low: [1.65, 1.07, 0.49], high: [1.06, 0.97, 0.73], from: [0.2, 0.2, 0.5] },
  everose: { dark: [1.06, 0.96, 0.9], low: [1.85, 0.92, 0.55], high: [1.05, 0.97, 0.93], from: [0.2, 0.2, 0.1] },
};
/** A copy of a material with what was written into its shader, which clone() leaves out. */
export function twin(from) {
  const m = from.clone();
  m.onBeforeCompile = from.onBeforeCompile; m.customProgramCacheKey = from.customProgramCacheKey;
  return m;
}
const vec3 = (a) => `vec3(${a.map((v) => v.toFixed(3)).join(', ')})`;
/** Turns a steel material into gold. `bright`: its brightest places, if not the metal's own. `own`: another family's curve, as a row of GOLD. */
export function golden(m, metal, bright, own) {
  const curve = own || GOLD[metal], { dark, low, from } = curve, high = bright || curve.high, before = m.onBeforeCompile, k = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{
      float steelL = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
      outgoingLight *= mix(mix(${vec3(dark)}, ${vec3(low)}, smoothstep(0.03, 0.14, steelL)), ${vec3(high)}, smoothstep(${vec3(from)}, vec3(1.0), vec3(steelL)));
    }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (own ? `${k}|gold ${[dark, low, high, from].join(' ')}` : `${k}|dj41 ${metal}${bright || ''}`);
  return m;
}
// The solid gold watches, and the gold each is made of. Everything on them is gold, down to the links and the blades of the clasp.
const SOLID = { gold: 'yellow', rose: 'everose' };
/** The colour of a version's gold parts: its material, or the gold a solid gold watch is made of. */
export const toneOf = (material) => SOLID[material] || material;
const ALL = ['case', 'caseAO', 'backAO', 'bezel', 'flutes', 'crown', 'crownAO', 'linkTop', 'linkSide', 'claspTop', 'claspEdge', 'claspBlade', 'claspInside', 'gold', 'hand', 'hub'];
const ALL_KIT = ['brushed', 'brushedAO', 'satin'];      // of the kit's materials: the brushed faces
// What is gold in each: on white Rolesor only the bezel (crown and bracelet are steel; hands and markers are white gold on all steel ones).
const WORN = {
  white: ['bezel', 'flutes'],
  yellow: ['bezel', 'flutes', 'crown', 'crownAO', 'linkTop', 'claspTop', 'gold', 'hand', 'hub'],
  everose: ['bezel', 'flutes', 'crown', 'crownAO', 'linkTop', 'claspTop', 'gold', 'hand', 'hub'],
};
/**
 * The finishes for a watch in this metal: F itself for steel, otherwise F with its gold parts' materials in the metal's colour.
 * A solid gold watch (SOLID) has all of F in gold, and in G.M the kit's brushed steel M in gold too.
 * `golds`: by metal, this size's own curve, as a row of GOLD, where the maker's pictures of it show another.
 * `applied`: by metal, what the brightest places of the gold on the dial are times steel, for a size whose dial says so.
 */
export function inMetal(F, material, applied = {}, M = null, golds = {}) {
  const metal = toneOf(material), solid = metal !== material;
  if (!WORN[metal]) return F;
  const G = Object.create(F);
  G.made = (solid ? ALL : WORN[metal]).map((key) => {
    return (G[key] = golden(twin(F[key]), metal, key === 'gold' ? applied[metal] : null, golds[metal]));
  });
  if (solid && M) {
    G.solid = metal;
    G.M = Object.create(M);        // the parts of this version get these in place of the kit's (assemble.js)
    for (const key of ALL_KIT) G.made.push(G.M[key] = golden(twin(M[key]), metal, null, golds[metal]));
  }
  return G;
}
