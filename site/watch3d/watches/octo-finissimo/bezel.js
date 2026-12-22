// The bezel: the polished octagon it stands on, a polished band, the cone brushed outwards from the centre, the polished
// lip round the glass, and the domed sapphire.
import * as THREE from '../../vendor/three.module.js';
import { D, octR, octagon } from './dims.js';
import { Faces } from './solid.js';

const SEGS = 256;
const BAND_BEVEL = 0.09;          // [R] the bright line round the bezel's outer edge
const LIP = [[16.9, 4.44], [16.62, 4.36], [16.62, 3.8]];   // [R] polished lip and wall inside the brushed cone, down behind the glass's edge
const GLASS = { top: 0.026, edge: 0.14, inner: 0.01 };     // strength of the glass's mirror image: a flat pane this wide would veil the dial

function octagonStep(P) {
  const pts = octagon(D.octApo), n = pts.length, Z0 = D.octZ0 - 0.02, up = [0, 0, 1];
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % n], o = [y - v, u - x, 0].map(q => -q);
    P.face([[x, y, Z0], [u, v, Z0], [u, v, D.octZ1], [x, y, D.octZ1]], o, [u - x, v - y, 0]);
    P.edge([x, y, D.octZ1], [u, v, D.octZ1], o, up, D.edge);
    P.edge([x, y, D.octZ0], [x, y, D.octZ1], o, [2 * x - o[0], 2 * y - o[1], 0], D.edge * 0.7);
  });
  // its face climbs to the bezel's foot: narrow at the middle of a side, broad at the corners
  const rows = Array.from({ length: SEGS + 1 }, (_, j) => {
    const a = 2 * Math.PI * j / SEGS, c = Math.cos(a), k = Math.sin(a), r0 = octR(D.octApo, a), r1 = D.bezelR - 0.03, t = Math.atan2(D.octInZ - D.octZ1, r0 - r1);
    return [r0, r1].map((r, i) => ({ p: [r * c, r * k, i ? D.octInZ : D.octZ1], n: [Math.sin(t) * c, Math.sin(t) * k, Math.cos(t)], uv: [a * r, r] }));
  });
  P.grid(rows);
}

/** A copy of the kit's glass with a weaker mirror image, so that the wide flat pane does not veil a black dial. */
function quiet(mat, strength) { const m = mat.clone(); m.specularIntensity = strength; return m; }

export function buildBezel({ F, M }) {
  const g = new THREE.Group(), P = new Faces(), B = new Faces(), t = (f, rows, o) => f.turned(rows, SEGS, o);
  octagonStep(P);
  const R = D.bezelR, z = D.bezelZ1, k = (D.bezelInZ - z) / (R - D.bezelInR), l = Math.hypot(k, 1), nr = k / l, nz = 1 / l, b = BAND_BEVEL;
  t(P, [[R, D.bezelZ0 - 0.04, 1, 0], [R, z - b * 0.6, 1, 0]]);
  t(P, [[R, z - b * 0.6, 0.8, 0.6], [R - b, z + k * b, 0.6, 0.8]]);
  t(B, [[R - b, z + k * b, nr, nz], [D.bezelInR + 0.07, D.bezelInZ - k * 0.07, nr, nz]], { radial: true });
  t(P, [[D.bezelInR + 0.07, D.bezelInZ - k * 0.07, 0.1, 0.99], [D.bezelInR, D.bezelInZ, -0.15, 0.98]]);
  t(P, [[LIP[0][0], LIP[0][1], -0.27, 0.96], [LIP[1][0], LIP[1][1], -0.27, 0.96]]);
  t(P, [[LIP[1][0], LIP[1][1], -1, 0], [LIP[2][0], LIP[2][1], -1, 0]]);
  g.add(B.mesh(F.brushed, 'bezel brushed'), P.mesh(F.polished, 'bezel polished'));

  // the sapphire: a low dome, its bevelled edge standing just clear of the steel, and its flat underside
  const top = quiet(M.crystal, GLASS.top), edge = quiet(M.crystal, GLASS.edge), inner = quiet(M.crystalInner, GLASS.inner), r = D.glassR, rise = D.glassTop - D.glassEdgeZ, rad = (r * r + rise * rise) / (2 * rise);
  const dome = Array.from({ length: 25 }, (_, i) => { const q = (r - 0.18) * (1 - i / 24), h = Math.sqrt(rad * rad - q * q); return [q, D.glassTop - rad + h, q / rad, h / rad]; });
  const T = new Faces(), E = new Faces(), U = new Faces();
  t(T, dome); t(E, [[r, D.glassEdgeZ - 0.12, 0.85, 0.5], [r - 0.18, dome[0][1], 0.5, 0.85]]); t(U, [[r - 0.1, D.glassUnder, 0, 1], [0, D.glassUnder, 0, 1]]);
  const add = (f, m, name, order) => { const q = f.mesh(m, name, { cast: false, receive: false }); q.renderOrder = order; g.add(q); };
  add(U, inner, 'crystal underside', 18); add(E, edge, 'crystal edge', 19); add(T, top, 'crystal', 20);
  return { group: g, dispose() { for (const m of [top, edge, inner]) m.dispose(); } };
}
