// The closed triple folding clasp: two cover halves that meet on the loop's seam with the frosted Maltese cross across the
// join, a polished push-button on each flank, and the folding blades on the inside.
//
// A cover half is drawn like one more link, in the frame of the last screw (band.js: y along the chain, z outward, x
// across): a body as wide as the last link, the same polished strip along each flank, and a plain tab, with no facets, in
// the last link's recess. The other half is the same steel turned half a turn about Z. The blades follow one curve that
// touches the inside faces and clears every corner between them.
import * as THREE from '../../vendor/three.module.js';
import { merge, gridGeo, lathe, bevelPlate, roundPoly, xform, rng, BRUSH_TILE } from '../../kit/geo.js';
import { solveBand, linkSpan, linkWidth, bridgeAt, topAt, BAND as B } from './band.js';
import { sheet, plate, darkBar, span, join, unit, strip, ROUND, deep } from './bracelet.js';
import { cross, mmCanvas, texture } from './engrave.js';

const { near: Y0, tabEnd: YT, recess: YR } = linkSpan(B), DOWN = B.thicknessDown, XT = B.tabW / 2, HEAD = B.head;
const JOIN = 0.025, BREAK = 0.05;                     // half the hairline between the covers, and their broken edges [R]
const DROP = 0.27, CORNER = 0.2, FOOT = 0.18, UNDER_R = 0.24, TAB_R = 0.1;   // as on the links
const CROSS = 7.9;                                    // [R] span of the frosted cross
const BUTTON = { long: 7.1, x0: 8.0, x1: 10.45, lo: -2.75, hi: -0.1, round: 0.75, bow: 0.12 };   // [R] seen from above; its height [E]
const BLADE = { gap: 0.06, thick: 0.95, half: 17.1, strip: 2.78, arm: 5.95, wide: 8.45, wideTo: 5.7, narrowAt: 7.7, barrel: 0.78, slit: 0.07 };   // [R] off the inside pictures

/** Height of a cover's top above the screw line: it leaves the last joint on the band's own tangent and is level at the seam. */
function coverTop(L) {
  const t = Math.tan(Math.abs(L.turns[B.segments - 1]) / 2), z0 = B.thicknessUp * Math.sqrt(1 + t * t);
  return (y) => (y < 0 ? z0 + t * y : z0 + t * y - t * y * y / (2 * HEAD));
}

