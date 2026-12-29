// What the truck is made of. The watch kit has no car paint, so it is built here: a metallic base with flakes in it, under a clear coat.
// Every material also gets two things the kit has no need of: reflections placed in a room of real size, and shade worked out ahead
// of time (shade.js), because a truck shades itself far more than a watch does: wheel arches, underside, the bed of the grille.
import * as THREE from '../watch3d/vendor/three.module.js';
import { ROOM } from './studio.js';

const v3 = (a) => new THREE.Vector3(...a), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('three.js has changed: ' + a.slice(0, 60)); return s.replace(a, b); };
const HEAD = `
varying vec3 vPlace; varying vec3 vPlain;
uniform vec3 roomA, roomB, roomFrom, roomMid, shadeA, shadeB; uniform mat3 roomTurn; uniform vec4 roomFill; uniform highp sampler3D shadeMap; uniform float shadeOn;
/** Where a reflection lands in the studio, which stands round the truck as the camera does (roomTurn). */
vec3 inRoom(vec3 w) { vec3 r = roomTurn * w, p = roomTurn * (vPlace - roomMid), q = (mix(roomA, roomB, step(vec3(0.0), r)) - p) / (abs(r) + 1e-5) * sign(r + 1e-9); float d = min(min(abs(q.x), abs(q.y)), abs(q.z)); return normalize(p + r * d - roomFrom); }
vec4 shadeAt(vec3 n) { vec3 p = vPlace + n * 62.0; float s = p.z < 0.0 ? -1.0 : 1.0; p.z = abs(p.z); vec4 t = texture(shadeMap, (p - shadeA) / (shadeB - shadeA)); t.xyz = t.xyz * 4.0 - 2.0; t.z *= s; return mix(vec4(0.0, 0.0, 0.0, 1.0), t, shadeOn); }
`;
const FLAKE = `
uniform float flakeSize, flakeTilt, flakeOn;
vec3 hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec3 flakes(vec3 p, float size) { return hash3(floor(p / size)) * 2.0 - 1.0; }
/** Which way the flakes under this pixel lie. A flake is never smaller than a pixel, so the grain does not swarm when the truck turns. */
vec3 flakeNormal(vec3 p) { float w = max(flakeSize, length(fwidth(p)) * 0.8), l = log2(w / flakeSize), a = floor(l), f = l - a; return mix(flakes(p, flakeSize * exp2(a)), flakes(p + 7.7, flakeSize * exp2(a + 1.0)), smoothstep(0.2, 0.8, f)); }
`;
/** How much of a flake's tilt is left when a pixel holds many of them: they even out. */
const EVEN = 'float flakeEven(vec3 p) { float w = length(fwidth(p)) * 0.8 / flakeSize; return w > 1.0 ? pow(w, -0.75) : 1.0; }\n';
/** Gives a material its place in the room and its shade. `extra` may add to the shader. */
export function settle(m, shared, extra = {}) {
  const key = 'garage' + (extra.key || '');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, extra.uniforms || {});
    s.vertexShader = 'varying vec3 vPlace; varying vec3 vPlain;\n' + swap(s.vertexShader, '#include <project_vertex>', '#include <project_vertex>\nvPlain = position;\n#ifdef USE_INSTANCING\nvPlace = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
    let env = THREE.ShaderChunk.envmap_physical_pars_fragment;
    env = swap(env, 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ); reflectVec = inRoom(reflectVec);');
    env = swap(swap(env, 'envMapRotation * reflectVec', 'reflectVec'), 'envMapRotation * worldNormal', 'roomTurn * worldNormal');
    // what is not a mirror gathers light from the whole room, more of it than the reflection map alone gives: roomFill is (gain, floor) for soft surfaces
    env = swap(env, 'return PI * envMapColor.rgb * envMapIntensity;', 'return PI * (envMapColor.rgb * roomFill.x + roomFill.y) * envMapIntensity;');
    env = swap(env, 'return envMapColor.rgb * envMapIntensity;', '{ float broad = smoothstep(0.12, 0.40, roughness); return envMapColor.rgb * envMapIntensity * mix(1.0, roomFill.z, broad) + roomFill.w * broad; }');
    let f = HEAD + (extra.head || '') + s.fragmentShader;
    f = swap(f, '#include <envmap_physical_pars_fragment>', env);
    if (extra.normal) f = swap(f, '#include <clearcoat_normal_fragment_begin>', extra.normal + '\n#include <clearcoat_normal_fragment_begin>');
    f = swap(f, '#include <aomap_fragment>', `
      { vec3 wn = transformNormalByInverseViewMatrix(normal, viewMatrix), wr = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir, normal), viewMatrix); vec4 sh = shadeAt(wn);
        float soft = clamp(sh.w + 0.667 * dot(sh.xyz, wn), 0.07, 1.0), sharp = clamp(sh.w + dot(sh.xyz, wr) * 1.1, 0.06, 1.0); sharp = mix(sharp, soft, roughness * roughness);
        reflectedLight.indirectDiffuse *= soft; reflectedLight.indirectSpecular *= sharp; reflectedLight.directDiffuse *= soft; reflectedLight.directSpecular *= sharp;
        #ifdef USE_CLEARCOAT
          vec3 wc = transformNormalByInverseViewMatrix(geometryClearcoatNormal, viewMatrix), wq = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix);
          clearcoatSpecularIndirect *= pow(clamp(sh.w + dot(sh.xyz, wq) * 1.1, 0.02, 1.0), 0.7);
        #endif
      }`);
    if (extra.end) f = swap(f, '#include <opaque_fragment>', extra.end + '\n#include <opaque_fragment>');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key;
  return m;
}
/** The uniforms every material shares. */
export function makeShared(shade) {
  return { roomA: { value: v3([ROOM.x[0], ROOM.y[0], ROOM.z[0]]) }, roomB: { value: v3([ROOM.x[1], ROOM.y[1], ROOM.z[1]]) }, roomFrom: { value: v3(ROOM.from) }, roomMid: { value: new THREE.Vector3(ROOM.mid[0], 0, ROOM.mid[1]) }, roomTurn: { value: new THREE.Matrix3() }, roomFill: { value: new THREE.Vector4(1.6, 0.10, 1.6, 0.10) }, shadeMap: { value: shade.volume }, shadeA: { value: v3(shade.box.slice(0, 3)) }, shadeB: { value: v3(shade.box.slice(3)) }, shadeOn: { value: shade.on } };
}
/** Car paint. color: the base under the coat; metal 0..1: how much of it is flake; flake: how rough the grain; coat: tinted clear coat. */
export function paint(shared, { color, metal = 0.8, rough = 0.42, flake = 0.16, size = 0.9, edge = null }) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.018, ior: 1.5, specularIntensity: metal > 0 ? 1 : 0 });      // a solid colour has no surface of its own under the coat
  const u = { flakeSize: { value: size }, flakeTilt: { value: flake }, flakeOn: { value: flake > 0 ? 1 : 0 }, edgeTone: { value: new THREE.Color(edge || color) }, edgeOn: { value: edge ? 1 : 0 }, sideMap: { value: null }, sideOn: { value: 0 }, sideArea: { value: new THREE.Vector4(0, 0, 1, 1) } };
  settle(m, shared, {
    key: 'paint', uniforms: u, head: FLAKE + EVEN + 'uniform vec3 edgeTone; uniform float edgeOn; uniform sampler2D sideMap; uniform float sideOn; uniform vec4 sideArea;\n',
    // the coat keeps the smooth normal; only the metal under it sparkles, and it turns to its darker side tone at a glancing eye
    normal: 'vec3 coatPlain = normal; if (flakeOn > 0.5) normal = normalize(normal + flakeTilt * flakeEven(vPlain) * (viewMatrix * vec4(flakeNormal(vPlain), 0.0)).xyz); { float face = saturate(dot(coatPlain, normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, edgeTone, edgeOn * pow(1.0 - face, 1.6)); } if (sideOn > 0.5) { vec2 q = (vPlain.xy - sideArea.xy) / sideArea.zw; vec4 t = texture2D(sideMap, vec2(q.x, (clamp(q.y, 0.002, 0.998) + (vPlain.z > 0.0 ? 0.0 : 1.0)) * 0.5)); float on = t.a * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0) * step(600.0, abs(vPlain.z)); diffuseColor.rgb = mix(diffuseColor.rgb, t.rgb / max(t.a, 0.01), on); metalnessFactor *= 1.0 - on; roughnessFactor = mix(roughnessFactor, 0.45, on); }',
  });
  m.userData.set = (c) => { m.color.set(c.color); m.metalness = c.metal; m.roughness = c.rough; m.specularIntensity = c.metal > 0 ? 1 : 0; u.flakeTilt.value = c.flake; u.flakeSize.value = c.size || 0.9; u.flakeOn.value = c.flake > 0 ? 1 : 0; u.edgeTone.value.set(c.edge || c.color); u.edgeOn.value = c.edge ? 1 : 0; };
  /** A picture on the sides, under the coat: area is x, y, width, height in mm. */
  m.userData.side = (map, area) => { u.sideMap.value = map; u.sideOn.value = map ? 1 : 0; if (area) u.sideArea.value.set(...area); };
  return m;
}
/** Moulded black plastic and rubber: a fine grain that fades before it can shimmer. */
function grained(shared, { color, rough, grain = 0.2, size = 1.6, spec = 0.5, key = 'grain', ...more }) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, specularIntensity: spec, ...more });
  return settle(m, shared, { key, uniforms: { flakeSize: { value: size }, flakeTilt: { value: grain }, flakeOn: { value: 1 } }, head: FLAKE, normal: `{ float far = length(fwidth(vPlain)) / flakeSize; normal = normalize(normal + flakeTilt / (1.0 + far * far * 0.35) * (viewMatrix * vec4(flakeNormal(vPlain), 0.0)).xyz); }` });
}
const plain = (shared, o) => settle(new THREE.MeshPhysicalMaterial(o), shared);

