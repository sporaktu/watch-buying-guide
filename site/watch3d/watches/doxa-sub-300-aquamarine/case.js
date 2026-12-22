// The cushion case, cut from one block: a brushed cone falling away round the bezel to the lugs, polished flanks each one
// long arc, and the crown standing in a square cut at 3. The crown wears the jumping fish in the dial's colour.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU, arc, gridGeo, insetPoly, lathe } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D, deckZ, flankX, underZ } from './dims.js';
import { fish } from './glyphs.js';
import { COL } from './finish.js';
import { buffer, canvasTexture, circle, laid, part } from './shapes.js';

const CHAMFER = 0.1, SLOT_R = 0.7;

/** The outline seen from above, anticlockwise from the crown's cut: [{ p: [x, y], kind }], kind naming the wall that starts there. */
function outline() {
  const out = [], add = (x, y, kind) => out.push({ p: [x, y], kind });
  const flank = (s, y0, y1) => { const n = Math.ceil(Math.abs(y1 - y0) / 0.7); for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * i / n; add(s * flankX(y), y, 'flank'); } };
  const slot = (s) => {                       // from the lug's end into the gap and out again; s = 1 at 12
    add(s * D.tipX, s * D.tipY, 'end');
    add(s * D.slotX, s * D.tipY, 'slot');
    for (const p of arc(D.slotX - SLOT_R, D.slotY + SLOT_R, SLOT_R, 0, -Math.PI / 2, 5)) add(s * p[0], s * p[1], 'slot');
    for (const p of arc(-D.slotX + SLOT_R, D.slotY + SLOT_R, SLOT_R, -Math.PI / 2, -Math.PI, 5)) add(s * p[0], s * p[1], 'slot');
    add(-s * D.slotX, s * D.tipY, 'end');
  };
  add(D.notchX, D.notchY, 'cut');
  flank(1, D.notchY, D.tipY); slot(1);
  flank(-1, D.tipY, -D.tipY); slot(-1);
  flank(1, -D.tipY, -D.notchY);
  add(flankX(D.notchY), -D.notchY, 'cut'); add(D.notchX, -D.notchY, 'cut');
  // short steps everywhere: the top edge of a wall has to follow the cone
  return out.flatMap((a, i) => { const b = out[(i + 1) % out.length], n = Math.ceil(Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) / 0.8); return Array.from({ length: Math.max(1, n) }, (_, k) => ({ p: [a.p[0] + (b.p[0] - a.p[0]) * k / n, a.p[1] + (b.p[1] - a.p[1]) * k / n], kind: a.kind })); });
}

