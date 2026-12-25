// The Happy Sport 33's dial: a satin plate with a guilloche disc let in behind a narrow border, or a plate of mother-of-pearl (pearl, turquoise),
// the print, and twelve hours of solid metal: XII, III, VI, IX and eight waisted batons between them.
// Outlines and lettering: marks.js. Painting, the guilloche's figures, the picture other parts mirror: dial-paint.js.
//   heights D.dialUnder, D.dialZ, D.markTop [E]; border of the disc: from 7.42 out to 7.6 it rises to a small step up to the plate [R] 278608-3002_01
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, planarUV, polyArea, insetPoly, DEG } from '../../kit/geo.js';
import { PEARL_SHINE, pearlTexture } from '../../kit/pearl.js';
import { D } from './dims.js';
import { AXES, EDGE as cutEdge, FALLS, SENT, satin } from './dial-light.js';
import { BATON, NUMERALS } from './marks.js';
import { HALF, RIDGE, colourMap, grain, guilloche, seenMap } from './dial-paint.js';

// ground: the colour the maker's front picture shows, sRGB, median of twelve places [R]; script and track: the inks, [R] each version's own picture;
// the track is black on the silver dials but blue on 278608-4001 (and on 275378-5011, which shares its dial with the other rose ones here).
// word: the middle
// of the script and its size: on the two shell dials it stands 0.5 higher. play: how much each cloud of the shell shines by itself as the watch turns [E]
const LOOK = {
  silver: { ground: '#e3e3e2', script: '#1f2452', track: '#2b2b2c', word: [0, 4.23] },
  ivory: { ground: '#dedac0', script: '#2d2c29', track: '#2b2b2b', word: [0, 4.23] },
  pearl: { ground: '#e2e3ea', script: '#0a1130', track: '#121a3a', word: [-0.01, 4.73], shell: 'pearl', play: 0.35 },
  turquoise: { ground: '#aaccd7', script: '#2e2722', track: '#35343a', word: [-0.04, 4.55, 1.055], shell: 'turquoise', play: 0.7 },
};
/** Where one version's ink differs from the others with its dial, [R] each version's own front picture. index.js's INKED names the same ones. */
const INK = { '278608-4001': { track: '#192740' }, '275378-5011': { track: '#192740' }, '278608-6001': { script: '#333336' } };
const STEP = 0.03, FALL = 0.032, EDGE = 7.6, RIM = 7.42;        // NOT IN DIMS: discR 7.5 lies between the two; [E] the step down to the border, and its fall inward; [R] its outer and inner edge

