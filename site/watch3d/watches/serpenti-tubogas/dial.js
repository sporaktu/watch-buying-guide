// The dial of the Serpenti Tubogas: a flat opaline plate with a sunburst of pressed rays, the name on its raised bar, and applied markers.
// The rays are worked out in the plate's own shader from the angle round the hands' axis, so they stay sharp at any distance.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate, roundPoly, merge } from '../../kit/geo.js';
import { D, dropAt, lipZ } from './dims.js';
import { BAR, printing } from './dial-print.js';
import { lights } from './finish.js';

// Everything that differs from dial to dial. ground: the plate; room: how much of the display case's light it takes; sheen: what a lit ray adds and a shaded one takes away; ink: the print.
// marks: how light steel markers are at 6 and at 12 (gold ones are nearly even); bar: whether the name stands on a bar; gold: the name in the trim's metal. Read off 101817, 102824, 102123, 103708, 102790, 103070, 103903.
const DIALS = {
  silver: { ground: 0xb0b1b2, sheen: [0.15, 0.15, 0.152], rough: 0.5, room: 1.25, ink: 0x101114, bar: true, marks: [0.62, 1.1] },
  white: { ground: 0xbdbdbb, sheen: [0.14, 0.14, 0.139], rough: 0.5, room: 1.25, ink: 0x101114, bar: true },
  black: { ground: 0x15161e, sheen: [0.05, 0.055, 0.066], rough: 0.46, ink: 0xe9eef2, bar: true },
  green: { ground: 0x0b4a36, sheen: [0.003, 0.055, 0.033], rough: 0.4, ink: 0xe6e8e6, bar: false },
  brown: { ground: 0x4b2115, sheen: [0.066, 0.017, 0.009], rough: 0.42, ink: 0xd9b18f, bar: false, gold: true },
};
const RAYS = 120;                            // [R] counts of 117 to 123 where the rays are clear
const LEAN = 0.3;                            // a ray's flank leans 17 degrees  [E]

// Markers: outlines on the dial, [x, y, corner radius]. The mean of the fronts of 102123 and 101817, which look at the dial from slightly
// different sides; the batons are the mean of both halves too, whose small differences change sign from one picture to the other.  [R]
const TALL = 0.3, BEVEL = 0.05, SOFT = 0.08;
const ROMAN = [
  [[-2.48, 14.6], [-1.73, 15.05], [-1.41, 14.05, 0.03], [-1.07, 15.3], [-0.32, 15.38], [-0.97, 12.33], [-0.47, 9.62], [-1.23, 9.25], [-1.38, 10.0, 0.03], [-1.47, 9.0], [-2.44, 7.82, 0.06], [-1.87, 12.18]],
  [[0.05, 15.33], [0.87, 15.2], [0.95, 9.32], [0.14, 9.67]],
  [[1.2, 15.05], [2.06, 14.62], [2.14, 7.87, 0.06], [1.29, 8.97]],
  [[-1.9, -5.8], [-1.08, -5.86], [-0.84, -8.28, 0.03], [-0.65, -5.88], [0.12, -5.9], [-0.45, -12.05], [-1.32, -12.05]],
  [[0.75, -5.87], [1.6, -5.78], [1.61, -12.05], [0.73, -12.05]],
];
const BATONS = [
  [[3.28, 6.0], [3.54, 5.44], [5.91, 8.82], [5.4, 9.78]],
  [[4.36, 2.65], [4.5, 2.15], [7.69, 3.68], [7.47, 4.62]],
  [[4.68, 0.24], [4.72, -0.34], [8.35, -0.5], [8.27, 0.4]],
  [[4.74, -2.4], [4.64, -3.04], [8.4, -5.5], [8.48, -4.28]],
  [[3.41, -5.3], [2.91, -5.6], [5.51, -10.82], [6.57, -10.17]],
];
export const MARKERS = [...ROMAN, ...BATONS, ...BATONS.map(b => b.map(([x, y, r]) => [-x, y, r]))];
const markerGeo = (z) => merge(MARKERS.map(m => bevelPlate(roundPoly(m, SOFT, 4), z - 0.05, z + TALL, BEVEL, { under: false })));

