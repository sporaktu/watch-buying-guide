// The folding clasp: the cover with its two arms and the engraved Omega, the push-pieces, the base that wraps the wrist
// side, the folding blade and its hinge, and the rounded bar that ends the 12 o'clock mesh between the arms.
//
// Measured on two pictures of it closed (research/watch3d/seamaster-007.md). No picture of it open was found, so the
// blade is plain and nothing is engraved inside. It does not open; its push-pieces give when pressed.
//
// The clasp's own frame: x across, y along the band (+y to the 12 o'clock half), n outward, away from the wrist, with
// n = 0 in the middle of the 12 o'clock mesh. It is the watch's frame turned half a turn about Y.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, extrude, merge, lathe, roundPoly, BRUSH_TILE } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { WEAVE, CLASP as C } from './dims.js';
import { solveBand, bandWidth } from './band.js';
import { omegaPath } from './logo.js';

const W = C.width / 2, BEVEL = 0.85, DROP = 0.7;            // [R] the wide bevel round the cover: in, and down
const TOP = 2.35, SAG = 0.013;                              // [R] the cover's crown, and how it falls off along the band
const GAP0 = C.pushY0 - 0.3, GAP1 = C.pushY1 + 0.3;         // the opening for the push-piece, open towards the wrist
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const solid = (profile, width, o) => { const e = extrude(profile, width, o); return merge([e.skin, e.capA, e.capB]); };

/** Several parts in one mesh, tied to the first by triangles without area. The wrist view takes a small part that nothing holds
 *  for a piece of the mesh, and would slide it along with the free end. */
const held = (list) => {
  const g = merge(list), at = Array.from(g.index.array); let n = 0;
  for (const p of list) { if (n) at.push(0, n, n); n += p.attributes.position.count; }
  g.setIndex(at); return g;
};

/** The cover's upper edge, y at x: level over the middle, then an easy S down to the corners. */
const edgeY = (x) => C.peakY + (C.shoulderY - C.peakY) * ease((Math.abs(x) - 1.6) / (W - 2.6));
/** Side outline, seen square on: the top line, and the lower line of the side wall. Both close on the arm's round tip. */
const TIP = 0.05, R0 = 5.4;
const round = (y) => { const t = clamp((y - R0) / (C.armY - R0), 0, 1); return 1 - Math.sqrt(Math.max(0, 1 - t * t)); };
const topN = (y) => { const b = TOP - SAG * y * y; return b + (TIP - b) * round(y); };
const lowN = (y) => { const b = -1.75 + 0.022 * (y - 0.5) ** 2; return Math.min(b + (TIP - b) * round(y), topN(y) - 0.02); };

const uvOf = (x, y) => [y / BRUSH_TILE, x / BRUSH_TILE];     // the grain runs along the band

/** Greys in the vertex colours: by(y, normal's y) of each corner. */
const tone = (g, by) => { const p = g.attributes.position, n = g.attributes.normal; g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: p.count * 3 }, (_, i) => by(p.getY(i / 3 | 0), n.getY(i / 3 | 0))), 3)); return g; };

