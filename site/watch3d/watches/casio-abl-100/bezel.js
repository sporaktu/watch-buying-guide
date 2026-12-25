// The ABL-100's bezel, the rim under the glass and the glass. The bezel is one broad face, gently crowned, from the glass out to LINE.bezel; at the sides
// it turns over a soft bright edge into a steep slope, which runs on past the bezel's corner until it dies out at the groove between the two strips.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, rng } from '../../kit/geo.js';
import { D, LINE } from './dims.js';
import { leaned, EASE, FOOT, add, all4, bezelAt, bezelX, footLine, glassQuarter, mix, round, sheet, skin, smooth, stripTop, stripX, unit } from './case-shape.js';

const TOP = D.stripA[1];
const EDGE = { side: 0.17, top: 0.05 };      // [R] the round at the outer edge begins this far in: a white band 7 px wide in the picture at the sides, a fine line at 12
const LIP = 0.16;                            // [R] the bright line at the glass, 0.25 wide at the sides
const CROWN = 0.03;                          // [E] of the broad face
const LINE_DEEP = 0.22;                      // [E] of the fine dark line between bezel and strip
const GLASS = { gap: 0.03, round: 0.16 };    // [E]
const SHINE = { face: 0.10, under: 0.07 };
// The rim: how far in from the glass's edge and how high. Black: one slope [R, 0.42 wide in ABL-100WE-1A.png]. Gold: three steps, 0.33, 0.68 and 1.09 in [R, ABL-100WEG-9A.png].
const RIM = { black: [[-0.05, 6.56], [0.04, 6.56], [0.42, 6.40], [0.44, 6.34]], gold: [[0.33, 6.54], [0.68, 6.47], [1.09, 6.40]],
  tone: [1.3, 0.92, 0.6, 0.03] };                     // [R] the steps' light against the plate's own: 212, 175, 148 in the picture's red, the plate 185

/** How far it is from the glass's edge to the bezel's outer line along n, and whether that is the side or the straight top. */
function reach({ p, n }) {
  let a = 0, b = 6;
  for (let k = 0; k < 40; k++) { const t = (a + b) / 2; if (p[0] + n[0] * t < bezelX(p[1] + n[1] * t)) a = t; else b = t; }
  const top = n[1] > 1e-6 ? (TOP - p[1]) / n[1] : 99;
  return { w: Math.min(a, top), top: top < a };
}

