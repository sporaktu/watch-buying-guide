// Tests tools/wrist-depth.mjs, tools/held-depth.mjs, tools/watch3d-band.mjs and tools/watch3d-seams.mjs against synthetic
// fixture watches built in a temporary directory (none added to the site).
//
//   watch3d-render 240 node tools/depth-check.mjs
//
// Cases:
//   1. edge-strap       21 mm cloth strap whose corners all lie more than 9 mm from the middle: must FAIL wrist-depth.mjs
//                       on both the width check and the independent buried-skin check (naming the strap meshes), and FAIL
//                       held-depth.mjs on the width check.
//   2. good-strap       the same strap with interior points across both faces (-6, 0, 6 mm): must PASS wrist-depth.mjs
//                       (both arms) and held-depth.mjs (both arms).
//   3. buried-strap     strap with points across |x| <= 9 (so the width check passes) plus a forearm wrap sunk beneath the
//                       drawn skin while wrist-section depth stays within 0.29 mm: must FAIL wrist-depth.mjs via the
//                       independent drawn-skin buried check, naming the buried mesh.
//   4. seams-shortened  two-finish link bracelet whose first recorded seam belongs to a link removed on a 125 mm feminine
//                       wrist: must PASS wrist-depth.mjs --arm f 125 (proving the seam self-test picks a surviving whole seam).
//   5. edge-coil        sprung coil (kit/coil.js) whose flat strip has corners only > 9 mm from its middle: must FAIL both
//                       wrist-depth.mjs and held-depth.mjs on the width check, naming the coil mesh.
// Exits 0 only when every check behaves as expected.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS = path.join(ROOT, 'tools');

/** Creates an isolated site root overlaying ROOT/site with synthetic fixture watches under site/watch3d/watches/. */
function makeFixtureRoot(fixtures) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'watch3d-depth-test-'));
  const site = path.join(tmp, 'site'), w3 = path.join(site, 'watch3d'), watches = path.join(w3, 'watches');
  mkdirSync(watches, { recursive: true });
  for (const name of readdirSync(path.join(ROOT, 'site'))) {
    if (name !== 'watch3d') symlinkSync(path.join(ROOT, 'site', name), path.join(site, name));
  }
  for (const name of readdirSync(path.join(ROOT, 'site', 'watch3d'))) {
    if (name !== 'watches') symlinkSync(path.join(ROOT, 'site', 'watch3d', name), path.join(w3, name));
  }
  for (const [id, source] of Object.entries(fixtures)) {
    const dir = path.join(watches, id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'index.js'), source);
  }
  return tmp;
}

/** Minimal 44 mm watch head (case, dial, case back, lugs to y = +-25.5). */
const HEAD_SRC = `
function makeHead(THREE, M) {
  const head = new THREE.Group(); head.name = 'head';
  const caseG = new THREE.Group(); caseG.name = 'case'; head.add(caseG);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 9, 48).rotateX(Math.PI / 2).translate(0, 0, -0.5), M.steel);
  body.name = 'case body'; caseG.add(body);
  for (const sy of [1, -1]) for (const sx of [1, -1]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7, 6).translate(sx * 12.4, sy * 22, -1.5), M.steel);
    lug.name = 'lug'; caseG.add(lug);
  }
  const dialG = new THREE.Group(); dialG.name = 'dial'; head.add(dialG);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.5, 48).rotateX(Math.PI / 2).translate(0, 0, 4.1), M.dial || M.steel);
  dial.name = 'dial disc'; dialG.add(dial);
  const backG = new THREE.Group(); backG.name = 'back'; head.add(backG);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 0.6, 48).rotateX(Math.PI / 2).translate(0, 0, -5.2), M.steel);
  back.name = 'case back'; backG.add(back);
  return head;
}
`;