export async function buildCase({ M, F }) {
  const group = new THREE.Group(); group.name = 'case';
  const line = outline(), poly = line.map(l => l.p), top = insetPoly(poly, CHAMFER), low = insetPoly(poly, CHAMFER);
  const cl = Math.hypot(D.deckFall, 1);
  const cone = (x, y) => { const r = Math.hypot(x, y); return [x, y, deckZ(r), D.deckFall * x / r / cl, D.deckFall * y / r / cl, 1 / cl]; };
  const under = (x, y) => { const k = -2 * D.underDrop * y / D.tipY ** 2, l = Math.hypot(k, 1); return [x, y, underZ(y), 0, k / l, -1 / l]; };
  group.add(part(laid(top, [circle(D.boreR, 120)], cone, { max: 1.1, grainR: 21 }), F.satin, 'case top', { cast: false }));   // lit at a glancing angle, it would shade itself in shreds
  group.add(part(laid(low, [circle(D.boreR, 120)], under, { max: 1.6, down: true, grain: 'y' }), F.satin, 'case underside'));

  // walls, with a narrow polished chamfer along both edges
  const W = { flank: [[], [], []], satin: [[], [], []], edge: [[], [], []] };
  const quad = (list, a, b, c, d, na, nb) => {
    let n0 = na;
    if (!n0) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; n0 = n.map(q => q / l); }
    const n1 = nb || n0, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const [q, n, u] of [[a, n0, 0], [b, n1, 1], [c, n1, 1], [a, n0, 0], [c, n1, 1], [d, n0, 0]]) {
      list[0].push(...q); list[1].push(...n); list[2].push((quad.s + u * len) / BRUSH_TILE, q[2] / BRUSH_TILE);
    }
  };
  quad.s = 0;
  line.forEach(({ p, kind }, i) => {
    const k = (i + 1) % line.length, q = line[k].p, zt = (v) => deckZ(Math.hypot(...v)) - CHAMFER, zb = (v) => underZ(v[1]) + CHAMFER;
    const side = p[0] > 0 ? 1 : -1, bow = (v) => { const x = v[0] - side * D.flankCX, l = Math.hypot(x, v[1]); return [x / l, v[1] / l, 0]; };
    const isFlank = kind === 'flank', list = isFlank || kind === 'end' ? W.flank : W.satin;
    quad(list, [...p, zb(p)], [...q, zb(q)], [...q, zt(q)], [...p, zt(p)], isFlank ? bow(p) : null, isFlank ? bow(q) : null);
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) {
      const lean = (v, z) => { if (!isFlank) return null; const b = bow(v), r = Math.hypot(...v), n = [b[0] + z * D.deckFall * v[0] / r, b[1] + z * D.deckFall * v[1] / r, z], l = Math.hypot(...n); return n.map(c => c / l); };
      quad(W.edge, [...p, zt(p)], [...q, zt(q)], [...top[k], deckZ(Math.hypot(...top[k]))], [...top[i], deckZ(Math.hypot(...top[i]))], lean(p, 1), lean(q, 1));
      quad(W.edge, [...low[i], underZ(low[i][1])], [...low[k], underZ(low[k][1])], [...q, zb(q)], [...p, zb(p)], lean(p, -1), lean(q, -1));
    }
    quad.s += Math.hypot(p[0] - q[0], p[1] - q[1]);
  });
  group.add(part(buffer(...W.flank), F.polished, 'case flanks'), part(buffer(...W.satin), F.satin, 'lug insides'), part(buffer(...W.edge), F.polished, 'case edges', { cast: false }));
  // the seat the bezel turns on: a dark step below its skirt, and the inside of the ring
  group.add(part(lathe([[[17.32, 4.0], [17.32, 4.62], [16.6, 4.62]]], { segs: 120 }), F.gap, 'bezel seat', { cast: false }));
  group.add(part(lathe([[[D.boreR, 4.7], [D.boreR, -0.1]]], { segs: 120 }), F.gap, 'case bore', { cast: false }));

  // ---- the crown, drawn along +Z and turned to point at 3
  const crown = new THREE.Group(); crown.name = 'crown';
  const len = D.crownX1 - D.crownX0, R = D.crownR, n = D.crownFlutes, bulge = D.crownEnd - D.crownX1;
  const cols = [];                               // rounded ridges with a sharp cut between every two [R]
  for (let k = 0; k < n; k++) for (const [t, v] of [[0, 0], [0.1, 0.52], [0.24, 0.84], [0.42, 1], [0.58, 1], [0.76, 0.84], [0.9, 0.52]]) cols.push([(k + t) / n * TAU, v]);
  const lev = [[0, -0.5, 0.2], [0.02, -0.32, 0.3], [0.25, 0, 0.72], [len - 0.3, 0, 1], [len - 0.12, -0.1, 1], [len, -0.24, 1]];
  const P = [], U = [], C = [];
  for (let j = 0; j + 1 < lev.length; j++) for (let i = 0; i < cols.length; i++) {
    const p = cols[i], q = i + 1 < cols.length ? cols[i + 1] : [TAU, cols[0][1]];
    const at = ([z, d, g], [a, v]) => { const depth = j > 0 || z > 0.02 ? 0.22 * Math.min(1, z > len - 0.05 ? 0 : 1) : 0, r = R + d - depth * (1 - v); return [r * Math.cos(a), r * Math.sin(a), z, g * (0.28 + 0.72 * v), a]; };
    const a = at(lev[j], p), b = at(lev[j], q), c = at(lev[j + 1], q), d = at(lev[j + 1], p);
    for (const v of [a, b, c, a, c, d]) { P.push(v[0], v[1], v[2]); U.push(v[4], v[2] / 9); C.push(v[3], v[3], v[3]); }
  }
  const teeth = F.teeth;
  crown.add(part(buffer(P, null, U, C), teeth, 'crown edge'));
  crown.add(part(lathe([[[0, 0.01], [R - 0.5, 0.01]]], { segs: 60 }), F.gap, 'crown back', { cast: false }));
  // its domed end, with the fish: canvas x is the watch's +y, canvas y its +z
  const { c, x } = mmCanvas(1024, R), s2 = mmCanvas(1024, R);
  x.fillStyle = '#ffffff'; x.fillRect(-R, -R, 2 * R, 2 * R); s2.x.fillStyle = 'rgb(0,34,255)'; s2.x.fillRect(-R, -R, 2 * R, 2 * R);
  x.save(); x.lineJoin = 'round'; x.fillStyle = COL.figure; x.shadowColor = 'rgba(4,60,64,.9)'; x.shadowBlur = 5; fish(x, R - 0.24); x.restore();
  s2.x.fillStyle = 'rgb(0,110,0)'; fish(s2.x, R - 0.24);
  const map = canvasTexture(c, M), surf = canvasTexture(s2.c, M, { srgb: false });
  const cap = F.polished.clone(); cap.map = map; cap.metalnessMap = cap.roughnessMap = surf; cap.roughness = 1; cap.metalness = 1; cap.color.set(0xffffff);
  cap.userData.sparkle = { room: 'soft', strength: 0.95 };          // the case's many small lamps came out as blotches on the dome
  const r0 = R - 0.24, end = gridGeo(12, 72, (i, j, o) => { const r = r0 * i / 11, a = TAU * j / 72; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = len + bulge * (1 - (r / r0) ** 2); },
    (i, j, o) => { const r = r0 * i / 11, a = TAU * j / 72; o[0] = 0.5 + r * Math.cos(a) / (2 * R); o[1] = 0.5 + r * Math.sin(a) / (2 * R); }, { closedJ: true });
  crown.add(part(end, cap, 'crown end'));
  // stem: local +Z to the watch's +X, local X to +Y, local Y to +Z
  crown.matrixAutoUpdate = false;
  crown.matrix.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(D.crownX0, 0, D.crownZ);
  group.add(crown);
  group.add(part(lathe([[[2.1, 17.0], [2.1, D.crownX0 + 0.2]]], { segs: 48 }).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(0, 0, D.crownZ)), F.polished, 'crown tube'));
  return { group, crown, dispose() { map.dispose(); surf.dispose(); cap.dispose(); } };
}
