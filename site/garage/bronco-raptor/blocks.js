// Plain stand-ins for the parts that hang on the body, so that its outline can be laid over Ford's pictures before any of them is built.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { roundBox, sweep, bend, plate } from '../shapes.js';
import { mirrorZ, panel, knots } from '../panel.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import * as D from './dims.js';
/** A flat-sided solid between two outlines with the same number of points. */
export function prism(A, B) {
  const pos = [], n = A.length, tri = (a, b, c) => pos.push(...a, ...b, ...c), mid = (L) => [0, 1, 2].map(k => L.reduce((s, p) => s + p[k], 0) / n), a = mid(A), b = mid(B);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], B[j]); tri(A[i], B[j], B[i]); tri(a, A[j], A[i]); tri(b, B[i], B[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  let v = 0; const c = mid([a, b]); for (let i = 0; i < pos.length; i += 9) { const p = [0, 3, 6].map(k => [0, 1, 2].map(m => pos[i + k + m] - c[m])); v += p[0][0] * (p[1][1] * p[2][2] - p[1][2] * p[2][1]) - p[0][1] * (p[1][0] * p[2][2] - p[1][2] * p[2][0]) + p[0][2] * (p[1][0] * p[2][1] - p[1][1] * p[2][0]); }
  if (v < 0) { const f = g.attributes.position.array; for (let i = 0; i < f.length; i += 9) for (let k = 0; k < 3; k++) { const t = f[i + 3 + k]; f[i + 3 + k] = f[i + 6 + k]; f[i + 6 + k] = t; } g.computeVertexNormals(); }
  return g;
}
export function buildBlocks(M) {
  const G = new THREE.Group(), add = (n, g, m, two = true) => { for (const q of two ? [g, mirrorZ(g)] : [g]) { const o = new THREE.Mesh(q, m); o.name = n; G.add(o); } };
  const T = D.TIRE, W = T.w / 2, tire = (r = T.r) => lathe([roundPoly([[222, -W + 26], [W > 0 ? 300 : 0, -W], [385, -W + 6], [r - 8, -W + 26, 26], [r, 0, 900], [r - 8, W - 26, 26], [385, W - 6], [300, W], [222, W - 26]], 20, 5)], { segs: 72, closed: true });
  const hub = () => lathe([[[0, 60], [120, 62], [140, 30], [205, 40], [222, W - 26], [226, 40], [226, -60], [0, -60]]], { segs: 48 });
  for (const [x, z] of [[0, T.front], [D.WHEELBASE, T.rear]]) for (const s of [1, -1]) { const w = new THREE.Group(); w.position.set(x, 0, s * z); if (s < 0) w.rotation.y = Math.PI; const a = new THREE.Mesh(tire(), M.rubber), b = new THREE.Mesh(hub(), M.wheel); a.name = 'tire'; b.name = 'wheel'; w.add(a, b); G.add(w); const p = a.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < D.GROUND) p.setY(i, D.GROUND); }
  { const w = new THREE.Group(); w.position.set(D.SPARE.x, D.SPARE.y, 0); w.rotation.y = Math.PI / 2; const a = new THREE.Mesh(tire(), M.rubber), b = new THREE.Mesh(hub(), M.wheel); a.name = 'spare'; w.add(a, b); G.add(w); }
  // grille frame: an outline bent round the front
  const half = [[742, 741, 22], [800, 690, 30], [828, 603, 60], [812, 500, 30], [790, 449, 16], [470, 420, 20], [440, 414, 10]];
  add('grille', panel({ surf: (u, v, o) => { o[0] = D.grilleX(u) - 4; o[1] = v; o[2] = u; return o; }, outline: [...half, ...[...half].reverse().map(([x, y, r]) => [-x, y, r])], ku: knots(-830, 830, 40), kv: knots(410, 745, 40), gap: 2, roll: 5, flange: 60, side: 1, note: () => {} }), M.trim, false);
  // front bumper, its silver plate and skid
  const plan = [[-778, 0], [-776, 560], [-690, 690], [-470, 930], [-392, 905], [-540, 640], [-600, 560], [-600, 0]], up = (y, dx = 0, dz = 0) => plan.map(([x, z]) => [x + dx, y, z ? z + dz : 0]);
  add('bumper', prism(up(296), up(345, 8, -4)), M.trim);
  add('bumper-end', prism([[-640, 296, 570], [-448, 296, 912], [-392, 296, 900], [-560, 296, 560]], [[-625, 190, 580], [-450, 178, 890], [-392, 178, 880], [-540, 178, 560]]), M.trim);
  add('winglet', prism([[-590, 178, 560], [-500, 182, 868], [-430, 182, 868], [-480, 178, 560]], [[-560, 110, 570], [-489, 79, 783], [-430, 82, 780], [-470, 90, 560]]), M.trim);
  add('silver', prism([[-772, 283, 0], [-745, 283, 577], [-690, 283, 577], [-690, 283, 0]], [[-740, 140, 0], [-700, 140, 585], [-600, 120, 585], [-600, 120, 0]]), M.lamp);
  add('skid', prism([[-740, 140, 0], [-700, 140, 585], [-600, 140, 585], [-600, 140, 0]], [[-270, -118, 0], [-226, -118, 373], [-200, -100, 373], [-200, -100, 0]]), M.lamp);
  add('hook', prism([[-811, 268, 385], [-811, 268, 455], [-740, 268, 455], [-740, 268, 385]], [[-805, 150, 385], [-805, 150, 455], [-740, 150, 455], [-740, 150, 385]]), M.lamp);
  // mirrors
  add('mirror', prism([[728, 1062, 905], [738, 1058, 1078], [850, 1064, 1086], [872, 1064, 912]], [[752, 908, 915], [760, 908, 1070], [850, 902, 1086], [856, 896, 922]]), M.trim);
  add('mirror-arm', prism([[600, 912, 790], [700, 940, 930], [770, 930, 930], [780, 940, 770]], [[610, 884, 800], [700, 890, 930], [770, 890, 930], [780, 884, 790]]), M.trim);
  // sills, steps
  add('sill', prism([[640, 122, 880], [640, 122, 820], [640, -40, 760], [640, 20, 880]], [[2330, 122, 872], [2330, 122, 820], [2330, -40, 760], [2330, 20, 872]]), M.trim);
  add('step', prism([[768, -5, 951], [640, -5, 830], [640, -45, 830], [768, -45, 951]], [[2449, -10, 900], [2449, -10, 780], [2449, -55, 780], [2449, -55, 900]]), M.trim);
  // rear bumper, spare's carrier, lamps
  add('rear-bumper', prism([[3700, 312, 0], [3700, 312, 700], [3465, 312, 985], [3440, 300, 900], [3560, 312, 0]], [[3690, 60, 0], [3687, 60, 737], [3540, 90, 960], [3500, 70, 900], [3560, 60, 0]]), M.trim);
  add('lamp-rear', prism([[3556, 795, 700], [3655, 795, 700], [3640, 795, 830], [3585, 795, 858]], [[3556, 463, 690], [3662, 463, 690], [3645, 463, 822], [3585, 463, 868]]), M.trim);
  add('brake-light', prism([[3700, 1096, 0], [3742, 1096, 200], [3800, 1096, 200], [3800, 1096, 0]], [[3680, 1142, 0], [3706, 1140, 180], [3786, 1140, 180], [3786, 1142, 0]]), M.trim);
  add('carrier', prism([[3640, 520, 0], [3640, 520, 160], [3640, 800, 160], [3640, 800, 0]], [[3800, 560, 0], [3800, 560, 120], [3800, 760, 120], [3800, 760, 0]]), M.trim, true);
  add('flap-front', prism([[560, 190, 900], [560, 190, 1030], [600, 190, 1030], [640, 190, 900]], [[600, 18, 850], [600, 18, 1000], [615, 18, 1000], [640, 18, 850]]), M.trim);
  add('flap-rear', prism([[3450, 345, 890], [3420, 360, 1035], [3440, 360, 1035], [3560, 335, 890]], [[3500, 118, 900], [3476, 118, 1070], [3490, 118, 1070], [3530, 118, 900]]), M.trim);
  const inner = (x, s) => prism([[x - 480, 700, 860], [x + 480, 700, 860], [x + 480, 0, 760], [x - 480, 0, 760]], [[x - 480, 700, 600], [x + 480, 700, 600], [x + 480, 0, 600], [x - 480, 0, 600]]);
  add('well', inner(0), M.dark); add('well', inner(2949), M.dark);
  return G;
}