const LEAN = 0.006;        // [E] the tops lean outward by this much a mm, 3.3 degrees in all: Chopard's differ in tone from hour to hour, in a soft run
/** A solid piece: walls, a round edge and a flat top. Its sides are smooth where the outline is, and creased at its corners. */
function solid(outline, z0, z1, deg = 0, b = 0.018) {
  let p = outline.map((q) => [q[0], q[1]]); if (polyArea(p) < 0) p.reverse();
  const n = p.length, P = [], N = [], dir = p.map((q, i) => { const o = p[(i + 1) % n], l = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1; return [(o[1] - q[1]) / l, (q[0] - o[0]) / l]; });
  const mean = (u, v) => { const l = Math.hypot(u[0] + v[0], u[1] + v[1]) || 1; return u[0] * v[0] + u[1] * v[1] > 0.8 ? [(u[0] + v[0]) / l, (u[1] + v[1]) / l] : null; };
  const rows = [[0, z0, 0], [0, z1 - b, 0], [b * 0.29, z1 - b * 0.29, 45], [b, z1, 90]].map(([d, z, a]) => ({ line: d ? insetPoly(p, d) : p, z, c: Math.cos(a * DEG), s: Math.sin(a * DEG) }));
  const put = (v, h) => { P.push(...v); N.push(...h); };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, here = dir[i], a = mean(dir[(i + n - 1) % n], here) || here, e = mean(here, dir[j]) || here;
    for (let k = 1; k < rows.length; k++) {
      const u = rows[k - 1], v = rows[k], q = (r, w, m) => [[...r.line[w], r.z], [m[0] * r.c, m[1] * r.c, r.s]], c = [q(u, i, a), q(u, j, e), q(v, j, e), q(v, i, a)];
      for (const t of [0, 1, 2, 0, 2, 3]) put(...c[t]);
    }
  }
  const top = rows[3].line;
  for (const f of THREE.ShapeUtils.triangulateShape(top.map((q) => new THREE.Vector2(q[0], q[1])), [])) {
    const [A, B, C] = f.map((i) => top[i]), up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    for (const q of up ? [A, B, C] : [A, C, B]) { const l = Math.hypot(LEAN * q[0], LEAN * q[1], 1); put([q[0], q[1], z1], [LEAN * q[0] / l, LEAN * q[1] / l, 1 / l]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  return g.rotateZ(-deg * DEG);
}
const marks = (b) => merge([...NUMERALS.map((m) => solid(m.line, D.dialZ - 0.2, D.markTop, 0, b)), ...[1, 2, 4, 5, 7, 8, 10, 11].map((h) => solid(BATON, D.dialZ - 0.2, D.markTop, h * 30, b))]);

// LIGHT ON THE DIAL. The map is what the maker's picture shows from in front, so the shader sends that colour, times two things:
//   how much light falls there (dial-light.js);
//   and what a face mirrors: gleam(), a satin's soft view of the room by the way a mirrored ray goes, in the watch's axes, so that light and dark
//   run over the ridges as the watch turns. [R] fitted to both faces of the ridges at 24 places round 278608-3002_01: light straight on and up
//   to 12, dark 15 to 35 degrees to either side. Beyond that picture's reach it goes on light and dark by turns [E].
// The two faces of a ridge are lit apart and mixed by how much of each a dot covers, which the relief's own mip levels tell: no moire at any size.
const n2 = (v) => v.toFixed(4), sine = (k) => k / Math.hypot(1, k), SLOPE = [RIDGE.narrow, RIDGE.wide].map((w) => RIDGE.tilt * 1.5 / w);
const GLSL = `
${AXES[0]}${SENT}
float gleam( vec3 eye, vec3 n ) {
  vec3 d = reflect( - eye, n ); vec2 a = d.xy / max( length( d.xy ), 1e-4 ) * degrees( acos( clamp( d.z, -1.0, 1.0 ) ) );
  float side = abs( a.x ), dark = side < 22.0 ? smoothstep( 4.0, 20.0, side ) : 0.5 + 0.5 * cos( ( side - 22.0 ) * 0.105 );
  return 1.03 - 0.42 * dark * ( 1.0 - smoothstep( 14.0, 34.0, a.y - 0.35 * a.x ) );
}`;
function seenAs(m, key, { ridges = false, shell = null, play = 0 } = {}) {
  m.onBeforeCompile = (s) => {
    if (shell) s.uniforms.uPearl = { value: shell };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${AXES[0]}`).replace('#include <begin_vertex>', `#include <begin_vertex>${AXES[1]}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${GLSL}${shell ? `uniform sampler2D uPearl;\n${PEARL_SHINE}` : ''}`).replace('#include <opaque_fragment>', `{
      mat3 own = mat3( vX, vY, cross( vX, vY ) );
      vec3 eye = normalize( vViewPosition ) * own, up = vec3( 0.0, 0.0, 1.0 ), face = normalize( nonPerturbedNormal * own );
      float flatly = gleam( eye, up ), tone = 1.0 + 0.2 * ( flatly - 1.03 ) + gleam( eye, face ) - flatly;
      ${ridges ? `float r = length( vAt.xy ), lean = radians( 4.95 * r - 1.9 ); vec2 out1 = vAt.xy / max( r, 1e-3 ), on = vec2( out1.y, - out1.x ), across = cos( lean ) * on - sin( lean ) * out1;
      vec4 map1 = texture2D( normalMap, vNormalMapUv ); vec2 cut = ( map1.xy * 2.0 - 1.0 - map1.a * out1 * ${n2(sine(RIDGE.chamfer))} ) / max( 1.0 - map1.a, 0.05 );
      float narrow = clamp( ( dot( cut, across ) + ${n2(sine(SLOPE[1]))} ) / ${n2(sine(SLOPE[0]) + sine(SLOPE[1]))}, 0.0, 1.0 );
      float faces = mix( gleam( eye, normalize( vec3( - across * ${n2(SLOPE[1])}, 1.0 ) ) ), gleam( eye, normalize( vec3( across * ${n2(SLOPE[0])}, 1.0 ) ) ), narrow );
      tone = mix( faces, gleam( eye, normalize( vec3( out1 * ${n2(RIDGE.chamfer)}, 1.0 ) ) ), map1.a );` : ''}
      ${shell ? `tone *= mix( 1.0, pearlShine( texture2D( uPearl, vMapUv ).rgb, eye.xy ), ${n2(play)} );` : ''}${FALLS}
      // in the shade a coloured ground is deeper in colour as well, [R] on the ivory ridges
      float most = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ); vec3 hue = pow( diffuseColor.rgb / max( most, 1e-3 ), vec3( mix( 1.0, mix( 2.1, 1.0, smoothstep( 0.6, 1.0, tone ) ), smoothstep( 0.2, 0.5, most ) ) ) );
      outgoingLight = sent( hue * most * tone ) * here + min( dot( totalSpecular, EYE ), 0.06 ) * most;
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `happy sport dial ${key}`;
  return m;
}

export function buildDial({ F, metals, model, renderer }) {
  const group = new THREE.Group(), look = { ...LOOK[model.dial], ...INK[model.ref] }, trim = metals(model).trim, z = D.dialZ, free = []; group.name = 'dial';
  const keep = (t) => { free.push(t); return t; }, aniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 1, map = keep(colourMap(look, aniso, Math.min(4096, renderer ? renderer.capabilities.maxTextureSize : 4096)));      // phones get less: kit/quality.js
  const add = (g, m, name, casts = false) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = casts; o.receiveShadow = true; group.add(o); return o; };
  const plate = (runs) => planarUV(lathe(runs, { segs: 180 }), HALF);

  const kind = { map, metalness: 0, roughness: look.shell ? 0.3 : 0.45 }, soft = (m) => { m.userData.sparkle = { room: 'soft', strength: 1 }; return keep(m); };

  if (look.shell) {
    const m = soft(new THREE.MeshPhysicalMaterial(kind)), shell = keep(pearlTexture(3012));
    add(plate([[[D.dialR, D.dialUnder], [D.dialR, z]], [[D.dialR, z], [0.2, z]]]), seenAs(m, `shell ${look.play}`, { shell, play: look.play }), 'dial plate');
  } else {
    const ground = soft(new THREE.MeshPhysicalMaterial({ ...kind, normalMap: keep(grain(aniso)) })), cut = soft(new THREE.MeshPhysicalMaterial({ ...kind, normalMap: keep(guilloche(aniso)) })); ground.normalScale.set(0.4, 0.4);
    add(plate([[[D.dialR, D.dialUnder], [D.dialR, z]], [[D.dialR, z], [EDGE, z]], [[EDGE, z], [EDGE - 0.02, z - 0.007], [EDGE - 0.035, z - STEP]], [[EDGE - 0.035, z - STEP], [RIM - 0.01, z - STEP - FALL]]]), seenAs(ground, 'ground'), 'dial plate');
    add(plate([[[RIM, z - STEP - FALL], [0.2, z - STEP - FALL]]]), seenAs(cut, 'ridges', { ridges: true }), 'guilloche');
  }
  add(marks(cutEdge(trim.hand) || 0.018), keep(satin(F, trim.hand).m), 'numerals', true);

  const seen = keep(seenMap(look, map.image, `#${trim.hand.color.getHexString()}`));
  if (F.dialSeen) { F.dialSeen.map.value = seen; F.dialSeen.half.value = HALF; }
  return { group, dispose() { if (F.dialSeen && F.dialSeen.map.value === seen) F.dialSeen.map.value = null; for (const t of free) t.dispose(); } };
}
export default { buildDial };
