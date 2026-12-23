// Tudor's fabric strap (the Ranger's green one, ref. M79950-0011, was measured) as numbers: the one line the cloth follows
// from its fold inside the buckle to the tip of its tail, and where the buckle, the keepers and the holes sit on it. Pure
// maths (no three.js, no canvas), so it loads in node and is checked before anything is modelled. fabric-strap.js and
// fabric-buckle.js both build from solveStrap().
//
// Shared by the watches Tudor sells it on. A watch hands over a `size`, which needs only this (families/ranger/size.js has it all):
//   D            caseUnderR, caseTop, backR, backEdgeR, backZ, bezelR, lugGap (mm, as in the Ranger's dims.js)
//   lugTop(y), lugUnder(y)      the lug's height above the middle plane and below it, y mm from the watch's middle
//   wrist()      { inside, widest }: how deep and how wide the watch's bracelet leaves the wrist, so both fit the same one
//   own('strapband', 'STRAP', {...})  the figures below, with the watch's own laid over them: width, barY and the ring's; a buckle of
//                other proportions gives longer, rim and keeperRim too (fabric-buckle.js)
//   part(make)   makes a part file once
//
// ONE length of cloth, s mm from its folded end:
//   fold     a short end lies on the wrist side, turns round a hidden bar inside the buckle and comes back on top
//   12 side  under the buckle's bottom bar, through both keepers, up the 12 o'clock side to the lugs
//   head     over the 12 o'clock spring bar, down between the bar and the case, flat behind the case back, up between the
//            case and the 6 o'clock bar and over that
//   6 side   down to the wrist, under the buckle's top bar (the one with the shield edge)
//   tail     up through the frame, over the middle bar, the fold and the bottom bar, then on top of the 12 side, through
//            both keepers, to the rounded tip
//
// Two frames are used. The loop: u mm along the ring round the wrist, 0 where the cloth leaves the 12 o'clock bar, `half`
// under the wrist, 2 * half at the 6 o'clock bar; `o` mm outward from it. The buckle: a = u - uB, 0 at the lower edge of
// the frame, growing towards the shield edge, as on Tudor's picture of the strap laid flat read from the bottom up.
//
// Marks: [M] Tudor's words, [P] press, [R] measured on Tudor's pictures (flat = 0011-cover-gallery-bracelet-c.png, 12.75
// px a mm from the strap's 20 mm; open = 0011-feature-bracelet.jpg, the open buckle; front = 0011-front-fabric-beige.png,
// 27.35 px a mm), [E] estimated. Nothing published gives a thickness or a side view, so every height is [E].
import { DEG, solveLoop } from '../../kit/loop.js';

