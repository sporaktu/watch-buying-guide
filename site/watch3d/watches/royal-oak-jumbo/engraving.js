// Lettering cut into metal with a round-nosed tool: every letter is a few strokes of one width, and the cut is a small
// picture (how deep, which way its walls lean, where it ends) worked out from the distance to the nearest stroke, laid
// a hair over the metal. Where two strokes cross, the deeper wins, as with a real tool.
import * as THREE from '../../vendor/three.module.js';

const DEPTH = 0.13;            // [E] mm at the middle of a stroke
const PER_MM = 90;

const oval = (cx, cy, rx, ry, n = 28) => Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.cos(2 * Math.PI * i / n), cy + ry * Math.sin(2 * Math.PI * i / n)]);
const arc = (cx, cy, rx, ry, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });

// "Royal Oak", traced from the photograph of a 16202ST's back (research file) at 121 pixels to the mm: the strokes'
// middles, in those pixels, y down. The O and the a are linked, as on the watch. The line is straight, not curved.
const TRACE = [
  [[230, 350], [230, 152], ...arc(306, 197, 46, 45, -90, 90), [230, 242]], [[290, 246], [345, 350]],
  oval(444, 293, 51, 57),
  [[535, 234], [586, 316]], [[637, 236], [557, 432]],
  oval(729, 295, 50, 56), [[777, 238], [777, 354]],
  [[840, 160], [840, 355]],
  oval(1010, 260, 81, 98),
  oval(1088, 297, 42, 57), [[1140, 243], [1140, 356]],
  [[1203, 163], [1203, 360]], [[1262, 246], [1212, 296]], [[1226, 284], [1280, 362]],
];
/** { w, paths } in mm: w the tool's width, paths centred on the middle of the word. */
export const ROYAL_OAK = { w: 0.31, paths: TRACE.map(p => p.map(([x, y]) => [(x - 751) / 121, (257 - y) / 121])) };

/** strokes { w, paths } -> { mesh, dispose() }: a flat piece looking along +Z, centred on the strokes' own origin. */
export function engraving({ w, paths }, color) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const seg = [];
  for (const p of paths) p.forEach((a, i) => {
    x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]);
    if (i) seg.push([p[i - 1][0], p[i - 1][1], a[0], a[1]]);
  });
  const m = w / 2 + 0.06; x0 -= m; x1 += m; y0 -= m; y1 += m;
  const W = Math.ceil((x1 - x0) * PER_MM), H = Math.ceil((y1 - y0) * PER_MM), px = (x1 - x0) / W, py = (y1 - y0) / H;
  const dist = new Float32Array(W * H).fill(1);
  for (const [ax, ay, bx, by] of seg) {                  // only the pixels near each stroke
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - m - x0) / px)), i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + m - x0) / px));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - m - y0) / py)), j1 = Math.min(H - 1, Math.ceil((Math.max(ay, by) + m - y0) / py));
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = x0 + (i + 0.5) * px, y = y0 + (j + 0.5) * py, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l));
      const d = Math.hypot(x - ax - dx * t, y - ay - dy * t), k = j * W + i;
      if (d < dist[k]) dist[k] = d;
    }
  }
  const depth = (i, j) => { const u = Math.min(1, dist[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))] / (w / 2)); return -DEPTH * Math.sqrt(1 - u * u); };
  const nrm = new Uint8Array(W * H * 4), col = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = (j * W + i) * 4, gx = (depth(i + 1, j) - depth(i - 1, j)) / (2 * px), gy = (depth(i, j + 1) - depth(i, j - 1)) / (2 * py), l = Math.hypot(gx, gy, 1);
    nrm[k] = 127.5 - 127.5 * gx / l; nrm[k + 1] = 127.5 - 127.5 * gy / l; nrm[k + 2] = 127.5 + 127.5 / l; nrm[k + 3] = 255;
    col[k] = col[k + 1] = col[k + 2] = 255; col[k + 3] = 255 * Math.min(1, Math.max(0, (w / 2 - dist[j * W + i]) / px + 0.5));
  }
  const tex = (d) => {
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  };
  const map = tex(col), normalMap = tex(nrm);
  const mat = new THREE.MeshStandardMaterial({ color, map, normalMap, metalness: 0.9, roughness: 0.42, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), mat);
  mesh.name = 'engraving';
  return { mesh, dispose() { map.dispose(); normalMap.dispose(); mat.dispose(); } };
}
