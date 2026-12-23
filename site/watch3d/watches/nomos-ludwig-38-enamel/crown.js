// The Ludwig's crown: a cone that rises from its neck into a toothed rim, teeth with rounded crests and narrow valleys, and a domed
// polished face with NOMOS etched across it. The end face and its teeth are read off the side picture of refs. 234 and 235 (57.9 px a mm
// there), the cone, the rim and the dome off the macro picture of ref. 234 (82 px a mm) and the steel back's picture (23.4).
// Built looking along +Z with +Y towards the crystal, then turned to look out along the watch's +X.
import * as THREE from '../../vendor/three.module.js';
import { merge, rng, TAU } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { surf } from './case.js';
import { nomos } from './lettering.js';

const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/**
 * Letters cut into polished steel: a thin sheet that lies on the face and shows only the letters, matt and grey like their floors, with the
 * cut's sides in a normal map. at(x, y) -> [point, normal] is the face; draw(ctx) paints the letters in mm, +Y up, about (cx, cy).
 */
export async function engraving(F, { w, h, cx = 0, cy = 0, px = 150, seed = 1, cells = [32, 8], deep = 0.05, at, draw, keep }) {
  const make = () => {
    const W = Math.round(w * px), H = Math.round(h * px), sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
    const [ca, xa] = sheet(), [cc, xc] = sheet(), [cn, xn] = sheet();
    xa.fillStyle = '#000'; xa.fillRect(0, 0, W, H); xa.setTransform(px, 0, 0, -px, W / 2 - cx * px, H / 2 + cy * px); xa.fillStyle = '#fff'; draw(xa); xa.setTransform(1, 0, 0, 1, 0, 0);
    const ink = xa.getImageData(0, 0, W, H).data, n = W * H; let d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = ink[i * 4] / 255;
    const R = Math.max(1, Math.round(0.012 * px)), t = new Float32Array(n), at2 = (a, x, y) => a[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -R; k <= R; k++) s += at2(d, x + k, y); t[y * W + x] = s / (2 * R + 1); }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -R; k <= R; k++) s += at2(t, x, y + k); d[y * W + x] = s / (2 * R + 1); }
    }
    const r = rng(seed), col = xc.createImageData(W, H), nrm = xn.createImageData(W, H), grit = Float32Array.from({ length: n }, () => r());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, e = i * 4, sx = deep * px * (at2(d, x + 1, y) - at2(d, x - 1, y)) / 2, sy = -deep * px * (at2(d, x, y + 1) - at2(d, x, y - 1)) / 2, wall = Math.min(1, Math.hypot(sx, sy));
      const g = (at2(grit, x, y) + at2(grit, x + 1, y) + at2(grit, x, y + 1) + at2(grit, x + 1, y + 1)) / 4 - 0.5, nx = sx + g * 0.5, ny = sy + (at2(grit, x + 2, y) - 0.5) * 0.25, l = Math.hypot(nx, ny, 1);
      col.data[e] = col.data[e + 1] = col.data[e + 2] = 255 * Math.min(1, Math.max(0, 0.74 + 0.5 * g - 0.3 * wall)); nrm.data[e] = (nx / l * 0.5 + 0.5) * 255; nrm.data[e + 1] = (ny / l * 0.5 + 0.5) * 255; nrm.data[e + 2] = (0.5 / l + 0.5) * 255;
      col.data[e + 3] = nrm.data[e + 3] = 255;
    }
    xc.putImageData(col, 0, 0); xn.putImageData(nrm, 0, 0);
    return [cc, ca, cn];
  };
  const [cc, ca, cn] = keep ? await kept(...keep, make) : make();
  const tex = (c, space) => { const k = new THREE.CanvasTexture(c); k.colorSpace = space; k.anisotropy = 8; return k; };
  const m = F.engraved.clone(); Object.assign(m, { map: tex(cc, THREE.SRGBColorSpace), alphaMap: tex(ca, THREE.NoColorSpace), normalMap: tex(cn, THREE.NoColorSpace), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const [nx, ny] = cells, us = span(-0.5, 0.5, nx), vs = span(-0.5, 0.5, ny), g = surf(us.map((u) => vs.map((v) => { const [p, q] = at(cx + u * w, cy + v * h); return [p.map((c, k) => c + 0.006 * q[k]), q]; })));
  us.forEach((u, i) => vs.forEach((v, j) => g.attributes.uv.setXY(i * (ny + 1) + j, u + 0.5, v + 0.5))); g.deleteAttribute('color');
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2; mesh.castShadow = false; mesh.receiveShadow = true;
  return { mesh, free: [m, m.map, m.alphaMap, m.normalMap] };
}

export async function buildCrown({ F, D, report }) {
  const group = new THREE.Group(), R = D.crownR, X = D.crownX1; group.name = 'crown';
  // NOT IN DIMS: 22 teeth. [R] the side picture: its outline traced right round has its strongest wave at 22 (0.079 of the radius' 2.43; the next, at 7,
  // is 0.024), and the macro picture's valleys stand 16.4 degrees apart. A valley faces the dial's side, as there.
  const TEETH = 22;
  const V = 0.927 * R;                   // NOT IN DIMS: [R] the side picture: the valleys lie at 2.33 where the crests reach 2.51
  const CREST = 0.18;                    // NOT IN DIMS: [E] the round of a crest, by eye against the same outline (between 0.13 and 0.2)
  // NOT IN DIMS: heights from the dome's top, [R] macro and back's picture: the cone begins 2.18 below it at radius 1.925 and is full at 1.48; the rim ends 0.49 below
  const c0 = X - 2.18, r0 = 1.925, c1 = X - 1.48, SAG = 0.49;
  const ball = (R * R + SAG * SAG) / (2 * SAG), face = (r) => X - ball + Math.sqrt(ball * ball - r * r), cone = (r) => c0 + (c1 - c0) * (r - r0) / (R - r0);

  // --- one tooth from valley to valley: a straight flank, the round crest, a straight flank. [x, y, normal]
  const p = TAU / TEETH, C = [(R - CREST) * Math.cos(p / 2), (R - CREST) * Math.sin(p / 2)], dx = V - C[0], dy = -C[1], far = Math.hypot(dx, dy), open = Math.acos(CREST / far), way = Math.atan2(dy, dx);
  const a0 = way + open - p / 2, tooth = [], ang = (a) => [Math.cos(a + p / 2), Math.sin(a + p / 2)];
  tooth.push([V, 0, ang(a0)]); for (const a of span(a0, -a0, 6)) { const n = ang(a); tooth.push([C[0] + CREST * n[0], C[1] + CREST * n[1], n]); } tooth.push([V * Math.cos(p), V * Math.sin(p), ang(-a0)]);
  const rim = [];                        // [angle, radius, normal in the plane], a valley's line twice, once for each side
  for (let k = 0; k < TEETH; k++) for (const [x, y, n] of tooth) { const t = k * p + Math.PI / 2, c = Math.cos(t), s = Math.sin(t); rim.push([Math.atan2(y, x) + t, Math.hypot(x, y), [n[0] * c - n[1] * s, n[0] * s + n[1] * c]]); }
  const at = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z], EASE = 0.025, dark = (r) => 0.62 + 0.38 * (r - V) / (R - V), geo = [];
  // the face, out to the teeth's own outline
  geo.push(surf([...span(0, 1, 14)].map((t) => rim.map(([a, r]) => { const q = t * (r - EASE); return [at(a, q, face(q)), [q * Math.cos(a), q * Math.sin(a), Math.sqrt(ball * ball - q * q)]]; })), { closedJ: true }));
  geo.push(surf([0, 1].map((e) => rim.map(([a, r, n]) => [e ? at(a, r, face(r) - EASE) : at(a, r - EASE, face(r - EASE)), [n[0] * 0.8, n[1] * 0.8, 0.7]])), { closedJ: true }));
  // the teeth, down to where each point of the outline comes out of the cone
  geo.push(surf([0, 0.5, 1].map((t) => rim.map(([a, r, n]) => [at(a, r, (face(r) - EASE) * (1 - t) + cone(r) * t), [n[0], n[1], 0], dark(r)])), { closedJ: true }));
  const lean = (R - r0) / (c1 - c0), rows = span(0, 1, 5);
  geo.push(surf(rows.map((t) => rim.map(([a, r]) => { const q = r + (r0 - r) * t; return [at(a, q, cone(q)), [Math.cos(a), Math.sin(a), -lean]]; })), { closedJ: true }));
  // its flat back with a broken edge, and the neck that goes into the boss
  const ring = span(0, TAU, 96).slice(0, -1), turn = (list) => surf(list.map(([r, z, nr, nz, g = 1]) => ring.map((a) => [at(a, r, z), [nr * Math.cos(a), nr * Math.sin(a), nz], g])), { closedJ: true });
  geo.push(turn([[r0, c0, 0.6, -0.8], [r0 - 0.05, c0 - 0.025, 0, -1, 0.7], [1.45, c0 - 0.025, 0, -1, 0.35]]), turn([[1.5, c0, 1, 0, 0.5], [1.5, D.caseR - 0.3, 1, 0, 0.3]]));
  const body = new THREE.Mesh(merge(geo), F.steelAO); body.name = 'crown'; body.castShadow = body.receiveShadow = true;

  // --- NOMOS. The letters are the wordmark's own, but on the crown they stand closer. NOT IN DIMS: [R] the side picture: 4.04 wide where the crown is 5.03,
  // 0.51 high, and each letter's left side in caps from the N's
  const cap = 0.51 * R / 2.514, LEFT = [[-0.095, 0], [1.559, 1.542], [3.354, 3.195], [5.938, 5.551], [7.66, 7.076]], ends = [1.2, 2.95, 5.55, 7.3, 8.9], wide = 8.0;
  const cut = await engraving(F, { w: 4.3, h: 0.8, px: 280, seed: 5, cells: [24, 6], deep: 0.04, keep: ['nomos-ludwig-38-enamel', 'crown engraving', []],
    at: (x, y) => [[x, y, face(Math.hypot(x, y))], [x / ball, y / ball, Math.sqrt(1 - (x * x + y * y) / ball ** 2)]],
    draw: (x) => LEFT.forEach(([from, to], i) => {
      x.save(); x.translate((to - wide / 2 - from) * cap, 0); x.beginPath(); x.rect((from - 0.25) * cap, -cap, (ends[i] - from + 0.25) * cap, 2 * cap); x.clip(); x.translate(8.496 / 2 * cap, 0); nomos(x, cap, { weight: 0.19 }); x.restore();
    }) });
  cut.mesh.name = 'crown lettering';

  const out = new THREE.Group(); out.add(body, cut.mesh);
  // +X to 12 o'clock, +Y to the crystal, +Z out along 3 o'clock: seen from there with the crystal up, 12 is on the right and the word begins at 6
  out.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
  out.position.set(0, 0, D.crownZ); group.add(out);
  const triangles = out.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  report.crown = { triangles, teeth: TEETH };
  if (triangles > 25000) report.warnings.push(`crown: ${triangles} triangles, over 25000`);
  return { group, dispose: () => { for (const x of cut.free) x.dispose(); } };
}
