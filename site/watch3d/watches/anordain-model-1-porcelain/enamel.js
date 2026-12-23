// Glass over a base, for anOrdain's dials: the glaze on porcelain, and coloured enamel on stamped silver.
//
// One mesh is drawn, the glass's own top surface, and its shader looks down into the glass. At each point the line of sight is
// bent as it enters (refraction), followed down to the base, and the base is shaded where it arrives: its own colour, its own
// relief and slope, less what the glass on the way there and back swallowed (Beer's law: exp(-absorb x path)). The top surface
// adds its own sharp reflection. So the base slides against the print as the watch turns, and coloured glass is darker where it
// is thicker and where one looks at it aslant; nothing of that is painted.
// It is a MeshPhysicalMaterial with a clear coat (the coat is the glass's surface, the rest is the base), so the studio, the
// lamps, their shadows, the display case, the wrist view and the night all light it as they do any other part.
//
//   makeEnamel(spec) -> { mesh, material, dispose() }
//     R           radius of the disc, mm; hole: radius of the hole in its middle
//     top(r)      height of the glass's surface; the mesh is turned from it
//     thick       [a, b, c]: the glass's depth in mm at a share q = r / R of the radius is a + b q^2 + c q^6
//     absorb      [r, g, b] per mm
//     base        { color, metal: true|false, roughness, relief?: texture, reliefMm, reliefUp } relief: slopes in r and g and height
//                 (mm) in b, half floats, tiling every reliefMm; reliefUp: how much of both to use
//     peel        { texture, mm, amount }: the slight waves of a fired surface, the same kind of map
//     art         canvas, square, mapR mm from its middle to its edge: how much print covers each point (its red)
//     print       { color, metal, roughness, coat, height, edge }: height mm of the raised print; edge mm its sides are rounded over; coat 0..1 how glassy it is;
//                 shade: how dark it leaves the base underneath
//     coat        how strongly the glass's surface mirrors, 0..1 (1)
//     studio      how much of that is left in the original light (1), whose wide lamps would lay a grey veil over a dark dial
import * as THREE from '../../vendor/three.module.js';
import { lathe, rng } from '../../kit/geo.js';

