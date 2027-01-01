// The crown of the Hamilton Cushion: a cone off the case, a rim with 32 straight V grooves between narrow ridges, and a low polished
// dome into which the grooves run out, with Hamilton's winged star sunk into it, its floor matt. One crown serves both sizes.
import * as THREE from '../../vendor/three.module.js';
import { twin } from '../datejust/finish.js';
import { builder, engraved, surface, unit } from './shape.js';

// NOT IN DIMS: the crown's outer end. [R] Hamilton's fronts at 125 px/mm, each centered on its minute track, and the star's place in two
// pictures whose cameras were solved
const TIP = { 34: 19.15, 30: 17.55 };
const TEETH = 32, DEEP = 0.22, RIDGE = 0.16;         // [R] H36129730 from the crown's side: 11.27 degrees a tooth; grooves; a ridge's share of its tooth
const DOME = 6.06, SHOULDER = 2.78, ROUND = 0.07;    // [R] the dome's radius in mm; where its rim begins to round over
const BACK = [[1.2, -2.95], [1.68, -2.75], [2.32, -1.99]], RIM = -1.42;       // [R] the cone at the back: [radius, mm from the tip]; where its rim begins
// Hamilton's winged star, right half, mm on the dome, wing along 12 to 6 [R] H36129730's three-quarter picture, laid flat through its camera
const STAR = [[0.286, -0.015], [0.789, 1.155], [0.863, 0.092], [1.66, 0.235], [0.852, -0.328], [0.786, -1.155], [0.335, -0.364]];

