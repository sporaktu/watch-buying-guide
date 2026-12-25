// The Santos's closed folding clasp, between the last pins of the two halves. Outside: a cover that is two half links with no screws, meeting on a
// line in the middle, and over that line a plaque let in flush with the double C. Inside: a plate between two long buttons, which are
// pressed to open it, and an arm each way: a fork of two blades to a hinge pin, with the blade that carries the cover folded between them.
// The inner works stand 1.5 mm nearer to 12 than the line in the cover [R: WSSA0018-08, W2SA0009-05 and -07, alike from both sides].
//
// Heights here are d, mm inward (towards the wrist) from a line 1.85 inside the cover's outer face at its middle; t is the distance along the band from the plate's middle.
import * as THREE from '../../vendor/three.module.js';
import { curve, through } from './size.js';
import { SCRIPT, CC } from './lettering.js';
import makeBand from './band.js';
import makeBracelet from './bracelet.js';
import makeLink from './link.js';
import { bag, frame, knob, ring, slot, screwHead, shapes, engrave, block } from './solid.js';

const mix = (a, b, t) => a + (b - a) * t;

export default function (size) {
  const { D } = size, link = size.part(makeLink), { S } = link, chain = size.part(makeBand).chain, head = chain.head, w = D.claspW / 16;
  const e = 1;                                                // [R] the works are as long in the medium (WGSA0030-04 against its own pitch)
  // NOT IN DIMS, all of the figures below: [R] read off the pictures named, [E] where marked
  const LEAN = 7 * Math.PI / 180;                             // [R] the two halves lean to each other: each runs on down to the line in the middle
  const COVER_R = 18.5;                                       // [R] radius of the cover's face along the band
  const PLAQUE = { x: size.own('clasp', 'plaqueX', 5.65 * w), y: size.own('clasp', 'plaqueY', 2.9), groove: 0.09 };   // [R] half sizes, and the dark line round it
  const MARK = { high: size.own('clasp', 'markHigh', 8.4), wide: size.own('clasp', 'markWide', 4.5) / 0.4468 };                   // [R] the double C
  const OFF = size.own('clasp', 'offset', 1.5);
  const SEAM = 1.85;           // [R] the cover's outer face at the line in the middle stands this far outside d = 0
  // [R] all off WSSA0018-08 at 36.6 px/mm, evened out over its two sides
  const PIN = { t: 18.7 * e, d: 7.15, r: 1.28 }, PLATE = { t: 5.4 * e, d: 5.1, low: 1.75 }, BLOCK = { t: 3.55 * e, x: 7.4 * w }, ARM = { x: 5.6 * w, in: 2.78 * w, mid: 2.67 * w };
  const BUTTON = { half: 1.8 * e, r: 1.1, d: 3.15, out: 8.5 * w };

  const table = (pts) => { const c = curve(pts.map(([t, d]) => [t * e, d]), 8); return (t) => { let i = 0; while (i < c.length - 2 && c[i + 1][0] < t) i++; return mix(c[i][1], c[i + 1][1], Math.min(1, Math.max(0, (t - c[i][0]) / (c[i + 1][0] - c[i][0])))); }; };
  const round = (t) => Math.sqrt(Math.max(0, PIN.r ** 2 - (t - PIN.t) ** 2)), t0 = PIN.t - PIN.r * 0.62, t1 = PIN.t - PIN.r * 0.26;
  // the inner and outer lines of the fork, and of the blade between
  const topLine = table([[4.6, 5.1], [5.4, 5.1], [6.3, 4.93], [7.4, 4.62], [9.1, 4.4], [11.3, 4.46], [13.6, 4.95], [15.3, 5.85], [16.6, 6.95], [t0 / e, PIN.d + round(t0)]]);
  const lowLine = table([[3.4, 1.72], [6, 2.45], [9.1, 3.2], [11.3, 3.78], [14, 4.55], [16, 5.2], [t1 / e, PIN.d - round(t1)]]);
  const top = (t) => (t >= t0 ? PIN.d + round(t) : topLine(t)), low = (t) => (t >= t1 ? PIN.d - round(t) : lowLine(t));
  const midLine = table([[1.5, 2.35], [3.5, 2.75], [5.4, 3.3], [7.4, 3.92], [9.1, 4.27], [11.3, 4.4], [13.6, 4.9], [15.3, 5.8], [16.6, 6.9], [t0 / e, PIN.d + round(t0) - 0.04]]);
  const topMid = (t) => (t >= t0 ? PIN.d + round(t) - 0.04 : midLine(t)), lowMid = (t) => (t >= t1 ? PIN.d - round(t) + 0.03 : Math.max(1.4, Math.min(topMid(t) - 0.55, lowLine(t) + 0.06)));
  const outer = (t) => { const f = Math.max(0, 1 - (t - BLOCK.t) / (3.4 * e)); return t <= BLOCK.t ? BLOCK.x : ARM.x + (BLOCK.x - ARM.x) * f * f; };
  const grad = (f, t) => (f(t + 0.02) - f(t - 0.02)) / 0.04;

  function buildClasp({ metals, model, M, report }) {
    const { L, links } = size.part(makeBracelet).lay(), last = links.at(-1), N = chain.segments, m = metals.of(model.metal), own = [];
    const B = { satin: bag(), polished: bag(), works: bag(), screw: bag(), slot: bag(), mark: bag(), text: bag(), dark: bag() }, all = Object.values(B), cover = { ...B };

    // ---- the cover: two half links, each hollow about the last link's round end
    const heading = -Math.PI + LEAN, c0 = Math.cos(LEAN), s0 = Math.sin(LEAN), [py, pz] = L.pins[N];
    // one arc over both halves, level at the line in the middle: `face` in a half's own frame, `flat` in the plaque's, which is level
    const seamY = (head + S.up * s0) / c0, face = link.faceOf(COVER_R, seamY - COVER_R * s0, S.up + 0.02), up = seamY * s0 + face.z(seamY) * c0, flat = link.faceOf(COVER_R, 0, up);
    const near = PLAQUE.y + PLAQUE.groove; let ry = head - near; for (let i = 0; i < 9; i++) ry = (head - near + face.z(ry) * s0) / c0;
    const rect = { x: PLAQUE.x + PLAQUE.groove, y: ry }, works0 = pz + SEAM - up;
    const o = link.profile({ P: head, from: { reach: last.o.reach, turn: heading - last.heading }, seam: true, face, extra: [rect.y], tilt: LEAN });
    for (const mirror of [1, -1]) {
      for (const b of all) b.at(heading, py, pz, { mirror, slide: mirror * 0.31 });
      link.build(cover, o, { width: () => D.claspW, rect });
      // the ends of the pins in its two sides: plain on the half towards 12, one with a slot towards 6 [R]
      for (const s of [1, -1]) {
        const F = frame([s * (D.claspW / 2 + 0.004), head - (mirror > 0 ? 3.6 : 2.6) * head / 7.25, -0.1], [0, 1, 0], [0, 0, 1], [s, 0, 0]), slotted = mirror < 0 && s < 0;
        ring(B.dark, F, 0, 0.46, 0.62, 0.015, { n: 10 });
        if (slotted) screwHead({ head: B.screw, floor: B.slot }, F, { r: 0.55, turn: 0.35, dome: 0.03, rim: 0.05, wide: 0.15, cut: 0.02, n: 8, deep: 0.03 });
        else knob(B.screw, F, 0, 0.5, [[[0, -0.03], [0, 0.03]], [[0, 0.03], [0.06, 0.06]]], { n: 10 });
      }
      // the bed of the plaque: dark walls and floor
      const z = (y) => face.z(y), ys = Array.from({ length: 7 }, (_, i) => mix(rect.y, seamY, i / 6));
      for (const s of [1, -1]) B.dark.sheet(ys.map((y) => [0, -0.45].map((h) => B.dark.v([s * rect.x, y, z(y) + h], [-s, 0, 0]))));
      B.dark.sheet([0, -0.45].map((h) => [-rect.x, rect.x].map((x) => B.dark.v([x, rect.y, z(rect.y) + h], [0, 1, 0]))));
      B.dark.sheet(ys.map((y) => [-rect.x, rect.x].map((x) => B.dark.v([x, y, z(y) - 0.44], [0, 0, 1]))));
    }
    // the plaque with the double C, one piece over the line in the cover
    for (const b of all) b.at(-Math.PI, 0, pz, { slide: 0.77 });
    {
      const P = (x, y, d = 0) => { const n = flat.n(y); return [x, y - n[0] * d, flat.z(y) - n[1] * d]; }, n = (x, y) => [0, ...flat.n(y)], b = 0.05, X = PLAQUE.x, Y = PLAQUE.y, steps = 12;
      const rim = (d) => { const x = X - d, y = Y - d, pts = []; for (let i = 0; i < steps; i++) pts.push([x, mix(-y, y, i / steps)]); pts.push([x, y], [-x, y]); for (let i = 1; i <= steps; i++) pts.push([-x, mix(y, -y, i / steps)]); return pts.map((p) => [p[0], p[1]]); };
      engrave(B.satin, B.mark, rim(b), shapes(CC.map((l) => l.map(([u, v]) => [v * MARK.high, u * MARK.wide]))), { point: P, normal: n, deep: 0.06, step: 0.4, uv: (x, y) => [y, x] });
      const A = rim(b), C = rim(0);
      // dark in the line between the halves, or one sees daylight through it
      const e2 = D.claspW / 2 - 0.12, hi = up - 0.16, lo = up - 2.65;
      for (const s of [1, -1]) { B.dark.face([[-e2, lo], [e2, lo], [e2, hi], [-e2, hi]], (x, z) => [x, s * 0.09, z], [0, s, 0]); B.dark.face([[-0.09, lo], [0.09, lo], [0.09, hi], [-0.09, hi]], (y, z) => [s * e2, y, z], [s, 0, 0]); B.dark.face([[-e2, -0.09], [e2, -0.09], [e2, 0.09], [-e2, 0.09]], (x, y) => [x, y, s > 0 ? hi : lo], [0, 0, s]); }
      for (let i = 0; i < A.length; i++) {
        const j = (i + 1) % A.length, q = [C[j][1] - C[i][1], C[i][0] - C[j][0]], N1 = [q[0], q[1], 0];
        if (Math.hypot(...q) < 1e-6) continue; const l = Math.hypot(...q);
        B.polished.quad(...[[A[i], 0], [A[j], 0], [C[j], b], [C[i], b]].map(([p, d]) => B.polished.v(P(p[0], p[1], d), [N1[0] / l, N1[1] / l, 1])));
        B.satin.quad(...[[C[i], b], [C[j], b], [C[j], 0.42], [C[i], 0.42]].map(([p, d]) => B.satin.v(P(p[0], p[1], d), N1, d > 0.1 ? 0.15 : 0.6)));
      }
    }

    // ---- the works inside. at(): x across, y along from the plate's middle, z = d
    for (const b of all) b.at(0, OFF, works0, { slide: 0.13 });
    const W = B.works, ts = [], add = (a, b, n) => { for (let i = ts.length ? 1 : 0; i <= n; i++) ts.push(mix(a, b, i / n)); };
    add(BLOCK.t, PLATE.t, 5); add(PLATE.t, t0, 26); for (let i = 1; i <= 16; i++) { const a = Math.acos((t0 - PIN.t) / PIN.r); ts.push(PIN.t + PIN.r * Math.cos(a * (1 - i / 16))); }
    /** One blade: x from xa(t) to xb(t), between the lines lo and hi, over the t given; bright edges on its inner side. */
    const blade = (sy, tt, xa, xb, hi, lo, { roof = () => true, floor = 0.35, sideA = 0.6, sideB = 0.9 } = {}) => {
      const c = 0.07, flat = tt.map((t) => t >= PIN.t + PIN.r - 1e-6), norm = (f, t, i, s) => (flat[i] ? [0, sy, 0] : t > t0 && s > 0 ? [0, sy * (t - PIN.t), round(t)] : t > t1 && s < 0 ? [0, sy * (t - PIN.t), -round(t)] : [0, -sy * s * grad(f, t), s]);
      const len = []; tt.forEach((t, i) => len.push(i ? len[i - 1] + Math.hypot(t - tt[i - 1], hi(t) - hi(tt[i - 1])) : 0));
      W.sheet(tt.map((t, i) => [xa(t) + c, xb(t) - c].map((x) => W.v([x, sy * t, hi(t)], norm(hi, t, i, 1), 1, [len[i], x]))), { skip: (i) => !roof(tt[i]) });
      W.sheet(tt.map((t, i) => [xa(t), xb(t)].map((x) => W.v([x, sy * t, lo(t)], norm(lo, t, i, -1), floor, [len[i], x]))));
      for (const [f, s, g] of [[xa, -1, sideA], [xb, 1, sideB]]) {
        const cut = (t) => Math.min(c, (hi(t) - lo(t)) / 2), n = (t) => [s, -s * sy * s * grad(f, Math.max(t, tt[0] + 0.021)) * s, 0];
        W.sheet(tt.map((t, i) => [0, 1].map((k) => W.v([f(t), sy * t, k ? lo(t) : hi(t) - cut(t)], n(t), k ? g * 0.7 : g, [len[i], k ? lo(t) : hi(t)]))));
        B.polished.sheet(tt.map((t, i) => [0, 1].map((k) => { const q = norm(hi, t, i, 1); return B.polished.v([f(t) - s * c * (1 - k), sy * t, hi(t) - cut(t) * k], [s, q[1], q[2]]); })));
      }
    };
    for (const sy of [1, -1]) {
      for (const sx of [1, -1]) blade(sy, ts, sx > 0 ? () => ARM.in : (t) => -outer(t), sx > 0 ? outer : () => -ARM.in, top, low, { roof: (t) => t >= PLATE.t - 1e-6, sideA: sx > 0 ? 0.5 : 0.95, sideB: sx > 0 ? 0.95 : 0.5 });
      const tm = [...Array.from({ length: 8 }, (_, i) => mix(1.6 * e, PLATE.t, i / 8)), ...ts.slice(5)];
      blade(sy, tm, () => -ARM.mid, () => ARM.mid, topMid, lowMid);
      // the plate's end between the forks, over the folded blade
      W.face([[-ARM.in, 0], [ARM.in, 0], [ARM.in, 1], [-ARM.in, 1]], (x, k) => [x, sy * PLATE.t, mix(PLATE.d - 1.35, PLATE.d, k)], [0, sy, 0], { grey: 0.6 });
      W.face([[-ARM.in, 0], [ARM.in, 0], [ARM.in, PLATE.t], [-ARM.in, PLATE.t]], (x, t) => [x, sy * t, PLATE.d - 1.35], [0, 0, -1], { grey: 0.2 });
      // hinge pins: a domed, slotted end each side
      for (const sx of [1, -1]) {
        const F = frame([sx * (ARM.x + 0.01), sy * PIN.t, PIN.d], [0, 1, 0], [0, 0, 1], [sx, 0, 0]);
        ring(B.dark, F, 0, 0.9, 1.02, 0.012, { n: 12 }); screwHead({ head: B.screw, floor: B.slot }, F, { r: 0.95, turn: Math.PI / 2, dome: 0.32, rim: 0.1, wide: 0.2, cut: 0.05, n: 12, deep: 0.1 });
      }
    }
    // the block between the arms: its underside and its two ends, with the buttons
    const under = PLATE.low + 0.02;
    W.face([[-BLOCK.x, -BLOCK.t], [BLOCK.x, -BLOCK.t], [BLOCK.x, BLOCK.t], [-BLOCK.x, BLOCK.t]], (x, y) => [x, y, under], [0, 0, -1], { grey: 0.3 });
    for (const s of [1, -1]) {
      const c = 0.07;
      W.face([[-BLOCK.t, under], [BLOCK.t, under], [BLOCK.t, PLATE.d - c], [-BLOCK.t, PLATE.d - c]], (y, z) => [s * BLOCK.x, y, z], [s, 0, 0], { uv: (y, z) => [y, z] });
      B.polished.sheet([[0, c], [c, 0]].map(([a, d]) => [-1, 1].map((q) => B.polished.v([s * (BLOCK.x - a), q * BLOCK.t, PLATE.d - d], [s, 0, 1]))));
      const F = frame([s * BLOCK.x, 0, BUTTON.d], [0, 1, 0], [0, 0, 1], [s, 0, 0]), h = BUTTON.out - BLOCK.x;
      ring(B.dark, F, BUTTON.half, BUTTON.r - 0.02, BUTTON.r + 0.13, 0.02, { n: 12 });
      knob(B.screw, F, BUTTON.half, BUTTON.r, [[[0, -0.05], [0, h - 0.2]], [[0, h - 0.2], [0.02, h - 0.12], [0.06, h - 0.06], [0.12, h - 0.02], [0.2, h]]], { n: 12, top: false });
      W.face(slot(BUTTON.half, BUTTON.r - 0.2, 12), (a, b) => F.p(a, b, h), [s, 0, 0], { uv: (a, b) => [a, b] });
    }
    // the plate's face towards the wrist, engraved
    {
      const c = 0.07, side = [...ts.filter((t) => t <= PLATE.t + 1e-6)], right = [...side.slice().reverse().map((t) => [outer(t) - c, -t]), ...side.map((t) => [outer(t) - c, t])], rim = [...right, ...right.slice().reverse().map(([x, y]) => [-x, y])];
      const gold = model.metal === 'yellow' || model.metal === 'rose', plain = model.metal === 'titanium', words = [];
      const HOLE = 0.52, spots = [[4.15 * w, -1.1 * e], [-4.15 * w, 1.1 * e]], circle = ([x, y]) => Array.from({ length: 24 }, (_, i) => [x + HOLE * Math.cos(i * Math.PI / 12), y + HOLE * Math.sin(i * Math.PI / 12)]);
      if (!plain) words.push(...SCRIPT.map((l) => l.map(([u, v]) => [u * 5.6 * w, 2.1 * e + v * 5.6 * w])));                          // [R]
      if (!plain && !gold) words.push(...block('STAINLESS STEEL', 8.8 * w, 0.95 * w).map((l) => l.map(([u, v]) => [u, v - 3.3 * e])));   // [R]
      // [E] two hallmarks of the gold ones: only their frames can be made out
      if (gold) for (const [x, y, a, b] of [[4.6 * w, 2.9 * e, 0.5, 0.42], [4.6 * w, -3.6 * e, 0.5, 0.36]]) for (const r of [1, 0.76]) words.push(Array.from({ length: 16 }, (_, i) => [x + a * r * Math.cos(i * Math.PI / 8), y + b * r * Math.sin(i * Math.PI / 8)]));
      engrave(W, B.text, rim, shapes(words), { point: (x, y, d) => [x, y, PLATE.d - d], normal: () => [0, 0, 1], deep: 0.06, holes: spots.map(circle), uv: (x, y) => [y, x] });
      for (const p of spots) {
        const F = frame([p[0], p[1], PLATE.d], [1, 0, 0], [0, 1, 0], [0, 0, 1]), l = [...circle(p), circle(p)[0]];
        B.dark.sheet([0, -0.3].map((h) => l.map(([x, y]) => B.dark.v([x, y, PLATE.d + h], [p[0] - x, p[1] - y, 0])))); B.dark.face(circle(p), (x, y) => [x, y, PLATE.d - 0.29], [0, 0, 1]);
        screwHead({ head: B.screw, floor: B.slot }, F, { r: 0.47, turn: 0.6, dome: 0.05, rim: -0.02, wide: 0.13, cut: 0.1, n: 8, deep: 0.25 });
      }
    }

    // ---- for the wrist view (kit/wrist.js), nothing that is drawn: corners without a triangle. It lays the bracelet along the line of what stands
    // furthest in, and the hinges stand in so suddenly that the links behind them would be drawn out to half as long again. These corners carry
    // that line evenly from the plate over each hinge to the links beyond.
    for (const b of all) b.at(0, 0, 0);
    const pole = -25, links2 = links.slice(1).flatMap((q) => q.o.poly.map(([y, z]) => { const c = Math.cos(q.heading), s = Math.sin(q.heading); return [q.at[0] + y * c - z * s, q.at[1] + y * s + z * c]; }));
    for (const s of [1, -1]) {
      const polar = (y, z) => [Math.atan2(y, pole - z), Math.hypot(y, z - pole)], hinge = polar(PIN.t + s * OFF, works0 + PIN.d + PIN.r), far = hinge[0] + 0.7;
      const band = Math.min(...links2.map((p) => polar(...p)).filter((p) => Math.abs(p[0] - far) < 0.06).map((p) => p[1]));
      const line = through([[0, pole - works0 - PLATE.d], hinge, [far, band - 0.05]]);
      for (let a = 0.12; a < far; a += 0.02) for (const x of [-5, 5]) W.v([x, s * line(a) * Math.sin(a), pole - line(a) * Math.cos(a)], [0, 0, 1]);
    }

    // ---- the metals. Titanium: the works are steel, blasted, and lighter than the cover; its double C is lighter too [R: WSSA0089-05, -06].
    // On the others the C is the same metal, etched dull and a little darker [R]
    const shade = (tone) => { const q = m.satinAO.clone(); q.onBeforeCompile = m.satinAO.onBeforeCompile; q.customProgramCacheKey = m.satinAO.customProgramCacheKey; q.userData = { ...m.satinAO.userData }; tone(q); own.push(q); return q; };
    const blasted = model.metal === 'titanium', works = blasted ? shade((q) => q.color.set(0xc6c6c5)) : m.satinAO;
    const mark = shade((q) => { if (blasted) q.color.set(0xd2d2d1); else { q.color.multiplyScalar(0.72); q.map = q.normalMap = null; q.roughness = 0.5; if ('anisotropy' in q) q.anisotropy = 0; } });
    const group = new THREE.Group(); group.name = 'clasp';
    for (const [name, b, mat] of [['clasp cover', B.satin, m.satinAO], ['clasp edges', B.polished, m.polishedAO], ['clasp works', B.works, works], ['clasp screws and buttons', B.screw, m.screw], ['clasp slots', B.slot, m.slot], ['clasp double C', B.mark, mark], ['clasp engraving', B.text, m.engraved], ['clasp gaps', B.dark, M.dark]]) {
      if (!b.count) continue;
      const q = new THREE.Mesh(b.geometry(), mat); q.name = name; q.castShadow = q.receiveShadow = b !== B.dark; group.add(q);
    }
    if (report) {
      const a = { o: last.o, at: last.at, heading: last.heading }, j = link.joint(a, { o, at: L.pins[N], heading }), y = OFF + PIN.t, k = L.pins.findLastIndex((p) => p[0] > y) + 1, f = (y - L.pins[k][0]) / (L.pins[k - 1][0] - L.pins[k][0]);
      const inside = mix(L.pins[k][1], L.pins[k - 1][1], f) + S.down / Math.cos(L.heading[k - 1] + Math.PI), deep = works0 + PIN.d + PIN.r;
      report.clasp = { deepest: { y: +y.toFixed(2), z: +deep.toFixed(2), insideBand: +(deep - inside).toFixed(2) }, joint: j };
      if (deep - inside > 6) (report.warnings ||= []).push(`clasp: the hinge stands ${(deep - inside).toFixed(1)} mm inside the band`);
      if (j.cut > 0.02 || j.open > 0.35 || j.step > 0.25) (report.warnings ||= []).push(`clasp: the joint with the last link: ${JSON.stringify(j)}`);
    }
    return { group, dispose() { for (const q of own) q.dispose(); } };
  }
  return { buildClasp };
}