function cover(L, out) {
  const top = coverTop(L), u0 = B.segments * B.pitch, wx = linkWidth(B.segments, Y0) / 2, Y1 = HEAD - JOIN;
  const ease = (y) => { const e = Math.max(0, CORNER - (y - Y0)); return CORNER - Math.sqrt(Math.max(0, CORNER * CORNER - e * e)); };
  const X = (y) => wx - ease(y) - Math.max(0, y - (Y1 - BREAK));
  const zTop = (y) => top(y) - Math.max(0, y - (Y1 - BREAK));
  const under = (y) => { if (y >= Y0 + FOOT) return -DOWN; const e = Y0 + FOOT - y; return -DOWN + FOOT - Math.sqrt(Math.max(0, FOOT * FOOT - e * e)); };
  const slope = (y) => (top(y + 1e-3) - top(y - 1e-3)) / 2e-3, nTop = (y) => unit([0, -slope(y), 1]);
  const rows = join([Y0, Y0 + 0.03, Y0 + 0.08, Y0 + CORNER], span(Y0 + CORNER, Y1 - BREAK, 12)), tab = join([YT + TAB_R], span(YT + TAB_R, Y0, 6));
  const { brushed, polished, dark } = out, yE = YT + TAB_R;
  const across = (ys, xa, xb) => sheet(ys.length, 2, (i, j) => [j ? xb(ys[i]) : xa(ys[i]), ys[i], top(ys[i])], [0, 0, 1], u0, { normal: (i) => nTop(ys[i]) });

  // the brushed top over tab and body, the tab's rounded end, and the broken edge at the join
  brushed.push(across(tab, () => -XT, () => XT), across(rows, (y) => -(X(y) - B.edge), (y) => X(y) - B.edge));
  brushed.push(sheet(6, 2, (i, j) => { const a = Math.PI / 2 * i / 5; return [j ? XT : -XT, yE - TAB_R * Math.sin(a), top(yE) - TAB_R * (1 - Math.cos(a))]; }, [0, -1, 1], u0, { grey: 0.9 }));
  polished.push(plate([[-(wx - B.edge), Y1 - BREAK, top(Y1 - BREAK)], [wx - B.edge, Y1 - BREAK, top(Y1 - BREAK)], [wx - B.edge, Y1, zTop(Y1)], [-(wx - B.edge), Y1, zTop(Y1)]], [0, 1, 1], u0, { grey: 0.8 }));

  const all = join(rows, [Y1]);
  for (const s of [1, -1]) {
    const m = (p) => [s * p[0], p[1], p[2]], zs = (y) => zTop(y) - DROP, rb = () => UNDER_R;
    polished.push(sheet(all.length, strip.length, (i, j) => { const y = all[i]; return m([X(y) - B.edge * (1 - strip[j][0]), y, zTop(y) - DROP * strip[j][1]]); }, [s, 0, 1], u0, { grey: 0.97 }));
    polished.push(sheet(all.length, 5, (i, j) => { const y = all[i]; return m([X(y), y, zs(y) + (under(y) + rb(y) - zs(y)) * j / 4]); }, [s, 0, 0], u0, { grey: 0.97 }));
    polished.push(sheet(all.length, ROUND.length, (i, j) => { const y = all[i], r = rb(y), a = ROUND[j]; return m([X(y) - r * (1 - Math.cos(a)), y, under(y) + r * (1 - Math.sin(a))]); }, [s, 0, -1], u0, { grey: 0.9 }));
    // faces down the joint with the last link, and at the join
    const edge = (y) => { const r = rb(y); return [...strip.map(q => [X(y) - B.edge * (1 - q[0]), y, zTop(y) - DROP * q[1]]), ...ROUND.map(a => [X(y) - r * (1 - Math.cos(a)), y, under(y) + r * (1 - Math.sin(a))])]; };
    brushed.push(plate([[XT, Y0, top(Y0)], ...edge(Y0), [XT, Y0, under(Y0)]].map(m), [0, -1, 0], u0, { alongZ: true, grey: deep(top(Y0), 0.1, 0.01, 1.2) }));
    brushed.push(plate([[0, Y1, zTop(Y1)], ...edge(Y1), [0, Y1, -DOWN]].map(m), [0, 1, 0], u0, { alongZ: true, grey: deep(zTop(Y1), 0.12, 0.01, 0.5) }));
    // the tab's sides: down to a round about the screw, like the links'
    const low = [90, 75, 60, 45, 30, 15, 0].map(a => [YT * Math.sin(a * Math.PI / 180), -DOWN * Math.cos(a * Math.PI / 180)]);
    dark.push(plate([[XT, YT, top(yE) - TAB_R], [XT, yE, top(yE)], [XT, Y0, top(Y0)], [XT, Y0, -DOWN], ...low.slice().reverse().map(p => [XT, ...p])].map(m), [s, 0, 0], u0));
    // two small pins beside the join
    const pin = xform(lathe([[[0.27, -0.1], [0.27, 0.012]], [[0.27, 0.012], [0, 0.03]]], { segs: 20 }), { ry: s * Math.PI / 2 }); pin.translate(s * wx, HEAD - 1.5, 0.15);
    const ring = xform(lathe([[[0.33, 0.004], [0.2, 0.004]]], { segs: 20 }), { ry: s * Math.PI / 2 }); ring.translate(s * wx, HEAD - 1.5, 0.15);
    for (const [g, l] of [[pin, polished], [ring, dark]]) { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.95), 3)); l.push(g); }
  }
  // inside: the tab's round end and the body's inside face, mostly behind the blades
  const mid = [...[90, 78, 66, 52, 38, 22, 0].map(a => [YT * Math.sin(a * Math.PI / 180), -DOWN * Math.cos(a * Math.PI / 180)]), [Y0, -DOWN]];
  brushed.push(sheet(mid.length, 2, (i, j) => [j ? XT : -XT, mid[i][0], mid[i][1]], [0, 0, -1], u0, { grey: 0.6 }));
  brushed.push(sheet(all.length, 2, (i, j) => [(j ? 1 : -1) * (X(all[i]) - UNDER_R), all[i], under(all[i])], [0, 0, -1], u0, { grey: 0.7 }));
  brushed.push(plate([[-XT, YT, top(yE) - TAB_R], [XT, YT, top(yE) - TAB_R], [XT, YT, 0], [-XT, YT, 0]], [0, -1, 0], u0, { alongZ: true, grey: deep(top(yE) - TAB_R, 0.17, 0.015, 0.3) }));
  // dark steel across the joint and the join: no light through either
  const w = wx - 0.7, tongue = [[0.86, -0.4], [1.5, -0.4], [1.5, 0.4], [0.86, 0.4]], beside = [[-0.95, -0.5], [0.75, -0.5], [0.75, 0.5], [-0.95, 0.5]];
  for (const s of [1, -1]) { darkBar(tongue, s * (XT - 0.15), s * w, dark); darkBar(beside, s * (XT - 0.12), s * (B.recessW / 2 + 0.12), dark); }
  darkBar([[HEAD - 0.6, -1.0], [HEAD + 0.6, -1.0], [HEAD + 0.6, 1.2], [HEAD - 0.6, 1.2]], -(wx - 0.5), wx - 0.5, dark);
  return { top, wx, Y1 };
}