/** Builds a 21 mm two-half strap watch. Empty `faceXs` puts every strap corner at |x| > 9 mm. Optional `forearmWrap` adds a wrap past x = -28 mm that sinks into the widening forearm skin. */
function strapFixture({ id, faceXs, forearmWrap = false }) {
  return `import * as THREE from '../../vendor/three.module.js';
export const about = { id: ${JSON.stringify(id)}, label: 'test fixture', hint: 'test' };
${HEAD_SRC}
function smooth(pts, step) {
  const fine = [], N = pts.length;
  for (let i = 0; i + 1 < N; i++) {
    const b = pts[i], c = pts[i + 1], a = pts[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], d = pts[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]];
    const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.1));
    for (let k = 0; k < n; k++) { const t = k / n; fine.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  }
  fine.push(pts[N - 1]);
  const at = [0]; for (let i = 1; i < fine.length; i++) at.push(at[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const length = at[at.length - 1], n = Math.round(length / step), out = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = length * i / n; while (k < fine.length - 2 && at[k + 1] < s) k++;
    const f = (s - at[k]) / (at[k + 1] - at[k] || 1); out.push([0, 1].map(j => fine[k][j] + (fine[k + 1][j] - fine[k][j]) * f));
  }
  return { points: out, length };
}
const framed = (pts) => pts.map((p, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return { p, t, n: [-t[1], t[0]] };
});
export function build({ M }) {
  const group = new THREE.Group(); group.name = 'watch';
  group.add(makeHead(THREE, M));
  const T = 1.0, OVER = 1.05, hw = 10.5, e = 0.35, ht = T / 2, FACE = ${JSON.stringify(faceXs)};
  const half = [[23.2, -2.5], [27.0, -4.6], [28.7, -9.5], [29.7, -16], [29.8, -24], [28.6, -32], [25.6, -39.5], [20, -45.7], [13, -49.4], [6, -51], [0, -51.4]];
  const { points, length } = smooth([...half, ...half.slice(0, -1).reverse().map(([y, z]) => [-y, z])], 0.5);
  const line = framed(points);
  const at = (s) => {
    const x = Math.min(line.length - 1.001, Math.max(0, s / length * (line.length - 1))), i = Math.floor(x), f = x - i, a = line[i], b = line[i + 1];
    const p = [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f], t = [a.t[0] + (b.t[0] - a.t[0]) * f, a.t[1] + (b.t[1] - a.t[1]) * f], l = Math.hypot(...t) || 1;
    return { p, t: [t[0] / l, t[1] / l], n: [-t[1] / l, t[0] / l] };
  };
  const run = (a, b, h) => { const n = Math.ceil((b - a) / 0.8); return Array.from({ length: n + 1 }, (_, i) => { const s = a + (b - a) * i / n, f = at(s), d = h(s); return [f.p[0] + f.n[0] * d, f.p[1] + f.n[1] * d]; }); };
  const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const twelveF = framed(smooth(run(0, 62, () => 0), 0.5).points);
  const sixF = framed(smooth(run(18, length, (s) => OVER * (1 - ease((s - 63) / 8))), 0.5).points);
  function bandGeo(F, xOff = 0, halfW = hw, face = FACE) {
    const corner = (cx, ch, a0) => Array.from({ length: 4 }, (_, k) => { const a = a0 + k / 3 * Math.PI / 2; return [cx + e * Math.cos(a), ch + e * Math.sin(a), Math.cos(a), Math.sin(a)]; });
    const sec = [...corner(halfW - e, ht - e, 0), ...face.map(x => [x, ht, 0, 1]), ...corner(-halfW + e, ht - e, Math.PI / 2), ...corner(-halfW + e, -ht + e, Math.PI), ...face.map(x => [-x, -ht, 0, -1]), ...corner(halfW - e, -ht + e, 1.5 * Math.PI)];
    sec.push(sec[0]);
    const P = [], N = [], I = [], m = sec.length;
    F.forEach((f) => { for (const [cx, h, nx, nh] of sec) { P.push(cx + xOff, f.p[0] + f.n[0] * h, f.p[1] + f.n[1] * h); N.push(nx, f.n[0] * nh, f.n[1] * nh); } });
    for (let k = 0; k + 1 < F.length; k++) for (let j = 0; j + 1 < m; j++) { const a = k * m + j, c = a + m; I.push(a, c, a + 1, a + 1, c, c + 1); }
    for (const k of [0, F.length - 1]) {
      const base = P.length / 3, f = F[k], out = k ? 1 : -1;
      for (let j = 0; j < m; j++) { const v = k * m + j; P.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); N.push(0, f.t[0] * out, f.t[1] * out); }
      for (let j = 1; j < m - 2; j++) k ? I.push(base, base + j + 1, base + j) : I.push(base, base + j, base + j + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
    return g;
  }
  const strap = new THREE.Group(); strap.name = 'strap'; group.add(strap);
  const cloth = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.8 });
  const m12 = new THREE.Mesh(bandGeo(twelveF), cloth); m12.name = "strap, 12 o'clock half"; strap.add(m12);
  const m6 = new THREE.Mesh(bandGeo(sixF), cloth); m6.name = "strap, 6 o'clock half"; strap.add(m6);
  if (${forearmWrap}) {
    // Runs alongside the strap up the widening forearm (x = -81..-69) at the wrist section's radius: wrist-section depth
    // stays <= 0.25 mm and |x| <= 9 is well measured, yet the drawn forearm skin buries this wrap cleanly from outside.
    const wrapF = framed(smooth(run(10, length - 10, () => 0), 0.5).points);
    const mw = new THREE.Mesh(bandGeo(wrapF, -75, 6, [3, 0, -3]), cloth);
    mw.name = 'strap, forearm wrap';
    strap.add(mw);
  }
  const buckle = new THREE.Group(); buckle.name = 'buckle'; strap.add(buckle);
  const bf = at(54);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(22, 3.2, 1.2), M.steel);
  bar.name = 'buckle bar';
  bar.position.set(0, bf.p[0] + bf.n[0] * (OVER + ht + 0.8), bf.p[1] + bf.n[1] * (OVER + ht + 0.8));
  bar.rotation.x = Math.atan2(bf.t[1], bf.t[0]);
  buckle.add(bar);
  return { group, tick() {}, report: { warnings: [] } };
}`;
}

