// The Heure H's steel bracelet, on the Mini and the Small: three equal columns of polished cushions with rounded corners, each row standing on
// one lower plate that shows in the joints [R]. Every row is one stiff link between two pins, and the rows run all the way round.
// Measured on the maker's fronts of W407842WW00 and W407845WW00 [R]: width, columns, pitch, joints. No picture of the clasp or of the
// underside was found, so the clasp is only two plain blades under the lowest links [E]. The links do not taper on the fronts [R].
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge } from '../../kit/geo.js';
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { square, face } from './shape.js';

const LINKS = {
  pitch: 5.55, segments: 13, flat: 1.5,        // [R] row to row; [E] links on each side, and half the straight ones under the wrist
  width: 15.6, gapX: 0.14, gapA: 0.78,         // [R] over all; between two columns; between two rows
  corner: 0.75, round: 0.3,                    // [R] a cushion's corners seen from above; [E] its soft upper edge
  top: 1.05, step: 0.62, under: 0.85,          // [E] over the pins; how far the plate lies under the cushions; below the pins
  bowA: 0.16, bowX: 0.05,                      // [E] how much a cushion's top falls to its ends and to its sides
  out: 0.3, pinZ: 1.55,                        // [E] the first pin: this far out from the steel over the glass, and its height
  heading0: -20 * DEG, peak: 0.26, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 26 * DEG,   // [E]
  blade: 0.5,                                  // [E] the blades' thickness, taken out of the lowest links
};
const SHADE = 0.14;                            // [R] near black between the cushions
const FOOT = 0.3;                              // [E] how far the plates' lower edges are cut back, so that the links can turn
const EDGE = 5, DOME = 7;                      // rows over the soft edge, and from there to the middle
const BEND = 6, ALONG = 7;                     // steps round a corner, and points added along each straight side

/** A rounded rectangle with points along its straight sides too. With points only at the corners a soft top turns into four flat triangles. */
function pillow(hx, hy, r) {
  const c = square(hx, hy, r, BEND), per = c.length / 4, out = [];
  if (!Number.isInteger(per)) throw new Error(`a rounded square of ${c.length} points has no four equal corners`);
  c.forEach((p, i) => {
    out.push([p[0], p[1]]); if ((i + 1) % per) return;
    const q = c[(i + 1) % c.length];
    for (let k = 1; k <= ALONG; k++) out.push([p[0] + (q[0] - p[0]) * k / (ALONG + 1), p[1] + (q[1] - p[1]) * k / (ALONG + 1)]);
  });
  return out;
}

/** Where each link lies: { o, L, links: [{ P, T, N, low }], failures, summary }. links run from the 12 o'clock side round to 6. */
export function solveBracelet(size, spec = {}) {
  const { D } = size, o = { ...LINKS, ...size.own('bracelet', 'LINKS', {}), ...spec }, head = o.flat * o.pitch;
  const L = solveLoop({ ...o, head, pin0: [D.barY + o.out, o.pinZ] }), failures = checkLoop(L).slice(), need = (ok, text) => { if (!ok) failures.push(text); };
  const side = L.heading.map((th, k) => ({ P: [L.pins[k][0] + Math.cos(th) * o.pitch / 2, L.pins[k][1] + Math.sin(th) * o.pitch / 2], T: [Math.cos(th), Math.sin(th)], low: false }));
  const last = L.pins[o.segments], n = Math.round(2 * o.flat);
  const low = Array.from({ length: n }, (_, i) => ({ P: [last[0] - (i + 0.5) * o.pitch, last[1]], T: [-1, 0], low: true }));
  const six = side.map((q) => ({ P: [-q.P[0], q.P[1]], T: [q.T[0], -q.T[1]], low: false })).reverse();
  const links = [...side, ...low, ...six].map((q) => ({ ...q, N: [-q.T[1], q.T[0]] }));
  need(Math.abs(L.length - 81) < 1.2, `half the loop is ${L.length.toFixed(1)} mm, not the 81 the site's other bands have`);
  need(Math.abs(2 * o.flat - n) < 1e-9, 'the straight part is not a whole number of links');
  need(o.width / 2 <= D.notchX - 0.04, 'the links are wider than the gap between the feet and the steel over the glass');
  need(o.pinZ + o.top < D.topZ - 0.3, 'the links stand above the case');
  links.forEach((q, k) => {
    const b = links[k + 1]; if (!b) return;
    const turn = Math.acos(Math.min(1, q.T[0] * b.T[0] + q.T[1] * b.T[1])), gap = Math.hypot(b.P[0] - q.P[0], b.P[1] - q.P[1]);
    need(Math.abs(gap - o.pitch * Math.cos(turn / 2)) < 0.02, `links ${k} and ${k + 1} are ${gap.toFixed(2)} mm apart`);
    need(2 * o.under * Math.tan(turn / 2) < 0.1 + 2 * FOOT, `links ${k} and ${k + 1} press together under the wrist side`);
  });
  for (const [k, q] of links.entries()) if (Math.abs(q.P[0]) + o.pitch / 2 < D.bodyX && q.P[1] > D.backZ) failures.push(`link ${k} runs into the case back`);
  const most = Math.max(...L.turns.map(Math.abs)) / DEG;
  return { o, L, links, failures, summary: { links: links.length, length: +(2 * L.length).toFixed(1), most: +most.toFixed(1), bottomZ: +last[1].toFixed(1), seam: +L.seam[0].toFixed(4) } };
}

