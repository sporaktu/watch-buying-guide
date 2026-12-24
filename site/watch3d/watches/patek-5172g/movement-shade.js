// The shade between the calibre's storeys. Under a bridge's edge, down in a wheel's openings and beside a tall lever hardly any light gets in, and on the
// maker's pictures those dark seams are what makes the storeys readable. A lamp's cast shadow cannot give them, as polished metal shows only what it
// mirrors. So every part's outline is drawn by height into one small map (512 across, no canvas: node can check it), softened twice, and each point of the
// calibre is dimmed by how far its surroundings stand over it. One map, one lookup a pixel, no draw calls.
import * as THREE from '../../vendor/three.module.js';

const N = 512, SPAN = 30.4, TOP = 6;                             // pixels; millimetres across; the height that is full scale

/** parts: [{ outline, holes, h: top }] in the calibre's frame, as they lie. Returns the tallest height over each pixel, mm. */
export function heights(parts, floor = 1.2, rim = 14.8) {
  const m = new Float32Array(N * N), px = (v) => (v / SPAN + 0.5) * N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (Math.hypot(i + 0.5 - N / 2, j + 0.5 - N / 2) < rim / SPAN * N) m[j * N + i] = floor;
  for (const { outline, holes = [], h } of parts) {
    const loops = [outline, ...holes];
    let lo = Infinity, hi = -Infinity; for (const p of outline) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
    for (let j = Math.max(0, Math.floor(px(lo))); j <= Math.min(N - 1, Math.ceil(px(hi))); j++) {
      const v = ((j + 0.5) / N - 0.5) * SPAN, cut = [];
      for (const l of loops) for (let k = 0; k < l.length; k++) { const a = l[k], b = l[(k + 1) % l.length]; if ((a[1] > v) !== (b[1] > v)) cut.push(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      cut.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cut.length; k += 2) for (let i = Math.max(0, Math.round(px(cut[k]))); i < Math.min(N, Math.round(px(cut[k + 1]))); i++) if (h > m[j * N + i]) m[j * N + i] = h;
    }
  }
  return m;
}
/** Three box blurs, near enough a soft round one of that radius in mm. */
function soften(src, mm) {
  const r = Math.max(1, Math.round(mm / SPAN * N)), w = 2 * r + 1; let a = src.slice(), b = new Float32Array(N * N);
  for (let pass = 0; pass < 6; pass++) {                         // rows and columns by turns
    for (let j = 0; j < N; j++) { let s = 0; for (let i = -r; i <= r; i++) s += a[j * N + Math.max(0, i)]; for (let i = 0; i < N; i++) { b[i * N + j] = s / w; s += a[j * N + Math.min(N - 1, i + r + 1)] - a[j * N + Math.max(0, i - r)]; } }
    [a, b] = [b, a];
  }
  return a;
}
export function shadeMap(parts) {
  const h = heights(parts), near = soften(h, 0.14), far = soften(h, 0.5), d = new Uint8Array(N * N * 4), put = (v) => Math.max(0, Math.min(255, Math.round(v / TOP * 255)));
  for (let i = 0; i < N * N; i++) { d[4 * i] = put(near[i]); d[4 * i + 1] = put(far[i]); d[4 * i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; t.name = 'calibre shade'; return t;
}

/** Gives a material the shade. shade: { map: { value }, frame: { value: Matrix4 from the world to the calibre } }, shared by all the calibre's materials. */
export function shaded(m, shade) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.uniforms.uCalShade = shade.map; s.uniforms.uCalFrame = shade.frame;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uCalFrame;\nvarying vec3 vCal;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCal = ( uCalFrame * modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uCalShade;\nvarying vec3 vCal;')
      .replace('#include <aomap_fragment>', /* glsl */`#include <aomap_fragment>
        vec2 calOver = texture2D( uCalShade, vCal.xy / ${SPAN.toFixed(1)} + 0.5 ).rg * ${TOP.toFixed(1)} - vCal.z;
        float calAir = 1.0 - 0.62 * smoothstep( 0.05, 0.85, calOver.x ) - 0.26 * smoothstep( 0.1, 1.3, calOver.y );
        reflectedLight.indirectSpecular *= calAir; reflectedLight.indirectDiffuse *= calAir;
        reflectedLight.directSpecular *= calAir * 0.6; reflectedLight.directDiffuse *= calAir;   // the lamp behind, softer: tipped, it washed the stripes out`);
    if (!s.fragmentShader.includes('calAir') || !s.vertexShader.includes('vCal =')) console.error('movement: the shade did not take');
  };
  m.customProgramCacheKey = () => `${key}-calshade`;
  return m;
}
