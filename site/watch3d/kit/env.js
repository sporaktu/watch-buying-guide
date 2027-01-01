// A photo studio to reflect: dark walls, a few bright soft boxes and strip lights with hard edges.
// Polished steel is only as convincing as what it mirrors, so the lamps are given crisp shapes
// and strong contrast against the room.
import * as THREE from '../vendor/three.module.js';

function panel(scene, { pos, size, power, color = 0xffffff, lookAt = [0, 0, 0] }) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false });
  m.color.multiplyScalar(power);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), m);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  scene.add(mesh);
  return mesh;
}

export function buildStudio() {
  const scene = new THREE.Scene();

  // Room: a big inverted sphere with a soft vertical gradient.
  const g = new THREE.SphereGeometry(60, 48, 32);
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < g.attributes.position.count; i++) {
    const y = g.attributes.position.getY(i) / 60;
    const t = (y + 1) / 2;
    // never black: a polished part that mirrors only the room should still read as steel
    const v = 0.07 + 0.2 * Math.pow(t, 1.5);
    col[i * 3] = v * 0.96; col[i * 3 + 1] = v * 0.98; col[i * 3 + 2] = v * 1.06;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })));

  // Key soft box: front, above, to the left.
  panel(scene, { pos: [-14, 17, 20], size: [15, 15], power: 8.5, color: 0xfff6ea });
  // Overhead bank.
  panel(scene, { pos: [2, 30, 3], size: [30, 20], power: 4.2 });
  // Tall strip, front right: gives the long vertical streak on polished edges.
  panel(scene, { pos: [24, 5, 13], size: [3.2, 30], power: 9, color: 0xeef4ff });
  // Narrow strip, left: second edge light.
  panel(scene, { pos: [-27, 2, 2], size: [2.4, 26], power: 7 });
  // Back lights so the case back and clasp are not a black hole.
  panel(scene, { pos: [-12, 12, -24], size: [14, 12], power: 9, color: 0xf2f6ff });
  panel(scene, { pos: [18, -2, -22], size: [4, 26], power: 8 });
  // Low front fill and a floor bounce.
  panel(scene, { pos: [6, -16, 24], size: [22, 8], power: 2.2 });
  panel(scene, { pos: [0, -32, 0], size: [44, 44], power: 0.8, color: 0xdfe4ee });
  // Broad, dim side walls: something pale for the bracelet's flanks and the far side of the loop.
  panel(scene, { pos: [40, 4, -4], size: [36, 30], power: 0.62 });
  panel(scene, { pos: [-40, 6, -8], size: [36, 30], power: 0.5, color: 0xf3f0ea });
  panel(scene, { pos: [0, 6, -42], size: [50, 30], power: 0.55, color: 0xe9eef6 });
  panel(scene, { pos: [0, 8, 46], size: [60, 38], power: 0.7, color: 0xf1f3f6 });
  // Black flags: dark shapes for the bright ones to play against.
  panel(scene, { pos: [9, 22, 16], size: [9, 6], power: 0.0 });
  panel(scene, { pos: [-22, -10, 14], size: [8, 14], power: 0.0 });
  return scene;
}

export function makeEnvironment(renderer, size = 512) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = buildStudio();
  const rt = pmrem.fromScene(studio, 0, 0.1, 200, { size });
  pmrem.dispose();
  studio.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}

// three.js writes how many levels a reflection map has into every shader that reads it, and into the name it keeps the shader
// under. With maps of two sizes on one page (on a phone the display case's is 256 and the wrist's 512) a watch's shaders are
// therefore made twice, 20 to 30 of them. These two put an end to that: the shaders ask the map itself, and the map of the other
// size goes by the same name. What is drawn stays the same. Where all maps have one size neither is called.
const LEVELS = '( floor( log2( float( textureSize( envMap, 0 ).x ) ) + 0.5 ) - 3.0 )';      // the last level is 8 a side
/** From here on the shaders read the number of levels from the map. Before the first one is made. */
export function askTheMap() {
  for (const name of ['envmap_common_pars_fragment', 'envmap_physical_pars_fragment']) THREE.ShaderChunk[name] = THREE.ShaderChunk[name].replaceAll('ENVMAP_MAX_LOD', LEVELS);
}
/** A finished map (a render target of PMREMGenerator) goes by the name of one that is `size` a side. */
export function goesBy(map, size) {
  map.texture.mipmaps = Array.from({ length: Math.log2(size) - 2 }, (_, i) => ({ width: size >> i, height: size >> i })); return map;
}

