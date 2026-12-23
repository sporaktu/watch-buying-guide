// The Explorer's hands: the Mercedes hour hand, the minute hand, the seconds hand and the cap over the pivot, in either size and metal.
// Every hand is drawn pointing at 12 (+Y) and turned only by rotation.z = -degrees; the heights of their tops come from dims.js. The
// time is the Date passed to tick(); nothing here moves by dt, so a frozen clock needs no special case.
// - Each hand is a real frame: one outline with its windows cut through, and the lume lying a little below the frame's top.
// - Shapes [R]: Rolex's fronts of 124270-0001 and 224270-0001 (45.7 px a mm), which show 10:10:31, each hand turned upright about its OWN
//   pivot (what stands higher is shifted toward 12 in the picture) and the picture's 7 degree tilt taken out. Good to 0.02.
//   The gold 124273-0001 has the steel one's hands. Heights and thickness are [E].
// - STATED TRICK. The frames are flat plates, shaded as if they mirrored a white and a black half of a room, as on the fronts: white on
//   the side toward 12, black on the other, with a fine bright line along the black side's edge. The change is not on the middle line
//   there but about 0.1 to 0.3 to the black side of it, and about 0.14 wide. The hour and minute hubs are one piece with their hands and
//   split as they are, as on the fronts, so only the cap is F.hub. See split().
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, arc, roundPoly } from '../../kit/geo.js';

const BEAT = 8;           // calibre 3230, 28,800 beats an hour: eight steps of the seconds hand a second
const THICK = 0.12;       // [E]
const SUNK = 0.03;        // [E] the lume's top below the frame's
const AIR = 0.1, GLASS_AIR = 0.2;
const EDGE = 0.032;       // [R] the bright line along the black side
const FOOT = -90 * DEG;

// ------------------------------------------------------------------------------------------------------------- geometry
/** Collects triangles with given normals and turns each to face the way its normals point. */
function mesher() {
  const P = [], N = [], C = [], I = [];
  const v = (x, y, z, a, b, c, tone = 1) => { const l = Math.hypot(a, b, c) || 1; P.push(x, y, z); N.push(a / l, b / l, c / l); C.push(tone, tone, tone); return P.length / 3 - 1; };
  const tri = (a, b, c) => {
    const at = (L, i) => [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]], p = at(P, a), q = at(P, b), r = at(P, c);
    const u = q.map((e, k) => e - p[k]), w = r.map((e, k) => e - p[k]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...f) < 1e-9) return;
    const s = f.reduce((t, e, k) => t + e * (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]), 0);
    if (s < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  return { v, tri, quad: (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }, geometry(tones = false) {
    const g = new THREE.BufferGeometry(), set = (name, list) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    set('position', P); set('normal', N); if (tones) set('color', C);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
    g.setIndex(I);
    return g;
  } };
}

/** The edges of a closed outline with the metal on its LEFT (so a window runs clockwise): at every corner the way out of
 *  the metal, stretched so that an offset stays parallel, and the shading normal of the edge before and after it. */
function edged(pts) {
  const n = pts.length, e = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
  return pts.map((p, i) => {
    const a = e[(i + n - 1) % n], b = e[i], dot = a[0] * b[0] + a[1] * b[1], k = 1 / Math.max(0.1, 1 + dot), s = [(a[0] + b[0]) * k, (a[1] + b[1]) * k];
    const soft = dot > 0.85;
    return { p, out: s, before: soft ? s : a, after: soft ? s : b };
  });
}
const offset = (ring, d) => ring.map(({ p, out }) => [p[0] - out[0] * d, p[1] - out[1] * d]);
/** The same for a hand, both ways alike about x = 0: where a point finer than d would turn inside out, its edges meet instead. */
function inset(ring, d) {
  for (const r of ring) {
    const [x, y] = r.p, x1 = x - r.out[0] * d;
    if (y > 0 && x * x1 < 0) { const t = x / (x - x1); r.out = [x / d, (r.out[1] * t)]; }
  }
  const most = Math.min(...ring.filter(r => r.p[1] > 0 && Math.abs(r.p[0] - r.out[0] * d) < 1e-9).map(r => r.p[1] - r.out[1] * d));
  for (const r of ring) if (r.p[1] - r.out[1] * d > most) r.out = [r.p[0] / d, (r.p[1] - most) / d];
}