/** Fine sand for the steps: a tile of 3.2 mm, a grain a pixel, laid over uv in mm / BRUSH_TILE. The plate's own sand is painted in dial.js. */
function grains() {
  const N = 80, r = rng(9), px = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { const v = 228 + 27 * (r() + r() - 1); px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; px[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(BRUSH_TILE / 3.2, BRUSH_TILE / 3.2); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export async function buildBezel({ M, F, S, look, report }) {
  const group = new THREE.Group(), polished = [], own = [];
  // ---- the columns of a quarter, with one through the corner
  let cols = glassQuarter();
  cols = cols.flatMap((c, i) => { const d = cols[i + 1]; if (!d) return [c]; const m = Math.ceil(Math.hypot(d.p[0] - c.p[0], d.p[1] - c.p[1]) / 0.7); return Array.from({ length: m }, (_, k) => ({ p: mix(c.p, d.p, k / m), n: unit(mix(c.n, d.n, k / m)) })); });
  const at = cols.findIndex(c => reach(c).top), [c0, c1] = [cols[at - 1], cols[at]];
  let lo = 0, hi = 1; const between = (t) => ({ p: mix(c0.p, c1.p, t), n: unit(mix(c0.n, c1.n, t)) });
  for (let k = 0; k < 40; k++) { const t = (lo + hi) / 2; if (reach(between(t)).top) hi = t; else lo = t; }
  cols.splice(at, 0, between(lo));
  const corner = at, far = cols.map(reach);
  const hit = far.map(({ w }, i) => cols[i].p.map((v, k) => v + cols[i].n[k] * w));
  if (Math.hypot(hit[corner][0] - D.stripA[0], hit[corner][1] - TOP) > 0.12) report.warnings.push(`bezel: its corner is at ${hit[corner].map(v => v.toFixed(2))}, not ${D.stripA}`);

  // ---- the broad face: its height at u of the way out
  const face = (w, u) => D.bezelIn + (D.bezelZ - D.bezelIn) * u + 4 * CROWN * u * (1 - u);
  const ease = (i) => (i >= corner ? EDGE.top : EDGE.top + (EDGE.side - EDGE.top) * Math.min(1, (hit[corner][1] - hit[i][1]) / 1.2));
  const stops = [0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92, 1], rows = [];
  cols.forEach((c, i) => {
    const { w } = far[i], row = [], put = (d, z) => row.push([c.p[0] + c.n[0] * d, c.p[1] + c.n[1] * d, z]), z0 = face(w, LIP / w);
    put(0, D.glassUnder - 0.2); put(0, z0 - LIP);
    for (let k = 1; k <= 5; k++) { const t = k / 6 * Math.PI / 2; put(LIP * (1 - Math.cos(t)), z0 - LIP * (1 - Math.sin(t))); }
    for (const s of stops) { const u = (LIP + (w - ease(i) - LIP) * s) / w; put(u * w, face(w, u)); }
    rows.push(row);
  });
  // two pieces that meet in a fold from the strip's corner to the glass's, as on the real one; at 3 o'clock and at 12 they meet their mirror images without one
  const last = rows[0].length - 1, side = skin(rows.slice(0, corner + 1), [0.2, 0, 1], { nor: (i, j, n) => (i === 0 ? unit([n[0], 0, n[2]]) : null) });
  const over = skin(rows.slice(corner), [0, 0.2, 1], { nor: (i, j, n) => (i === cols.length - 1 - corner ? unit([0, n[1], n[2]]) : null) });
  { // the fold fades towards the glass, where the two run on into each other
    const a = side.attributes.normal, b = over.attributes.normal, n = (q, i) => [q.getX(i), q.getY(i), q.getZ(i)];
    for (let j = 0; j <= last; j++) { const i = corner * (last + 1) + j, p = n(a, i), q = n(b, j), m = unit(add(p, q)), t = smooth(0.35, 1, (j - 7) / (last - 7)); a.setXYZ(i, ...unit(mix(m, p, t))); b.setXYZ(j, ...unit(mix(m, q, t))); }
  }
  const lean = (i) => [0, 1, 2].map(k => side.attributes.normal.array[(i * (last + 1) + last) * 3 + k]);
  polished.push(...all4(side), ...all4(over));

  // ---- 12 and 6: over a fine edge into the dark line beside the strip
  const straight = [];
  for (let i = corner; i < cols.length; i++) { const a = rows[i][last], x = hit[i][0]; straight.push([...round(rows[i][last - 1], [x, TOP, a[2] - 0.03], [x, TOP, a[2] - 1], 0.05, 4), [x, TOP, D.bezelZ - LINE_DEEP - 0.05]]); }
  polished.push(...all4(skin(straight, [0, 1, 0.5])));

  // ---- the sides: over a broad soft edge into the slope, down to its foot; past the corner the slope's upper edge is the end of the lined strip
  const slope = [], foot = footLine(), N = 7, down = (P, Q) => [0.02, 0.15, 0.4, 0.65, 0.9, 1].map(t => { const m = mix(P, Q, t), h = 0.12 * t * (1 - t); return [m[0] + h, m[1], m[2] + h * 0.4]; });
  const section = (A, P, Q) => {
    const d = Math.hypot(...P.map((v, k) => v - A[k])), u = unit(Q.map((v, k) => v - P[k])), B = add(P, u, d), bow = Array.from({ length: N + 1 }, (_, k) => { const t = k / N; return A.map((v, c) => v * (1 - t) ** 2 + 2 * P[c] * t * (1 - t) + B[c] * t * t); });
    return [...bow, ...down(B, Q), [Q[0] - 0.02, Q[1], Q[2] - 0.05], [Q[0] - 0.05, Q[1], Q[2] - 0.35]];
  };
  for (let i = 0; i <= corner; i++) {
    const A = rows[i][last], u = unit(A.map((v, k) => v - rows[i][last - 1][k])), n = i === corner ? bezelAt(TOP).n : bezelAt(hit[i][1]).n, o = i === corner ? D.stripA : hit[i];
    slope.push(section(A, add(A, u, ease(i)), [o[0] + n[0] * FOOT.out, o[1] + n[1] * FOOT.out, FOOT.z]));
  }
  const y0 = TOP + bezelAt(TOP).n[1] * FOOT.out, y1 = D.stripB[1] - 0.02;
  for (let k = 1; k <= 14; k++) {
    const t = k / 14, y = TOP + (y1 - TOP) * t, x = stripX(y), z = stripTop(y), q = y0 + (y1 - y0) * t;
    slope.push(section([x - EASE, y, z], [x, y, z], [Math.max(foot(q), x + 0.06), q, Math.min(FOOT.z, z - 0.1)]));
  }
  polished.push(...all4(skin(slope, [1, 0.2, 0.4], { nor: (i, j, n) => (i === 0 ? unit([n[0], 0, n[2]]) : j === 0 && i <= corner ? lean(i) : null) })));

  // ---- the rim under the glass's edge
  const run = []; cols.forEach((c, i) => run.push(i ? run[i - 1] + Math.hypot(c.p[0] - cols[i - 1].p[0], c.p[1] - cols[i - 1].p[1]) : 0));     // the lines run along the glass's edge
  const band = (list, shade = null) => all4(skin(cols.map(({ p, n }) => list.map(([d, z]) => [p[0] - n[0] * d, p[1] - n[1] * d, z])), [0, 0, 1], { shade, uv: (p, i, j) => [run[i], list[j][0]] }));
  const add3 = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; if (order) m.renderOrder = order; else m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  if (look.plate.finish !== 'grain') add3(merge(band(RIM.black)), F.rim, 'black rim');
  else {
    // three matte steps (two on the gray plate, whose printed ring follows them), each darker than the one outside it, behind a fine dark line at the glass: the plate's own sandy gold paint [R], shaded by vertex colors
    const sand = grains(), m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(look.plate.ground).multiply(new THREE.Color().setRGB(0.80, 0.83, 0.855)), map: sand, metalness: 0.72, roughness: 0.43, specularIntensity: 0.6, vertexColors: true });
    m.userData.sparkle = { room: 'soft', strength: 0.9 }; own.push(m, sand);
    const list = [[[-0.05, 6.55], [0.045, 6.55], RIM.tone[3]]], g = look.plate.ring ? RIM.gold.slice(0, 2) : RIM.gold; let d0 = 0.045;
    g.forEach(([d, z], k) => { list.push([[d0, z], [d - 0.03, z], RIM.tone[k]], [[d - 0.03, z], [d, z - 0.025], [d, (g[k + 1] || [0, D.plateZ - 0.01])[1]], RIM.tone[k] * 0.8]); d0 = d; });
    add3(merge(list.flatMap(l => { const c = l.pop(); return band(l, () => c); })), m, 'rim steps');
  }
  add3(leaned(merge(polished)), S.polished, 'bezel');

  // ---- the glass: flat resin, 0.2 proud of the bezel, with a rounded edge. Its shells only add their reflections.
  const clear = (from, k) => { const m = from.clone(); m.specularIntensity = k; return m; };
  const mats = [clear(M.crystalInner, SHINE.under), clear(M.crystal, SHINE.face)];
  const outline = (d) => { const q = cols.map(({ p, n }) => [p[0] - n[0] * d, p[1] - n[1] * d]), h = [...q, ...q.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; return [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [x, -y])]; };
  const r = GLASS.round, top = GLASS.gap + r, rounded = [[GLASS.gap, D.bezelIn - 0.15], [GLASS.gap, D.glassZ - r]];
  for (let k = 1; k <= 5; k++) { const a = Math.PI / 2 * k / 5; rounded.push([top - r * Math.cos(a), D.glassZ - r + r * Math.sin(a)]); }
  add3(sheet(outline(GLASS.gap), ([x, y]) => [x, y, D.glassUnder], [0, 0, 1]), mats[0], 'crystal underside', 19);
  add3(merge([sheet(outline(top), ([x, y]) => [x, y, D.glassZ], (p) => [p[0] * 0.0006, p[1] * 0.0006, 1]), ...band(rounded)]), mats[1], 'crystal', 20);

  const box = new THREE.Box3().setFromObject(group);
  if (Math.abs(box.max.z - D.glassZ) > 0.01) report.warnings.push(`bezel: its top is ${box.max.z.toFixed(3)}, not ${D.glassZ}`);
  const wide = LINE.bezel[0][0] + FOOT.out;
  if (Math.abs(box.max.x - wide) > 0.08) report.warnings.push(`bezel: its foot is ${box.max.x.toFixed(2)} from the middle, not ${wide.toFixed(2)}`);
  return { group, dispose() { [...mats, ...own].forEach(m => m.dispose()); } };
}