/** The fine cuts in the tread: one repeat of the pattern, along the tire and across it. */
export const PITCH = 112, ACROSS = 512;
function cuts() {
  const c = document.createElement('canvas'), W = c.width = 512, H = c.height = 1024, g = c.getContext('2d'), X = W / PITCH, Y = H / ACROSS; g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(0, H * 0.965, W, H * 0.035); g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, W, H * 0.09); g.strokeStyle = '#3a3a3a'; g.lineWidth = 5; g.lineJoin = 'miter';
  const line = (P) => { for (const s of [-1, 0, 1]) { g.beginPath(); P.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo']((a + s * PITCH) * X, (b + ACROSS / 2) * Y)); g.stroke(); } };
  for (const m of [1, -1]) for (let k = 0; k < 6; k++) { const s = m > 0 ? k * 18.67 + 6 : 56 - k * 18.67; line([[0, 4], [5, 16], [-3, 26], [4, 38], [-2, 52], [5, 64], [-3, 76], [2, 88], [6, 100], [-2, 112], [2, 128], [-1, 140]].map(([a, b]) => [s + m * a, m * b])); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Every material by name. Glass is drawn after the rest and lets the cabin show through. */
export function makeMaterials(shared, colour) {
  const M = {
    paint: paint(shared, colour), flare: paint(shared, colour),
    roof: grained(shared, { color: '#4f5053', rough: 0.58, grain: 0.34, size: 3.0 }),
    lowgloss: grained(shared, { color: '#141517', rough: 0.36, grain: 0.02, size: 1.2 }),
    trim: grained(shared, { color: '#28292b', rough: 0.55, grain: 0.14, size: 1.4 }),
    grey: grained(shared, { color: '#5c5e61', rough: 0.45, grain: 0.10, size: 1.2 }),
    gloss: plain(shared, { color: '#060607', roughness: 0.12, clearcoat: 0.6, clearcoatRoughness: 0.03 }),
    mesh: grained(shared, { color: '#101011', rough: 0.5, grain: 0.10, size: 1.2 }),
    lining: plain(shared, { color: '#121314', roughness: 0.95, specularIntensity: 0.2, side: THREE.BackSide }),
    dark: plain(shared, { color: '#070708', roughness: 0.95, specularIntensity: 0.25 }),
    rubber: grained(shared, { color: '#232324', rough: 0.82, grain: 0.18, size: 1.8, spec: 0.35 }),
    tread: grained(shared, { color: '#262627', rough: 0.66, grain: 0.05, size: 1.4, spec: 0.42, map: typeof document === 'undefined' ? null : cuts() }),
    letter: plain(shared, { color: '#48484a', roughness: 0.62, specularIntensity: 0.5 }),
    wheel: plain(shared, { color: '#0c0c0d', roughness: 0.26, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
    silver: grained(shared, { color: '#a2a4a7', rough: 0.34, grain: 0.03, size: 0.7, metalness: 0.88 }),
    cast: plain(shared, { color: '#dcdee0', roughness: 0.24, metalness: 0.9 }),
    face: grained(shared, { color: '#37383a', rough: 0.42, grain: 0.09, size: 1.2 }),
    marker: plain(shared, { color: '#a9580a', roughness: 0.18, emissive: '#7a3600', emissiveIntensity: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 }),
    inred: plain(shared, { color: '#5c0808', roughness: 0.22, emissive: '#3a0202', emissiveIntensity: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }),
    steel: plain(shared, { color: '#8b8d90', roughness: 0.38, metalness: 1 }),
    chrome: plain(shared, { color: '#e8eaec', roughness: 0.06, metalness: 1 }),
    under: plain(shared, { color: '#3b3c3f', roughness: 0.5, specularIntensity: 0.7 }),
    iron: plain(shared, { color: '#76746f', roughness: 0.6, metalness: 0.4 }),
    amber: plain(shared, { color: '#ff8a0c', roughness: 0.25, emissive: '#ff7a00', emissiveIntensity: 0.4, clearcoat: 1, clearcoatRoughness: 0.05 }),
    ring: plain(shared, { color: '#f0641c', roughness: 0.3, emissive: '#ff5a10', emissiveIntensity: 0.55, clearcoat: 1 }),
    red: plain(shared, { color: '#9d0a0a', roughness: 0.16, emissive: '#7a0303', emissiveIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.03 }),
    led: plain(shared, { color: '#ff3a2a', roughness: 0.3, emissive: '#ff1408', emissiveIntensity: 0.9 }),
    lamp: plain(shared, { color: '#f4f6f8', roughness: 0.08, metalness: 1, emissive: '#e8eef6', emissiveIntensity: 0.12 }),
    bulb: plain(shared, { color: '#ffffff', roughness: 0.2, emissive: '#dfe8ff', emissiveIntensity: 0.6 }),
    gold: plain(shared, { color: '#c8651e', roughness: 0.4, metalness: 0.6 }),
    fox: plain(shared, { color: '#e0401c', roughness: 0.34, metalness: 0.2, clearcoat: 0.6, emissive: '#5a1206', emissiveIntensity: 0.35 }),
    blue: plain(shared, { color: '#1c3f8e', roughness: 0.4 }),
    lined: plain(shared, { color: '#2a2b2d', roughness: 0.95, specularIntensity: 0.25 }),
    seat: grained(shared, { color: '#17181a', rough: 0.7, grain: 0.2, size: 2 }),
  };
  const glass = (color, opacity) => settle(new THREE.MeshPhysicalMaterial({ color, roughness: 0.02, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, specularIntensity: 1, ior: 1.52, clearcoat: 0 }), shared, { key: 'glass', end: '{ float f = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b); vec3 spec = totalSpecular; float s = clamp(max(max(spec.r, spec.g), spec.b), 0.0, 1.0); diffuseColor.a = clamp(opacity + s * (1.0 - opacity), 0.0, 1.0); outgoingLight = (outgoingLight - spec) + spec / max(diffuseColor.a, 0.05); }' });
  M.glass = glass('#141d1a', 0.44); M.tint = glass('#2a2c2c', 0.66); M.lens = glass('#dfe6ea', 0.10); M.redlens = glass('#1c0202', 0.38);
  for (const [k, m] of Object.entries(M)) if (!m.name) m.name = k;
  return M;
}
