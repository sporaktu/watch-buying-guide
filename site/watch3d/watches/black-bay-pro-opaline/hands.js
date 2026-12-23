// The hands of the Black Bay Pro: from the dial up the yellow 24-hour hand with its lozenge, the snowflake hour
// hand, the pointed minute hand and the seconds hand with its small lozenge, on a tall stack of black turned hubs. On both dials the
// shapes, the yellow and the hubs are the same (Tudor's two upright fronts, outlines to 0.05). The opaline's frames are black; the black
// dial's are cream paint, black from the hub out to ROOT, and so are the hub's cap and the seconds hand's tail.
// Millimetres. Every hand is drawn pointing at 12 (+Y) and turned about Z. Lengths, heights and hubs come from dims.js.
// The time comes from the Date given to tick(); nothing here moves by dt.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, arc, roundPoly, insetPoly, polyArea, merge, rng } from '../../kit/geo.js';
import { D, dialTop, glassUnder } from './dims.js';
import { FACES } from './finish.js';

const BEAT = 8;                    // MT5652: 28,800 beats an hour, eight steps of the seconds hand a second
const BEVEL = 0.025;               // [E] hairline bevel along the frames' edges
const AIR = 0.1;                   // least distance between hands, over the markers and under the crystal
const MAX_TRIANGLES = 35000;

// Right-hand edges [x, y, corner radius], tail to tip; `lume` is the opening in the frame. How far out things lie: the maker's
// front picture x 1.005, with the lengths of dims.js.
// The half-widths are here, not in dims.js: 5 to 12 percent over that picture's, because it is a drawing with slimmer hands. They are read [R] off
// Monochrome's 2025 press photographs 3 and 7, laid flat on the minute ring. Widths hardly change with a hand's height.
const HOUR = {
  edge: [[0.66, 1.1], [0.66, 5.55, 0.05], [2.04, 6.92, 0.05], [0.66, 8.22, 0.05], [0.66, D.hourLen, 0.05]],
  lume: [[0.43, 2.0, 0.04], [0.43, 5.63, 0.05], [1.72, 6.92, 0.04], [0.43, 8.13, 0.05], [0.43, D.hourLen - 0.25, 0.04]],
};
const MINUTE = {                   // the point's sharp corner lies 0.12 beyond D.minuteLen and is rounded back to it
  edge: [[0.555, 0.9], [0.555, 12.68, 0.08], [0, D.minuteLen + 0.12, 0.11]],
  lume: [[0.33, 2.08, 0.04], [0.33, 12.62, 0.05], [0, 13.22, 0.03]],
};
const GMT = {
  edge: [[0.42, 0.9], [0.265, 7.065, 0.05], [1.63, 8.43, 0.05], [0.345, 9.715, 0.05], [0.11, D.gmtLen, 0.09]],
  lume: [[0, 7.185, 0.03], [1.245, 8.43, 0.04], [0, 9.675, 0.03]],
};
const SECONDS = {
  edge: [[0.255, -D.secondsTail, 0.03], [0.255, -0.6], [0.147, -0.4], [0.147, 7.977, 0.04], [1.19, 9.02, 0.04], [0.147, 10.063, 0.04], [0.147, D.secondsLen, 0.03]],
  lume: [[0, 8.135, 0.02], [0.885, 9.02, 0.03], [0, 9.905, 0.02]],
};
// In the maker's close-up the seconds hand's bar runs level into the cap, so it lies 0.02 under it, as high as 0.2 of air under
// the crystal allows.
const SECONDS_Z = D.secondsZ, CAP_Z = D.capZ;
// The turned hubs, [E] between the hands' heights in dims.js: each a little thicker than its hand, 0.1 of air between them.
const HUB = {
  collar: { r: D.hubGmtR, z0: 7.28, z1: 7.62 },                                       // under the yellow bar, black in the steep view
  hour: { r: D.hubHourR, z0: 7.83, z1: D.hourZ + 0.02 },
  minute: { r: D.hubMinuteR, z0: 8.19, z1: D.minuteZ + 0.02 },
  cap: { r: D.capR, z0: 8.56, z1: CAP_Z },
};
// Cream hands only. NOT IN DIMS: [R] where the cream begins, on Tudor's front x 1.005 (a photograph gives the same order).
const ROOT = { hour: 1.72, minute: 1.72, seconds: 1.77 };
const GROOVE = 0.07;               // [R] width of the frame's shadow on the lume, painted there: 0.06 to 0.1 on the same picture
const POST_R = 0.86;               // [E] the still post inside them
const PIN = { r: 0.1, hole: 0.22, deep: 0.07 };      // [R] the bright pin in the cap and the dimple round it

