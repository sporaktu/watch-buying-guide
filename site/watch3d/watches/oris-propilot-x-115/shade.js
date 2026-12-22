// The shade inside an open watch. The stage lights every surface as if it stood free, so a wheel 6 mm down a hole came
// out as bright as the dial. Here each surface of the calibre is darkened by how much of the light it really sees.
// Two height maps are drawn from the finished geometry, one from the front and one from behind; from a point the horizon
// is walked in a ring of directions on the map, and what stays open above it is the light that point gets.
// Small faces carry the result in their vertex colours. Large flat ones have no points in their middle, so they get it
// from a texture: one tile for each height at which such faces lie. Parts that turn get the mean over a full turn.
import * as THREE from '../../vendor/three.module.js';

const HALF = 17.6, N = 300, STEP = 2 * HALF / N;           // the height maps: mm from the middle, cells across, mm a cell
const DIRS = 10, REACH = [0.3, 0.7, 1.3, 2.2, 3.6, 5.8], LIFT = 0.07;
const TILE = 128, ROW = 8, FLAT_EDGE = 1.4, LEVEL = 0.2;  // the texture: cells of a tile, tiles in a row, longest edge of a face that needs none, mm one tile stands for
const FLOOR = 0.1, CURVE = 1.15;                           // what the deepest corner keeps (light also goes from metal to metal), and how fast it falls

/** Height maps of the meshes: front[i] the highest z over a cell, back[i] the lowest. */
function heights(meshes, collars) {
  const front = new Float32Array(N * N).fill(-1e3), back = new Float32Array(N * N).fill(1e3), v = new THREE.Vector3();
  for (const m of meshes) {
    const P = m.geometry.attributes.position, X = m.geometry.index, n = X ? X.count : P.count, Q = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.userData.toWatch); Q[3 * i] = (v.x + HALF) / STEP - 0.5; Q[3 * i + 1] = (v.y + HALF) / STEP - 0.5; Q[3 * i + 2] = v.z; }
    for (let t = 0; t < n; t += 3) {
      const a = 3 * (X ? X.getX(t) : t), b = 3 * (X ? X.getX(t + 1) : t + 1), c = 3 * (X ? X.getX(t + 2) : t + 2);
      const ax = Q[a], ay = Q[a + 1], bx = Q[b], by = Q[b + 1], cx = Q[c], cy = Q[c + 1], d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(d) < 1e-6) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), x1 = Math.min(N - 1, Math.floor(Math.max(ax, bx, cx)));
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), y1 = Math.min(N - 1, Math.floor(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const s = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / d, u = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / d;
        if (s < -1e-3 || u < -1e-3 || s + u > 1.001) continue;
        const z = Q[a + 2] + s * (Q[b + 2] - Q[a + 2]) + u * (Q[c + 2] - Q[a + 2]), i = y * N + x;
        if (z > front[i]) front[i] = z; if (z < back[i]) back[i] = z;
      }
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {   // the rings that stand round the calibre in front and behind
    const r = Math.hypot((x + 0.5) * STEP - HALF, (y + 0.5) * STEP - HALF), i = y * N + x;
    if (r > collars.front[0]) front[i] = Math.max(front[i], collars.front[1]);
    if (r > collars.back[0]) back[i] = Math.min(back[i], collars.back[1]);
  }
  return { front, back };
}
const mats = o => [].concat(o.material);
const RING = Array.from({ length: DIRS }, (_, k) => [Math.cos((k + 0.5) / DIRS * 2 * Math.PI), Math.sin((k + 0.5) / DIRS * 2 * Math.PI)]);
/** The share of light a level spot at (x, y, z) gets from in front (up) or from behind. */
function open(map, x, y, z, up) {
  let sum = 0;
  for (const [cx, cy] of RING) {
    let t = 0;
    for (const s of REACH) {
      const i = Math.floor((x + cx * s + HALF) / STEP), j = Math.floor((y + cy * s + HALF) / STEP);
      if (i < 0 || j < 0 || i >= N || j >= N) break;
      const h = map[j * N + i], e = (up ? h - z : z - h) - LIFT;
      if (e > t * s) t = e / s;
    }
    sum += 1 / (1 + t * t);
  }
  return FLOOR + (1 - FLOOR) * (sum / DIRS) ** CURVE;
}