/** Sweeps rows along an outline. Each row is [how far into the metal, height, tilt]; tilt 0 faces out, 90 up. */
function sweep(m, ring, rows) {
  const put = ({ p, out }, nor, [d, z, tilt]) => { const c = Math.cos(tilt * DEG), l = Math.hypot(...nor); return m.v(p[0] - out[0] * d, p[1] - out[1] * d, z, nor[0] / l * c, nor[1] / l * c, Math.sin(tilt * DEG)); };
  ring.forEach((r, i) => {
    const s = ring[(i + 1) % ring.length], a = rows.map(q => put(r, r.after, q)), b = rows.map(q => put(s, s.before, q));
    for (let k = 1; k < a.length; k++) m.quad(a[k - 1], b[k - 1], b[k], a[k]);
  });
}
/** A flat face inside an outline, less its windows. */
function face(m, outline, holes, z, up) {
  const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), ids = [...outline, ...holes.flat()].map(p => m.v(p[0], p[1], z, 0, 0, up));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V))) m.tri(ids[a], ids[b], ids[c]);
}
/** A hand's metal: outline and windows, its top at z. `edges`: chamfers along the outline, from outside in, each [width, tilt]; the
 *  shader tells them from the flat top by their tilt. The underside is whole: it throws the shadow. */
function plate(m, outline, windows, z, edges = [[EDGE, 45]]) {
  const rim = edged(outline), holes = windows.map(w => [...w].reverse()), z0 = z - THICK;
  inset(rim, edges.reduce((t, [w]) => t + w, 0));
  let d = 0, h = z - edges.reduce((t, [w, tilt]) => t + w / Math.tan(tilt * DEG), 0);
  sweep(m, rim, [[0, z0, 0], [0, h, 0]]);
  for (const [w, tilt] of edges) { const h1 = h + w / Math.tan(tilt * DEG); sweep(m, rim, [[d, h, tilt], [d + w, h1, tilt]]); d += w; h = h1; }
  for (const w of holes) sweep(m, edged(w), [[0, z0, 0], [0, z, 0]]);
  face(m, offset(rim, d), holes, z, 1);
  face(m, outline, [], z0, -1);
}
const circle = (r, y = 0, n = 96) => Array.from({ length: n }, (_, i) => [r * Math.cos(i * TAU / n), y + r * Math.sin(i * TAU / n)]);
const pipe = (m, r, z0, z1) => sweep(m, edged(circle(r)), [[0, z0, 0], [0, z1, 0]]);

/** The lume in a window, greyer the nearer it lies to the metal: on the fronts about 185 of 255 at the edge, 245 from 0.25 mm in.
 *  Spokes of vertices run from the edge to the window's spine, the upright line x = middle from y = a to b. */
