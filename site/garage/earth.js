// Rock, earth and a steel deck: surfaces worked out in code, laid on a shape from its three sides at two scales, so that stone looks like stone from a hand's
// breadth away. Made when a ground is first asked for.
import * as THREE from '../watch3d/vendor/three.module.js';
import { settle } from './materials.js';
import { tilts } from './grain.js';

const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Noise that repeats after p steps. */
const even = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), g = (a, b) => hash(((i + a) % p + p) % p + s * 131, ((j + b) % p + p) % p + s * 57); return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v; };
const NAMES = { granite: 0, sandstone: 1, dirt: 2, sand: 3 };
/** One tile for each kind: the tilt of its relief in red and green, its tone in blue, its dark spots in alpha. */
function tile(kind, n = 512) {
  const h = new Float32Array(n * n), tone = new Float32Array(n * n), dark = new Float32Array(n * n), k = NAMES[kind], F = (x, y, p, s, m) => { let v = 0, a = 0.5; for (let i = 0; i < m; i++) { v += a * even(x * p / n, y * p / n, p, s + i); p *= 2; a *= 0.5; } return v / (1 - a * 2 * 0.5 || 1); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, big = F(x, y, 4, 1 + 10 * k, 5), fine = F(x, y, 32, 3 + 10 * k, 4), vein = Math.abs(F(x, y, 5, 7 + 10 * k, 4) - 0.5) * 2;
    if (k === 0) { const spot = even(x * 170 / n, y * 170 / n, 170, 21), chip = even(x * 85 / n, y * 85 / n, 85, 22), up = (a, b, v) => Math.max(0, Math.min(1, (v - a) / (b - a))); const pit = up(0.60, 0.78, F(x, y, 22, 27, 3)); h[i] = 14 * big + 11 * fine + 2.6 * spot + 2.2 * chip - 5 * pit - 3 * Math.max(0, 1 - vein * 40) * up(0.5, 0.65, big); tone[i] = 0.10 + 0.34 * big + 0.16 * fine + 0.22 * chip + 0.22 * spot; dark[i] = Math.max(0.72 * up(0.70, 0.84, spot), 0.5 * up(0.74, 0.88, chip), 0.45 * pit, 0.3 * Math.max(0, 1 - vein * 44) * up(0.5, 0.65, big)); }
    else if (k === 1) { const line = F(x * 0.125, y, 16, 25, 4), grit = even(x * 190 / n, y * 190 / n, 190, 41), pit = Math.max(0, Math.min(1, (F(x, y, 18, 44, 3) - 0.64) / 0.12)); h[i] = 9 * big + 9 * fine + 7 * line + 1.8 * grit - 7 * pit; tone[i] = 0.06 + 0.34 * line + 0.36 * big + 0.12 * fine + 0.12 * grit; dark[i] = Math.max(0.55 * pit, 0.35 * Math.max(0, (grit - 0.8) / 0.2)); }
    else { const lump = F(x, y, 13, 61, 4), grit = even(x * 200 / n, y * 200 / n, 200, 43); h[i] = 8 * big + 9 * fine + 9 * lump + 1.6 * grit; tone[i] = 0.10 + 0.36 * big + 0.2 * fine + 0.24 * lump + 0.12 * grit; dark[i] = 0.5 * Math.max(0, Math.min(1, (0.44 - lump) / 0.16)); }
  }
  if (k >= 2) { let s = 91 + k; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let q = 0; q < (k === 2 ? 1500 : 900); q++) { const cx = r() * n, cy = r() * n, a = 1.6 + (k === 2 ? 9 : 5) * r() ** 4, b = a * (0.6 + 0.4 * r()), t = r() * 3.1416, c = Math.cos(t), w = Math.sin(t), m = Math.ceil(a) + 1, tint = r(); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const u = (x * c + y * w) / a, v = (y * c - x * w) / b, d = 1 - u * u - v * v, i = ((Math.round(cy) + y + n) % n) * n + (Math.round(cx) + x + n) % n; if (d > 0) { h[i] += 1.1 * Math.sqrt(d) * a * 0.8; tone[i] = 0.25 + 0.75 * tint; } else if (d > -0.35 && y > 0) dark[i] = Math.max(dark[i], 0.4); } } }
  const o = tilts(h, n, n, 0.34); for (let i = 0; i < n * n; i++) { o[4 * i + 2] = 255 * Math.max(0, Math.min(1, tone[i])); o[4 * i + 3] = 255 * (1 - Math.max(0, Math.min(1, dark[i]))); }
  const t = new THREE.DataTexture(o, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const HEAD = `
varying vec3 vPlainN; varying vec2 vRim; uniform sampler2D stoneMap; uniform vec3 toneA, toneB, toneC; uniform vec2 stoneTile; uniform float stoneTilt; vec3 stoneBend; vec4 stoneSum;
vec4 stoneOn(vec3 p, vec3 w, out vec3 bend) { vec4 a = texture2D(stoneMap, p.zy), b = texture2D(stoneMap, p.xz), c = texture2D(stoneMap, p.xy); vec2 A = a.xy * 2.0 - 1.0, B = b.xy * 2.0 - 1.0, C = c.xy * 2.0 - 1.0; bend = vec3(0.0, A.y, A.x) * w.x + vec3(B.x, 0.0, B.y) * w.y + vec3(C.x, C.y, 0.0) * w.z; return a * w.x + b * w.y + c * w.z; }
`;
function stone(shared, kind, { a, b, c, size, rough = 0.88, tilt = 1, ragged = false }) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: rough, metalness: 0, specularIntensity: 0.5 }); m.name = kind;
  settle(m, shared, { key: 'stone' + (ragged ? 'r' : ''), least: 0.1, uniforms: { stoneMap: { value: tile(kind) }, toneA: { value: new THREE.Color(a) }, toneB: { value: new THREE.Color(b) }, toneC: { value: new THREE.Color(c) }, stoneTile: { value: new THREE.Vector2(...size) }, stoneTilt: { value: tilt } }, head: HEAD,
    // the tone goes in before light falls on it, the relief with the other normals
    normal: `{ vec3 w = pow(abs(normalize(vPlainN)), vec3(5.0)); w /= w.x + w.y + w.z; vec3 far, near; vec4 F = stoneOn(vPlain / stoneTile.x, w, far), N = stoneOn(vPlain / stoneTile.y + 0.37, w, near); float dim = length(vViewPosition), close = 1.0 - smoothstep(3500.0, 9000.0, dim);
      ${ragged ? 'if (vRim.x * 3.4 - 0.06 < 0.92 * (0.5 * N.z + 0.5 * F.z)) discard;' : ''}
      vec3 tone = mix(toneA, toneB, smoothstep(0.25, 0.75, F.z)); tone = mix(tone, toneC, 0.55 * smoothstep(0.45, 0.95, N.z)); tone *= mix(0.38, 1.0, min(mix(1.0, F.w, 0.7), mix(1.0, N.w, close))); diffuseColor.rgb = tone * mix(0.74, 1.2, N.z);
      vec3 q = (far * 1.05 + near * 1.0 * mix(0.4, 1.0, close)) * stoneTilt; normal = normalize(normal - (viewMatrix * vec4(q - vPlainN * dot(q, vPlainN), 0.0)).xyz); }` });
  const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); s.vertexShader = 'varying vec2 vRim;\n' + s.vertexShader.replace('vPlain = position;', 'vPlain = position; vRim = uv;'); if (!/attribute vec2 uv;/.test(s.vertexShader)) s.vertexShader = s.vertexShader; }; return m;
}
/** The four grounds, kept with the truck's other materials. */
export function earth(M, shared) {
  if (shared && !M.granite) { M.granite = stone(shared, 'granite', { a: '#57534e', b: '#8f897f', c: '#b5aea1', size: [1100, 300], tilt: 1.0 }); M.sandstone = stone(shared, 'sandstone', { a: '#7d4e3b', b: '#a97357', c: '#c79a7c', size: [900, 240], tilt: 0.9 }); M.dirt = stone(shared, 'dirt', { a: '#4c3b2b', b: '#7a6147', c: '#a08a6c', size: [1150, 330], rough: 0.95, ragged: true }); M.sand = stone(shared, 'sand', { a: '#6f3f2c', b: '#965f45', c: '#b58163', size: [1150, 330], rough: 0.95, ragged: true }); }
  return M;
}
/** Expanded metal: diamond holes cut in a sheet, and the frame it lies on. */
export function deck(M, shared) {
  if (shared && !M.sheet) {
    const n = 128, o = new Uint8Array(4 * n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, d = (a, b) => Math.abs(a) / 0.5 + Math.abs(b) / 0.5, e = Math.min(d(u - 0.5, v - 0.5), d(Math.min(u, 1 - u), Math.min(v, 1 - v))), i = 4 * (y * n + x); o[i] = o[i + 1] = o[i + 2] = 150 + 90 * Math.min(1, Math.max(0, (e - 0.72) * 4)); o[i + 3] = 255 * Math.max(0, Math.min(1, 0.5 + (e - 0.74) * 9)); }
    const t = new THREE.DataTexture(o, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 62, 1 / 27); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    M.sheet = settle(new THREE.MeshPhysicalMaterial({ color: '#7d7a76', map: t, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.7 }), shared, { least: 0.2 }); M.sheet.name = 'sheet';
    M.frame = settle(new THREE.MeshPhysicalMaterial({ color: '#2b3036', roughness: 0.5, metalness: 0.2 }), shared, { least: 0.15 }); M.frame.name = 'frame';
  }
  return M;
}
