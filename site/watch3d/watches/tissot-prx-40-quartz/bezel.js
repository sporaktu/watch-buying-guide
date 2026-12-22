// Everything above the mid-case outside the dial: the dark gap the bezel stands on, the round polished bezel with its wide bevel, the
// flat ring and the seal round the crystal, the flat sapphire, and the satin steel wall (the rehaut) between crystal and dial, which
// mirrors the dial's print. Radii are [R] off FRONT, heights off PROFILE (dims.js); the edges were read on Time+Tide's close picture.
import * as THREE from '../../vendor/three.module.js';
import { arc, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { shade } from './finish.js';
import { MODELS } from './models.js';
import { STROKES, drawMirrored, painted, paints, polish, steel } from './dial.js';

const SEGS = 288, DEG = Math.PI / 180;
// NOT IN DIMS: [R] the bevel is not a flat cone: on FRONT it runs from white at its inner edge to grey 163 at the outer, and Time+Tide's
// picture has a soft-edged light band along it. [E] It bends by this much from edge to edge.
const CROWN = 24 * DEG;
const SEAL = D.glassR + 0.06;               // NOT IN DIMS: [R] FRONT, Time+Tide: a thin dark line between the crystal and the steel ring
const WALL_TOP = D.glassUnder - 0.02;       // the rehaut's upper edge, just under the crystal

/** The bezel's section from the foot of the upright wall in to the crystal, as runs that meet in creases; small rounds between them catch the light. */
function section() {
  const [r0, z0, r1, z1] = [D.bezelR, D.bezelEdgeZ, D.bezelBevelR, D.bezelBevelZ], chord = Math.hypot(r0 - r1, z1 - z0), R = chord / 2 / Math.sin(CROWN / 2);
  const a0 = Math.atan2(r0 - r1, z1 - z0) - CROWN / 2;   // the face looks up from the horizon by a0 at its outer edge, a0 + CROWN at the inner
  const cx = r0 - R * Math.cos(a0), cz = z0 - R * Math.sin(a0), bevel = arc(cx, cz, R, a0, a0 + CROWN, 18);
  const round = (x, z, e, from, to) => arc(x, z, e, from, to, 5), foot = D.bezelGapZ, top = D.bezelTop, e = 0.05;
  const [bx, bz] = bevel[0], [ex, ez] = bevel[bevel.length - 1];
  return {
    outer: [
      [...round(r0 - e, foot + e, e, -Math.PI / 2, 0), [r0, bz - 0.06]],
      [[r0, bz - 0.06], [bx - 0.012, bz + 0.012]],                                                    // the lit edge between wall and bevel
      bevel.map(([x, z], i) => (i ? [x, z] : [bx - 0.012, bz + 0.012])),
      [[ex, ez], [ex - 0.03, ez + 0.015]],                                                            // and at the bevel's top
      [[ex - 0.03, ez + 0.015], [D.bezelFlatR1 + 0.03, top - 0.03]],                                  // the small upright step
    ],
    ring: [
      [[D.bezelFlatR1 + 0.03, top - 0.03], [D.bezelFlatR1, top]],
      [[D.bezelFlatR1, top], [D.bezelFlatR0 + 0.1, top]],
      [[D.bezelFlatR0 + 0.1, top], ...round(D.bezelFlatR0 + 0.09, top - 0.09, 0.09, Math.PI / 2, Math.PI), [D.bezelFlatR0, D.glassUnder]],   // the rounded inner edge: a bright line on Time+Tide's picture
    ],
  };
}

// The bevel. FRONT has it white along its inner half and 160 to 200 along the outer, Time+Tide's picture bright steel with a dark window mirrored
// in it, hard-edged. The head's room alone gave an even mid grey from the front. A STATED TRICK: by day what the bevel mirrors in
// front of the watch is lifted, and one dark card, crisp above and below and soft at its ends, is hung low at the left. The display case has lamps enough of its own.
const BEVEL = `{
    vec3 to = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
    float round = abs(atan(to.x, to.y) + 2.36);
    float card = (1.0 - smoothstep(0.08, 0.34, round)) * smoothstep(0.08, 0.125, to.z) * (1.0 - smoothstep(0.42, 0.56, to.z));
    float up = mix(1.7, 2.7, smoothstep(-0.14, 0.14, to.z)) + 0.7 * smoothstep(0.1, 0.42, to.z);
    up = mix(up, 2.0, smoothstep(0.5, 0.88, to.z));   // seen from the side it mirrors what stands straight in front: 190 to 210 on PROFILE, not white
    outgoingLight *= mix(up * (1.0 - 0.8 * card), 1.0, shop);
  }`;

/** The flat ring faces the reader, and a mirror that does so shows the dark behind the camera: charcoal on FRONT, black on Time+Tide's
 *  picture, light on CROWN from the side. The head's room is pale there for the bevel's sake, so this ring dims what stands straight
 *  over the dial. A STATED TRICK. */
const RING = `{
    vec3 up = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
    outgoingLight *= mix(0.1, mix(1.6, 1.0, shop), smoothstep(0.02, 0.45, length(up.xy)));
  }`;

/** The glass only adds a soft glint. What it mirrors is blurred and can never add more than `most`: the studio's great lamp stood in it as a hard-edged
 *  grey sheet over half the dial. In the display case the lamps glide over it at a twenty-fifth, as over every crystal there. */
function glint(source, most) {
  const m = source.clone();
  m.roughness = 0.3; m.userData.sparkle = { room: 'sharp', strength: 0.04 };
  shade(m, 'glint-lamps', '  reflectedLight.directSpecular *= 0.05;', { hook: '#include <lights_fragment_end>' });
  // colourless, or the glass gives the black dial a blue cast; three adds up the mirrored room in lights_fragment_end, so this comes after it
  return shade(m, `glint${most}`, `  reflectedLight.indirectSpecular = vec3(${most.toFixed(4)} * (1.0 - exp(-dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722)) / ${most.toFixed(4)})));`, { hook: '#include <aomap_fragment>' });
}

// The rehaut takes the dial's colour. NOT IN DIMS or MODELS: [R] each front picture, every thirty degrees: ends at 12 and 6, sides at 3 and 9, then the
// mirrored markers and the mirrored print; narrow: how closely the sides keep to 3 and 9. The mirrored ticks run from 15.67 to 16.3 for the dial's 14.95 to 14.3, longer and lower than a plain mirror on this slope
// would show them, so the mirror line starts DEEPER and leans in by LEAN. A STATED TRICK, with the whole wall painted.
const REHAUT = {
  blue: { ends: [127, 142, 156], sides: [64, 84, 103], mark: [166, 170, 170], print: [156, 165, 171], narrow: 1 },
  black: { ends: [7, 7, 8], sides: [43, 44, 43], mark: [96, 96, 94], print: [114, 112, 111], narrow: 5 },
  green: { ends: [168, 217, 199], sides: [151, 207, 186], mark: [172, 222, 204], print: [90, 146, 125], narrow: 1.6 },
  purple: { ends: [147, 74, 133], sides: [92, 40, 87], mark: [150, 100, 138], print: [152, 97, 143], narrow: 3 },
  red: { ends: [217, 157, 145], sides: [181, 118, 105], mark: [226, 199, 192], print: [233, 203, 189], narrow: 2 },
};
const SKY = [204, 207, 210], DUSK = [58, 63, 72];
const DEEPER = 0.66, LEAN = 0.827;
const HALF = 15.6;                          // half the width of the mirrored drawing, mm

function rehautMaterial(M, renderer) {
  const c = document.createElement('canvas'), size = Math.min(2048, renderer.capabilities.maxTextureSize), k = size / (2 * HALF);
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, size, size);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  drawMirrored(x);
  const plan = new THREE.CanvasTexture(c);
  plan.colorSpace = THREE.NoColorSpace; plan.anisotropy = M.maxAniso;
  const f = (v) => v.toFixed(4), colours = paints(['uEnds', 'uSides', 'uMark', 'uPrint', 'uSky', 'uDusk']), narrow = { value: 1 };
  colours.set({ uSky: SKY, uDusk: DUSK });
  const m = painted('rehaut', `
      vec3 ray = reflect( - eye, face );
      vec2 hit = vAt.xy + ray.xy * ${f(LEAN)} * ( vAt.z - ${f(D.dialZ)} + ${f(DEEPER)} ) / max( - ray.z, 0.05 );
      vec2 seen = texture2D( uPlan, 0.5 + clamp( hit / ${f(2 * HALF)}, - 0.499, 0.499 ) ).rg * 0.92 * smoothstep( - 0.2, - 0.5, ray.z );   // at a flat angle the print would smear out
      vec3 low = mix( uEnds, uSides, pow( wedge( vAt.xy, eye, 0.0 ), uNarrow ) ) * ( 1.0 - 0.18 * smoothstep( 15.7, 16.4, length( vAt.xy ) ) );
      vec3 high = mix( uDusk, uSky, clamp( 0.45 + 0.4 * ray.y + 0.5 * ray.z, 0.0, 1.0 ) );       // what it mirrors past the dial: a room lit from above
      float down = smoothstep( 0.02, - 0.22, ray.z );
      low = mix( mix( low, uMark, seen.g ), uPrint, seen.r );
      paint = mix( high, low, down ) * ( 1.0 + 0.22 * strokes( vAt.xy, 0.045, 0.6, length( fwidth( vAt.xy ) ) * 0.7071 ) );   // [R] Time+Tide: finely brushed up its slope
      paint *= mix( 0.35, 1.0, smoothstep( 15.58, 15.68, length( vAt.xy ) ) );                    // its foot stands in shadow`,
  { head: `${STROKES}\nuniform float uNarrow; uniform sampler2D uPlan; uniform vec3 uEnds; uniform vec3 uSides; uniform vec3 uMark; uniform vec3 uPrint; uniform vec3 uSky; uniform vec3 uDusk;`, uniforms: { uPlan: { value: plan }, uNarrow: narrow, ...colours.u } });
  const wear = (row) => { const c = REHAUT[row.dial] || REHAUT.blue; narrow.value = c.narrow; colours.set({ uEnds: c.ends, uSides: c.sides, uMark: c.mark, uPrint: c.print }); };
  return { material: m, plan, wear };
}