export default (size) => ({
  async buildCrown({ trim, model }) {
    const { D } = size, T = trim(model), R = D.crownR + 0.05, tip = TIP[size.over.across] ?? D.crownX1, cz = D.crownZ, group = new THREE.Group(); group.name = 'crown';
    const body = builder(), cap = builder(), star = builder(), sphere = (r) => tip - DOME + Math.sqrt(DOME ** 2 - r * r);
    const front = (r) => { if (r <= SHOULDER) return sphere(r); const k = Math.min(1, (r - SHOULDER) / (R - SHOULDER)); return sphere(SHOULDER) - ((R - SHOULDER) * SHOULDER) / DOME * k - ROUND * (1 - Math.sqrt(1 - k * k)); };
    const back = (r) => tip + BACK[2][1] + ((r - BACK[2][0]) / (R - BACK[2][0])) * (RIM - BACK[2][1]);
    const at = (r, a, x) => [x, r * Math.cos(a), cz + r * Math.sin(a)];
    const leaning = (f, r, a, s) => { const e = 1e-3, k = (f(Math.min(R, r + e)) - f(Math.max(0, r - e))) / (Math.min(R, r + e) - Math.max(0, r - e)); return unit([s, -s * k * Math.cos(a), -s * k * Math.sin(a)]); };

    // where the columns stand round the crown, and how far out the metal reaches there: ridge, groove, ridge. A groove lies at every 45 degrees.
    const tooth = (2 * Math.PI) / TEETH, cols = [], low = R - DEEP, rs = RIDGE / 2, half = tooth * (0.5 - rs);
    const chord = (k) => { const y = low * (1 - k) + R * Math.cos(half) * k, x = R * Math.sin(half) * k; return [Math.hypot(x, y), Math.atan2(x, y)]; };      // a straight flank from the groove's bottom (0) to the ridge (1)
    for (let i = 0; i < TEETH; i++) for (const k of [0, 0.5, 1]) { const [r, a] = chord(k); cols.push({ i, k, r, a: i * tooth + a }); if (k) cols.push({ i, k: -k, r, a: i * tooth - a }); }
    cols.sort((a, b) => a.a - b.a);
    const n = cols.length, edge = (c, f, s) => ({ p: at(c.r, c.a, f(c.r)), n: leaning(f, c.r, c.a, s) });

    // the star's field: a square net on the dome whose lines meet the columns, so the ring round it closes without a gap
    const B = 1.78, net = cols.map((c) => (c.a > Math.PI ? c.a - 2 * Math.PI : c.a)).filter((a) => Math.abs(a) < Math.PI / 4 + 1e-6).sort((a, b) => a - b).map((a) => B * Math.tan(a));
    const dome = surface((y, z) => [sphere(Math.hypot(y, z)), y, cz + z]), line = [...STAR, ...STAR.map(([x, y]) => [-x, y]).reverse()];
    engraved({ steel: cap, black: star, surf: dome, outer: [[-B, -B], [B, -B], [B, B], [-B, B]], cuts: [{ line }], lines: [net, net], ease: 0.012, wall: 0.05, depth: 0.04, creep: 0.02 });
    const square = (a) => { const q = Math.round(a / (Math.PI / 2)), t = B * Math.tan(a - (q * Math.PI) / 2), k = ((q % 4) + 4) % 4; return k === 0 ? [B, t] : k === 1 ? [-t, B] : k === 2 ? [-B, -t] : [t, -B]; };
    const ring = [0, 0.3, 0.65, 1].map((k) => cols.map((c) => { const [y, z] = square(c.a), e = Math.min(c.r, SHOULDER); return dome(y + (e * Math.cos(c.a) - y) * k, z + (e * Math.sin(c.a) - z) * k); }));
    for (const k of [0.5, 0.85, 1]) ring.push(cols.map((c) => { const r = c.r <= SHOULDER ? c.r : SHOULDER + (c.r - SHOULDER) * k; return { p: at(r, c.a, front(r)), n: leaning(front, r, c.a, 1) }; }));
    cap.grid(ring, { closed: true, flip: true });

    // each flank of a groove and each ridge is a face of its own, straight along the crown
    for (let j = 0; j < n; j++) {
      const a = cols[j], b = cols[(j + 1) % n], ridge = a.k === 1 && b.k === -1, [y0, z0] = [a.r * Math.cos(a.a), a.r * Math.sin(a.a)], [y1, z1] = [b.r * Math.cos(b.a), b.r * Math.sin(b.a)], flat = unit([0, z1 - z0, y0 - y1]);
      const nrm = (c) => (ridge ? [0, Math.cos(c.a), Math.sin(c.a)] : flat);
      body.grid([back, front].map((f) => [a, b].map((c) => ({ p: at(c.r, c.a, f(c.r)), n: nrm(c) }))));
    }
    // the cone towards the case, and a neck that runs into its seat
    const cone = (r, x, k) => cols.map((c) => ({ p: at(r, c.a, tip + x), n: unit([-k, Math.cos(c.a), Math.sin(c.a)]) })), slopeOf = ([r0, x0], [r1, x1]) => (r1 - r0) / (x1 - x0);
    body.grid([cols.map((c) => edge(c, back, -1)), cone(BACK[2][0], BACK[2][1], (R - BACK[2][0]) / (RIM - BACK[2][1]))], { closed: true, flip: true });
    body.grid([cone(BACK[2][0], BACK[2][1], slopeOf(BACK[1], BACK[2])), cone(BACK[1][0], BACK[1][1], slopeOf(BACK[1], BACK[2]))], { closed: true, flip: true });
    body.grid([cone(BACK[1][0], BACK[1][1], 9), cone(BACK[0][0], BACK[1][1] - 0.02, 9)], { closed: true, flip: true });
    body.grid([cone(BACK[0][0], BACK[1][1] - 0.02, 0), cone(BACK[0][0], BACK[0][1] - 0.3, 0)], { closed: true, flip: true });
    // the star's matt floor gives back about half the light of the dome round it [R]
    const matt = twin(T.sunk); matt.onBeforeRender = T.sunk.onBeforeRender; matt.color.multiplyScalar(0.5);
    const add = (name, part, material) => { const g = new THREE.Mesh(part.geometry(), material); g.name = name; g.castShadow = g.receiveShadow = true; group.add(g); };
    add('crown', body, T.round); add('crown dome', cap, T.polished); add('crown star', star, matt);
    return { group, dispose() { matt.dispose(); } };
  },
});
