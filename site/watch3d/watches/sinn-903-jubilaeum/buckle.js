// The cordovan strap's titanium pin buckle, after the box picture: one satin frame whose broad front plate swells and bows
// outward and carries the Sinn script, a pivot bar the leather is folded round, and the tang through the strap's hole into
// a notch in the plate. strapband.js says where the bar, the hole and the plate are.
// Worked in the buckle's own millimetres: x across, a from the pivot bar towards 6 o'clock, o out from the wrist.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, BRUSH_TILE } from '../../kit/geo.js';
import { solveStrap, strapFaces } from './strapband.js';
import { script } from './emblem.js';

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const mix = (a, b, t) => a + (b - a) * t;
const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m; };

const ARM_IN = 10.2, ARM_OUT = 12.1, BOW = 2.9;          // [R] arms either side of the strap; the plate's ends lie this much nearer the bar than its middle
const ARM_R = 1.45, PLATE_UP = 1.95;                    // [E] half height of the arms at the bar; thickness of the plate in the middle
const WORD = 6.5, WORD_A = 0.56;                         // [R] script 0.27 of the buckle's width, this far across the plate from its inner edge
const NOTCH = { half: 1.15, len: 1.9, deep: 0.55 };      // [R] where the tang's tip lies

export async function buildBuckle({ M, F, report }) {
  const S = solveStrap(), o = S.o, group = new THREE.Group();
  group.name = 'buckle';
  const q = S.loop(S.uP), out3 = (x, a, h, t) => { t[0] = x; t[1] = q.P[0] + q.T[0] * a + q.N[0] * h; t[2] = q.P[1] + q.T[1] * a + q.N[1] * h; };
  const rest = strapFaces(S.sP - 9, o).top + 0.03;      // the plate rests on the long piece here

  // ---------------------------------------------------------------- the frame: one sweep, arm, corner, plate, corner, arm
  // Each station has its point on the opening's edge (I), on the outside (E), and the heights of its underside and top.
  const half = [], A1 = o.plate0, ri = 1.5, ro = 3.4;
  const outerA = (x) => o.plate1 - BOW * Math.pow(Math.min(1, x / ARM_OUT), 2.1);
  const heights = (t) => ({ lo: mix(-ARM_R, rest, smooth((t - 0.12) / 0.4)), hi: mix(ARM_R, rest + PLATE_UP, smooth(t / 0.85)) });   // t: 0 at the bar, 0.55 at the corner, 1 in the middle of the plate
  for (const t of range(0, 1, 16)) half.push({ I: [ARM_IN, -ARM_R * Math.cos(t * Math.PI / 2)], E: [ARM_OUT, -ARM_R * Math.cos(t * Math.PI / 2)], cap: Math.sin(t * Math.PI / 2), t: 0 });
  for (const t of range(0.06, 1, 16)) half.push({ I: [ARM_IN, t * (A1 - ri)], E: [ARM_OUT, t * (outerA(ARM_OUT) - ro)], cap: 1, t: 0.5 * t });
  const ex = ARM_OUT - ro * 0.9, ea = outerA(ex);
  for (const t of range(0.06, 1, 16)) {
    const f = t * Math.PI / 2, u = 1 - t;   // the outer corner as a curve that leaves the arm straight and meets the bow on its slope
    const p0 = [ARM_OUT, outerA(ARM_OUT) - ro], p2 = [ex, ea], p1 = [ARM_OUT, ea - (ARM_OUT - ex) * 0.32];
    half.push({ I: [ARM_IN - ri + ri * Math.cos(f), A1 - ri + ri * Math.sin(f)], E: [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]], cap: 1, t: 0.5 + 0.18 * t });
  }
  for (const v of [...range(0.06, 0.8, 16), ...range(0.81, 1, 16)]) half.push({ I: [(ARM_IN - ri) * (1 - v), A1], E: [ex * (1 - v), outerA(ex * (1 - v))], cap: 1, t: 0.68 + 0.32 * v });
  const st = [...half, ...half.slice(0, -1).reverse().map(p => ({ ...p, I: [-p.I[0], p.I[1]], E: [-p.E[0], p.E[1]] }))];
  // once round the section: f runs from the opening's edge (0) to the outside (1), g from the underside (0) to the top (1)
  const sec = [];
  const over = (a) => { const w = Math.PI * (1 - a), c = Math.cos(w), s = Math.sin(w); return [0.5 + 0.5 * Math.sign(c) * Math.pow(Math.abs(c), 0.62), 0.42 + 0.58 * Math.pow(s, 0.5)]; };
  const angles = range(0, 1, 44);
  angles.forEach((a, i) => {   // close enough together across the middle of the plate for the notch's round end
    if (i) { const b = angles[i - 1], n = Math.ceil((over(a)[0] - over(b)[0]) / 0.022); for (let k = 1; k < n; k++) sec.push(over(b + (a - b) * k / n)); }
    sec.push(over(a));
  });
  const top = sec.length;
  for (const a of range(0.08, 0.92, 12)) { const w = Math.PI * a, c = Math.cos(w), s = Math.sin(w); sec.push([0.5 + 0.5 * Math.sign(c) * Math.pow(Math.abs(c), 0.4), 0.42 - 0.42 * Math.pow(s, 0.35)]); }
  sec.push(sec[0]);
  const run = [0];
  for (let i = 1; i < st.length; i++) run.push(run[i - 1] + Math.hypot((st[i].I[0] + st[i].E[0] - st[i - 1].I[0] - st[i - 1].E[0]) / 2, (st[i].I[1] + st[i].E[1] - st[i - 1].I[1] - st[i - 1].E[1]) / 2));
  const pos = (i, j, t) => {
    const p = st[i], [f, g] = sec[j], x = mix(p.I[0], p.E[0], f), a = mix(p.I[1], p.E[1], f), h = heights(p.t);
    const mid = mix(h.lo, h.hi, 0.42);
    let v = mix(h.lo, h.hi, g);
    v = mid + (v - mid) * Math.max(0.02, p.cap);
if (p.t > 0.68 && g > 0.5) {   // the notch: straight sides, a round end, walls that lean 0.3
      const past = Math.max(0, a - (A1 + NOTCH.len - NOTCH.half)), d = Math.hypot(x, past) - NOTCH.half;
      v -= NOTCH.deep * (1 - smooth(d / 0.3));
    }
    out3(x, a, v, t);
  };
  const wide = (i) => Math.hypot(st[i].E[0] - st[i].I[0], st[i].E[1] - st[i].I[1]);
  const uv = (i, j, t) => { t[0] = run[i] / BRUSH_TILE; t[1] = sec[j][0] * wide(i) / BRUSH_TILE + (j >= top ? 0.37 : 0); };
  const flipFor = (make, i, j, o3) => { let g = make(false); const n = g.attributes.normal, k = i * (g.userData.nj) + j; if (n.getX(k) * o3[0] + n.getY(k) * o3[1] + n.getZ(k) * o3[2] < 0) { g = make(true); } return g; };
  const N3 = [0, q.N[0], q.N[1]];
  const frame = flipFor((flip) => { const g = gridGeo(st.length, sec.length, pos, uv, { flip }); g.userData.nj = sec.length; return g; }, st.length >> 1, 26, N3);

  // ---------------------------------------------------------------- bar and tang
  const bar = gridGeo(2, 25, (i, j, t) => { const a = 2 * Math.PI * j / 24; out3((i ? 1 : -1) * (ARM_IN + 0.4), o.pivotR * Math.cos(a), o.pivotR * Math.sin(a), t); }, (i, j, t) => { t[0] = i * 2.2; t[1] = j / 24 * 0.5; });
  const hole = -o.holeAt; void hole;
  const lie = (a) => S.lift(S.sP - a) + strapFaces(S.sP - a, o).top;   // the long piece's outer face at a
  const tip = A1 + NOTCH.len - 0.55, seat = rest + PLATE_UP - NOTCH.deep;
  // the tang's centre line [a, o, half height]: up out of the fold, through the hole, down over the strap and into the notch
  const path = [[0.2, 0.9, 0.55], [0.9, 1.75, 0.6], [o.holeAt - 0.1, lie(o.holeAt) - 0.1, 0.62], [o.holeAt + 1.6, lie(o.holeAt + 1.6) + 0.95, 0.62], [5.9, Math.max(lie(5.9) + 0.75, seat + 0.42), 0.58], [A1 + 0.2, seat + 0.48, 0.52], [tip, seat + 0.42, 0.44]];
  const line = []; for (let i = 0; i + 1 < path.length; i++) { const P = [path[Math.max(0, i - 1)], path[i], path[i + 1], path[Math.min(path.length - 1, i + 2)]]; for (let k = 0; k < 8; k++) { const t = k / 8, t2 = t * t, t3 = t2 * t; line.push([0, 1, 2].map(c => 0.5 * (2 * P[1][c] + (P[2][c] - P[0][c]) * t + (2 * P[0][c] - 5 * P[1][c] + 4 * P[2][c] - P[3][c]) * t2 + (3 * P[1][c] - P[0][c] - 3 * P[2][c] + P[3][c]) * t3))); } }
  line.push(path[path.length - 1]);
  for (const k of [0.45, 0.8, 0.99]) line.push([tip + 0.55 * k, path[path.length - 1][1] - 0.1 * k, 0.44 * Math.sqrt(1 - k * k)]);
  const tangW = (i) => (i < line.length - 3 ? 0.86 : 0.86 * Math.sqrt(Math.max(0, 1 - [0.45, 0.8, 0.99][i - line.length + 3] ** 2)));
  const tang = flipFor((flip) => { const g = gridGeo(line.length, 29, (i, j, t) => {
    const a = 2 * Math.PI * j / 28, p = line[i], b = line[Math.min(line.length - 1, i + 1)], c = line[Math.max(0, i - 1)], l = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1;
    const pw = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.75), h = p[2] * pw(Math.sin(a));
    out3(tangW(i) * pw(Math.cos(a)), p[0] - (b[1] - c[1]) / l * h, p[1] + (b[0] - c[0]) / l * h, t);
  }, (i, j, t) => { t[0] = i * 0.25 / BRUSH_TILE; t[1] = j * 0.14 / BRUSH_TILE; }, { flip }); g.userData.nj = 29; return g; }, 30, 7, N3);
  // its ring round the bar
  const ring = flipFor((flip) => { const g = gridGeo(29, 13, (i, j, t) => { const a = 2 * Math.PI * i / 28, b = Math.PI * j / 12, r = o.pivotR + 0.55 * Math.sin(b) ** 0.5; out3(0.95 * Math.sign(Math.cos(b)) * Math.abs(Math.cos(b)) ** 0.5, r * Math.cos(a), r * Math.sin(a), t); }, (i, j, t) => { t[0] = i * 0.3 / BRUSH_TILE; t[1] = j * 0.2 / BRUSH_TILE; }, { flip }); g.userData.nj = 13; return g; }, 7, 6, N3);

  // ---------------------------------------------------------------- the engraving, laid on the plate as a skin of its own
  const W = 640, Hh = 288, mm = 80, cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = Hh; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [, x] = cv(); x.fillStyle = '#000'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#fff'; x.filter = 'blur(1.6px)';
  for (const poly of script(WORD, { bold: 0 })) { x.beginPath(); poly.forEach(([a, b], i) => (i ? x.lineTo(W / 2 + a * mm, Hh / 2 - b * mm) : x.moveTo(W / 2 + a * mm, Hh / 2 - b * mm))); x.closePath(); x.fill(); }
  const d = x.getImageData(0, 0, W, Hh).data, at = (i, j) => d[(Math.min(Hh - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))) * 4] / 255;
  const [nc, nx] = cv(), [cc, cx] = cv(), ni = nx.createImageData(W, Hh), ci = cx.createImageData(W, Hh);
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
    const k = (j * W + i) * 4, e = at(i, j), a = (at(i + 1, j) - at(i - 1, j)) / 2 * mm * 0.06, b = -(at(i, j + 1) - at(i, j - 1)) / 2 * mm * 0.06, m = Math.hypot(a, b, 1);
    ni.data.set([(a / m * 0.5 + 0.5) * 255, (b / m * 0.5 + 0.5) * 255, (0.5 / m + 0.5) * 255, 255], k);
    const g = 255 * (1 - 0.55 * e); ci.data.set([g, g * 0.985, g * 0.96, Math.min(255, e * 420)], k);
  }
  nx.putImageData(ni, 0, 0); cx.putImageData(ci, 0, 0);
  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
  const normalMap = new THREE.CanvasTexture(nc); normalMap.anisotropy = M.maxAniso;
  const cut = new THREE.MeshPhysicalMaterial({ color: F.tiPolished.color.clone(), metalness: 1, roughness: 0.26, map, normalMap, transparent: true, alphaTest: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false });
  // the plate's top at (x, a): read off the swept frame by its own section, so the skin lies on it exactly
  const tops = sec.slice(0, top);
  const skinAt = (x, a, t) => {
    const v = 1 - Math.min(1, Math.abs(x) / ex), Ia = A1, Ea = outerA(Math.abs(x)), f = (a - Ia) / (Ea - Ia), tt = 0.68 + 0.32 * v, h = heights(tt);
    let k = 1; while (k < tops.length - 1 && tops[k][0] < f) k++;
    const g = mix(tops[k - 1][1], tops[k][1], (f - tops[k - 1][0]) / (tops[k][0] - tops[k - 1][0] || 1));
    out3(x, a, mix(h.lo, h.hi, g) + 0.012, t);
  };
  // tops of the letters point away from the bar. Seen from outside, +a is up and x runs to the right or left with the view.
  const midA = A1 + (outerA(0) - A1) * WORD_A, w = W / mm, hgt = Hh / mm, dirX = q.N[1] * q.T[0] > 0 ? 1 : -1;
  const skin = flipFor((flip) => { const g = gridGeo(33, 17, (i, j, t) => skinAt(dirX * (i / 32 - 0.5) * w, midA + (j / 16 - 0.5) * hgt, t), (i, j, t) => { t[0] = i / 32; t[1] = j / 16; }, { flip }); g.userData.nj = 17; return g; }, 16, 8, N3);

  const metal = mesh(merge([frame, tang, ring, bar].map(g => { g.userData = {}; return g; })), F.tiSatin, 'buckle-frame');
  const word = mesh(skin, cut, 'buckle-script'); word.castShadow = false; word.renderOrder = 2;
  group.add(metal, word);
  const reach = path[path.length - 1][1]; if (!(reach > rest)) report.warnings.push('buckle: the tang does not reach the plate');
  return { group };
}