/** A pad on the plane: a rounded rectangle from z0 up to z1, its upper edge soft, its top falling by bowX and bowY towards the sides. */
export function pad(cx, hx, hy, r, z0, z1, { round, bowX = 0, bowY = 0, foot = 0 }) {
  const line = (d) => pillow(hx - d, hy - d, Math.max(0.05, r - d));
  const fall = (x, y) => bowX * (x / hx) ** 2 + bowY * (y / hy) ** 2, rows = [];
  if (foot) rows.push({ line: line(foot), z: () => z0 }, { line: line(0), z: () => z0 + foot }); else rows.push({ line: line(0), z: () => z0 });
  for (let i = 0; i <= EDGE; i++) { const a = (i / EDGE) * Math.PI / 2; rows.push({ line: line(round * (1 - Math.cos(a))), z: (x, y) => z1 - round * (1 - Math.sin(a)) - fall(x, y) }); }
  const rim = line(round);
  for (let i = 1; i <= DOME; i++) { const f = 1 - i / DOME * 0.97; rows.push({ line: rim.map(([x, y]) => [x * f, y * f]), z: (x, y) => z1 - fall(x, y) }); }
  const n = rim.length, end = rows[rows.length - 1].line;
  const body = gridGeo(n, rows.length, (i, j, out) => { const [x, y] = rows[j].line[i]; out[0] = cx + x; out[1] = y; out[2] = rows[j].z(x, y); }, (i, j, uv) => { uv[0] = i / n; uv[1] = j / rows.length; }, { closedI: true });
  const move = (g) => { g.translate(cx, 0, 0); return g; };
  return merge([body, move(face(end, z1)), move(face(rows[0].line, z0, { down: true }))].map((g) => (g.index ? g.toNonIndexed() : g)));
}

const put = (g, q) => g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, ...q.T), new THREE.Vector3(0, ...q.N)).setPosition(0, ...q.P));

export default (size) => {
  const solved = () => solveBracelet(size);
  const mesh = (name, geometry, material) => { const m = new THREE.Mesh(geometry, material); m.name = name; m.castShadow = m.receiveShadow = true; return m; };

  async function buildBracelet({ trim, model, report }) {
    const S = solved(), { o } = S, group = new THREE.Group(), T = trim(model); group.name = 'strap';
    const col = o.width / 3, hx = col / 2 - o.gapX / 2, ha = o.pitch / 2 - o.gapA / 2;
    const cushions = (q) => [-1, 0, 1].map((c) => put(pad(c * col, hx, ha, o.corner, o.top - o.step - 0.15, o.top, { round: o.round, bowX: o.bowX, bowY: o.bowA }), q));
    const plate = (q) => put(shaded(pad(0, o.width / 2 - 0.06, o.pitch / 2 - 0.05, 0.35, q.low ? -o.under + o.blade + 0.02 : -o.under, o.top - o.step, { round: 0.25, foot: FOOT })), q);
    // only the plates' outer side lies in the cushions' shade; the side to the wrist is open steel
    const shaded = (g) => { const n = g.attributes.normal, c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) c.fill(n.getZ(i) < -0.4 ? 0.9 : SHADE, 3 * i, 3 * i + 3); return g.setAttribute('color', new THREE.BufferAttribute(c, 3)); };
    const half = Math.ceil(S.links.length / 2);
    for (const [name, list] of [['twelve', S.links.slice(0, half)], ['six', S.links.slice(half)]]) {
      group.add(mesh(`links ${name}, cushions`, merge(list.flatMap(cushions)), T.link));
      group.add(mesh(`links ${name}, plates`, merge(list.map(plate)), T.under));
    }
    if (report) { report.bracelet = S.summary; report.warnings.push(...S.failures.map((f) => `bracelet: ${f}`)); }
    return { group };
  }

  /** Two blades that meet in the middle under the lowest links. Plain, because no picture of the clasp was found [E]. */
  async function buildClasp({ trim, model }) {
    const S = solved(), { o } = S, group = new THREE.Group(), z = S.L.pins[o.segments][1]; group.name = 'clasp';
    const long = o.flat * o.pitch - 0.3, blade = (s) => put(pad(0, o.width * 0.32, long / 2 - 0.05, 0.6, -o.under, -o.under + o.blade, { round: 0.12, foot: 0.12 }), { P: [s * long / 2, z], T: [-1, 0], N: [0, -1] });
    group.add(mesh('clasp blades', merge([blade(1), blade(-1)]), trim(model).front));
    return { group };
  }
  return { buildBracelet, buildClasp };
};
