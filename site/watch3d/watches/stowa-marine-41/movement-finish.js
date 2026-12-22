// The finishes of the Unitas 6498-1: kit/finishes.js where it has them, this watch's own (F) for what is polished, and three of
// its own: the wide stripes and the snailing as they are cut here, and the fine tooth of a blasted plate.
import * as THREE from '../../vendor/three.module.js';
import { TAU, rng } from '../../kit/geo.js';
import { makeFinishes } from '../../kit/finishes.js';
import { lifted } from './finish.js';

// One stripe seen close (press-monochrome-review-6.jpg): fine lines that lean about 30 degrees stand out in its upper half and die
// away into a plain, darker grey below. The whole stripe is a shallow hollow, so its sheen goes from light to dark across it.
const STRIPE = /* glsl */`
    float w = uFinP.x, rho = uFinP.y, v = ( p.y - uFinC.y ) / w, f = fract( v ), y = f * w + 0.03;
    float cs = ( rho - y ) / rho, sn = sqrt( max( 1e-4, 1.0 - cs * cs ) );
    float far = 1.0 - smoothstep( 0.22, 0.6, px / w ), up = smoothstep( 0.28, 0.62, f );
    float q = p.x - rho * sn + finHash( floor( v ) ) * 9.0;
    float pa = 0.11, pb = 0.27;          // how far apart the lines cross the level, mm
    vec2 a = finNoise( q / pa ) * ( 1.0 - smoothstep( 0.3, 0.8, px / ( pa * sn ) ) ), b = finNoise( q / pb + 31.0 ) * ( 1.0 - smoothstep( 0.3, 0.8, px / ( pb * sn ) ) );
    dir = vec2( cs, sn ); ani = far;
    grad = ( vec2( 0.0, ( 2.0 * f - 1.0 ) * uFinP.z ) + vec2( sn, -cs ) * ( a.y * 0.8 + b.y * 0.3 ) * up * uFinG.x ) * far;
    tone = ( 1.0 + ( a.x + b.x * 0.4 ) * up * uFinG.y ) * mix( 1.0, mix( uFinP.w, 1.0, up ), far );
`;
// Snailing as on the winding wheels there: every scratch is an arc, and the angle it makes with the circle grows from uFinP.z at
// radius uFinP.x to uFinP.w at uFinP.y. A lamp then shows as a bright arm that sweeps round between hub and rim.
const SNAIL = /* glsl */`
    float t = clamp( ( r - uFinP.x ) / ( uFinP.y - uFinP.x ), 0.0, 1.0 ), lean = mix( uFinP.z, uFinP.w, t );
    float ph = ( atan( d.y, d.x ) / 6.2831853 + log( sin( lean ) ) * 2.0 * ( uFinP.y - uFinP.x ) / ( ( uFinP.w - uFinP.z ) * ( uFinP.x + uFinP.y ) * 6.2831853 ) ) * 900.0;
    float per = 6.2831853 * r * sin( lean ) / 900.0;
    vec2 a = finNoiseRound( ph, 900.0 ) * ( 1.0 - smoothstep( 0.3, 0.8, px / per ) ), b = finNoiseRound( ph / 3.0, 300.0, 31.0 ) * ( 1.0 - smoothstep( 0.3, 0.8, px / ( per * 3.0 ) ) );
    dir = et * cos( lean ) - er * sin( lean );
    float arm = 5.0 * ( atan( d.y, d.x ) + lean );      // five shallow hollows wind round along the lamps' own path
    grad = ( er * cos( lean ) + et * sin( lean ) ) * ( a.y * 0.8 + b.y * 0.3 ) * uFinG.x + normalize( et / r + er * ( uFinP.w - uFinP.z ) / ( uFinP.y - uFinP.x ) ) * sin( arm ) * 0.1;
    tone = ( 1.0 + ( a.x + b.x * 0.35 ) * uFinG.y ) * ( 1.0 + 0.14 * cos( arm ) );
    ani = 1.0;
`;