function coverGeo() {
  const parts = [];
  const face = (ni, nj, at, flip) => parts.push(gridGeo(ni, nj, (i, j, out) => { const p = at(i / (ni - 1), j / (nj - 1)); out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; }, (i, j, out) => { const p = at(i / (ni - 1), j / (nj - 1)); const q = uvOf(p[0], p[1]); out[0] = q[0]; out[1] = q[1]; }, { flip }));
  const inX = W - BEVEL;
  // the plate, from its peaked edge to the slot
  face(41, 9, (u, v) => { const x = -inX + 2 * inX * u, y0 = edgeY(x * W / inX) + BEVEL, y = y0 + (C.slotY - y0) * v; return [x, y, topN(y)]; }, false);
  // the tops of the arms
  for (const s of [-1, 1]) face(2, 22, (u, v) => { const a = s > 0 ? C.armIn + 0.12 : -inX, b = s > 0 ? inX : -C.armIn - 0.12, y = C.slotY + (C.armY - C.slotY) * Math.sin(v * Math.PI / 2); return [a + (b - a) * u, y, topN(y)]; }, false);
  // round the outside: down one arm's side, over the peaked edge and down the other. [outer x, outer y, inner x, inner y]
  const path = [], arm = 26;
  for (let k = 0; k <= arm; k++) { const y = C.armY + (C.shoulderY - C.armY) * (1 - Math.cos(k / arm * Math.PI / 2)); path.push([W, y, inX, Math.min(y, C.armY) < C.shoulderY + BEVEL ? Math.max(y, C.shoulderY + BEVEL) : y]); }
  const rim = []; for (let k = 0; k <= 40; k++) { const x = W - 2 * W * k / 40; rim.push([x, edgeY(x), x * inX / W, edgeY(x) + BEVEL]); }
  const runs = [path, rim, path.map(p => [-p[0], p[1], -p[2], p[3]]).reverse()];
  const wallTop = (y) => { const t = topN(y); return t - Math.min(DROP, (t - lowN(y)) * 0.3); };
  runs.forEach((run, which) => {
    const at = (k) => run[k];
    parts.push(gridGeo(run.length, 2, (i, j, out) => { const [x, y, a, b] = at(i); if (j) { out[0] = x; out[1] = y; out[2] = wallTop(y); } else { out[0] = a; out[1] = b; out[2] = topN(b); } }, (i, j, out) => { const [x, y, a, b] = at(i), q = uvOf(j ? x : a, j ? y : b); out[0] = q[0]; out[1] = q[1]; }));
    // the wall below it; on the sides its lower line steps up over the push-piece
    const cols = which === 1 ? run.map((p, i) => [p, -0.35, i]) : [];
    if (which !== 1) {
      const add = (y, low) => cols.push([[run[0][0] > 0 ? W : -W, y], low]);
      const ys = run.map(p => p[1]);
      const cut = [];
      for (const y of ys) cut.push(y);
      for (const g of [GAP0, GAP1]) cut.push(g - 1e-4, g + 1e-4);
      cut.sort((p, q) => (which === 0 ? q - p : p - q));
      for (const y of cut) add(y, y > GAP0 && y < GAP1 ? 0.72 : lowN(y));
    }
    parts.push(gridGeo(cols.length, 2, (i, j, out) => { const [p, low] = cols[i]; out[0] = p[0]; out[1] = p[1]; out[2] = j ? Math.min(low, wallTop(p[1])) : wallTop(p[1]); }, (i, j, out) => { const [p, low] = cols[i]; out[0] = p[1] / BRUSH_TILE; out[1] = (j ? low : 0) / BRUSH_TILE + p[0] * (which === 1 ? 1 / BRUSH_TILE : 0); }));
  });
  // inner faces of the arms and the edge of the plate over the slot: down in the slot, so dark (see satinFix() in finish.js)
  const open = parts.length;
  for (const s of [-1, 1]) {
    face(2, 22, (u, v) => { const y = C.slotY + (C.armY - C.slotY) * Math.sin(v * Math.PI / 2), t = topN(y); return [s * (C.armIn + 0.12 * (1 - u)), y, u ? t - 0.1 : t]; }, s > 0);
    face(2, 22, (u, v) => { const y = C.slotY + (C.armY - C.slotY) * Math.sin(v * Math.PI / 2), t = topN(y) - 0.1; return [s * C.armIn, y, u ? Math.min(lowN(y), t) : t]; }, s > 0);
  }
  face(2, 2, (u, v) => [C.armIn - 2 * C.armIn * u, C.slotY + 0.06 * v, topN(0) - 0.08 * v], false);
  face(2, 2, (u, v) => [C.armIn - 2 * C.armIn * u, C.slotY + 0.06, topN(0) - 0.08 - 1.1 * v], false);
  parts.forEach((g, i) => tone(g, () => (i < open ? 1 : 0.3)));
  return merge(parts);
}