/** A closed anticlockwise outline from its right-hand edge: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => [...p]);
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], ...right[i].slice(1)]);
  return out;
}

const uvGeo = (P, N) => {
  const g = new THREE.BufferGeometry(), U = [];
  for (let i = 0; i < P.length; i += 3) {                              // uv in mm, the grain's scale: along and up the walls, x and y on the faces
    const l = Math.hypot(N[i], N[i + 1]);
    if (l > 0.8) U.push((P[i + 1] * N[i] - P[i] * N[i + 1]) / l, P[i + 2]); else U.push(P[i], P[i + 1]);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
};

/** Walls and bevels: a profile of [inset, z] swept round an outline given as a function of the inset. Corners of the outline stay sharp, round parts smooth. */
function sweep(ring, profile) {
  const poly = ring(0), n = poly.length, P = [], N = [];
  const edge = poly.map((p, i) => { const q = poly[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
  const share = (a, b) => (a[0] * b[0] + a[1] * b[1] > 0.88 ? [a[0] + b[0], a[1] + b[1]] : b);     // under 28 degrees: one curve
  const unit = (v, no, nz) => { const l = Math.hypot(v[0], v[1]), m = Math.hypot(no, nz); return [v[0] / l * no / m, v[1] / l * no / m, nz / m]; };
  const rings = profile.map(([d]) => ring(d));
  for (let k = 0; k < profile.length - 1; k++) {
    const z0 = profile[k][1], z1 = profile[k + 1][1], s = [z1 - z0, profile[k + 1][0] - profile[k][0]];          // outward, up
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = rings[k][i], b = rings[k][j], c = rings[k + 1][j], d = rings[k + 1][i];
      const from = unit(share(edge[(i + n - 1) % n], edge[i]), ...s), to = unit(share(edge[j], edge[i]), ...s);
      for (const [p, z, m] of [[a, z0, from], [b, z0, to], [c, z1, to], [a, z0, from], [c, z1, to], [d, z1, from]]) { P.push(p[0], p[1], z); N.push(...m); }
    }
  }
  return uvGeo(P, N);
}

/** An outline as a function of its inset, always with the same count of points; a point's third number is its corner radius, which shrinks inward on an outer corner and grows on an inner one. */
function outlineOf(pts) {
  const n = pts.length, turn = (i) => {
    const a = pts[(i + n - 1) % n], p = pts[i], b = pts[(i + 1) % n];
    return Math.sign((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]));
  };
  return d => roundPoly(insetPoly(pts, d).map((p, i) => [p[0], p[1], pts[i][2] ? Math.max(1e-4, pts[i][2] - turn(i) * d) : 0]), 0, 6);
}

/** A flat face at z inside an outline, with an optional opening. */
function face(poly, z, faults, hole = null, up = true) {
  const v = p => new THREE.Vector2(p[0], p[1]), all = hole ? [...poly, ...hole] : poly, P = [], N = [];
  const want = polyArea(poly) - (hole ? polyArea(hole) : 0);
  let area = 0;
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly.map(v), hole ? [hole.map(v)] : [])) {
    const A = all[a], B = all[b], C = all[c], twice = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    area += Math.abs(twice) / 2;
    for (const q of twice > 0 === up ? [A, B, C] : [A, C, B]) { P.push(q[0], q[1], z); N.push(0, 0, up ? 1 : -1); }
  }
  if (Math.abs(area - want) > 0.01) faults.push(`hands: a face at z ${z.toFixed(2)} covers ${area.toFixed(2)} mm2, not ${want.toFixed(2)}`);
  return uvGeo(P, N);
}