/** The frosted cross: a thin sheet on the cover's own curve, drawn in millimetres with the join at its lower edge. */
function frost(top) {
  const half = 4.2, { c, x } = mmCanvas(1024, half), r = rng(5);
  x.save(); x.fillStyle = '#c9cbce'; cross(x, 0, 0, CROSS); x.restore();
  x.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(60,64,70,0.12)'; x.fillRect((r() * 2 - 1) * half, (r() * 2 - 1) * half, 0.035, 0.035); }
  x.fillStyle = 'rgba(70,74,80,0.75)'; cross(x, 0, 0, CROSS, { line: 0.07 });
  const n = 12, g = gridGeo(n + 1, 2, (i, j, o) => { const y = HEAD - JOIN - BREAK - (half - 0.1) * (1 - i / n); o[0] = (j ? 1 : -1) * half; o[1] = y; o[2] = top(y) + 0.006; },
    (i, j, o) => { const y = HEAD - JOIN - BREAK - (half - 0.1) * (1 - i / n); o[0] = j; o[1] = 0.5 + (HEAD - y) / (2 * half); }, { flip: true });
  return { g, map: texture(c, true, 8) };
}

/** The blades' curve on the inside, as a function of the way s from the seam: { p: [y, z], n: towards the wrist }. */
function innerCurve(L) {
  const N = B.segments, d = DOWN + BLADE.gap, P = [[-L.pins[N][0], L.pins[N][1]], L.pins[N], L.pins[N - 1], L.pins[N - 2], L.pins[N - 3]];
  const faces = [], isect = (a, b) => { const k = a.t[0] * b.t[1] - a.t[1] * b.t[0], w = [b.o[0] - a.o[0], b.o[1] - a.o[1]], u = (w[0] * b.t[1] - w[1] * b.t[0]) / k; return [a.o[0] + a.t[0] * u, a.o[1] + a.t[1] * u]; };
  for (let i = 0; i + 1 < P.length; i++) { const t = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]], l = Math.hypot(...t), u = [t[0] / l, t[1] / l], n = [-u[1], u[0]]; faces.push({ t: u, n, o: [(P[i][0] + P[i + 1][0]) / 2 + n[0] * d, (P[i][1] + P[i + 1][1]) / 2 + n[1] * d] }); }
  const pts = [];
  for (let i = 0; i + 1 < faces.length; i++) { const a = faces[i], b = faces[i + 1], v = isect(a, b); for (let k = i ? 1 : 0; k <= 24; k++) { const t = k / 24, q = 1 - t; pts.push([0, 1].map(c => q * q * a.o[c] + 2 * q * t * v[c] + t * t * b.o[c])); } }
  const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return (at) => {
    const a = Math.min(Math.abs(at), s[s.length - 1] - 1e-6); let i = 1; while (s[i] < a) i++;
    const k = (a - s[i - 1]) / (s[i] - s[i - 1]), p = [0, 1].map(c => pts[i - 1][c] + (pts[i][c] - pts[i - 1][c]) * k), t = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]], l = Math.hypot(...t), g = at < 0 ? -1 : 1;
    return { p: [g * p[0], p[1]], n: [g * -t[1] / l, t[0] / l], length: s[s.length - 1] };
  };
}