// Adaptive reflection map size on weak GPUs (256 px instead of 512 px when PMREM blurs slowly).
// Enabled by default; pass ?adapt-room=0 to force it off (?adapt-room=1 forces it on).
const ADAPT_ROOM = true;
const PROBE_SIZE = 64, SLOW_ROOM_MS = 120, ROOM_KEY = 'wbm-3d-room', ROOM_DAYS = 7;
const adaptAsked = (() => {
  try {
    const url = (performance.getEntriesByType('navigation')[0] || location).name || location.href;
    return new URL(url).searchParams.get('adapt-room');
  } catch { return null; }
})();

export function adaptRoomEnabled() {
  return adaptAsked === '1' ? true : adaptAsked === '0' ? false : ADAPT_ROOM;
}

function gpuName(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '').slice(0, 120);
  } catch { return ''; }
}

/**
 * The reflection map size (quality.room, or 256 on a weak GPU when adaptive rooms are enabled).
 * Measures a single 64 px PMREM pass once per GPU and remembers the answer in localStorage for ROOM_DAYS,
 * separating GPU fill time from first-time shader compilation so a fast card with a slow CPU stays at 512.
 */
export function roomFor(renderer, quality) {
  const want = (quality && quality.room) || 512;
  if (!adaptRoomEnabled() || want <= 256) return want;
  try {
    const gl = renderer.getContext();
    if (!gl || (gl.isContextLost && gl.isContextLost())) return want;
    const gpu = gpuName(gl);
    try {
      const saved = JSON.parse(window.localStorage.getItem(ROOM_KEY) || 'null');
      if (saved && saved.gpu === gpu && (saved.room === 256 || saved.room === 512) && Date.now() - saved.at < ROOM_DAYS * 864e5) {
        return Math.min(want, saved.room);
      }
    } catch { /* no storage */ }
    const pmrem = new THREE.PMREMGenerator(renderer);
    const scene = new THREE.Scene();
    const geom = new THREE.SphereGeometry(10, 12, 8);
    const mat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: 0x445566 });
    scene.add(new THREE.Mesh(geom, mat));
    const px = new Uint8Array(4);
    const sync = () => { renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    pmrem.compileCubemapShader();
    sync();
    const t0 = performance.now();
    const r1 = pmrem.fromScene(scene, 0, 0.1, 200, { size: PROBE_SIZE });
    const t1 = performance.now();
    sync();
    const t2 = performance.now();
    r1.dispose();
    let ms = t2 - t1;   // GPU wait after submission; excludes first-time blur shader compilation on slow CPUs
    // If a driver blocked inside fromScene() itself (ms small, submit slow), time one warm pass to separate GPU from shader compile.
    if (ms < SLOW_ROOM_MS && t1 - t0 >= SLOW_ROOM_MS) {
      const t3 = performance.now();
      const r2 = pmrem.fromScene(scene, 0, 0.1, 200, { size: PROBE_SIZE });
      sync();
      ms = performance.now() - t3;
      r2.dispose();
    }
    pmrem.dispose(); geom.dispose(); mat.dispose();
    const room = ms >= SLOW_ROOM_MS ? 256 : want;
    try { window.localStorage.setItem(ROOM_KEY, JSON.stringify({ gpu, room, ms: Math.round(ms), at: Date.now() })); } catch { /* no storage */ }
    return room;
  } catch {
    return want;
  }
}

/** Screen-space backdrop: a dark neutral vignette, slightly lifted behind the watch. */
export function makeBackdrop() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(512, 470, 40, 512, 512, 760);
  g.addColorStop(0, '#3b4047');
  g.addColorStop(0.45, '#23262b');
  g.addColorStop(1, '#0c0d10');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