export default (size) => {
  const { D, lugTop, lugUnder, own } = size;

  const STRAP = own('strapband', 'STRAP', {
    width: 19.8,          // [R] 20.0 +-0.1 on the front picture, edge to edge of the lugs; 0.1 of air a side is [E]
    thick: 1.2,           // [E] the selvedge on the beauty shot is about 1 to 1.3 of that picture's millimetres deep
    barR: 0.9,            // [E] NOT IN DIMS: spring bar, the usual 1.8 mm for 20 mm lugs
    barY: 20.72,          // [E] NOT IN DIMS: as near the case as the cloth lets it: caseUnderR + air + thick + barR...
    barZ: 1.3,            // [E] NOT IN DIMS: ...a third of the way up the lug there, inside the bracelet's end link
    air: 0.08,            // [E] least air between cloth and steel at the case
    turnR: 1.6,           // [E] centre line's radius where the cloth turns round the case's lower edge...
    easeR: 4,             // [E] ...and where it then meets the flat of the case back
    steep: 0.8,           // the steepest slant between the two that is tried, radians: more for a back nearly as wide as its case
    // the ring round the wrist, by kit/loop.js at a 1 mm pitch: found by a search for the depth and width of the bracelet's
    // wrist; if the bracelet is re-sized the check fails and these four are searched again
    heading0: -35 * DEG,  // [E] steepness where it leaves the bar
    segments: 65, head: 18, pitch: 1, peak: 0.2, spread: 0.4, base: 0.3, second: 0,
    shift: 2,             // [E] the buckle sits this far to the 6 o'clock side of the middle, which keeps the tail low

    // along the strap, on the flat picture from the frame's lower edge (py 758): a = (758 - py) / 12.75
    frameLen: 27.84,      // [R] py 403 to 758, peak of the shield edge to the lower edge
    topBar0: 22.85,       // [R] py 467, the shield bar's inner edge
    midBar: 16.7,         // [R] py 545 through the fourth hole; the open picture gives the same
    midR: 1.2,            // [R] 2.4 to 2.7 across
    foldEdge: 14.5,       // [R] open: the cloth's folded edge
    bottomBar1: 1.65,     // [R] open: the bottom bar is 1.65 wide
    keepers: [-7.8, -15.3], // [R] middles of the two bar keepers, py 857 and 953
    keeperLen: 2.5,       // [R] py 841.5 to 873.5
    tip: -31.7,           // [R] tip of the tail, py 1162
    flap: 9.2,            // [R] the tail's rounding starts at py 1045
    bind: 1.0,            // [R] the bound edge is 12 to 14 px wide
    holes: 5,             // [R] all that show: two above the shield edge, one on the tongue, two in the window
    hole: 22.0,           // [R] middle of the hole the tongue is in, the third
    holePitch: 6.3,       // [R] py 317.5, 396.5, 559.5, 641.7 on cloth 255 to 260 px wide: 6.2 to 6.4
    holeLen: 2.05, holeW: 1.95, // [R] 26 by 25 px

    // heights over the ring's centre line, all [E]: the lowest stack in which nothing touches
    foldBarR: 0.35,       // the hidden bar the end is folded round
    foldO: 0.25,          // its middle
    foldBack: 6.4,        // a where the folded end stops on the wrist side
    steelO: 0.66,         // underside of the frame, on the cloth's outer face
    frameTop: 2.15,       // its satin face
    bottomTop: 1.68,      // the bottom bar is lower, under the tail
    midO: 0.6,            // middle of the bar the tongue turns on
    overMid: 2.47,        // the tail's centre line over the middle bar...
    overBottom: 2.36,     // ...and over the bottom bar...
    lap: 1.27,            // ...and lying on the cloth under it
  });

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
  const lerp = (a, b, t) => a + (b - a) * t;

  /** Outline of the head at x = 0, as the cloth meets it, (|y|, z): the case drum, its underside, the case back. */
  function headDistance(y, z) {
    const Y = Math.abs(y);
    // signed distance to a union of two boxes and the back's slanted edge; negative inside
    const box = (y1, z0, z1) => { const dy = Y - y1, dz = Math.max(z0 - z, z - z1); return dy > 0 && dz > 0 ? Math.hypot(dy, dz) : Math.max(dy, dz); };
    const back = () => {
      const ey = D.backEdgeR - D.backR, ez = D.backZ, l = Math.hypot(ey, ez);
      return Math.max(D.backZ - z, z, ((Y - D.backR) * -ez + z * ey) / l);
    };
    return Math.min(box(D.caseUnderR, 0, D.caseTop), back());
  }

  /** Solve the strap. o may carry changed figures, to see the check fail. */
  function solveStrap(o = STRAP) {
    const T = o.thick, wrap = o.barR + T / 2;           // the cloth's centre line round a spring bar
    const pin0 = [o.barY - wrap * Math.sin(o.heading0), o.barZ + wrap * Math.cos(o.heading0)];
    const L = solveLoop({ pitch: o.pitch, segments: o.segments, head: o.head, heading0: o.heading0, peak: o.peak, spread: o.spread, base: o.base, second: o.second, pin0 });
    const N = o.segments, half = N * o.pitch + o.head;

    // The ring as a smooth curve: the heading runs in straight lines between the middles of the solver's 1 mm links.
    const ring = [];
    {
      const heads = [o.heading0, ...L.heading.slice(1), -Math.PI], n = 20;   // link k points along heads[k]
      const at = (u) => { const q = clamp01((u - 0.5) / (N)) * N, k = Math.min(N - 1, Math.floor(q)); return u >= N + 0.5 ? -Math.PI : lerp(heads[k], heads[k + 1], q - k); };
      let y = pin0[0], z = pin0[1];
      for (let i = 0; i <= Math.round(half * n); i++) {
        const u = i / n, th = at(u);
        ring.push([y, z, th]);
        const m = at(u + 0.5 / n);
        y += Math.cos(m) / n; z += Math.sin(m) / n;
      }
      // what the smoothing shifted is given back evenly, so the ring closes exactly at y = 0
      const miss = ring[ring.length - 1][0];
      ring.forEach((p, i) => { p[0] -= miss * i / (ring.length - 1); });
      ring.miss = miss;
    }
    /** The ring at u: { y, z, ty, tz, ny, nz }, the tangent towards larger u, the normal away from the wrist. */
    const loop = (u) => {
      const mirror = u > half, q = Math.min(half, Math.max(0, mirror ? 2 * half - u : u)) * 20;
      const i = Math.min(ring.length - 2, Math.floor(q)), f = q - i, a = ring[i], b = ring[i + 1];
      const th = lerp(a[2], b[2], f), y = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f), ty = Math.cos(th), tz = Math.sin(th);
      return mirror ? { y: -y, z, ty, tz: -tz, ny: tz, nz: ty } : { y, z, ty, tz, ny: -tz, nz: ty };
    };
    const at = (u, off = 0) => { const p = loop(u); return [p.y + p.ny * off, p.z + p.nz * off]; };

    // --- the buckle's frame --------------------------------------------------------------------------------------------
    const uB = half + o.shift - o.frameLen / 2;          // a = 0
    const foldR = o.foldBarR + T / 2, foldA = o.foldEdge - o.foldBarR - T, foldTop = o.foldO + foldR;
    const strand = (a) => foldTop * smooth((a - 2.2) / (foldA - 2.2));           // the 12 side's height under the frame
    const under = (a) => strand(a) - (T + 0.04) - (2 * foldR - T - 0.04) * smooth((a - o.foldBack) / (foldA - o.foldBack));
    /** Height of the tail's centre line at a. */
    const tail = (a) => {
      if (a >= o.midBar) return o.overMid * smooth((o.topBar0 - a) / (o.topBar0 - o.midBar - 0.25));
      if (a >= 0.8) return lerp(o.overBottom, o.overMid, smooth((a - 0.8) / (o.midBar - 0.8)));
      return lerp(o.lap, o.overBottom, smooth((a + 6) / 6.8));
    };

    // --- the whole line, as points a twentieth of a millimetre apart -----------------------------------------------------
    const raw = [], marks = {};
    const put = (p) => { const l = raw[raw.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 1e-4) raw.push(p); };
    const mark = (name) => { marks[name] = raw.length - 1; };
    const DU = 0.05;
    for (let a = o.foldBack; a < foldA; a += DU) put(at(uB + a, under(a)));
    for (let k = 0; k <= 40; k++) { const w = Math.PI * k / 40; put(at(uB + foldA + foldR * Math.sin(w), o.foldO - foldR * Math.cos(w))); }
    mark('fold');
    for (let u = uB + foldA - DU; u > 0; u -= DU) put(at(u, u > uB + 2.2 ? strand(u - uB) : 0));
    const arc = (cy, cz, r, w0, w1) => { const n = Math.ceil(Math.abs(w1 - w0) * r / DU); for (let k = 0; k <= n; k++) { const w = lerp(w0, w1, k / n); put([cy + r * Math.cos(w), cz + r * Math.sin(w)]); } };
    const straight = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / DU); for (let k = 0; k <= n; k++) put([lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); };
    // Behind the case the cloth is pulled tight: down the slot, round the drum's lower edge, in a slant to the edge of the
    // case back's flat face, and flat against that. The slant is the one whose cloth just clears both edges.
    const slotY = o.barY - wrap, near = T / 2 + o.air, backZ = D.backZ - near, r = o.turnR, cy = slotY - r;
    const cz = Math.sqrt(Math.max(0, (r - near) ** 2 - (D.caseUnderR - cy) ** 2));
    let lo = 0, hi = o.steep;
    for (let i = 0; i < 50; i++) { const w = (lo + hi) / 2; if (Math.sin(w) * (cy - D.backEdgeR) - Math.cos(w) * (cz - D.backZ) + r - near < 0) lo = w; else hi = w; }
    const slant = (lo + hi) / 2, p1 = [cy + r * Math.sin(slant), cz - r * Math.cos(slant)];
    const meet = p1[0] - (p1[1] - backZ) / Math.tan(slant), ey = meet - o.easeR * Math.tan(slant / 2), ez = backZ + o.easeR;
    mark('bar12');
    arc(o.barY, o.barZ, wrap, Math.PI / 2 + o.heading0, Math.PI);
    straight([slotY, o.barZ], [slotY, cz]);
    arc(cy, cz, r, 0, slant - Math.PI / 2);
    straight(p1, [ey + o.easeR * Math.sin(slant), ez - o.easeR * Math.cos(slant)]);
    arc(ey, ez, o.easeR, slant - Math.PI / 2, -Math.PI / 2);
    straight([ey, backZ], [-ey, backZ]);
    arc(-ey, ez, o.easeR, -Math.PI / 2, -Math.PI / 2 - slant);
    straight([-ey - o.easeR * Math.sin(slant), ez - o.easeR * Math.cos(slant)], [-p1[0], p1[1]]);
    arc(-cy, cz, r, -Math.PI / 2 - slant, -Math.PI);
    straight([-slotY, cz], [-slotY, o.barZ]);
    arc(-o.barY, o.barZ, wrap, 0, Math.PI / 2 - o.heading0);
    mark('bar6');
    const uTip = uB + o.tip;
    for (let u = 2 * half; u > uB + o.topBar0; u -= DU) put(at(u));
    mark('buckle');
    for (let u = uB + o.topBar0; u > uTip; u -= DU) put(at(u, tail(u - uB)));
    put(at(uTip, tail(o.tip)));

    const S = [0];
    for (let i = 1; i < raw.length; i++) S.push(S[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const length = S[S.length - 1];
    const index = (s) => { let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } return lo; };
    const point = (s) => { const q = Math.min(length, Math.max(0, s)), i = index(q), f = (q - S[i]) / (S[i + 1] - S[i]); return [lerp(raw[i][0], raw[i + 1][0], f), lerp(raw[i][1], raw[i + 1][1], f)]; };
    /** The cloth's centre line at s: { y, z, ty, tz, ny, nz }; (ny, nz) points out of the face worn outward. */
    const frame = (s) => {
      const a = point(s - 0.12), b = point(s + 0.12), p = point(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ty = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
      return { y: p[0], z: p[1], ty, tz, ny: tz, nz: -ty };
    };
    const sAt = Object.fromEntries(Object.entries(marks).map(([k, i]) => [k, S[i]]));
    /** s on the tail at a buckle position a. */
    const sTail = (a) => {
      const [y, z] = at(uB + a, tail(a));
      let best = 0, d = Infinity;
      for (let i = marks.buckle - 2000 > marks.bar6 ? marks.buckle - 2000 : marks.bar6; i < raw.length; i++) { const e = Math.hypot(raw[i][0] - y, raw[i][1] - z); if (e < d) { d = e; best = i; } }
      return S[best];
    };
    const sHole = sTail(o.hole);                          // holes are evenly spaced in the cloth, whatever its line does
    const holes = Array.from({ length: o.holes }, (_, i) => sHole + (i - 2) * o.holePitch);

    // --- the check: on the cloth's two faces, not its centre line --------------------------------------------------------
    const failures = [], need = (ok, text) => { if (!ok) failures.push(text); };
    const f3 = (v) => v.toFixed(3);
    const bottom = loop(half), wrist = size.wrist(), step = 0.1, F = [];
    for (let s = 0; s <= length; s += step) F.push({ s, ...frame(s) });
    need(Math.abs(bottom.y) < 1e-6 && Math.abs(ring.miss) < 0.6, `the ring misses the middle by ${f3(bottom.y)} (${f3(ring.miss)} given back)`);
    const inner = bottom.z + T / 2, widest = Math.max(...F.map(f => f.y));
    // the same wrist as the bracelet's
    need(Math.abs(inner - wrist.inside) < 1.5, `the wrist is ${f3(inner)} deep, the bracelet's ${f3(wrist.inside)}`);
    need(Math.abs((widest - T / 2) - wrist.widest) < 2.5, `the strap's inside is ${f3(widest - T / 2)} wide at the side, the bracelet's ${f3(wrist.widest)}`);
    // no kink: no bend, either way, tighter than its inner face can take; only round the hidden bar may it be that tight
    let tight = Infinity, tightAt = 0;
    for (let i = 1; i < F.length; i++) {
      const c = F[i].ty * F[i - 1].tz - F[i].tz * F[i - 1].ty, turn = Math.abs(Math.asin(Math.min(1, Math.max(-1, c)))), r = step / Math.max(1e-9, turn);
      if (F[i].s > sAt.fold + 0.4 && r < tight) { tight = r; tightAt = F[i].s; }
    }
    need(tight >= T / 2 + 0.75, `a kink: the cloth bends to ${f3(tight)} at s ${tightAt.toFixed(1)}`);
    // the head: both faces clear the case and the case back; and the bar has steel round it
    let headAir = Infinity, headAt = 0;
    for (const f of F) for (const side of [1, -1]) { const d = headDistance(f.y + f.ny * side * T / 2, f.z + f.nz * side * T / 2); if (d < headAir) { headAir = d; headAt = f.s; } }
    need(headAir >= 0.03, `the cloth comes within ${f3(headAir)} of the case or its back at s ${headAt.toFixed(1)}`);
    need(headAir <= 0.2, `${f3(headAir)} of daylight between the cloth and the case`);
    const top = o.barZ + wrap + T / 2;
    need(o.barZ - o.barR > lugUnder(o.barY) + 0.8 && o.barZ + o.barR < lugTop(o.barY) - 0.8, 'the spring bar has too little lug round it');
    need(top < lugTop(o.barY), `the cloth over the bar (${f3(top)}) stands above the lug (${f3(lugTop(o.barY))})`);
    need(o.width <= D.lugGap - 0.1 && o.width >= D.lugGap - 0.4, `${o.width} wide between lugs ${D.lugGap} apart`);
    need(o.barY + wrap + T / 2 > D.bezelR + 2, 'the cloth does not come out from under the bezel');
    // the buckle: all of the frame on the level run
    const ends = [uB, uB + o.frameLen].map(u => Math.abs(loop(u).tz));
    need(Math.max(...ends) < 0.005, `the buckle is not level: ${(Math.asin(Math.max(...ends)) / DEG).toFixed(2)} deg at one end`);
    // the cloth never passes through itself: points far apart along it are a thickness apart
    let self = Infinity, selfAt = [0, 0];
    for (let i = 0; i < F.length; i += 2) for (let j = i + 60; j < F.length; j += 2) {
      const d = Math.hypot(F[i].y - F[j].y, F[i].z - F[j].z);
      if (d < self) { self = d; selfAt = [F[i].s, F[j].s]; }
    }
    need(self >= T - 0.005, `the cloth passes through itself: centre lines ${f3(self)} apart at s ${selfAt.map(v => v.toFixed(1)).join(' and ')}`);
    // the cloth clears the buckle's three bars (as built by fabric-buckle.js) and lies on them
    const local = (y, z) => { const p = loop(half); return [(y - p.y) * p.ty + (z - p.z) * p.tz + half - uB, (y - p.y) * p.ny + (z - p.z) * p.nz]; };
    const slab = (a, h, a0, a1, h0, h1) => { const da = Math.max(a0 - a, a - a1), dh = Math.max(h0 - h, h - h1); return da > 0 && dh > 0 ? Math.hypot(da, dh) : Math.max(da, dh); };
    const barAir = { top: Infinity, middle: Infinity, bottom: Infinity };
    for (const f of F) {
      if (f.z > bottom.z / 2 || (f.s > sAt.bar12 && f.s < sAt.bar6)) continue;
      const [a, h] = local(f.y, f.z);
      if (a < -4 || a > 32) continue;
      barAir.top = Math.min(barAir.top, slab(a, h, o.topBar0, o.frameLen, o.steelO, o.frameTop) - T / 2);
      barAir.middle = Math.min(barAir.middle, Math.hypot(a - o.midBar, h - o.midO) - o.midR - T / 2);
      barAir.bottom = Math.min(barAir.bottom, slab(a, h, 0, o.bottomBar1, o.steelO, o.bottomTop) - T / 2);
    }
    for (const [name, v] of Object.entries(barAir)) need(v > 0.005 && v < 0.25, `the cloth and the ${name} bar are ${f3(v)} apart`);
    need(uTip > 14, `the tail reaches u ${uTip.toFixed(1)}, up at the lug`);
    need(holes[4] < sTail(0) && holes[0] > sAt.bar6, 'the holes run past the buckle');

    const r2 = (v) => +v.toFixed(2);
    return {
      o, half, uB, loop, at, frame, length, sAt, sTail, tail, strand, holes, failures, foldA, foldR,
      bars: [[o.barY, o.barZ], [-o.barY, o.barZ]], sFlap: length - o.flap, headDistance,
      summary: {
        length: r2(length), half, uB: r2(uB), bottom: r2(bottom.z), inside: r2(inner), widest: r2(widest), closedBy: +ring.miss.toFixed(3),
        tightest: r2(tight), tightAt: r2(tightAt), slantDeg: r2(slant / DEG), headAir: +headAir.toFixed(3), self: +self.toFixed(3),
        barAir: Object.fromEntries(Object.entries(barAir).map(([k, v]) => [k, +v.toFixed(3)])),
        holes: holes.map(r2), marks: Object.fromEntries(Object.entries(sAt).map(([k, v]) => [k, r2(v)])), failures,
      },
    };
  }

  return { STRAP, solveStrap };
};