function blades(L, polished, dark) {
  const at = innerCurve(L), { thick: T, half: H, strip: S, arm, wide, wideTo, narrowAt, slit } = BLADE, b = 0.12;
  const ease = (t) => t * t * (3 - 2 * t), W = (s) => { const a = Math.abs(s); return a <= wideTo ? wide : a >= narrowAt ? arm : wide + (arm - wide) * ease((a - wideTo) / (narrowAt - wideTo)); };
  const on = (x, s, d) => { const q = at(s); return [x, q.p[0] + q.n[0] * d, q.p[1] + q.n[1] * d]; };
  /** A plate between two edges, softly bevelled on the wrist side: its section runs outer edge, bevel, face, bevel, outer edge. */
  const slab = (ys, xa, xb) => {
    const n = ys.length, sec = (s) => { const a = xa(s), c = xb(s); return [[a, 0], [a, T - b], [a + b * 0.3, T - b * 0.3], [a + b, T], [c - b, T], [c - b * 0.3, T - b * 0.3], [c, T - b], [c, 0]]; };
    for (let j = 0; j < 7; j++) {
      const s0 = ys[n >> 1], q = at(s0), p0 = sec(s0)[j], p1 = sec(s0)[j + 1], dx = p1[0] - p0[0], dd = p1[1] - p0[1];
      polished.push(sheet(n, 2, (i, k) => on(...((v) => [v[0], ys[i], v[1]])(sec(ys[i])[j + k])), [-dd, dx * q.n[0], dx * q.n[1]], 0, { grey: 0.95 }));
    }
    for (const [i, dir] of [[0, -1], [n - 1, 1]]) { const s = ys[i], e = on(0, s + 0.01, 0), f = on(0, s - 0.01, 0); polished.push(plate(sec(s).map(([x, d]) => on(x, s, d)), [0, dir * (e[1] - f[1]), dir * (e[2] - f[2])], 0, { grey: 0.6 })); }
  };
  const rows = (a, c, n) => span(a, c, n);
  for (const g of [1, -1]) {
    const line = g > 0 ? rows(2.5, H, 26) : rows(-H, -2.5, 26);
    slab(line, () => -S, () => S);                                             // the middle blade of this side
    slab(g > 0 ? [2.2, 2.35, 2.5] : [-2.5, -2.35, -2.2], () => -S, () => -1.35); slab(g > 0 ? [2.2, 2.35, 2.5] : [-2.5, -2.35, -2.2], () => 1.35, () => S);
    // the hinge at its end: a turned barrel in three lengths, with its pin's ends showing
    const c = at(g * (H + 0.1)), y = c.p[0] + c.n[0] * 0.42, z = c.p[1] + c.n[1] * 0.42, r = BLADE.barrel;
    for (const [xa, xb] of [[-arm, -S - slit], [-S, S], [S + slit, arm]]) {
      const l = (xb - xa) / 2, bar = xform(lathe([[[0, -l], [r - 0.08, -l]], [[r - 0.08, -l], [r, -l + 0.08]], [[r, -l + 0.08], [r, l - 0.08]], [[r, l - 0.08], [r - 0.08, l]], [[r - 0.08, l], [0, l]]], { segs: 40 }), { ry: Math.PI / 2 });
      bar.translate((xa + xb) / 2, y, z); polished.push(bar);
    }
    for (const x of [-1, 1]) { const pin = xform(lathe([[[0.36, -0.2], [0.36, 0.07]], [[0.36, 0.07], [0, 0.1]]], { segs: 24 }), { ry: x * Math.PI / 2 }); pin.translate(x * arm, y, z); polished.push(pin); }
  }
  // the pair of arms beside it, one sheet each from hinge to hinge
  const ys = join(rows(-H, -narrowAt, 14), rows(-narrowAt, -wideTo, 10), rows(-wideTo, wideTo, 12), rows(wideTo, narrowAt, 10), rows(narrowAt, H, 14));
  slab(ys, () => S + slit, W); slab(ys, (s) => -W(s), () => -S - slit);
  // the catch in the middle: a small plate, left plain (its letters differ from watch to watch), between two dark openings
  slab(rows(-1.05, 1.05, 4), () => -S, () => S);
  for (const g of [1, -1]) {
    const c = at(g * 1.65), bar = xform(lathe([[[0, -1.1], [0.32, -1.1]], [[0.32, -1.1], [0.32, 1.1]], [[0.32, 1.1], [0, 1.1]]], { segs: 20 }), { ry: Math.PI / 2 }); bar.translate(0, c.p[0], c.p[1] + 0.45); polished.push(bar);
  }
  const under = rows(-H + 0.4, H - 0.4, 40);
  dark.push(sheet(under.length, 2, (i, j) => on((j ? 1 : -1) * (arm - 0.2), under[i], 0.12), [0, 0, 1], 0));
  return { at, W };
}