/** Raw half-float slope/height bytes of gentle waves, for waveMap() or kept(). */
export function waveData(size, mm, waves, seed = 7) {
  const rand = rng(seed), data = new Uint16Array(size * size * 4), H = new Float32Array(size * size * 3), half = THREE.DataUtils.toHalfFloat;
  for (const [from, to, slope] of waves) {
    const n = 26, list = [];
    for (let i = 0; i < n; i++) {
      const c = from + (to - from) * rand(), a = 2 * Math.PI * rand(), kx = Math.round(c * Math.cos(a)), ky = Math.round(c * Math.sin(a));
      if (kx || ky) list.push([kx, ky, 2 * Math.PI * rand()]);
    }
    for (const [kx, ky, ph] of list) {
      const wx = 2 * Math.PI * kx / mm, wy = 2 * Math.PI * ky / mm, amp = slope * Math.SQRT2 / Math.sqrt(list.length) / Math.hypot(wx, wy);
      for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o += 3) {
        const p = 2 * Math.PI * (kx * i + ky * j) / size + ph, s = -amp * Math.sin(p);
        H[o] += s * wx; H[o + 1] += s * wy; H[o + 2] += amp * Math.cos(p);
      }
    }
  }
  for (let k = 0; k < size * size; k++) { for (let c = 0; c < 3; c++) data[k * 4 + c] = half(H[k * 3 + c]); data[k * 4 + 3] = half(1); }
  return data;
}
/** A tiling map of gentle waves: slopes in r and g, height in b. waves: [[cycles from, cycles to, rms slope]...] per tile. */
export function waveMap(size, mm, waves, seed = 7) { return slopes(waveData(size, mm, waves, seed), size); }
/** A texture of such a map from half-float data. */
export function slopes(data, size) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/** The print's height bytes at half size, smoothed so that its slope has no steps. */
export function moundData(art, mm, sigma) {
  const n = art.width / 2, small = document.createElement('canvas');
  small.width = small.height = n;
  const g = small.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(art, 0, 0, n, n);
  const px = g.getImageData(0, 0, n, n).data, s = Math.max(0.6, sigma * n / mm), R = Math.ceil(2.5 * s), W = [];
  let sum = 0;
  for (let i = -R; i <= R; i++) { const w = Math.exp(-0.5 * (i / s) ** 2); W.push(w); sum += w; }
  const a = new Float32Array(n * n), out = new Uint8Array(n * n);
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o++) {
    const c = px[o * 4]; if (!c) continue;
    for (let i = -R; i <= R; i++) { const k = x + i; if (k >= 0 && k < n) a[y * n + k] += c * W[i + R]; }
  }
  const b = new Float32Array(n * n), k2 = 1 / (sum * sum);
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o++) {
    const c = a[o]; if (!c) continue;
    for (let i = -R; i <= R; i++) { const k = y + i; if (k >= 0 && k < n) b[k * n + x] += c * W[i + R]; }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out[(n - 1 - y) * n + x] = Math.min(255, b[y * n + x] * k2 + 0.5);   // a data texture's rows run upward
  return { data: out, width: n, height: n };
}
export function moundTex(out, n) {
  const t = new THREE.DataTexture(out, n, n, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
function moundOf(art, mm, sigma) { const { data, width } = moundData(art, mm, sigma); return moundTex(data, width); }

const DECLARE = `
  varying vec3 vAt, vEye, vUp;
  uniform sampler2D art, mound, peelMap; uniform float artR, artPx, discR, peelMm, peelUp, coatAll, coatStudio;
  uniform vec3 depth, absorb, baseColor, inkColor; uniform vec4 inkIs; uniform vec2 inkRise, baseIs;
  #ifdef RELIEF
    uniform sampler2D reliefMap; uniform vec2 reliefIs;
  #endif
  uniform mat3 normalMatrix;
  float glassAt( vec2 p ) { float q = dot( p, p ) / ( discR * discR ); return depth.x + depth.y * q + depth.z * q * q * q; }
  vec2 artAt( vec2 p ) { return p / ( 2.0 * artR ) + 0.5; }
  float rise( vec2 u, float lod ) { return textureLod( mound, u, lod ).r; }   // the print's height, 0..1, its edges rounded
  `;

const TRACE = `
  vec3 eye = normalize( vEye ), up = normalize( vUp );
  vec2 at = vAt.xy, u = artAt( at ), tx = dFdx( u ) * artPx, ty = dFdy( u ) * artPx;
  float perPixel = sqrt( max( dot( tx, tx ), dot( ty, ty ) ) ), lod = max( 0.5, log2( max( perPixel, 1e-4 ) ) );
  // the print: crisp however close one comes, since a texel's cover says how far off the edge is
  float cover = texture2D( art, u ).r, w = clamp( perPixel, 0.3, 1.0 ) * 0.5;
  float ink = mix( smoothstep( 0.5 - w, 0.5 + w, cover ), cover, smoothstep( 0.6, 1.2, perPixel ) );
  float s = max( inkRise.y / ( 2.0 * artR ), perPixel / artPx );
  float l2 = max( 0.0, log2( max( perPixel, 1e-4 ) ) - 1.0 );
  vec2 lean = vec2( rise( u + vec2( s, 0.0 ), l2 ) - rise( u - vec2( s, 0.0 ), l2 ), rise( u + vec2( 0.0, s ), l2 ) - rise( u - vec2( 0.0, s ), l2 ) )
    * inkRise.x / ( 4.0 * artR * s ) * ( 1.0 - 0.6 * smoothstep( 2.0, 6.0, perPixel ) );      // from afar the raised edges would only glitter
  vec3 skin = normalize( up + vec3( texture2D( peelMap, at / peelMm ).rg * peelUp, 0.0 ) );
  vec3 crust = normalize( skin - vec3( lean, 0.0 ) );
  // down through the glass
  vec3 ray = refract( - eye, skin, 1.0 / 1.5 );
  float deep = glassAt( at ), way = deep;
  vec2 hit = at;
  for ( int i = 0; i < 3; i ++ ) {
    way = deep / max( - ray.z, 0.3 ); hit = at + ray.xy * way; deep = glassAt( hit );
    #ifdef RELIEF
      deep -= texture2D( reliefMap, hit / reliefIs.x ).b * reliefIs.y;
    #endif
  }
  // the base's own slope: where the glass gets deeper outward the base falls away
  float qq = dot( hit, hit ) / ( discR * discR );
  vec2 fall = hit * ( 2.0 * depth.y + 6.0 * depth.z * qq * qq ) / ( discR * discR );
  #ifdef RELIEF
    fall -= texture2D( reliefMap, hit / reliefIs.x, - 0.8 ).rg * reliefIs.y;       // a step sharper than usual, or the flashes melt away with distance
  #endif
  // a slope under glass throws the light off its way half as much again, as it leaves the glass
  vec3 floorUp = normalize( vec3( up.xy + fall * 1.5, up.z ) );
  vec3 kept = exp( - absorb * ( way + deep * 1.15 ) );
  // the print keeps the light off the base below it, a little beyond its own edges
  vec2 below = artAt( hit );
  float under = textureLod( mound, below, max( l2, 1.6 ) ).r;
  vec3 floorColor = baseColor * kept * ( 1.0 - inkIs.w * under );
  diffuseColor.rgb = mix( floorColor, inkColor, ink );
  metalnessFactor = mix( baseIs.x, inkIs.x, ink );
  roughnessFactor = mix( baseIs.y, inkIs.y, ink );
  normal = normalize( normalMatrix * normalize( mix( floorUp, crust, ink ) ) );
  clearcoatNormal = normalize( normalMatrix * mix( skin, crust, smoothstep( 0.0, 0.5, rise( u, l2 ) ) ) );
  float shine = mix( 1.0, inkIs.z, ink ) * coatAll;`;

export function makeEnamel(spec) {
  const { R, hole, top, thick, absorb, base, peel, art, artR, print } = spec, own = [];
  const map = new THREE.CanvasTexture(art);
  map.colorSpace = THREE.NoColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 8; own.push(map);
  const mound = spec.mound || moundOf(art, 2 * artR, print.edge); own.push(mound);
  const lin = (c) => new THREE.Color(c), v3 = (a) => new THREE.Vector3(...a);
  const material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: base.metal ? 1 : 0, roughness: base.roughness, clearcoat: 1, clearcoatRoughness: 0.03 });
  const uniforms = {
    art: { value: map }, mound: { value: mound }, artR: { value: artR }, artPx: { value: art.width }, discR: { value: R },
    peelMap: { value: peel.texture }, peelMm: { value: peel.mm }, peelUp: { value: peel.amount }, coatAll: { value: spec.coat ?? 1 }, coatStudio: { value: spec.studio ?? 1 },
    depth: { value: v3(thick) }, absorb: { value: v3(absorb) }, baseColor: { value: lin(base.color) }, inkColor: { value: lin(print.color) },
    inkIs: { value: new THREE.Vector4(print.metal, print.roughness, print.coat, print.shade) }, inkRise: { value: new THREE.Vector2(print.height, print.edge) },
    baseIs: { value: new THREE.Vector2(base.metal ? 1 : 0, base.roughness) },
  };
  if (base.relief) { material.defines = { ...material.defines, RELIEF: 1 }; Object.assign(uniforms, { reliefMap: { value: base.relief }, reliefIs: { value: new THREE.Vector2(base.reliefMm, base.reliefUp ?? 1) } }); own.push(base.relief); }
  own.push(peel.texture);
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vEye, vUp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvAt = position; vUp = normal; vEye = transpose( mat3( modelViewMatrix ) ) * - mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${DECLARE}`)
      .replace('#include <clearcoat_normal_fragment_maps>', TRACE)
      // seen through glass the base is never looked at along its face, so it does not turn white at the rim of the eye
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_ENVMAP
        shine *= mix( 1.0, coatStudio, step( 0.6, envMapIntensity ) );       // only that light's room is this strong
        #endif
        material.clearcoat *= shine; float bare = ink * inkIs.x + ( 1.0 - ink ) * baseIs.x;   // metal, print or base, mirrors the light itself; the rest has only the glass's own shine
        material.specularF90 = ink * inkIs.x; material.specularColor *= bare; material.specularColorBlended *= bare;`);
  };
  material.customProgramCacheKey = () => `model-1 enamel ${base.metal ? 'metal' : 'white'} ${base.relief ? 'relief' : ''}`;
  material.userData.sparkle = { room: 'sharp', strength: spec.inCase ?? 0.8 };

  // the surface: rows close together where it bends (the lip round the hole, the fall at the rim)
  const at = [], far = R - hole, n = 90;
  for (let i = 0; i <= n; i++) { const t = i / n, e = t + 0.12 * Math.sin(2 * Math.PI * t) * -1; at.push(hole + far * Math.min(1, Math.max(0, e))); }
  const mesh = new THREE.Mesh(lathe([at.reverse().map((r) => [r, top(r)])], { segs: 192 }), material);
  mesh.name = 'enamel'; mesh.receiveShadow = true;
  return { mesh, material, dispose() { for (const t of own) t.dispose(); material.dispose(); } };
}