/** A flat hand from z0 to z1 with hairline bevels, its underside, and the lume lying in the opening just below the frame's face. */
function plate({ edge, lume }, z0, z1, faults) {
  const ring = outlineOf(mirrored(edge)), hole = outlineOf(mirrored(lume)), b = BEVEL, low = z1 - D.lumeSunk;
  return {
    frame: merge([
      sweep(ring, [[0, z0], [0, z1 - b], [b, z1]]), face(ring(0), z0, faults, null, false),
      face(ring(b), z1, faults, hole(-b * 0.6)), sweep(hole, [[-b * 0.6, z1], [0, z1 - b * 0.6], [0, low - 0.03]]),
    ]),
    groove: sweep(hole, [[-0.004, low + 0.003], [GROOVE, low + 0.003]]),
    lume: merge([sweep(hole, [[-0.004, low - 0.012], [0.03, low]]), face(hole(0.03), low, faults)]),
  };
}

/** A geometry cut in two at height y along the hand: [what lies below, what lies above]. */
function cutAt(geometry, y) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, names = ['position', 'normal', 'uv'], from = names.map(n => g.attributes[n]);
  const parts = [[[], [], []], [[], [], []]], point = i => from.map(a => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]));
  for (let i = 0; i < from[0].count; i += 3) {
    const tri = [point(i), point(i + 1), point(i + 2)];
    parts.forEach((out, above) => {
      const depth = p => (above ? p[0][1] - y : y - p[0][1]), poly = [];
      tri.forEach((p, k) => {
        const q = tri[(k + 1) % 3], a = depth(p), b = depth(q);
        if (a >= 0) poly.push(p);
        if ((a > 0 && b < 0) || (a < 0 && b > 0)) poly.push(p.map((v, n) => v.map((c, m) => c + (q[n][m] - c) * a / (a - b))));
      });
      for (let k = 2; k < poly.length; k++) for (const p of [poly[0], poly[k - 1], poly[k]]) p.forEach((v, n) => out[n].push(...v));
    });
  }
  return parts.map((out) => {
    const h = new THREE.BufferGeometry();
    names.forEach((n, k) => h.setAttribute(n, new THREE.Float32BufferAttribute(out[k], from[k].itemSize)));
    return h;
  });
}

/** A turned black disc with a rounded upper rim, its underside open where the post fills it; r0 leaves a hole in the top. */
function disc({ r, z0, z1 }, { rim = 0.045, r0 = 0, inner = POST_R - 0.1 } = {}) {
  return lathe([[[inner, z0], [r - 0.02, z0]], [[r - 0.02, z0], [r, z0 + 0.02]], [[r, z0 + 0.02], ...arc(r - rim, z1 - rim, rim, 0, Math.PI / 2, 5)], [[r - rim, z1], [r0, z1]]], { segs: 96 });
}
/** Turned pieces carry their own uv; the grain wants mm: round and up their walls, x and y on their flat faces. */
function inMm(g) {
  const flat = g.toNonIndexed(), p = flat.attributes.position, n = flat.attributes.normal, U = [];
  for (let i = 0; i < p.count; i += 3) {
    const wall = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2)) < 1.8, a0 = Math.atan2(p.getY(i), p.getX(i));
    for (let k = i; k < i + 3; k++) {
      const x = p.getX(k), y = p.getY(k), a = Math.atan2(y, x), turn = Math.round((a0 - a) / (2 * Math.PI)) * 2 * Math.PI;
      if (wall) U.push((a + turn) * Math.hypot(x, y), p.getZ(k)); else U.push(x, y);
    }
  }
  flat.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  for (const k of Object.keys(flat.attributes)) if (!['position', 'normal', 'uv'].includes(k)) flat.deleteAttribute(k);
  return flat;
}

