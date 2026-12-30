// What the truck is made of. The watch kit has no car paint, so it is built here: a metallic base with flakes in it, under a clear coat.
// Every material also gets two things the kit has no need of: reflections placed in a room of real size, and shade worked out ahead
// of time (baked.js), because a truck shades itself far more than a watch does: wheel arches, underside, the bed of the grille.
import * as THREE from '../watch3d/vendor/three.module.js';
import { ROOM } from './studio.js';
import { GRAIN, pebbles, flakes } from './grain.js';

const v3 = (a) => new THREE.Vector3(...a), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('three.js has changed: ' + a.slice(0, 60)); return s.replace(a, b); };
const HEAD = `
varying vec3 vPlace; varying vec3 vPlain; varying vec2 vLit; varying vec3 vRound;
uniform vec3 roomA, roomB, roomFrom, roomMid, shadeA, shadeB; uniform mat3 roomTurn; uniform mat4 truckBack; uniform vec4 roomFill; uniform highp sampler3D shadeMap; uniform float shadeOn, shadeLeast;
/** Where a reflection lands in the studio, which stands round the truck as the camera does (roomTurn). */
vec3 inRoom(vec3 w) { vec3 r = roomTurn * w, p = roomTurn * (vPlace - roomMid), q = (mix(roomA, roomB, step(vec3(0.0), r)) - p) / (abs(r) + 1e-5) * sign(r + 1e-9); float d = min(min(abs(q.x), abs(q.y)), abs(q.z)); return normalize(p + r * d - roomFrom); }
vec4 shadeAt(vec3 n) { vec3 p = (truckBack * vec4(vPlace + n * 62.0, 1.0)).xyz; float s = p.z < 0.0 ? -1.0 : 1.0; p.z = abs(p.z); vec4 t = texture(shadeMap, (p - shadeA) / (shadeB - shadeA)); t.xyz = t.xyz * 4.0 - 2.0; t.z *= s; t.xyz = t.xyz * mat3(truckBack); return mix(vec4(0.0, 0.0, 0.0, 1.0), t, shadeOn); }
`;
let tiles = null; const tile = (k) => (tiles ||= { grain: { value: pebbles() }, flake: { value: flakes() } })[k];       // painted once for the whole page
/** Gives a material its place in the room and its shade. `extra` may add to the shader. */
export function settle(m, shared, extra = {}) {
  const key = 'garage' + (extra.key || '');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { shadeLeast: { value: extra.least || 0 } }, shared, extra.uniforms || {});
    s.vertexShader = 'attribute vec2 lit; varying vec2 vLit; varying vec3 vPlace; varying vec3 vPlain; varying vec3 vPlainN; varying vec3 vRound;\n' + swap(s.vertexShader, '#include <project_vertex>', '#include <project_vertex>\nvPlain = position; vPlainN = normal; vLit = lit;\n#ifdef USE_INSTANCING\nvPlace = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vRound = (modelViewMatrix * instanceMatrix * vec4(-position.y, position.x, 0.0, 0.0)).xyz;\n#else\nvRound = (modelViewMatrix * vec4(-position.y, position.x, 0.0, 0.0)).xyz;\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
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
        float soft = clamp(sh.w + 0.667 * dot(sh.xyz, wn), 0.03, 1.0), sharp = clamp(sh.w + dot(sh.xyz, wr) * 1.1, 0.02, 1.0); float known = vLit.y * shadeOn, own = vLit.x * vLit.x;
        // the corner's own light, worked out with what comes off the floor and the other parts; what is mirrored is dimmed by as much as the corner lies deeper than the air before it
        sharp *= mix(1.0, clamp((own + 0.02) / (soft + 0.02), 0.0, 1.15), known); soft = mix(soft + shadeLeast * (1.0 - soft) * (1.0 - soft), own + 0.5 * shadeLeast * (1.0 - own) * (1.0 - own), known); sharp += (1.0 - known) * shadeLeast * 0.6 * (1.0 - sharp) * (1.0 - sharp); sharp = mix(sharp, soft, roughness * roughness);
        vec3 rd = roomTurn * wr; reflectedLight.indirectDiffuse *= soft; reflectedLight.indirectSpecular *= sharp${extra.sky ? ` * mix(1.0, mix(${extra.sky.toFixed(2)}, 1.05, smoothstep(0.20, 0.50, rd.z)), smoothstep(0.28, 0.64, wr.y))` : ''}; reflectedLight.directDiffuse *= soft; reflectedLight.directSpecular *= sharp;
        #ifdef USE_CLEARCOAT
          vec3 wc = transformNormalByInverseViewMatrix(geometryClearcoatNormal, viewMatrix), wq = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix);
          vec3 rq = roomTurn * wq;                       // the lamp overhead shows in the coat where it is mirrored towards the camera or to the sides: pillars and header [Ford's pictures]
          clearcoatSpecularIndirect *= pow(clamp(sh.w + dot(sh.xyz, wq) * 1.1, 0.02, 1.0) * mix(1.0, smoothstep(0.0, 0.22, own), known), 0.7) * (1.0 - 0.35 * smoothstep(0.5, 0.9, wc.y) * pow(1.0 - saturate(dot(geometryClearcoatNormal, geometryViewDir)), 3.0)) * mix(1.0, mix(0.14, 1.0, max(3.2 * smoothstep(0.20, 0.50, rq.z), 1.35 * smoothstep(0.36, 0.60, abs(rq.x)))), smoothstep(0.42, 0.68, wq.y));
        #endif
      }`);
    if (extra.base) f = swap(f, '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + extra.base);
    if (extra.end) f = swap(f, '#include <opaque_fragment>', extra.end + '\n#include <opaque_fragment>');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key;
  return m;
}
/** The uniforms every material shares. */
export function makeShared(shade) {
  return { roomA: { value: v3([ROOM.x[0], ROOM.y[0], ROOM.z[0]]) }, roomB: { value: v3([ROOM.x[1], ROOM.y[1], ROOM.z[1]]) }, roomFrom: { value: v3(ROOM.from) }, roomMid: { value: new THREE.Vector3(ROOM.mid[0], 0, ROOM.mid[1]) }, roomTurn: { value: new THREE.Matrix3() }, truckBack: { value: new THREE.Matrix4() }, roomFill: { value: new THREE.Vector4(1.6, 0.10, 1.6, 0.10) }, shadeMap: { value: shade.volume }, shadeA: { value: v3(shade.box.slice(0, 3)) }, shadeB: { value: v3(shade.box.slice(3)) }, shadeOn: { value: shade.on } };
}
/** Car paint. color: the base under the coat; metal 0..1: how much of it is flake; flake: how rough the grain; coat: tinted clear coat. */
export function paint(shared, { color, metal = 0.8, rough = 0.42, flake = 0.16, size = 0.9, edge = null }) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.018, ior: 1.5, specularIntensity: metal > 0 ? 1 : 0 });      // a solid colour has no surface of its own under the coat
  const u = { grainMap: tile('flake'), grainTile: { value: size * 66 }, grainTilt: { value: flake }, flakeOn: { value: flake > 0 ? 1 : 0 }, overhead: { value: 1.65 }, baseTone: { value: new THREE.Color(color) }, edgeTone: { value: new THREE.Color(edge || color) }, edgeOn: { value: edge ? 1 : 0 }, sideMap: { value: null }, sideOn: { value: 0 }, sideArea: { value: new THREE.Vector4(0, 0, 1, 1) } };
  settle(m, shared, {
    key: 'paint', uniforms: u, sky: 0.50,      // Ford's lamps overhead hardly show in the metal under the coat
    // flakes that lie at all angles throw the lamps overhead towards an eye that looks along the panel: a hood seen from ahead keeps its colour
    end: '{ vec3 wn = transformNormalByInverseViewMatrix(coatPlain, viewMatrix); float low = pow(1.0 - saturate(dot(coatPlain, normalize(vViewPosition))), 2.5) * smoothstep(0.55, 0.95, wn.y); outgoingLight += mix(diffuseColor.rgb, baseTone, edgeOn * (1.0 - sideOn)) * low * overhead * mix(1.0, vLit.x * vLit.x, vLit.y); }', head: GRAIN + 'uniform float flakeOn; uniform float overhead; uniform vec3 baseTone; uniform vec3 edgeTone; uniform float edgeOn; uniform sampler2D sideMap; uniform float sideOn; uniform vec4 sideArea;\n',
    // light bends on its way into the coat, so the metal under it is never seen at a glancing angle and does not go white there
    base: 'material.specularF90 = 0.0;',
    // the coat keeps the smooth normal; only the metal under it sparkles, and it turns to its darker side tone at a glancing eye
    normal: 'vec3 coatPlain = normal; if (flakeOn > 0.5) { vec3 q = grainAt(vPlain, grainTile) + 0.6 * grainAt(vPlain + 31.0, grainTile * 2.7); normal = normalize(normal + grainTilt * 1.5 * (viewMatrix * vec4(q, 0.0)).xyz); float gone = smoothstep(0.004, 0.05, length(fwidth(vPlain)) / grainTile); roughnessFactor = min(1.0, roughnessFactor + 0.35 * grainTilt * gone); } { float face = saturate(dot(coatPlain, normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, edgeTone, edgeOn * pow(1.0 - face, 1.6)); } if (sideOn > 0.5) { vec2 q = (vPlain.xy - sideArea.xy) / sideArea.zw; vec4 t = texture2D(sideMap, vec2(q.x, (clamp(q.y, 0.002, 0.998) + (vPlain.z > 0.0 ? 0.0 : 1.0)) * 0.5)); float on = t.a * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0) * step(600.0, abs(vPlain.z)); diffuseColor.rgb = mix(diffuseColor.rgb, t.rgb / max(t.a, 0.01), on); metalnessFactor *= 1.0 - on; roughnessFactor = mix(roughnessFactor, 0.45, on); }',
  });
  m.userData.set = (c) => { m.color.set(c.color); u.baseTone.value.set(c.color); m.metalness = c.metal; m.roughness = c.rough; m.specularIntensity = c.metal > 0 ? 1 : 0; u.grainTilt.value = c.flake; u.grainTile.value = (c.size || 0.9) * 66; u.flakeOn.value = c.flake > 0 ? 1 : 0; u.edgeTone.value.set(c.edge || c.color); u.edgeOn.value = c.edge ? 1 : 0; };
  /** A picture on the sides, under the coat: area is x, y, width, height in mm. */
  m.userData.side = (map, area) => { u.sideMap.value = map; u.sideOn.value = map ? 1 : 0; if (area) u.sideArea.value.set(...area); };
  return m;
}
/** Moulded black plastic and rubber: a fine grain that fades before it can shimmer. */
export function grained(shared, { color, rough, grain = 0.2, size = 1.6, spec = 0.5, key = 'grain', least = 0, end = '', ...more }) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, specularIntensity: spec, ...more });
  // size is how far apart the pebbles stand; their shine fades into a rougher surface where they are too small to see
  return settle(m, shared, { key, least, end, uniforms: { grainMap: tile('grain'), grainTile: { value: size * 24 }, grainTilt: { value: grain } }, head: GRAIN, normal: '{ normal = normalize(normal + grainTilt * (viewMatrix * vec4(grainAt(vPlain, grainTile), 0.0)).xyz); roughnessFactor = min(1.0, roughnessFactor + 0.18 * grainTilt * smoothstep(0.004, 0.06, length(fwidth(vPlain)) / grainTile)); }' });
}
/** Bare metal shows its form by the lamps it catches: one high beside the camera, one off the floor. Both reach only what the light reaches. */
const GLINT = `{ vec3 v = normalize(vViewPosition); float open = smoothstep(0.02, 0.42, mix(0.6, vLit.x * vLit.x, vLit.y * shadeOn)); vec3 a = normalize(vec3(0.42, 0.66, 0.48)), b = normalize(vec3(-0.30, -0.62, 0.62));
  float hi = 0.34 * pow(saturate(dot(normal, normalize(a + v))), 16.0) + 0.03 * saturate(dot(normal, a)), lo = 0.34 * pow(saturate(dot(normal, normalize(b + v))), 10.0) + 0.12 * saturate(dot(normal, b)); outgoingLight += diffuse * (hi + lo) * mix(0.35, 1.0, smoothstep(0.03, 0.16, roomFill.y)) * mix(0.35, 1.0, open); }`;
/** Metal turned on a lathe (a wheel's face): its fine grooves run round the axle, so each lamp shows as a fan of light from the middle out, with
 *  dark between. The axle: of a road wheel, or of the spare. */
const TURNED = `{ vec3 v = normalize(vViewPosition), t = normalize(vRound + 1e-5); float open = smoothstep(0.02, 0.42, mix(0.6, vLit.x * vLit.x, vLit.y * shadeOn)), fan = 0.0;
  vec3 A = normalize(normalize(vec3(0.55, 0.62, 0.50)) + v), B = normalize(normalize(vec3(-0.75, 0.30, 0.60)) + v), C = normalize(normalize(vec3(0.15, -0.80, 0.55)) + v); fan += exp(-pow(dot(A, t) / 0.075, 2.0)) * smoothstep(0.35, 0.95, dot(normal, A)) + 0.55 * exp(-pow(dot(B, t) / 0.055, 2.0)) * smoothstep(0.35, 0.95, dot(normal, B)) + 0.35 * exp(-pow(dot(C, t) / 0.09, 2.0)) * smoothstep(0.3, 0.9, dot(normal, C));
  outgoingLight = outgoingLight * (0.62 + 0.55 * fan) + diffuse * fan * 0.42 * mix(0.35, 1.0, smoothstep(0.03, 0.16, roomFill.y)) * mix(0.35, 1.0, open); }`;
/** Black paint and black castings under the truck: what shows their form is the light off the floor and off the sky beside it, a broad pale sheen. */
const SHEEN = `{ vec3 v = normalize(vViewPosition); float open = smoothstep(0.015, 0.30, mix(0.6, vLit.x * vLit.x, vLit.y * shadeOn)); vec3 a = normalize(vec3(0.50, 0.70, 0.40)), b = normalize(vec3(-0.35, -0.55, 0.60));
  float hi = 0.085 * pow(saturate(dot(normal, normalize(a + v))), 22.0) + 0.012 * saturate(dot(normal, a)), lo = 0.055 * pow(saturate(dot(normal, normalize(b + v))), 9.0) + 0.009 * saturate(dot(normal, b)); outgoingLight += (hi + lo) * mix(0.30, 1.0, smoothstep(0.03, 0.16, roomFill.y)) * mix(0.28, 1.0, open); }`;
/** least: how much light still finds its way to a part that hangs in the truck's own shade, off the floor and the parts round it. */
export const plain = (shared, { least = 0, end = '', key = '', ...o }) => settle(new THREE.MeshPhysicalMaterial(o), shared, { least, end, key });

/** Every material by name. Glass is drawn after the rest and lets the cabin show through. */
/** The flares lie flat under the lamps and take more light than Ford's pictures show: a metallic is laid on a little darker there. */
export const onFlare = (c) => { if (!c.metal) return c; const k = (h) => '#' + new THREE.Color(h).multiplyScalar(0.92).getHexString(); return { ...c, color: k(c.color), edge: k(c.edge) }; };
/** A brake disc from the axle out, 200 mm: rust where no pad reaches, fine rings and the brown of old heat where they do. */
function discTone() {
  const c = document.createElement('canvas'), n = 1024; c.width = n; c.height = 4; const p = c.getContext('2d'); let s = 77; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let slow = 0.5;
  for (let i = 0; i < n; i++) { const mm = i / n * 200; slow += (r() - 0.5) * 0.16 - (slow - 0.5) * 0.05; const swept = mm > 106 && mm < 171.5, t = 0.86 + 0.16 * (slow - 0.5) + 0.10 * (r() - 0.5), h = swept ? 0.5 + 0.5 * Math.sin((mm - 106) / 65.5 * Math.PI) : 0, q = swept ? [142 * t + 6 * h, 134 * t - 2 * h, 124 * t - 12 * h] : [98 * t, 82 * t, 70 * t]; p.fillStyle = `rgb(${q.map(Math.round).join()})`; p.fillRect(i, 0, 1, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function makeMaterials(shared, colour) {
  const M = {
    paint: paint(shared, colour), flare: paint(shared, onFlare(colour)),
    roof: grained(shared, { color: '#454546', rough: 0.58, grain: 0.55, size: 1.5 }),
    lowgloss: grained(shared, { color: '#0e0f11', rough: 0.30, grain: 0.1, size: 0.8, spec: 1, ior: 1.7 }),
    trim: grained(shared, { color: '#121315', rough: 0.35, grain: 0.34, size: 0.9, spec: 1, ior: 1.58 }),
    coarse: grained(shared, { color: '#1c1d1f', rough: 0.5, grain: 0.75, size: 1.5, spec: 1, ior: 1.6 }),
    grey: grained(shared, { color: '#5c5e61', rough: 0.45, grain: 0.32, size: 0.9 }),
    gloss: plain(shared, { color: '#060607', roughness: 0.12, clearcoat: 0.6, clearcoatRoughness: 0.03 }),
    mesh: grained(shared, { color: '#101011', rough: 0.5, grain: 0.3, size: 0.8 }),
    lining: plain(shared, { color: '#121314', roughness: 0.95, specularIntensity: 0.2, side: THREE.BackSide }),
    liner: grained(shared, { least: 0.16, color: '#1a1b1c', rough: 0.9, grain: 0.5, size: 1.8, spec: 0.4 }),
    dark: plain(shared, { color: '#070708', roughness: 0.95, specularIntensity: 0.25 }),
    rubber: grained(shared, { color: '#232324', rough: 0.82, grain: 0.3, size: 0.8, spec: 0.35 }),
    tread: grained(shared, { color: '#1b1b1c', rough: 0.52, grain: 0.10, size: 0.8, spec: 0.9, vertexColors: true, key: 'tread' }),
    sidewall: plain(shared, { color: '#1a1a1b', roughness: 0.40, specularIntensity: 1, ior: 1.6, vertexColors: true }),
    forged: grained(shared, { color: '#8b8988', rough: 0.33, grain: 0.05, size: 0.5, metalness: 0.9 }),
    spoke: plain(shared, { color: '#17181a', roughness: 0.26, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }),
    ringbolt: plain(shared, { color: '#c3c4c6', roughness: 0.24, metalness: 1 }),
    letter: plain(shared, { color: '#48484a', roughness: 0.62, specularIntensity: 0.5 }),
    satin: plain(shared, { color: '#0d0d0e', roughness: 0.36, metalness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
    // gloss black paint: its flat faces hold a soft grey sheen, as they do under any open sky
    wheel: settle(new THREE.MeshPhysicalMaterial({ color: '#0b0c0d', roughness: 0.2, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 }), shared, { key: 'gloss-wheel', end: `{ vec3 v = normalize(vViewPosition), r = normalize(transformDirectionByInverseViewMatrix(reflect(-v, normal), viewMatrix)); float f = 0.05 + 0.95 * pow(1.0 - saturate(dot(normal, v)), 5.0), open = smoothstep(0.01, 0.30, mix(0.6, vLit.x * vLit.x, vLit.y * shadeOn));
      // what stands round a wheel: pale floor up to a dark skirting, over it the wall, over that the lamps
      float q = r.y + 0.10 * abs(r.x); float c = mix(1.5, 0.75, smoothstep(-0.7, -0.10, q)); c = mix(c, 0.10, smoothstep(-0.10, -0.05, q)); c = mix(c, 1.15, smoothstep(0.02, 0.10, q)); c = mix(c, 0.55, smoothstep(0.12, 0.42, q)); c = mix(c, 5.5, smoothstep(0.46, 0.60, q)); outgoingLight += vec3(0.93, 0.97, 1.0) * c * f * open * mix(0.3, 1.0, smoothstep(0.03, 0.16, roomFill.y)); }` }),
    silver: grained(shared, { key: 'metal', end: GLINT, color: '#c3c5c8', rough: 0.29, grain: 0.17, size: 0.7, metalness: 0.93 }),
    alloy: grained(shared, { key: 'metal', end: GLINT, least: 0.60, color: '#b9bbbd', rough: 0.38, grain: 0.22, size: 0.8, metalness: 0.86 }),
    cast: grained(shared, { key: 'metal', end: GLINT, color: '#a6a8ab', rough: 0.36, grain: 0.46, size: 1.5, metalness: 0.85 }),
    inner: plain(shared, { color: '#101113', roughness: 0.3, specularIntensity: 0.8 }),
    clearprism: plain(shared, { color: '#a3a6a8', roughness: 0.12, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.03 }),
    frost: plain(shared, { color: '#b9bdc2', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }),
clear: plain(shared, { color: '#7f858a', roughness: 0.08, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02 }),
        guide: plain(shared, { color: '#ee7a1e', roughness: 0.3, emissive: '#ff5c04', emissiveIntensity: 0.60, clearcoat: 1, clearcoatRoughness: 0.05 }),
    glow: plain(shared, { color: '#ffd9a0', roughness: 0.4, emissive: '#ffb347', emissiveIntensity: 0.95 }),
    print: plain(shared, { color: '#8d8f92', roughness: 0.6 }),
    face: grained(shared, { color: '#25262a', rough: 0.36, grain: 0.3, size: 0.8, spec: 1, ior: 1.68 }),
    marker: plain(shared, { color: '#a9580a', roughness: 0.18, emissive: '#7a3600', emissiveIntensity: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 }),
    field: plain(shared, { color: '#6d1418', roughness: 0.34, emissive: '#3c0507', emissiveIntensity: 0.55 }),
    inred: plain(shared, { color: '#5c0808', roughness: 0.22, emissive: '#3a0202', emissiveIntensity: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }),
    steel: plain(shared, { least: 0.30, color: '#8b8d90', roughness: 0.38, metalness: 1 }),
    bolt: plain(shared, { color: '#55575a', roughness: 0.3, metalness: 0.9 }),
    chrome: plain(shared, { color: '#e8eaec', roughness: 0.06, metalness: 1 }),
    under: plain(shared, { least: 0.30, color: '#3b3c3f', roughness: 0.5, specularIntensity: 0.7 }),
    iron: plain(shared, { least: 0.5, color: '#4b4a48', roughness: 0.62, metalness: 0.4 }), rotor: plain(shared, { least: 0.2, color: '#5b5c5f', roughness: 0.42, metalness: 1 }),
    // the running gear: cast aluminium, black frame paint, black castings, zinc-plated bolts, orange anodized metal, skid plates, exhaust [R]
    castalu: grained(shared, { key: 'metal', end: GLINT, least: 0.42, color: '#adafb1', rough: 0.50, grain: 0.55, size: 1.1, metalness: 0.62 }), chassis: plain(shared, { key: 'sheen', end: SHEEN, least: 0.28, color: '#111214', roughness: 0.34, specularIntensity: 1, clearcoat: 0.4, clearcoatRoughness: 0.28 }), gearblack: plain(shared, { key: 'sheen', end: SHEEN, least: 0.28, color: '#111213', roughness: 0.30, specularIntensity: 1, clearcoat: 0.5, clearcoatRoughness: 0.2 }), gearrubber: plain(shared, { key: 'sheen', end: SHEEN, least: 0.30, color: '#171718', roughness: 0.55, specularIntensity: 0.6 }), hatpaint: plain(shared, { key: 'glint', end: GLINT, least: 0.42, color: '#6c7276', roughness: 0.5, metalness: 0.35 }), hatiron: plain(shared, { key: 'glint', end: GLINT, least: 0.5, color: '#8a8580', roughness: 0.48, metalness: 0.55 }), discface: plain(shared, { key: 'glint', end: GLINT, least: 0.44, color: '#ffffff', map: discTone(), roughness: 0.34, metalness: 0.8 }), iron2: grained(shared, { key: 'ironsheen', end: SHEEN, least: 0.30, color: '#18191a', rough: 0.5, grain: 0.6, size: 1.4, spec: 0.9 }),
    zincbolt: plain(shared, { least: 0.45, color: '#bdb7a4', roughness: 0.34, metalness: 0.88 }), foxmetal: plain(shared, { least: 0.45, color: '#dd3f18', roughness: 0.30, metalness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.2, emissive: '#4a1004', emissiveIntensity: 0.3 }), urethane: plain(shared, { least: 0.45, color: '#d8842a', roughness: 0.45 }),
    skid: grained(shared, { key: 'metal', end: GLINT, least: 0.34, color: '#9fa1a3', rough: 0.46, grain: 0.22, size: 0.9, metalness: 0.6 }), bronze: plain(shared, { least: 0.34, color: '#a48d62', roughness: 0.42, metalness: 0.8 }), exhaust: plain(shared, { least: 0.34, color: '#a9a297', roughness: 0.30, metalness: 1 }), foil: grained(shared, { key: 'metal', end: GLINT, least: 0.4, color: '#c5c7c9', rough: 0.34, grain: 1, size: 2.4, metalness: 0.95 }),
    // the kits: King's anodized blue, its springs, gold adjusters and red knobs; Eibach's silver springs; RPG's white and flag [R]
    kingblue: plain(shared, { least: 0.45, color: '#1794cc', roughness: 0.26, metalness: 0.75, clearcoat: 0.4, clearcoatRoughness: 0.15 }), kingspring: plain(shared, { least: 0.45, color: '#0b2fd0', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06 }), kinggold: plain(shared, { least: 0.45, color: '#d9a01c', roughness: 0.26, metalness: 0.85 }), kingred: plain(shared, { least: 0.45, color: '#c4101c', roughness: 0.28, metalness: 0.6 }), kinglabel: plain(shared, { least: 0.45, color: '#0a3fd6', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }),
    chromed: plain(shared, { least: 0.45, color: '#d3d6d9', roughness: 0.16, metalness: 1 }), springsilver: plain(shared, { least: 0.45, color: '#c9ccce', roughness: 0.34, metalness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.25 }), white: plain(shared, { least: 0.45, color: '#eeeeec', roughness: 0.5 }), flagred: plain(shared, { least: 0.45, color: '#b5202e', roughness: 0.5 }), flagblue: plain(shared, { least: 0.45, color: '#20306a', roughness: 0.5 }),
    amber: plain(shared, { color: '#ff8a0c', roughness: 0.25, emissive: '#ff7a00', emissiveIntensity: 0.4, clearcoat: 1, clearcoatRoughness: 0.05 }),
    ring: plain(shared, { color: '#f0641c', roughness: 0.3, emissive: '#ff5a10', emissiveIntensity: 0.55, clearcoat: 1 }),
    red: plain(shared, { color: '#9d0a0a', roughness: 0.16, emissive: '#7a0303', emissiveIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.03 }),
    ledoff: plain(shared, { color: '#b5101a', roughness: 0.3, emissive: '#6e0308', emissiveIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.05 }),
    // thick clear red plastic: deep where one looks into it, bright along its edges, where the light comes out again
    rim: settle(new THREE.MeshPhysicalMaterial({ color: '#300107', roughness: 0.05, emissive: '#1c0003', emissiveIntensity: 0.3, clearcoat: 1, clearcoatRoughness: 0.02 }), shared, { key: 'rim', end: '{ float f = 1.0 - saturate(dot(normal, normalize(vViewPosition))); outgoingLight += vec3(0.30, 0.005, 0.022) * (0.02 + 0.8 * pow(f, 3.2)) + vec3(0.16, 0.09, 0.10) * pow(f, 9.0); }' }),
    prism: plain(shared, { color: '#d4121f', roughness: 0.12, emissive: '#a00614', emissiveIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.03 }),
    led: plain(shared, { color: '#ff3a2a', roughness: 0.3, emissive: '#ff1408', emissiveIntensity: 0.9 }),
    optic: grained(shared, { key: 'metal', end: GLINT, color: '#eef1f3', rough: 0.10, grain: 0, size: 1, metalness: 1, emissive: '#8d9398', emissiveIntensity: 0.16 }), hammer: grained(shared, { color: '#141517', rough: 0.42, grain: 0.42, size: 1.0, spec: 1, ior: 1.62 }), canvas: grained(shared, { color: '#1b1b1d', rough: 0.9, grain: 0.42, size: 0.55, spec: 0.6 }), weld: plain(shared, { color: '#2c2e31', roughness: 0.42, specularIntensity: 0.8 }), thread: plain(shared, { color: '#26272a', roughness: 0.8 }), satinblack: grained(shared, { color: '#0c0d0e', rough: 0.40, grain: 0.10, size: 0.7, spec: 1, ior: 1.6 }), machined: grained(shared, { key: 'metal', end: GLINT, color: '#eceeef', rough: 0.24, grain: 0.05, size: 0.6, metalness: 0.80, spec: 1 }), turned: grained(shared, { key: 'turned', end: GLINT + TURNED, color: '#f4f5f6', rough: 0.17, grain: 0.03, size: 0.6, metalness: 0.94, spec: 1 }), bowl: grained(shared, { key: 'metal', end: GLINT, color: '#f4f6f8', rough: 0.10, grain: 0, size: 1, metalness: 1, emissive: '#c4cace', emissiveIntensity: 0.34 }), forging: grained(shared, { key: 'metal', end: GLINT, least: 0.45, color: '#7d7f82', rough: 0.56, grain: 0.75, size: 1.3, metalness: 0.72 }), zinc: grained(shared, { key: 'metal', end: GLINT, color: '#e6cf86', rough: 0.24, grain: 0, size: 1, metalness: 0.9 }),
    tread2: grained(shared, { color: '#1b1b1c', rough: 0.52, grain: 0.10, size: 0.8, spec: 0.9, vertexColors: true, key: 'tread' }), sidewall2: plain(shared, { color: '#1a1a1b', roughness: 0.40, specularIntensity: 1, ior: 1.6, vertexColors: true }),
    lamp: plain(shared, { color: '#f4f6f8', roughness: 0.08, metalness: 1, emissive: '#e8eef6', emissiveIntensity: 0.12 }),
    lensball: plain(shared, { color: '#59636c', roughness: 0.04, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1 }),
    bulb: plain(shared, { color: '#ffffff', roughness: 0.2, emissive: '#dfe8ff', emissiveIntensity: 0.6 }),
    gold: plain(shared, { color: '#c8651e', roughness: 0.4, metalness: 0.6 }),
    fox: plain(shared, { least: 0.7, color: '#e0401c', roughness: 0.34, metalness: 0.2, clearcoat: 0.6, emissive: '#5a1206', emissiveIntensity: 0.35 }),
    blue: plain(shared, { color: '#1c3f8e', roughness: 0.4 }),
    drl: plain(shared, { color: '#f2f5f8', roughness: 0.3, emissive: '#f4f8ff', emissiveIntensity: 0.62, clearcoat: 1, clearcoatRoughness: 0.05 }), badge: plain(shared, { color: '#c01420', roughness: 0.32, clearcoat: 0.6 }), webbing: grained(shared, { color: '#b0141e', rough: 0.9, grain: 0.6, size: 1.1 }), rope: grained(shared, { color: '#85888b', rough: 0.75, grain: 0.8, size: 1.6 }),
    lined: plain(shared, { color: '#2a2b2d', roughness: 0.95, specularIntensity: 0.25 }),
    seat: grained(shared, { color: '#17181a', rough: 0.7, grain: 0.45, size: 1.1 }),
  };
  // a light pipe: a glassy rod, white and milky when it is off; when it is on, its light sits in the core and its rims stay clear
  { const lit = { value: 1 }, m = new THREE.MeshPhysicalMaterial({ color: '#c4c8cc', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 });
    M.pipe = settle(m, shared, { key: 'pipe', least: 0.3, uniforms: { pipeLit: lit }, head: 'uniform float pipeLit;\n', end: '{ float face = saturate(dot(normal, normalize(vViewPosition))), core = smoothstep(0.84, 0.995, face), body = smoothstep(0.35, 0.86, face); vec3 off = outgoingLight * mix(0.55, 1.0, body) + vec3(0.12) * core; vec3 on = mix(outgoingLight * 0.8 + vec3(0.18, 0.06, 0.014), vec3(0.90, 0.23, 0.012), smoothstep(0.18, 0.45, face)); on = mix(on, vec3(1.25, 0.46, 0.05), smoothstep(0.55, 0.90, face)); on = mix(on, vec3(1.8, 1.02, 0.30), smoothstep(0.93, 0.998, face)); outgoingLight = mix(off, on, pipeLit); }' });
    M.pipe.userData.lit = (on) => { lit.value = on ? 1 : 0; M.glow.emissiveIntensity = on ? 0.95 : 0; M.drl.emissiveIntensity = on ? 0.62 : 0.04; M.glow.color.set(on ? '#ffd9a0' : '#d8dadd'); M.marker.emissive.set('#ff6a00'); M.marker.emissiveIntensity = on ? 0.5 : 0.04; };
    M.pipe.userData.lit(true); }
  // a lamp's mirror: it stands deep in its housing, so what it throws back is the outside only where it looks out of the window, and black walls elsewhere
  M.mirror = settle(new THREE.MeshPhysicalMaterial({ color: '#eef1f4', roughness: 0.05, metalness: 1 }), shared, { key: 'mirror', least: 0.4, end: '{ vec3 r = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition), normal), viewMatrix); float out1 = smoothstep(0.50, 0.93, -r.x); outgoingLight = outgoingLight * mix(0.05, 1.0, out1) + vec3(0.012, 0.013, 0.015); }' });
  // a door mirror's glass: it stands so near the truck that the reflection map cannot show it what it sees, so the truck's own side, the floor and the wall behind are worked out here
  { const tone = { value: new THREE.Color(colour.color) };
    M.sideview = settle(new THREE.MeshPhysicalMaterial({ color: '#dfe5e8', roughness: 0.03, metalness: 1 }), shared, { key: 'sideview', uniforms: { bodyTone: tone }, head: 'uniform vec3 bodyTone; float band(float a, float b, float v, float w) { return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v)); }\n', end: `{
      vec3 p = vPlace, eye = transformDirectionByInverseViewMatrix(-normalize(vViewPosition), viewMatrix), nn = transformNormalByInverseViewMatrix(normal, viewMatrix); float s = p.z < 0.0 ? -1.0 : 1.0; p.z *= s; eye.z *= s; nn.z *= s; nn = normalize(nn + vec3(0.10, 0.03 + 0.0004 * (p.y - 985.0), 0.24 + 0.0005 * (p.z - 985.0))); vec3 r = reflect(eye, nn); float day = mix(0.07, 1.0, smoothstep(0.03, 0.16, roomFill.y));
      vec3 c = mix(vec3(0.62, 0.63, 0.65), vec3(0.34, 0.35, 0.37), smoothstep(0.02, 0.55, r.y)) * day;
      if (r.y < 0.0) { vec3 g = p + r * ((-435.0 - p.y) / r.y); float under = smoothstep(1700.0, 860.0, abs(g.z)) * band(-700.0, 3900.0, g.x, 260.0); c = mix(vec3(0.60, 0.61, 0.63), vec3(0.50, 0.51, 0.53), smoothstep(0.0, -0.5, r.y)) * day * (1.0 - 0.72 * under); }
      if (r.z < -0.002) { vec3 h = p + r * ((884.0 - p.z) / r.z); float w = max(3.0, 0.7 * length(fwidth(h.xy))), on = band(700.0, 3600.0, h.x, w) * band(110.0, 1412.0, h.y, w) * step(0.0, h.x - p.x + 400.0);
        vec3 side = bodyTone * day * mix(0.16, 0.62, smoothstep(150.0, 860.0, h.y)); side *= 1.0 - 0.85 * (band(1779.0, 1787.0, h.x, w) + band(2664.0, 2672.0, h.x, w)); side = mix(side, vec3(0.02), band(665.0, 742.0, h.y, w) * (band(1388.0, 1660.0, h.x, w) + band(2300.0, 2572.0, h.x, w)));
        vec3 top = vec3(0.045, 0.046, 0.048) * day; top = mix(top, mix(vec3(0.05, 0.055, 0.058), vec3(0.34, 0.36, 0.38), smoothstep(905.0, 1330.0, h.y)) * day, band(918.0, 1330.0, h.y, w) * (band(900.0, 1738.0, h.x, w) + band(1840.0, 2600.0, h.x, w) + band(2740.0, 3390.0, h.x, w)));
        side = mix(side, top, smoothstep(884.0 - w, 884.0 + w, h.y)); c = mix(c, side, on); }
      outgoingLight = c * vec3(0.90, 0.93, 0.95) + 0.10 * outgoingLight; }` }); M.sideview.userData.set = (c) => tone.value.set(c.color); }
  const glass = (color, opacity) => settle(new THREE.MeshPhysicalMaterial({ color, roughness: 0.02, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, specularIntensity: 1, ior: 1.52, clearcoat: 0 }), shared, { key: 'glass', end: '{ float f = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b); vec3 spec = totalSpecular; float s = clamp(max(max(spec.r, spec.g), spec.b), 0.0, 1.0); diffuseColor.a = clamp(opacity + s * (1.0 - opacity), 0.0, 1.0); outgoingLight = (outgoingLight - spec) + spec / max(diffuseColor.a, 0.05); }' });
  M.glass = glass('#141d1a', 0.44); M.tint = glass('#17191a', 0.80); M.lens = glass('#dfe6ea', 0.10); M.redlens = glass('#2a0405', 0.22); M.orangelens = glass('#ff5a00', 0.55); M.amberlens = glass('#ffa000', 0.62); M.redglass = glass('#7c0410', 0.66);
  for (const [k, m] of Object.entries(M)) if (!m.name) m.name = k;
  // thin sheets that can be seen from behind are drawn from both sides; painted panels have linings of their own
  for (const k of ['dark', 'gloss', 'under', 'steel', 'silver', 'mesh', 'lined', 'seat', 'grey', 'trim', 'face', 'rotor', 'coarse', 'cast', 'alloy']) if (M[k]) M[k].side = THREE.DoubleSide;
  return M;
}