/**
 * root: the group whose metal is shaded (the calibre). others: groups that only stand in the light (the dial).
 * still(mesh): false for what turns. mesh.userData.shade, 0 to 1: how much of it that mesh takes (1 when absent). collars: { front: [radius, z], back: [radius, z] }. Everything is in root's parent's space.
 * Returns { dispose, tiles, ms }.
 */
export function shade({ root, others = [], still, collars }) {
  const t0 = performance.now(), inv = new THREE.Matrix4(), all = [], own = [];
  root.parent.updateMatrixWorld(true); inv.copy(root.parent.matrixWorld).invert();
  const collect = (g, list) => g.traverse(o => { if (o.isMesh && o.geometry.attributes.normal && !mats(o).every(m => m.transparent)) { o.userData.toWatch = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); all.push(o); if (list) list.push(o); } });
  collect(root, own); others.forEach(g => collect(g));
  const map = heights(all, collars), p = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const levels = new Map(), jobs = [], twins = new Map(), seen = new Set(), made = [];
  for (const m of own) {
    let g = m.geometry; const quiet = still(m) && !m.userData.wind, textured = quiet && !Array.isArray(m.material) && !m.material.map;   // a hairspring rewrites its own points: its geometry stays
    if ((textured && g.index) || seen.has(g)) { g = textured && g.index ? g.toNonIndexed() : g.clone(); made.push(g); m.geometry = g; }
    seen.add(g);
    const P = g.attributes.position, S = g.attributes.normal, was = g.attributes.color, W = was ? was.itemSize : 3, C = new Float32Array(P.count * W), U = textured ? new Float32Array(P.count * 2) : null, means = new Map();
    nm.getNormalMatrix(m.userData.toWatch); c.setFromMatrixPosition(m.userData.toWatch);
    const at = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m.userData.toWatch); n.fromBufferAttribute(S, i).applyMatrix3(nm).normalize();
      at[4 * i] = p.x; at[4 * i + 1] = p.y; at[4 * i + 2] = p.z; at[4 * i + 3] = n.z;
    }
    const much = m.userData.shade ?? 1;   // a part that already carries shade of its own asks for less
    const light = i => { const x = at[4 * i], y = at[4 * i + 1], z = at[4 * i + 2], w = Math.min(1, Math.max(0, 0.5 + 0.9 * at[4 * i + 3])); return 1 - much * (1 - (w > 0 ? w * open(map.front, x, y, z, true) : 0) - (w < 1 ? (1 - w) * open(map.back, x, y, z, false) : 0)); };
    const flat = new Uint8Array(P.count);
    if (textured) for (let i = 0; i < P.count; i += 3) {
      const z = at[4 * i + 2], f = at[4 * i + 3];
      if (Math.abs(f) < 0.995 || Math.abs(at[4 * i + 6] - z) > 0.02 || Math.abs(at[4 * i + 10] - z) > 0.02) continue;
      const e = (a, b) => Math.hypot(at[4 * a] - at[4 * b], at[4 * a + 1] - at[4 * b + 1]);
      if (Math.max(e(i, i + 1), e(i + 1, i + 2), e(i, i + 2)) < FLAT_EDGE) continue;
      const key = Math.round(z / LEVEL) * (f > 0 ? 1 : -1) + (f > 0 ? 0 : -1000);
      if (!levels.has(key)) levels.set(key, { n: levels.size + 1, z: 0, k: 0, up: f > 0, box: [1e3, 1e3, -1e3, -1e3] });
      const l = levels.get(key); l.z += z; l.k++;
      for (let j = i; j < i + 3; j++) { flat[j] = 1; const b = l.box, x = at[4 * j], y = at[4 * j + 1]; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
      jobs.push([U, i, l, at]);
    }
    if (!quiet) for (let i = 0; i < P.count; i++) {      // the mean round the axis, for each radius, height and side
      const key = `${Math.round(Math.hypot(at[4 * i] - c.x, at[4 * i + 1] - c.y) * 2.5)} ${Math.round(at[4 * i + 2] * 8)} ${Math.round(at[4 * i + 3] * 2)}`;
      let k = means.get(key);
      if (k === undefined) {
        const r = Math.hypot(at[4 * i] - c.x, at[4 * i + 1] - c.y), s = [...at.slice(4 * i, 4 * i + 4)]; k = 0;
        for (let d = 0; d < 16; d++) { at[4 * i] = c.x + r * Math.cos(d * Math.PI / 8); at[4 * i + 1] = c.y + r * Math.sin(d * Math.PI / 8); k += light(i) / 16; }
        at.set(s, 4 * i); means.set(key, k);
      }
      C[W * i] = k;
    } else for (let i = 0; i < P.count; i++) C[W * i] = flat[i] ? 1 : light(i);
    for (let i = 0; i < P.count; i++) { const k = C[W * i]; for (let j = 0; j < 3; j++) C[W * i + j] = k * (was ? was.getComponent(i, j) : 1); if (W > 3) C[W * i + 3] = was.getComponent(i, 3); }
    g.setAttribute('color', new THREE.BufferAttribute(C, W));
    if (U) g.setAttribute('uv1', new THREE.BufferAttribute(U, 2));
    const twin = one => {
      const key = one.uuid + textured;
      if (!twins.has(key)) { const t = one.clone(); t.vertexColors = true; twins.set(key, { t, textured }); }
      return twins.get(key).t;
    };
    m.material = Array.isArray(m.material) ? m.material.map(twin) : twin(m.material);
    delete m.userData.toWatch;
  }
  others.forEach(g => g.traverse(o => { delete o.userData.toWatch; }));
  // the tiles; number 0 is white, for the faces that carry their shade in their own colours
  const rows = Math.ceil((levels.size + 1) / ROW), w = ROW * TILE, h = rows * TILE, data = new Uint8Array(w * h * 4).fill(255), cell = 2 * HALF / TILE;
  for (const l of levels.values()) {
    const z = l.z / l.k, ox = l.n % ROW * TILE, oy = Math.floor(l.n / ROW) * TILE, b = l.box.map((v, i) => Math.min(TILE - 1, Math.max(0, Math.floor((v + HALF) / cell) + (i < 2 ? -2 : 2))));
    for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) {
      const k = Math.round(255 * open(l.up ? map.front : map.back, (x + 0.5) * cell - HALF, (y + 0.5) * cell - HALF, z, l.up)), i = 4 * ((oy + y) * w + ox + x);
      data[i] = data[i + 1] = data[i + 2] = k;
    }
  }
  const tex = new THREE.DataTexture(data, w, h); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.channel = 1; tex.needsUpdate = true;
  for (const m of own) { const u = m.geometry.attributes.uv1; if (u) for (let i = 0; i < u.count; i++) u.setXY(i, TILE / 2 / w, TILE / 2 / h); }
  for (const [U, i, l, at] of jobs) for (let j = i; j < i + 3; j++) {
    U[2 * j] = (l.n % ROW * TILE + (at[4 * j] + HALF) / cell) / w; U[2 * j + 1] = (Math.floor(l.n / ROW) * TILE + (at[4 * j + 1] + HALF) / cell) / h;
  }
  for (const { t, textured } of twins.values()) if (textured) t.map = tex;
  return { dispose() { tex.dispose(); made.forEach(g => g.dispose()); for (const { t } of twins.values()) t.dispose(); }, tiles: levels.size, ms: performance.now() - t0 };
}