/** The paint's fine pebbled grain: a tiled normal map, 256 px over 2.56 mm, bumps about 0.04 mm across. */
function grainMap(aniso) {
  const n = 256, r = rng(79470), data = new Uint8Array(n * n * 4), cells = 64, v = Float32Array.from({ length: cells * cells }, () => r());
  const knot = (i, j) => v[((j + cells) % cells) * cells + (i + cells) % cells], ease = t => t * t * (3 - 2 * t);
  const height = (x, y) => {
    const u = x * cells / n, w = y * cells / n, a = Math.floor(u), b = Math.floor(w), fu = ease(u - a), fw = ease(w - b);
    return (knot(a, b) * (1 - fu) + knot(a + 1, b) * fu) * (1 - fw) + (knot(a, b + 1) * (1 - fu) + knot(a + 1, b + 1) * fu) * fw;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (height(x + 1, y) - height(x - 1, y)) * 0.9, dy = (height(x, y + 1) - height(x, y - 1)) * 0.9, m = Math.hypot(dx, dy, 1), k = (y * n + x) * 4;
    data[k] = 127.5 - 127.5 * dx / m; data[k + 1] = 127.5 - 127.5 * dy / m; data[k + 2] = 127.5 + 127.5 / m; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 2.56, 1 / 2.56);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

export function buildHands({ M, F, renderer, report, model }) {
  const look = FACES[model ? model.dial : 'opaline'], cream = look.frame !== 'black', lit = F[look.lume];
  const faults = [], group = new THREE.Group();
  group.name = 'hands';
  const grain = grainMap(M.maxAniso ?? renderer?.capabilities.getMaxAnisotropy() ?? 8);
  const [black, yellow, paint] = [F.black, F.yellow, ...(cream ? [F[look.frame]] : [])].map((m) => { const c = m.clone(); c.normalMap = grain; c.normalScale = new THREE.Vector2(0.5, 0.5); return c; });

  const hand = (name, meshes) => {
    const g = new THREE.Group();
    g.name = name;
    for (const [part, geometry, material, cast = true] of meshes) {
      const m = new THREE.Mesh(geometry, material);
      m.name = `${name} ${part}`; m.castShadow = cast; m.receiveShadow = true;
      g.add(m);
    }
    group.add(g);
    return g;
  };
  const gmtPlate = plate(GMT, D.gmtZ - D.handThick, D.gmtZ, faults), hourPlate = plate(HOUR, D.hourZ - D.handThick, D.hourZ, faults);
  const minutePlate = plate(MINUTE, D.minuteZ - D.handThick, D.minuteZ, faults), secondsPlate = plate(SECONDS, SECONDS_Z - D.secondsThick, SECONDS_Z, faults);

  // A hand's frame with the turned pieces that belong to it, and its lume: all of the frame black, or cream from ROOT outward.
  const dressed = (name, made, turned) => {
    const [root, frame] = cream ? cutAt(made.frame, ROOT[name]) : [made.frame, null];
    return [['frame', merge([root, ...turned]), black], ...(frame ? [['paint', frame, paint]] : []), ...lumeOf(made)];
  };
  const lumeOf = made => [['lume', made.lume, lit, false], ...(look.groove ? [['groove', made.groove, F[look.groove], false]] : [])];

  // The still post stands in the GMT hand's group: it is round, so its turning never shows.
  const foot = D.dialZ - 0.05, post = lathe([[[1.02, foot], [1.02, HUB.collar.z0 + 0.02]], [[POST_R, HUB.collar.z0], [POST_R, HUB.cap.z0 + 0.04]]], { segs: 64 });
  const gmt = hand('gmt', [['bar', gmtPlate.frame, yellow], ...lumeOf(gmtPlate),
    ['hubs', merge([inMm(disc(HUB.collar)), inMm(post)]), black]]);
  const hour = hand('hour', dressed('hour', hourPlate, [inMm(disc(HUB.hour))]));
  const minute = hand('minute', dressed('minute', minutePlate, [inMm(disc(HUB.minute))]));
  // The cap is flat with a rounded rim; in its middle a dimple, and in that the bright end of the pin.
  const top = CAP_Z, low = top - PIN.deep, dimple = lathe([[[PIN.hole + 0.02, top], [PIN.hole, top - 0.02]], [[PIN.hole, top - 0.02], [PIN.hole, low]], [[PIN.hole, low], [0, low]]], { segs: 40 });
  const pin = lathe([[[PIN.r, low - 0.01], [PIN.r, top - 0.03]], [[PIN.r, top - 0.03], [PIN.r * 0.75, top - 0.012], [PIN.r * 0.4, top - 0.003], [0, top]]], { segs: 32 });
  const seconds = hand('seconds', [...dressed('seconds', secondsPlate, [inMm(disc(HUB.cap, { rim: 0.06, r0: PIN.hole + 0.02 })), inMm(dimple)]), ['pin', pin, F.steel, false]]);

  // The stack as built, beside the hubs and inside them: markers, each hand over the one below, the crystal over all.
  const measure = (h) => {
    const out = { in: [Infinity, -Infinity], arm: [Infinity, -Infinity], reach: 0, glass: Infinity };
    h.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const r = Math.hypot(p.getX(i), p.getY(i)), z = p.getZ(i), zone = r > D.hubHourR + 0.01 ? out.arm : out.in;
        if (!Number.isFinite(r + z)) { faults.push(`hands: ${o.name} has points that are not numbers`); return; }
        out.glass = Math.min(out.glass, glassUnder(r) - z); out.reach = Math.max(out.reach, p.getY(i));
        if (o.name === 'gmt hubs' && r < POST_R + 0.01) continue;      // the post runs up inside the others
        zone[0] = Math.min(zone[0], z); zone[1] = Math.max(zone[1], z);
      }
    });
    return out;
  };
  let below = null, under = 'markers';
  const air = {};
  for (const [h, len] of [[gmt, D.gmtLen], [hour, D.hourLen], [minute, D.minuteLen], [seconds, D.secondsLen]]) {
    const m = measure(h), gap = below ? Math.min(m.arm[0] - below.arm[1], m.in[0] - below.in[1]) : m.arm[0] - (dialTop(9) + D.markerRise);
    air[h.name] = [gap, m.glass].map(v => +v.toFixed(3));
    if (gap < AIR - 1e-6) faults.push(`hands: the ${h.name} hand is only ${gap.toFixed(3)} above the ${under}`);
    if (m.glass < 0.2 - 1e-6) faults.push(`hands: the ${h.name} hand is only ${m.glass.toFixed(3)} under the crystal`);
    if (Math.abs(m.reach - len) > 0.02) faults.push(`hands: the ${h.name} hand reaches ${m.reach.toFixed(3)}, not ${len}`);
    below = m; under = `${h.name} hand`;
  }
  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (triangles > MAX_TRIANGLES) faults.push(`hands: ${triangles} triangles, over their ${MAX_TRIANGLES}`);
  report.warnings.push(...faults);

  const turn = (h, degrees) => { h.rotation.z = -degrees * DEG; }, round = v => Math.round(v * 1e4) / 1e4;
  const shown = { hour: 0, minute: 0, seconds: 0, gmt: 0, gmtZone: 'UTC', triangles, air };
  report.hands = shown;

  /** Local time on the hour, minute and seconds hands. Home time on the yellow hand is UTC, the same rule as the Black Bay 58 GMT's: once round in 24 hours, 0 h at the top. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
    const u = now.getUTCHours() + now.getUTCMinutes() / 60 + s / 3600;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.gmt = round(u * 15);
    shown.seconds = round(Math.floor(s * BEAT + 1e-6) / BEAT * 6);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds); turn(gmt, shown.gmt);
  }
  tick(new Date());
  return { group, tick, hands: { hour, minute, seconds, gmt } };
}