/** Two-finish link bracelet whose first recorded seam (edges[0]) belongs to a removable link dropped on a 125 mm feminine wrist. */
function seamsShortenedFixture() {
  return `import * as THREE from '../../vendor/three.module.js';
export const about = { id: 'seams-shortened', label: 'test fixture', hint: 'test' };
${HEAD_SRC}
export function build({ M }) {
  const group = new THREE.Group(); group.name = 'watch';
  group.add(makeHead(THREE, M));
  const bracelet = new THREE.Group(); bracelet.name = 'bracelet'; group.add(bracelet);
  const half = [[24, -2.5], [27.5, -6], [29.5, -13], [29.8, -22], [28.2, -31], [24.5, -39], [18, -45.5], [9.5, -49.5], [0, -51]];
  const pts = [...half, ...half.slice(0, -1).reverse().map(([y, z]) => [-y, z])];
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = at[at.length - 1];
  const sample = (s) => {
    let k = 0; while (k < at.length - 2 && at[k + 1] < s) k++;
    const f = (s - at[k]) / (at[k + 1] - at[k] || 1);
    const p = [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f];
    const ty = pts[k + 1][0] - pts[k][0], tz = pts[k + 1][1] - pts[k][1], l = Math.hypot(ty, tz) || 1;
    return { p, t: [ty / l, tz / l], n: [-tz / l, ty / l] };
  };
  const topP = [], topI = [], botP = [], botI = [];
  const addQuad = (P, I, a, b, c, d) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  // Order links from the clasp outward so edges[0] lies on the removable link beside the clasp (dropped at 125 mm).
  const N = 16, step = (total - 16) / N, order = [];
  for (let i = 0; i < N / 2; i++) order.push(N / 2 - 1 - i);
  for (let i = 0; i < N / 2; i++) order.push(N / 2 + i);
  for (const idx of order) {
    const s0 = (idx < N / 2 ? idx * step : total - (N - idx) * step) + 0.25, s1 = s0 + step - 0.5;
    const f0 = sample(s0), f1 = sample(s1), W = 8.5, H = 2.6;
    const pt = (f, x, h) => [x, f.p[0] + f.n[0] * h, f.p[1] + f.n[1] * h];
    const A0 = pt(f0, -W, H), B0 = pt(f0, W, H), C0 = pt(f0, W, H / 2), D0 = pt(f0, -W, H / 2);
    const A1 = pt(f1, -W, H), B1 = pt(f1, W, H), C1 = pt(f1, W, H / 2), D1 = pt(f1, -W, H / 2);
    const E0 = pt(f0, -W, 0), F0 = pt(f0, W, 0), E1 = pt(f1, -W, 0), F1 = pt(f1, W, 0);
    addQuad(topP, topI, A0, B0, B1, A1); addQuad(topP, topI, B0, C0, C1, B1); addQuad(topP, topI, D0, A0, A1, D1); addQuad(topP, topI, A0, D0, C0, B0); addQuad(topP, topI, B1, C1, D1, A1);
    addQuad(botP, botI, F0, E0, E1, F1); addQuad(botP, botI, C0, F0, F1, C1); addQuad(botP, botI, E0, D0, D1, E1); addQuad(botP, botI, D0, E0, F0, C0); addQuad(botP, botI, C1, F1, E1, D1);
  }
  const mk = (P, I, mat, name) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.name = name; return m; };
  bracelet.add(mk(topP, topI, M.steel, 'links brushed'), mk(botP, botI, M.polished || M.steel, 'links polished'));
  const clasp = new THREE.Group(); clasp.name = 'clasp'; bracelet.add(clasp);
  const cf = sample(total / 2);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(17.5, 16, 2.8), M.steel);
  lid.name = 'clasp lid'; lid.position.set(0, cf.p[0] + cf.n[0] * 1.4, cf.p[1] + cf.n[1] * 1.4); lid.rotation.x = Math.atan2(cf.t[1], cf.t[0]);
  clasp.add(lid);
  return { group, tick() {}, report: { warnings: [] } };
}`;
}