export async function buildBezel({ M, F, renderer, model }) {
  const group = new THREE.Group(), { outer, ring } = section(), own = [], mine = (m) => { own.push(m); return m; };
  const add = (to, geo, mat, name, order = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.receiveShadow = !order; to.add(m); };
  const g = D.bezelGapR, seat = D.glassUnder;
  // the dark the bezel stands on: a wall set back under it, and its own underside
  add(group, lathe([[[g, D.caseTop - 0.4], [g, D.bezelGapZ + 0.02]], [[g - 0.02, D.bezelGapZ + 0.01], [D.bezelR - 0.05, D.bezelGapZ + 0.01]]], { segs: 160 }), F.gap, 'bezel gap');
  const step = D.bezelBevelZ + 0.02;
  add(group, lathe(outer, { segs: SEGS, shade: (r, z) => (z > step && r < D.bezelBevelR - 0.02 ? 0.3 : 1) }), mine(steel(F.mirrorAO, 'bevel', BEVEL)), 'bezel');
  add(group, lathe(ring, { segs: SEGS }), mine(steel(F.mirror, 'ring', RING)), 'bezel ring');
  add(group, lathe([[[D.bezelFlatR0 + 0.02, D.bezelTop - 0.2], [D.glassR - 0.02, D.bezelTop - 0.2]], [[SEAL, seat], [D.rehautR1 + 0.12, seat]]], { segs: 160 }), F.gap, 'crystal seal gasket');

  const { material, plan, wear } = rehautMaterial(M, renderer); own.push(material, plan); wear(model || MODELS[0]);
  const lean = (D.rehautR1 - D.rehautR0) / (WALL_TOP - D.dialZ), foot = D.dialZ - 0.18;
  add(group, lathe([[[D.rehautR1, WALL_TOP], [D.rehautR0 - lean * 0.18, foot]]], { segs: SEGS }), material, 'rehaut');
  add(group, lathe([[[D.rehautR1 + 0.16, WALL_TOP], [D.rehautR1, WALL_TOP]]], { segs: SEGS }), mine(polish(F)), 'rehaut lip');

  // the sapphire: flat, with a small bevel that shows as a bright line; the glass itself only adds a soft glint
  const crystal = new THREE.Group(), R = D.glassR, B = D.glassBevel, T = D.glassTop;
  crystal.name = 'crystal'; group.add(crystal);
  const bevel = new THREE.MeshPhysicalMaterial({ color: 0xdfe5e8, metalness: 0, roughness: 0.14, transparent: true, opacity: 0.22, depthWrite: false });
  bevel.userData.sparkle = { room: 'sharp', strength: 0.35 }; own.push(bevel);
  add(crystal, lathe([[[R, D.bezelTop - 0.25], [R, T - B]], [[R, T - B], [R - B, T - 0.01]]], { segs: SEGS }), bevel, 'crystal edge', 18);
  add(crystal, lathe([[[0, D.glassUnder], [R - 0.15, D.glassUnder]].reverse()], { segs: 96 }), mine(glint(F.crystalInner, 0.003)), 'crystal underside', 19);
  add(crystal, lathe([[[R - B, T], [0, T]]], { segs: 160 }), mine(glint(F.crystal, 0.012)), 'crystal', 20);
  return { group, wear, dispose() { own.forEach(o => o.dispose()); } };
}