const SHADE = [[0, 0.3], [0.03, 0.44], [0.08, 0.67], [0.15, 0.83], [0.25, 0.93]];
function shade(d) {
  for (let i = 1; i < SHADE.length; i++) { const [d0, t0] = SHADE[i - 1], [d1, t1] = SHADE[i]; if (d < d1) return t0 + (t1 - t0) * (d - d0) / (d1 - d0); }
  return SHADE[SHADE.length - 1][1];
}
function toEdge(x, y, pts) {
  let best = 1e9;
  pts.forEach(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length], ux = bx - ax, uy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)));
    best = Math.min(best, Math.hypot(x - ax - ux * t, y - ay - uy * t));
  });
  return best;
}
function fillLume(m, window, z, [middle, a, b]) {
  const ring = edged(divided([...window].reverse(), 0.1)), under = offset(ring, 0.02), REACH = [0, 0.03, 0.08, 0.15, 0.25];
  const spokes = ring.map(({ p: [x, y] }, i) => {
    const dx = middle - x, dy = Math.min(b, Math.max(a, y)) - y, l = Math.hypot(dx, dy) || 1;
    const at = (s) => { const px = x + dx * s, py = y + dy * s; return m.v(px, py, z, 0, 0, 1, shade(toEdge(px, py, window))); };
    return [m.v(...under[i], z, 0, 0, 1, SHADE[0][1]), ...REACH.map(d => at(Math.min(1, d / l))), at(1)];
  });
  spokes.forEach((s, i) => { const t = spokes[(i + 1) % spokes.length]; for (let k = 1; k < s.length; k++) m.quad(s[k - 1], t[k - 1], t[k], s[k]); });
}

/** A closed outline from its right-hand edge, listed from the tail to the tip: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => [...p]);
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], ...right[i].slice(1)]);
  return out;
}
/** The same outline with no edge longer than `most`. */
const divided = (pts, most) => pts.flatMap((p, i) => {
  const q = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / most);
  return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
});
/** Where a straight edge x = a + b y leaves a circle of radius r round (0, y0): the crossing further out (or in, side -1). */
function leaves(r, y0, a, b, side = 1) {
  const A = 1 + b * b, B = 2 * (a * b - y0), C = a * a + y0 * y0 - r * r, y = (-B + side * Math.sqrt(B * B - 4 * A * C)) / (2 * A);
  return Math.atan2(y - y0, a + b * y);
}

// ------------------------------------------------------------------------------------------------------------ materials
/** A material with F's own shader work kept (clone() drops it: the two tones, the gold), and more written into it. */
function variant(from, key, more) {
  const m = from.clone(), before = from.onBeforeCompile, k = from.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); if (more) more(sh); };
  m.customProgramCacheKey = () => `${k}|explorer hands ${key}`;
  return m;
}
const swap = (text, from, to) => { if (!text.includes(from)) throw new Error(`the finish no longer has: ${from.slice(0, 50)}`); return text.replace(from, to); };
/**
 * F.hand's two tones (datejust/finish.js), which it tells apart by how a roof leans, for a flat plate. `at`: how far the white runs over
 * the hand's middle line, mm. Which side is white goes by the hand's direction, as there. at null: one even tone all over (the seconds hand).
 * A chamfer of 45 degrees is always white; one of about 30 is black where it faces away from the light.
 */
function split(F, at, white) {
  return variant(F.hand, `${at} ${white}`, (sh) => {
    sh.vertexShader = 'varying vec2 vHandAt;\nvarying vec2 vHandEdge;\n' + swap(sh.vertexShader, 'vHandSide = normal.z > 0.9 ? clamp( normal.x / 0.22, - 1.0, 1.0 ) : 0.0;', `vHandSide = normal.z > 0.2 ? 1.0 : 0.0;
      vHandAt = position.xy;
      vHandEdge = normal.z > 0.95 ? vec2( 0.0 ) : vec2( normal.z > 0.8 ? 2.0 : 1.0, dot( normalize( ( modelMatrix * vec4( normal.xy + vec2( 1e-6 ), 0.0, 0.0 ) ).xy ), vec2( - 0.34, 0.94 ) ) );`);
    let f = swap(sh.fragmentShader, 'float handLit = vHandSide * ( dot( vHandAcross, handUp ) < 0.0 ? - 1.0 : 1.0 ) * cos( 2.7 * dot( handEye.xy, handUp ) );', `
    float handTip = cos( 2.7 * dot( handEye.xy, handUp ) );
    float handWay = ( dot( vHandAcross, handUp ) < 0.0 ? - 1.0 : 1.0 ) * ( handTip < 0.0 ? - 1.0 : 1.0 );
    float handLit = ${at === null ? '1.0' : `0.7 * abs( handTip ) * ( vHandAt.x * handWay + ${at.toFixed(3)} )`};
    if ( vHandEdge.x > 1.5 ) handLit = vHandEdge.y < - 0.25 ? - 1.0 : 1.0; else if ( vHandEdge.x > 0.5 ) handLit = 1.0;`);
    // The display case turns a metal's room down to an eighth, and this drawn light with it: black hands on a black dial. So it is held
    // a little over half there; at night, darker still, it goes out.
    f = swap(f, 'vec3 handLight = diffuseColor.rgb * envMapIntensity;', 'vec3 handLight = diffuseColor.rgb * smoothstep( 0.05, 0.115, envMapIntensity ) * mix( 0.57, 1.0, min( envMapIntensity, 1.0 ) );');
    f = swap(f, 'max( outgoingLight, handLight * 0.95 )', at === null ? `handLight * ${white.toFixed(3)}` : `max( outgoingLight, handLight * ${white.toFixed(3)} )`);
    sh.fragmentShader = 'varying vec2 vHandAt;\nvarying vec2 vHandEdge;\n' + f;
  });
}