/** Sprung coil whose flat strip has corners only at |u| > 9 mm (no interior points across its width). */
function edgeCoilFixture() {
  return `import * as THREE from '../../vendor/three.module.js';
import { makeBand, coilMesh } from '../../kit/coil.js';
export const about = { id: 'edge-coil', label: 'test fixture', hint: 'test' };
${HEAD_SRC}
export function build({ M }) {
  const group = new THREE.Group(); group.name = 'watch';
  group.add(makeHead(THREE, M));
  const band = makeBand({
    length: 200,
    width: [[0, 21], [200, 21]],
    thick: [[0, 2.2], [200, 2.2]],
    start: { at: [0, 23, -3], away: [0.4, -0.9] },
    centre: [0, -29], round: 29, within: 90,
    lead: [[0, 0], [360, -24], [540, -36]],
  });
  const P = [], N = [], I = [], hw = 10.5, ht = 1.1;
  const sec = [[hw, ht, 0, 1], [-hw, ht, 0, 1], [-hw, -ht, 0, -1], [hw, -ht, 0, -1], [hw, ht, 0, 1]];
  const steps = 120, m = sec.length;
  for (let k = 0; k <= steps; k++) { const s = 200 * k / steps; for (const [u, v, nu, nv] of sec) { P.push(u, s, v); N.push(nu, 0, nv); } }
  for (let k = 0; k < steps; k++) for (let j = 0; j + 1 < m; j++) { const a = k * m + j, c = a + m; I.push(a, c, a + 1, a + 1, c, c + 1); }
  const flat = new THREE.BufferGeometry();
  flat.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  flat.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  flat.setIndex(I);
  const bracelet = new THREE.Group(); bracelet.name = 'bracelet'; group.add(bracelet);
  bracelet.add(coilMesh(flat, band, M.steel, 'coil strip'));
  return { group, tick() {}, report: { warnings: [] } };
}`;
}