/** One of the kit's finishes with the lines above in place of its own pattern (kind n in the kit's shader). */
function repattern(m, n, next, glsl, name) {
  const kit = m.onBeforeCompile;
  m.onBeforeCompile = (shader) => {
    kit(shader);
    const own = new RegExp(`(#elif FIN_KIND == ${n})[\\s\\S]*?(${next})`), was = shader.fragmentShader;
    shader.fragmentShader = was.replace(own, `$1\n${glsl}\n  $2`);
    if (shader.fragmentShader === was) console.warn(`movement: the kit's pattern ${n} was not found, ${name} keeps the kit's own`);
  };
  m.customProgramCacheKey = () => `marine ${name}`;
  return m;
}
/** width and at: a stripe's width and one ridge's height, mm; low: how dark the plain half is. */
function stripes(K, { width, at, cutter, dish, low, ...more }) {
  const m = K.brushed({ centre: [0, at], ...more });
  m.userData.finish.uniforms.uFinP.value.set(width, cutter, dish, low);
  return repattern(m, 6, '#elif FIN_KIND == 7', STRIPE, 'stripes');
}
/** r0, r1: the band's radii, mm; lean0, lean1: how the scratches lie there, degrees from the circle. */
function snail(K, r0, r1, lean0, lean1) {
  const m = K.snail({ ownCentre: true, relief: 0.07, tone: 0.3, color: 0x9b9a97, roughness: 0.2, anisotropy: 0.9, glare: 0.75 });
  m.userData.finish.uniforms.uFinP.value.set(r0, r1, lean0 * Math.PI / 180, lean1 * Math.PI / 180);
  return repattern(m, 7, '#endif', SNAIL, 'snail');
}

/** Every grain of a blasted face leans its own way: a normal map that tiles every 5 mm. */
function tooth(aniso, size = 256) {
  const rnd = rng(6498), d = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const a = rnd() * TAU, s = Math.sqrt(rnd()) * 0.8;
    d.set([127.5 + 127.5 * Math.cos(a) * s, 127.5 + 127.5 * Math.sin(a) * s, 127.5 + 127.5 * Math.sqrt(1 - s * s), 255], i * 4);
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.2, 0.2);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

/** Materials by the names movement.js lays parts under. `centred` names those whose pattern turns round each part's own centre. */
export function movementFinish(M, F) {
  const K = makeFinishes(M), grain = tooth(M.maxAniso || 1);
  const metal = (color, roughness, more) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more });
  const frosted = (color, roughness) => metal(color, roughness, { normalMap: grain, normalScale: new THREE.Vector2(0.08, 0.08) });
  const plain = (color, roughness, least) => lifted(metal(color, roughness), least, least);
  const own = {                                          // colours by eye against the photograph [P]
    rhodium: stripes(K, { width: 2.01, at: 0.12, cutter: 12.4, dish: 0.12, low: 0.74, relief: 0.16, tone: 0.5, color: 0xdfe1e4, roughness: 0.27 }),   // [P] ridges at y 0.12 + 2.01 k
    ratchetOut: snail(K, 4.18, 5.93, 6, 72), ratchetIn: snail(K, 1.6, 4.18, 60, 74),      // [P] how far the bright arms sweep there
    crownOut: snail(K, 2.61, 3.46, 6, 68), crownIn: snail(K, 1.6, 2.61, 60, 72),
    satin: K.brushed({ angle: 0.9, fine: 0.03, relief: 0.05, tone: 0.12, color: 0x949594, roughness: 0.28 }),
    turned: K.grain({ ownCentre: true, fine: 0.03, color: 0xaeaba1, roughness: 0.28 }),
    bay: K.grain({ ownCentre: true, fine: 0.03, color: 0x83817b, roughness: 0.32 }),
    frost: frosted(0x858075, 0.46), well: frosted(0x8d8779, 0.5),
    pallet: metal(0x5a5854, 0.26), shade: metal(0x474540, 0.6, { metalness: 0.5 }),
    brass: K.grain({ ownCentre: true, relief: 0.04, tone: 0.1, color: 0xd9bb80, roughness: 0.33 }), barrel: metal(0x4d463b, 0.4),
    gold: plain(0xdfbd7c, 0.2, 0.09), blue: plain(0x0d2340, 0.26, 0.022), pinion: plain(0x8d8c8a, 0.3, 0.04),
    ruby: new THREE.MeshPhysicalMaterial({
      color: 0x520d33, metalness: 0, roughness: 0.08, ior: 1.77, clearcoat: 0.5, clearcoatRoughness: 0.05,
      emissive: 0x3a0520, emissiveIntensity: 0.55, specularIntensity: 0.7, envMapIntensity: 0.5,
    }),
  };
  return {
    mats: { ...own, edge: F.steel, fine: F.fine, script: F.script, dark: F.dark },
    centred: new Set(['ratchetOut', 'ratchetIn', 'crownOut', 'crownIn', 'turned', 'bay', 'brass']),
    dispose() { grain.dispose(); for (const m of Object.values(own)) m.dispose(); },
  };
}