/** A push-button: a rounded block that stands out of the flank on a dark neck. */
function button(L, polished, dark) {
  const { long, x0, x1, lo, hi, round, bow } = BUTTON, h = long / 2, P = [[x0, -h, 0.2], [x1 - bow, -h, round], [x1, 0, 6], [x1 - bow, h, round], [x0, h, 0.2]];
  for (const s of [1, -1]) {
    const o = roundPoly(P, 0.2, 8).map(p => [s * p[0], p[1]]), g = bevelPlate(s > 0 ? o : o.reverse(), 0, hi - lo, 0.22, { under: true });
    // its frame: z outward from the wrist at the seam, which is straight down
    g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1)).setPosition(0, L.seam[0], L.seam[1] - lo));
    polished.push(g);
  }
  void dark;
}

export function buildClasp({ M, F, report }) {
  const group = new THREE.Group(), { L } = solveBand(), N = B.segments, own = [];
  const parts = { brushed: [], polished: [], dark: [] }, made = cover(L, parts);
  const place = new THREE.Matrix4().makeRotationX(L.headHeading).setPosition(0, L.pins[N][0], L.pins[N][1]);
  const paint = (g) => { if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.96), 3)); return g; };
  const mats = { brushed: M.brushedAO || M.brushed, polished: M.polishedAO || M.polished, dark: F.dark };
  const show = (parent, g, mat, name, shadow = true) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = shadow; m.receiveShadow = mat !== mats.polished; parent.add(m); own.push(g); return m; };
  const whole = Object.fromEntries(Object.entries(parts).map(([n, l]) => [n, merge(l.map(g => paint(g.index ? g.toNonIndexed() : g))).applyMatrix4(place)]));
  const cut = frost(made.top), ice = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: cut.map, metalness: 0.85, roughness: 0.55, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  cut.g.applyMatrix4(place);
  for (const half of [1, -1]) {
    const side = new THREE.Group();
    side.name = half > 0 ? 'cover-12' : 'cover-6'; if (half < 0) side.rotation.z = Math.PI;
    for (const [n, g] of Object.entries(whole)) show(side, g, mats[n], `cover-${n}`);
    show(side, cut.g, ice, 'cover-cross', false).renderOrder = 1;
    group.add(side);
  }
  const shine = [], shade = [];
  const inside = blades(L, shine, shade);
  button(L, shine, shade);
  show(group, merge(shine.map(g => paint(g.index ? g.toNonIndexed() : g))), mats.polished, 'blades-and-buttons');
  show(group, merge(shade.map(g => paint(g.index ? g.toNonIndexed() : g))), F.dark, 'blades-dark');

  if (report) {
    const bad = (t) => report.warnings.push(`clasp: ${t}`), turn = L.headHeading - L.heading[N - 1], c = Math.cos(turn), s = Math.sin(turn);
    // the cover's tab as the last link sees it: clear of the recess's back wall; the two tops meet
    const seen = (y, z) => [B.pitch + y * c - z * s, y * s + z * c];
    for (const [y, z] of [[YT, made.top(YT + TAB_R) - TAB_R], [YT, 0]]) if (seen(y, z)[0] < YR - 0.05 && seen(y, z)[1] < bridgeAt(L, N - 1, YR)) bad(`the cover's tab runs ${(YR - seen(y, z)[0]).toFixed(2)} into the last link's recess`);
    const step = seen(0, made.top(0))[1] - topAt(L, N - 1, B.pitch);
    if (Math.abs(step) > 0.1) bad(`the cover stands ${step.toFixed(2)} off the last link's top`);
    if (XT >= B.recessW / 2) bad("the cover's tab is wider than the recess");
    if (Math.abs(((L.headHeading / Math.PI + 3) % 2)) > 1e-3 && Math.abs(((L.headHeading / Math.PI + 3) % 2) - 2) > 1e-3) bad('the cover is not level');
    let tri = 0; group.traverse(o => { if (o.isMesh) tri += o.geometry.attributes.position.count / 3; });
    report.clasp = { long: 2 * (HEAD - Y0), wide: 2 * made.wx, step, bladeEnd: inside.at(BLADE.half).p, curve: inside.at(0).length, triangles: Math.round(tri) };
  }
  return { group, dispose() { for (const g of own) g.dispose(); cut.map.dispose(); ice.dispose(); } };
}