function runTool(tool, args) {
  try {
    const out = execFileSync(process.execPath, [path.join(TOOLS, tool), ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { status: 0, out };
  } catch (e) {
    return { status: e.status ?? 1, out: `${e.stdout || ''}\n${e.stderr || ''}` };
  }
}

const tmp = makeFixtureRoot({
  'edge-strap': strapFixture({ id: 'edge-strap', faceXs: [] }),
  'good-strap': strapFixture({ id: 'good-strap', faceXs: [6, 0, -6] }),
  'buried-strap': strapFixture({ id: 'buried-strap', faceXs: [6, 0, -6], forearmWrap: true }),
  'seams-shortened': seamsShortenedFixture(),
  'edge-coil': edgeCoilFixture(),
});

const failures = [];
function check(label, ok, detail) {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(`${label}: ${detail || 'failed'}`);
}

try {
  // 1. edge-strap: must FAIL wrist-depth on BOTH width and buried (naming the strap meshes), and FAIL held-depth on width.
  const ew = runTool('wrist-depth.mjs', ['--root', tmp, 'edge-strap', '193']);
  check('edge-strap fails wrist-depth', ew.status === 1, `exit ${ew.status}`);
  check('edge-strap wrist-depth width names strap meshes', /band lacks points within 9 mm of the middle.*strap, (6|12) o'clock half/.test(ew.out), ew.out.split('\n').filter(l => /FAIL:/.test(l)).join(' | '));
  check('edge-strap wrist-depth independent buried catches sunk strap', /band lies beneath the drawn skin.*strap, (6|12) o'clock half/.test(ew.out), ew.out.split('\n').filter(l => /beneath the drawn skin/.test(l)).join(' | '));
  check('edge-strap wrist-depth self-tests do not misfire', !/self-test did not notice/.test(ew.out), ew.out.split('\n').filter(l => /self-test did not notice/.test(l)).join(' | '));

  const eh = runTool('held-depth.mjs', ['--root', tmp, '--arm', 'm', 'edge-strap', '193']);
  check('edge-strap fails held-depth (m 193)', eh.status === 1, `exit ${eh.status}`);
  check('edge-strap held-depth width names strap meshes', /band lacks points within 9 mm of the middle.*strap, (6|12) o'clock half/.test(eh.out), eh.out.split('\n').filter(l => /FAIL:/.test(l)).join(' | '));

  // 2. good-strap: must PASS wrist-depth on both arms and held-depth on both arms.
  const gwm = runTool('wrist-depth.mjs', ['--root', tmp, 'good-strap']);
  check('good-strap passes wrist-depth (m 160 193 215)', gwm.status === 0, gwm.status ? gwm.out.slice(-400) : 'PASS');
  const gwf = runTool('wrist-depth.mjs', ['--root', tmp, '--arm', 'f', 'good-strap']);
  check('good-strap passes wrist-depth (f 125 150 200)', gwf.status === 0, gwf.status ? gwf.out.slice(-400) : 'PASS');
  const gh = runTool('held-depth.mjs', ['--root', tmp, 'good-strap']);
  check('good-strap passes held-depth (m 193, f 150)', gh.status === 0, gh.status ? gh.out.slice(-400) : 'PASS');

  // 3. buried-strap: width check MUST PASS, wrist-section depth stays <= 0.29 mm, yet independent buried check MUST FAIL!
  const bw = runTool('wrist-depth.mjs', ['--root', tmp, 'buried-strap', '193']);
  check('buried-strap fails wrist-depth', bw.status === 1, `exit ${bw.status}`);
  check('buried-strap passes width check', !/band lacks points/.test(bw.out), bw.out.split('\n').filter(l => /band lacks points/.test(l)).join(' | '));
  check('buried-strap stays within 0.29 mm wrist-section depth', !/is 0\.\d+ deep/.test(bw.out), bw.out.split('\n').filter(l => /deep, at/.test(l)).join(' | '));
  check('buried-strap caught independently by buried check', /band lies beneath the drawn skin.*strap, forearm wrap/.test(bw.out), bw.out.split('\n').filter(l => /FAIL:/.test(l)).join(' | '));

  // 4. seams-shortened: must PASS wrist-depth on feminine 125 mm wrist even with edges[0]'s link removed.
  const sw = runTool('wrist-depth.mjs', ['--root', tmp, '--arm', 'f', 'seams-shortened', '125']);
  check('seams-shortened passes wrist-depth (f 125)', sw.status === 0, sw.status ? sw.out.slice(-400) : 'PASS');

  // 5. edge-coil: must FAIL both wrist-depth and held-depth naming the coil mesh.
  const cw = runTool('wrist-depth.mjs', ['--root', tmp, 'edge-coil', '193']);
  check('edge-coil fails wrist-depth naming coil strip', cw.status === 1 && /band lacks points across its width.*coil strip/.test(cw.out), cw.out.split('\n').filter(l => /FAIL:/.test(l)).join(' | '));
  const ch = runTool('held-depth.mjs', ['--root', tmp, '--arm', 'm', 'edge-coil', '193']);
  check('edge-coil fails held-depth naming coil strip', ch.status === 1 && /band lacks points across its width.*coil strip/.test(ch.out), ch.out.split('\n').filter(l => /FAIL:/.test(l)).join(' | '));
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log(failures.length ? `\nFAIL\n  ${failures.join('\n  ')}` : '\nPASS');
process.exit(failures.length ? 1 : 0);