/** The angle of every hand at a local time, degrees clockwise from 12. */
function angles(now) {
  const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = now.getHours() % 12 + m / 60;
  return { hour: h * 30, minute: m * 6, seconds: Math.floor(s * BEAT + 1e-6) / BEAT * 6 };
}

/** The part file for one size of the Explorer (families/explorer/size.js): the figures beside the code are the 36's. */
export default (size) => {
  const { D } = size;
  const HOUR = size.own('hands', 'HOUR', {
    hub: 1.06, stem: 0.521,                         // hub radius, half width of the stem
    ringY: 4.624, ringR: 1.47, ringIn: 1.21,        // the ring: middle, outer and inner radius
    spoke: 0.125,                                   // half width of each of the three spokes
    apex: 7.93, slope: 0.307, tipRound: 0.055,      // where the tip's edges would meet, half width per mm; rounded, it ends at hourLen
    bar: [1.05, 0.21, 3.18],                        // window on the stem: foot, half width, top
    tri: [6.07, 0.262, 6.98, 0.03],                 // window in the tip: foot, half width there, point, its rounding
    split: 0.25,                                    // how far the white runs past the middle line
  });
  const MINUTE = size.own('hands', 'MINUTE', {
    hub: 0.84, half: 0.523,
    neckY: 1.78, neckSlope: 0.25,                   // full width from here outward; inward the edges close by this much a mm
    apex: 12.21, slope: 0.197, tipRound: 0.024,     // ends at minuteLen; the shoulder is where the slope meets the full width
    lume: [1.9, 9.47, 0.205],                       // from, to, half width
    split: 0.1,
  });
  const SECONDS = size.own('hands', 'SECONDS', {
    weightY: -4.58, weightR: 0.5,
    discY: 7.02, discR: 0.752, lumeR: 0.565,
    needle: 0.13, end: [[0.122, 8.4], [0.1, 10], [0.073, 12]], tip: 0.06,   // half widths: up to the disc, beyond it, at secondsLen
    boss: 0.715,
  });
  const CAP = { r: 0.215, pin: 0.075 };             // [R] the same on both sizes

  function hourShape() {
    const { hub, stem, ringY, ringR, ringIn, spoke, apex, slope, tipRound, bar, tri } = HOUR;
    const outline = roundPoly(mirrored([
      ...arc(0, 0, hub, FOOT, leaves(hub, 0, stem, 0), 40),
      ...arc(0, ringY, ringR, leaves(ringR, ringY, stem, 0, -1), leaves(ringR, ringY, apex * slope, -slope), 56),
      [0, apex, tipRound]]), 0, 5);
    const swing = Math.asin(spoke / ringIn), windows = [90, 210, 330].map(mid => {   // one spoke points back at the pivot
      const a = mid * DEG, d = spoke / Math.sin(60 * DEG);
      return [[d * Math.cos(a), ringY + d * Math.sin(a)], ...arc(0, ringY, ringIn, a - 60 * DEG + swing, a + 60 * DEG - swing, 40)];
    });
    const [y0, w, y1] = bar, [t0, half, point, soft] = tri;
    windows.push([[-w, y0], [w, y0], [w, y1], [-w, y1]], [[half, t0], [0, point, soft], [-half, t0]]);
    const k = 0.55 * ringIn, sectors = [90, 210, 330].map(mid => { const y = ringY + k * Math.sin(mid * DEG); return [k * Math.cos(mid * DEG), y, y]; });
    return { outline, windows, spines: [...sectors, [0, y0 + w, y1 - w], [0, t0 + 0.18, point - 0.4]] };
  }
  function minuteShape() {
    const { hub, half, neckY, neckSlope: k, apex, slope, tipRound, lume: [y0, y1, w] } = MINUTE;
    const outline = roundPoly(mirrored([...arc(0, 0, hub, FOOT, leaves(hub, 0, half - neckY * k, k), 48), [half, neckY], [half, apex - half / slope], [0, apex, tipRound]]), 0, 5);
    return { outline, windows: [[[-w, y0], [w, y0], [w, y1], [-w, y1]]], spines: [[0, y0 + w, y1 - w]] };
  }
  function secondsShape() {
    const { weightY, weightR, discY, discR, lumeR, needle, end, tip, boss } = SECONDS;
    const outline = roundPoly(mirrored([
      ...arc(0, weightY, weightR, FOOT, leaves(weightR, weightY, needle, 0), 32),
      ...arc(0, 0, boss, leaves(boss, 0, needle, 0, -1), leaves(boss, 0, needle, 0), 40),
      ...arc(0, discY, discR, leaves(discR, discY, needle, 0, -1), leaves(discR, discY, end[0][0], 0), 48), ...end.slice(1), [tip, D.secondsLen, 0.055]]), 0, 3);
    return { outline, windows: [circle(lumeR, discY)], spines: [[0, discY, discY]] };
  }

  async function buildHands({ F, report }) {
    const group = new THREE.Group(), hands = {};
    group.name = 'hands';
    const mesh = (to, geometry, material, name, cast) => { const o = new THREE.Mesh(geometry, material); o.name = name; o.castShadow = cast; o.receiveShadow = true; to.add(o); };
    const child = (name) => { const g = hands[name] = new THREE.Group(); g.name = name; group.add(g); return g; };
    // Rolex's lume shows its grain more than the Datejust's; the first figure keeps the mean where it was.
    const lume = variant(F.lume, 'lume', (sh) => { sh.fragmentShader = swap(sh.fragmentShader, '1.0 - 0.090 * seen', '1.0 + 0.24 * seen - 0.480 * seen'); });
    lume.vertexColors = true;
    // The flat cap: F.hub's metal in the bezel's room, bright square on with a dark arc round it, as on the Datejust.
    const hub = variant(F.hub, 'cap');
    hub.envMap = F.bezelRoom;

    /** One hand: its frame with the pipe under its hub, and its lume. */
    const hand = (name, { outline, windows, spines }, z, material, [pipeR, from], edges) => {
      const g = child(name), metal = mesher(), pads = mesher(), cut = windows.map(w => (name === 'seconds' ? w : roundPoly(w, 0.02, 3)).map(p => [p[0], p[1]]));
      plate(metal, outline, cut, z, edges);
      pipe(metal, pipeR, from, z - THICK + 0.01);
      cut.forEach((w, i) => fillLume(pads, w, z - SUNK, spines[i]));
      mesh(g, metal.geometry(), material, `${name} metal`, true);
      mesh(g, pads.geometry(true), lume, `${name} lume`, false);
    };
    // Each pipe starts inside the hub below, so that no slit shows between them from the side.
    hand('hour', hourShape(), D.hourZ, split(F, HOUR.split, 0.95), [HOUR.hub - 0.2, D.dialZ - 0.02]);
    hand('minute', minuteShape(), D.minuteZ, split(F, MINUTE.split, 0.95), [MINUTE.hub - 0.06, D.hourZ - 0.02]);
    hand('seconds', secondsShape(), D.secondsZ, split(F, null, 0.86), [SECONDS.boss - 0.05, D.minuteZ - 0.02], [[0.026, 45], [0.026, 60]]);
    {
      // the cap: a small turned button with a rounded edge, a groove, and the bright end of the pivot in it
      const m = mesher(), { r, pin } = CAP, z = D.capZ - 0.02, ring = edged(circle(r, 0, 48));
      sweep(m, ring, [[0, D.secondsZ - 0.02, 0], [0, z - 0.05, 0], [0.015, z - 0.02, 40], [0.05, z, 80], [r - pin - 0.03, z, 90]]);
      sweep(m, ring, [[r - pin - 0.03, z, 135], [r - pin - 0.012, z - 0.03, 135]]);
      sweep(m, ring, [[r - pin - 0.012, z - 0.03, 90], [r - pin, z - 0.03, 90]]);
      sweep(m, edged(circle(pin, 0, 24)), [[0, z - 0.03, 0], [0, D.capZ - 0.02, 10], [0.015, D.capZ - 0.004, 50], [pin - 1e-3, D.capZ, 89]]);
      mesh(child('cap'), m.geometry(), hub, 'cap and pin', true);
    }

    // Air between the parts that pass each other, from the geometry as built: undersides outside the hubs, tops anywhere.
    const low = {}, high = {}, reach = {};
    let triangles = 0;
    for (const [name, g] of Object.entries(hands)) {
      low[name] = 99; high[name] = -99; reach[name] = 0;
      for (const o of g.children) {
        const p = o.geometry.attributes.position;
        triangles += o.geometry.index.count / 3;
        for (let i = 0; i < p.count; i++) {
          high[name] = Math.max(high[name], p.getZ(i)); reach[name] = Math.max(reach[name], p.getY(i));
          if (/metal/.test(o.name) && Math.hypot(p.getX(i), p.getY(i)) > HOUR.hub + 0.05) low[name] = Math.min(low[name], p.getZ(i));
        }
      }
    }
    const tidy = (v) => Math.round(v * 1e4) / 1e4, shown = report.hands = { hour: 0, minute: 0, seconds: 0, triangles, gaps: {} };
    for (const [what, gap, least] of [
      ['the hour hand over the markers', low.hour - D.markerTop, AIR], ['the minute hand over the hour hand', low.minute - high.hour, AIR],
      ['the seconds hand over the minute hand', low.seconds - high.minute, AIR], ['the cap under the crystal', D.glassUnder - Math.max(high.cap, high.seconds), GLASS_AIR],
    ]) {
      shown.gaps[what] = tidy(gap);
      if (!(gap > least - 1e-5)) report.warnings.push(`hands: ${what}: ${tidy(gap)} mm of air, under ${least}`);
    }
    for (const [name, len] of [['hour', D.hourLen], ['minute', D.minuteLen], ['seconds', D.secondsLen]]) if (Math.abs(reach[name] - len) > 0.03) report.warnings.push(`hands: the ${name} hand reaches ${tidy(reach[name])}, not ${len}`);
    const test = angles(new Date(2026, 10, 26, 10, 8, 30)), want = { hour: 304.25, minute: 51, seconds: 180 };
    for (const k of Object.keys(want)) if (!(Math.abs(test[k] - want[k]) <= 0.05)) report.warnings.push(`hands: at 10:08:30 the ${k} hand stands at ${tidy(test[k])}, not ${want[k]}`);

    const tick = (now) => { for (const [k, a] of Object.entries(angles(now))) { shown[k] = tidy(a); hands[k].rotation.z = -a * DEG; } };
    return { group, tick, hands };
  }

  return { buildHands };
};