export function buildClasp({ M, F, frozen }) {
  const group = new THREE.Group(); group.name = 'clasp';
  const S = solveBand(), { zA } = S.clasp, w = bandWidth(200) / 2;
  const g = new THREE.Group(); g.position.z = zA; g.rotation.y = Math.PI; group.add(g);
  const add = (geo, m, name, to = g) => { const o = new THREE.Mesh(geo, m); o.name = name; o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const two = F.ti.clone(), cover = F.tiAO.clone(); two.side = cover.side = THREE.DoubleSide;
  two.onBeforeCompile = cover.onBeforeCompile = F.tiAO.onBeforeCompile;   // clone() does not copy it
  add(coverGeo(), cover, 'clasp cover');

  // the bar that ends the 12 o'clock mesh, and the base: two shaped sides and the floor that lies on the wrist
  const along = (o) => { const p = o.attributes.position, n = o.attributes.normal, u = o.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getY(i) / BRUSH_TILE, (Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i)) / BRUSH_TILE); return o; };
  const across = (o) => { const p = o.attributes.position, u = o.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / BRUSH_TILE, (p.getY(i) + p.getZ(i)) / BRUSH_TILE); return o; };
  const h = WEAVE.half;
  const side = roundPoly([[-6.7, -0.95], [-5.3, -0.95], [-4.7, -2.15], [2.6, -2.15], [6.6, -1.2], [6.9, -1.5], [4.6, -3.0], [1.2, -3.35], [-1.2, -4.3], [-2.6, -4.95], [-6.7, -4.95]], 0.32, 4);
  const pins = [-1, 1].map(s => { const pin = lathe([[[0.3, -0.1], [0.24, 0.12]], [[0.24, 0.12], [0, 0.16]]], { segs: 14 }); pin.rotateY(s * Math.PI / 2); pin.translate(s * (W - 0.1), 3.9, -2.55); return pin; });
  add(held([across(solid(roundPoly([[C.barY0, h + 0.05], [C.barY1 + 0.15, h + 0.05], [C.barY1 + 0.15, -h], [C.barY0, -h]], 0.85, 6), 2 * w + 0.1, { edge: 0.08 })),
    ...[-1, 1].map(s => along(solid(side, 0.95, { edge: 0.1, center: s * (W - 0.6) }))),
    along(solid(roundPoly([[-6.7, -4.3], [-1.9, -4.3], [-1.9, -4.95], [-6.7, -4.95]], 0.2, 3), 2 * W - 0.6, { edge: 0.05 })),
    ...pins,
  ]), F.ti, 'clasp base').userData.inside = [-6.5, -4.3, -2.1].map(y => [0, y, -4.95]);      // the middle of that floor, which has corners at its edges only. The wrist view lays the band by it
  // the black inside of the cover, seen past the push-pieces and through the slot: plain black, as rubber seen edge-on would mirror a lamp
  const hole = new THREE.MeshBasicMaterial({ color: 0x040404 });
  add(held([solid([[-5.4, 1.2], [-0.35, 1.2], [-0.35, -0.42], [-5.4, -0.42]], 2 * C.armIn + 1.9, { edge: 0.05 }),
    ...[-1, 1].map(s => solid([[GAP0 - 0.4, 1.1], [GAP1 + 0.4, 1.1], [GAP1 + 0.4, -1.6], [GAP0 - 0.4, -1.6]], 0.7, { edge: 0.03, center: s * (W - 0.75) })),
  ]), hole, 'clasp inside');

  // push-pieces: rounded blocks that stand out of the opening
  const pushes = [-1, 1].map(s => {
    const p = add(tone(along(solid(roundPoly([[C.pushY0, 0.55], [C.pushY1, 0.55], [C.pushY1, -1.75], [C.pushY0, -1.75]], 0.55, 5), C.pushOut + 1.0, { edge: 0.3, crown: 0, center: s * (W + C.pushOut / 2 - 0.5) })), (y, ny) => 1 - 0.4 * ny * ny), F.tiAO, 'push-piece');
    p.userData.side = s; return p;
  });

  // the folding blade: along the inside of the 12 o'clock mesh, in the watch's own frame
  const line = [], A = S.A, off = 2.3;
  for (let y = 3.2; y < 8; y += 0.8) line.push([y, zA + off]);
  for (let k = A.pins.length - 1; k > 0; k--) { const hh = k < A.heading.length ? A.heading[k] : A.headHeading; const p = [A.pins[k][0] + Math.sin(hh) * off, A.pins[k][1] - Math.cos(hh) * off]; if (p[0] > line[line.length - 1][0] - 0.4 || p[1] > line[line.length - 1][1] + 0.5) line.push(p); }
  const len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const n = len.findIndex(v => v > C.bladeLen), B = line.slice(0, n), bw = 7.6, th = 0.48;
  const nor = B.map((p, i) => { const a = B[Math.max(0, i - 1)], b = B[Math.min(B.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const ring = [[-bw, -th + 0.1], [-bw + 0.12, -th], [bw - 0.12, -th], [bw, -th + 0.1], [bw, th - 0.1], [bw - 0.12, th], [-bw + 0.12, th], [-bw, th - 0.1]];
  const faces = ring.map((a, j) => { const b = ring[(j + 1) % ring.length]; return gridGeo(B.length, 2, (i, k, out) => { const q = k ? b : a; out[0] = q[0]; out[1] = B[i][0] + nor[i][0] * q[1]; out[2] = B[i][1] + nor[i][1] * q[1]; }, (i, k, out) => { out[0] = len[i] / BRUSH_TILE; out[1] = (k ? b[0] + b[1] : a[0] + a[1]) / BRUSH_TILE; }); });
  add(merge(faces), two, 'folding blade', group);
  const end = B[B.length - 1], hinge = lathe([[[0, bw + 0.75], [0.55, bw + 0.68], [0.8, bw + 0.4]], [[0.8, bw + 0.4], [0.8, bw + 0.1], [0.62, bw + 0.05]], [[0.95, bw], [0.95, -bw]].reverse(), [[0.62, -bw - 0.05], [0.8, -bw - 0.1], [0.8, -bw - 0.4]], [[0.8, -bw - 0.4], [0.55, -bw - 0.68], [0, -bw - 0.75]]].map(r => r.slice().sort((a, b) => a[1] - b[1])), { segs: 20 });
  hinge.rotateY(Math.PI / 2); hinge.translate(0, end[0], end[1]);
  add(hinge, F.ti, 'blade hinge', group);

  // the Omega, engraved in outline, its top to the 6 o'clock half
  const textures = [];
  if (typeof document !== 'undefined') {
    const s = 2.4, { c, x } = mmCanvas(512, s);
    x.save(); x.rotate(Math.PI); omegaPath(x, C.omega.h); x.fillStyle = 'rgba(30,28,26,0.10)'; x.fill(); x.lineJoin = 'round'; x.lineWidth = 0.1; x.strokeStyle = 'rgba(26,24,22,0.92)'; x.stroke();
    x.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = M.maxAniso || 8; textures.push(t);
    const pic = gridGeo(9, 2, (i, j, out) => { const y = C.omega.y - s + 2 * s * i / 8; out[0] = j ? -s : s; out[1] = y; out[2] = topN(y) + 0.014; }, (i, j, out) => { out[0] = j ? 0 : 1; out[1] = i / 8; });
    const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, metalness: 0.4, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
    const o = add(pic, m, 'clasp Omega'); o.castShadow = false;
  }

  let pressed = 0, now = 0;
  const press = pushes.map(p => ({ object: p, down() { pressed = 1; }, up() { pressed = 0; } }));
  const tick = (date, dt) => {
    if (frozen || Math.abs(pressed - now) < 1e-3) return;
    now += (pressed - now) * Math.min(1, dt * 18);
    for (const p of pushes) p.position.x = -p.userData.side * 0.7 * now;
  };
  return { group, press, tick, dispose: () => textures.forEach(t => t.dispose()) };
}