const f = (v) => v.toFixed(4);
/** Puts code before or after a shader line; a line three.js no longer has goes to the warnings. */
const patch = (report, src, at, code) => { if (!src.includes(at)) { report.warnings.push(`dial: the shader has no ${at}`); return src; } return src.replace(at, code); };

// nObj: the pressed surface's normal in the watch's axes. Two flat flanks a ray; relief dies out near the axis, and where a ray is
// finer than about two pixels. The lit flank adds the sheen and the other loses it, as a lamp up and to the left would do, by the light there is.
function plateMaterial(look, report, rays) {
  const m = new THREE.MeshPhysicalMaterial({ color: look.ground, metalness: 0, roughness: look.rough, specularIntensity: 0.7 });
  if (look.room) m.userData.sparkle = { strength: look.room };      // a pale plate goes grey in the display case, whose room is dark
  m.onBeforeCompile = (s) => {
    s.vertexShader = patch(report, s.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vDial;\nvarying vec3 vFrom;\nvarying vec3 vLie;');
    s.vertexShader = patch(report, s.vertexShader, '#include <project_vertex>', '#include <project_vertex>\nvDial = position; vLie = normal; vFrom = ( inverse( modelViewMatrix ) * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;');
    let q = patch(report, s.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vDial;\nvarying vec3 vFrom;\nvarying vec3 vLie;\nuniform mat3 normalMatrix;');
    q = patch(report, q, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 nObj = normalize( vLie );
      ${rays ? `{ float r = max( length( vDial.xy ), 1e-3 ), w = sin( atan( vDial.y, vDial.x ) * ${f(RAYS)} );
        float dots = 6.28319 * r / ${f(RAYS)} / max( length( fwidth( vDial.xy ) ), 1e-6 );
        float deep = smoothstep( 0.5, 3.2, r ) * smoothstep( 1.6, 3.6, dots );
        nObj = normalize( vec3( vec2( - vDial.y, vDial.x ) / r * ( ${f(LEAN)} * deep * w / sqrt( w * w + 0.12 ) ), 1.0 ) ); }` : ''}
      normal = normalize( normalMatrix * nObj );`);
    q = patch(report, q, '#include <opaque_fragment>', `{
        const vec3 EYE = vec3( 0.2126, 0.7152, 0.0722 ), LAMP = vec3( -0.62, 0.55, 0.56 );
        vec3 look = normalize( vDial - vFrom );
        float gain = clamp( ( dot( reflect( look, nObj ), LAMP ) - dot( reflect( look, vec3( 0.0, 0.0, 1.0 ) ), LAMP ) ) * 2.0, -1.0, 1.0 );
        float level = min( 1.2, dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, EYE ) / max( dot( diffuseColor.rgb, EYE ), 1e-3 ) );
        outgoingLight = max( outgoingLight * 0.12, outgoingLight + vec3( ${look.sheen.map(f).join(', ')} ) * gain * level );
      }
      #include <opaque_fragment>`);
    s.fragmentShader = q;
  };
  m.customProgramCacheKey = () => `tubogas dial ${rays} ${look.sheen}`;
  return m;
}

// The flat tops mirror the bezel's wall where the mirrored line of sight meets it: the dark end with a straight edge in Bulgari's pictures.
// It is worked out from where the watch is seen, so it moves as the watch turns.
const waves = (list) => list.map((a, k) => `( ${f(a)} ) * cos( ${k}.0 * a )`).join(' + ');
/** The wall's upper edge as a sum of cosines of the angle round the drop, for the shader. */
const LIP = Array.from({ length: 7 }, (_, k) => { let s = 0; for (let i = 0; i < 360; i++) s += lipZ(i * Math.PI / 180) * Math.cos(k * i * Math.PI / 180); return s / (k ? 180 : 360); });
function markerMaterial(base, report, shade) {
  const m = base.clone();
  m.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r);
    s.vertexShader = patch(report, s.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vMark;\nvarying vec3 vFrom;\nvarying vec3 vWay;');
    s.vertexShader = patch(report, s.vertexShader, '#include <project_vertex>', '#include <project_vertex>\nvMark = position; vWay = normal; vFrom = ( inverse( modelViewMatrix ) * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;');
    s.fragmentShader = `varying vec3 vMark;\nvarying vec3 vFrom;\nvarying vec3 vWay;\n${patch(report, s.fragmentShader, '#include <opaque_fragment>', `{
        vec3 d = reflect( normalize( vMark - vFrom ), vec3( 0.0, 0.0, 1.0 ) );
        vec2 p = vMark.xy - vec2( ${f(D.C[0])}, ${f(D.C[1])} ); float a = atan( p.x, p.y );
        p += d.xy / max( d.z, 0.05 ) * ( ${waves(LIP)} - vMark.z ); a = atan( p.x, p.y );
        float hit = smoothstep( -0.03, 0.03, length( p ) - ( ${waves(D.OPENING)} ) ) * smoothstep( 0.9, 0.99, vWay.z );
        // lighter towards 12 and darker towards 6, and a dark line along the edges that look down and to the right
        outgoingLight *= mix( ${f(shade[0])}, ${f(shade[1])}, smoothstep( -13.0, 13.0, vMark.y ) );
        vec2 side = vWay.xy / max( length( vWay.xy ), 1e-3 ); outgoingLight *= mix( 1.0, 0.68 + 0.42 * dot( side, vec2( -0.5, 0.87 ) ), smoothstep( 0.98, 0.8, vWay.z ) );
        outgoingLight = mix( outgoingLight, outgoingLight * diffuseColor.rgb * 0.5, hit );
      }
      #include <opaque_fragment>`)}`;
  };
  m.customProgramCacheKey = () => `${base.customProgramCacheKey()} dial marker ${shade}`;
  return lights(m);
}

function buildDial({ model, trim, report }) {
  const group = new THREE.Group(); group.name = 'dial';
  let look = DIALS[model.dial]; if (!look) { report.warnings.push(`dial: no colour for "${model.dial}"`); look = DIALS.silver; }
  const metal = trim(model).edge, plate = plateMaterial(look, report, true), plain = plateMaterial(look, report, false), marks = markerMaterial(metal, report, model.metal === 'steel' && look.marks || [0.9, 1.08]);
  const ink = new THREE.MeshStandardMaterial({ color: look.ink, metalness: 0, roughness: 0.5 }), made = [plate, plain, marks, ink];
  const add = (geo, material, name, casts = false) => { const k = new THREE.Mesh(geo, material); k.name = name; k.castShadow = casts; k.receiveShadow = true; group.add(k); };

  const edge = new THREE.Shape(Array.from({ length: 200 }, (_, i) => new THREE.Vector2(...dropAt(D.OPENING, -i / 200 * Math.PI * 2, D.dialInset - 0.2))));
  const flat = new THREE.ShapeGeometry(edge); flat.translate(0, 0, D.dialZ);
  add(flat, plate, 'dial plate');
  if (look.bar) add(bevelPlate([[BAR.x0, BAR.y0], [BAR.x1, BAR.y0], [BAR.x1, BAR.y1], [BAR.x0, BAR.y1]], D.dialZ - 0.05, D.dialZ + BAR.top, 0.05), plain, 'name bar', true);
  add(markerGeo(D.dialZ), marks, 'markers', true);
  const { name, small } = printing({ zName: D.dialZ + (look.bar ? BAR.top : 0) + 0.025, zSmall: D.dialZ + 0.025, auto: !!model.auto });
  add(name, look.gold || model.auto ? metal : ink, 'name');
  add(small, ink, 'print');
  return { group, dispose() { for (const m of made) m.dispose(); } };
}
export default { buildDial };
