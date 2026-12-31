// The domed sapphire over the dial and the rehaut round it: a polished one that mirrors the dial's edge, or a brushed one (the Dual Time's).
import * as THREE from '../../vendor/three.module.js';
import { lathe, DEG } from '../../kit/geo.js';
import { D as DATE } from './dims.js';

const dome = (r, zEdge, zTop, R) => { const s = (R * R + (zTop - zEdge) ** 2) / (2 * (zTop - zEdge)); return zTop - (s - Math.sqrt(s * s - r * r)); };

/**
 * What the polished rehaut shows of the dial, laid out round the ring (u clockwise from 12, v from its foot up): the blue, the minute strokes, the
 * markers and the date's frame. [R] A Blog to Watch 10 and 12, Fratello 12 and the maker's front. A place h over the dial mirrors one some LEAN h
 * further in: 0.28 from straight above by the ring's own slope, more from the side [E].
 */
const LEAN = 0.4;
function mirrored(D) {
  const W = 2048, H = 96, c = document.createElement('canvas'), x = c.getContext('2d'), tall = D.rehautZ1 - D.dialZ, up = (r) => (D.rehautR0 - r) / LEAN;
  c.width = W; c.height = H;
  const place = (deg, r1, r0, half, colour) => { const a = Math.max(0, up(r1)), b = Math.min(tall, up(r0)), w = half / D.trackR1 / Math.PI / 2 * W; for (const s of [0, W]) { x.fillStyle = colour; x.fillRect(deg / 360 * W - w + s, H * (1 - b / tall), 2 * w, H * (b - a) / tall); } };
  const g = x.createLinearGradient(0, H, 0, 0); g.addColorStop(0, '#0a213b'); g.addColorStop(0.25, '#173b63'); g.addColorStop(1, '#204a77'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 240; i++) place(i * 1.5, D.trackR1, i % 4 ? D.trackShort : D.trackLong, D.trackW / 2, 'rgba(214,224,235,0.5)');
  for (let h = 0; h < 12; h++) if (h !== 3) { place(h * 30, D.markR1, 0, D.markW1 / 2, '#6f777f'); place(h * 30, D.markR1 - 0.12, 0, D.markW1 / 2 - 0.2, '#aab1b7'); place(h * 30, D.markLumeR1, 0, D.markLumeW1 / 2, '#a3b1ac'); }
  place(90, D.dateX1, 0, D.dateY, '#7a828a'); place(90, D.dateX1 - 0.2, 0, D.dateY - 0.3, '#abb2b8');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
/** The ring itself, with that layout. */
function mirrorRing(D) {
  const n = 240, P = [], N = [], U = [], idx = [], z0 = D.dialZ - 0.15, dr = D.rehautR1 - D.rehautR0, dz = D.rehautZ1 - z0, l = Math.hypot(dr, dz), foot = (z0 - D.dialZ) / (D.rehautZ1 - D.dialZ);
  for (let j = 0; j <= n; j++) {
    const a = 2 * Math.PI * j / n, s = Math.sin(a), k = Math.cos(a);
    for (const [r, z, v] of [[D.rehautR0, z0, foot], [D.rehautR1, D.rehautZ1, 1]]) { P.push(r * s, r * k, z); N.push(-s * dz / l, -k * dz / l, dr / l); U.push(j / n, v); }
    if (j < n) { const q = 2 * j; idx.push(q, q + 2, q + 3, q, q + 3, q + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
  return g;
}

/** D: the watch's sizes, tint(k, mark): the rehaut's colour from its top (0) to its foot (1), mark 1 beside an hour marker, for a brushed one. None: it is polished, as the Date's. */
export async function buildGlass({ M, F, report, D = DATE, tint: paint }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; if (order) m.renderOrder = order; group.add(m); return m; };
  const R = D.glassR, e = 0.32, segs = 200, inTop = D.glassUnderZ + 0.45;

  if (paint) {
    // Turned: the grain runs round it. The dial lies at its foot, so its lower part mirrors blue, and the hour markers a pale block each.
    const ring = lathe([Array.from({ length: 7 }, (_, i) => [D.rehautR1 + (D.rehautR0 - D.rehautR1) * i / 6, D.rehautZ1 + (D.dialZ - 0.15 - D.rehautZ1) * i / 6])], { segs: 360 });
    const p = ring.attributes.position, tint = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const deg = Math.atan2(p.getX(i), p.getY(i)) / DEG, off = Math.abs(deg - 30 * Math.round(deg / 30)), k = 1 - Math.max(0, Math.min(1, (p.getZ(i) - D.dialZ) / (D.rehautZ1 - D.dialZ)));
      const mark = Math.max(0, Math.min(1, 3.4 - off));
      paint(k, mark).forEach((v, j) => { tint[3 * i + j] = v; });
    }
    ring.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    add(ring, F.rehaut, 'rehaut');
  } else { F.mirror.map = mirrored(D); add(mirrorRing(D), F.mirror, 'rehaut'); }
  add(lathe([[[R + 0.16, D.rehautZ1], [D.rehautR1 - 0.02, D.rehautZ1]]], { segs: 160 }), F.frost, 'glass seat');
  add(lathe([[[D.insertR0 + 0.02, D.insertZ0 - 0.02], [D.insertR0 + 0.02, D.rehautZ1 - 0.02]]], { segs }), F.bright, 'glass wall');   // the bore the glass sits in: without it a low look goes right through
  add(lathe([[[R + 0.16, D.glassEdgeZ - 0.32], [R - 0.01, D.glassEdgeZ - 0.32]]], { segs: 160 }), F.engrave, 'glass gasket');

  // Outside: a bevelled edge standing just over the bezel, then the dome. Inside: a flatter dome.
  const quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  const zE = D.glassEdgeZ + 0.12, n = 16, top = [], under = [];
  for (let i = 0; i <= n; i++) top.push([(R - e) * (1 - i / n), dome((R - e) * (1 - i / n), zE + 0.06, D.glassTopZ, R - e)]);
  for (let i = 0; i <= n; i++) under.push([(R - 0.04) * i / n, dome((R - 0.04) * i / n, D.glassUnderZ, inTop, R - 0.04)]);
  add(lathe([[[R, D.glassUnderZ], [R, zE - 0.12]], [[R, zE - 0.12], [R - e, zE + 0.06]]], { segs }), M.crystal, 'crystal edge', 20);
  add(lathe([top], { segs: 128 }), quiet(M.crystal, 0.045), 'crystal', 20);
  add(lathe([under], { segs: 128 }), quiet(M.crystalInner, 0.015), 'crystal underside', 19);
  if (top[0][1] >= D.glassTopZ) report.warnings.push('glass: the dome is upside down');
  return { group };
}
