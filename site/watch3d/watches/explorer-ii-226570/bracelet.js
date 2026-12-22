// The Oyster bracelet: six full links and a short one above, five below, and the two solid end links (end-link.js). band.js
// solves the loop; clasp.js takes over at each half's last pin.
// A link is one rigid piece of three bars on the kit's hinge (kit/knuckle.js): every bar has one round end about a screw
// and one crisp end a hairline short of the next round, so a link turns inside its neighbour and the tops run on as one
// smooth sheet. All tops are brushed along the band; the bracelet's own two sides are polished, with a thin bright edge.
// A trick: each link's top is curved for its own two joints. Real links are all alike.
// Frames: each link is made at its screw, +Y along the band, +Z away from the wrist, then laid on the loop. The 6 o'clock
// half is turned half round, not mirrored, so no face is flipped. Meshes are merged by finish, one set a half.
import * as THREE from '../../vendor/three.module.js';
import { DEG, merge } from '../../kit/geo.js';
import { piece, polyGap, sideBright, sideHair, smooth } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import { BAND, bandWidth, linkPitch, rowsAt, solveBand } from './band.js';
import { D, lugUnder } from './dims.js';
import { BURY, HAIR, INK, LIP_TOP, LIP_UNDER, checkEndLink, endLinkGeometry, endLinkProfiles, flat, prism, shades } from './end-link.js';

export const BRACELET = BAND;

const B = BAND, R = B.thicknessUp, GAP = B.endGap, THICK = B.thicknessUp + B.thicknessDown;
const LIMITS = { ripple: 0.10, step: 0.05, mismatch: 0.04 };
const FOLLOW = 1;             // 1: tops curved for their own joints; 0: all links alike, which fails the check

const EDGE = 0.17;            // NOT IN DIMS: the thin bevel between a brushed top and the polished side, 0.15 to 0.2 on side-02
const BEVEL = [0.12, 0.12, 0.15, 0.4, 0.9, 1, 1];    // its grey from the side face out to the top. A trick: photographs show a crisp dark line all
                              // round each side and a bright one outside it, but in this page's light it was as pale as the side
const CROWN_TURN = 4 * DEG;   // NOT IN DIMS, by eye: extra bend at each joint, so every top is arched along its length
const CROWN_OUTER = 0.03, CROWN_CENTRE = 0.02;   // estimates: the tops are all but flat across
const FLANK_DOME = 0.03;      // estimate: the polished sides are all but flat
const RIM = EDGE + 0.3;       // dark fillers stop this far inside the bracelet's sides

// Which links show a slotted screw, by link number: on the 12 o'clock half the short link and the two full links before it
// (c-strip-b, gap-clasp-2), on the other the last two, where the clasp's own knuckle holds the third (swe-3-4-left). The
// heads face 9 o'clock on the 12 o'clock half and 3 o'clock on the other: the same side in a half's own frame. The screws'
// plain ends show on the opposite side. The other links' pins do not show.
const SLOTTED = [[4, 5, 6], [3, 4]], HEAD_SIDE = -1;
const HEAD_R = 0.95, END_R = 0.80, SLOT_HALF = 0.22;   // NOT IN DIMS: heads 0.68 and plain ends 0.57 of the thickness across, on the same pictures
const HEAD_RIM = 0.05, HEAD_TOP = 0.06, HEAD_FLOOR = 0.03;   // estimates

/** Flank dome: how far a polished side stands out at (y, z) of link profile q, pitch p: most along the middle line, nothing at the rim. */
function flankDome(q, p, y, z) {
  const y1 = p - 2 * R - GAP, c = Math.min(y1, Math.max(0, y)), d2 = (y - c) ** 2 + (z - (q.top(c) + q.under(c)) / 2) ** 2;
  return FLANK_DOME * Math.max(0, 1 - d2 / (R * R)) ** 2;
}

/** One bar. open: the side (-1, +1) that is the bracelet's own polished edge, 0 for none. Returns that side's face, x at (y, z). */
function bar(poly, shade, x0, x1, uRef, open, out, q, p) {
  const bright = sideBright(EDGE, 0, { n: 6, rings: 8 }), hair = sideHair(HAIR);
  const crown = open < 0 ? [CROWN_OUTER, 0.02] : open > 0 ? [0.02, CROWN_OUTER] : CROWN_CENTRE;
  // The kit's grain starts and ends at a profile's first point: put that on the crisp end's face, in the joint's gap, for
  // on the top the brushing would break in a line across the link.
  const start = poly.reduce((m, q, i) => ((open ? q[0] > poly[m][0] : q[0] < poly[m][0]) ? i : m), 0), from = (list) => [...list.slice(start), ...list.slice(0, start)];
  const g = piece(from(poly), from(shade), x0, x1, { a: open < 0 ? bright : hair, b: open > 0 ? bright : hair, crown, nTop: 5, hairGrey: 0.42, uRef });
  out.brushed.push(...g.skin);
  // Sides inside a row seam are matt: polished steel seen edge-on mirrors the room however dark its vertex colour.
  g.polished.forEach((side, i) => (open === (i ? 1 : -1) ? out.polished : out.dark).push(side));
  if (!open) return null;
  // the kit's own dome fans out from one point, which puts creases in the reflections on a side this long
  const edge = open < 0 ? x0 : x1, face = (y, z) => edge(y) + open * flankDome(q, p, y, z), e = 0.02;
  const flank = g.polished[open < 0 ? 0 : 1], pos = flank.attributes.position, nor = flank.attributes.normal;
  const cols = pos.count / g.G.rows, first = open < 0 ? 0 : g.G.m - cols, n = new THREE.Vector3();
  const tone = flank.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    const kind = g.G.kinds[first + i % cols];
    if (kind.fil) { const v = BEVEL[Math.round((1 - kind.phi / (Math.PI / 2)) * (BEVEL.length - 1))]; tone.setXYZ(i, v, v, v); }
    if (!kind.cap) continue;
    const y = pos.getY(i), z = pos.getZ(i);
    n.set(open, -open * (face(y + e, z) - face(y - e, z)) / (2 * e), -open * (face(y, z + e) - face(y, z - e)) / (2 * e)).normalize();
    pos.setX(i, face(y, z));
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return face;
}

/** A screw's end on the plane x = 0, facing +X, r in radius: with a slot turned to `turn`, or plain. { steel, dark } */
function screwEnd(r, turn, segs = 48) {
  const steel = [], dark = [], greys = [], r1 = r - HEAD_RIM, half = turn === null ? 0 : SLOT_HALF, a0 = Math.asin(half / r1), c = Math.cos(turn || 0), s = Math.sin(turn || 0);
  const at = (u, v, x) => [x, u * c - v * s, u * s + v * c], quad = (list, a, b, cc, d) => list.push(a, b, cc, a, cc, d);
  const ink = (a, b, cc, d, ga, gb = ga) => { quad(dark, a, b, cc, d); greys.push(ga, ga, gb, ga, gb, gb); };
  for (const sg of [1, -1]) {
    const rim = Array.from({ length: segs / 2 + 1 }, (_, i) => { const a = (sg > 0 ? 0 : Math.PI) + a0 + (Math.PI - 2 * a0) * i / (segs / 2); return [Math.cos(a), Math.sin(a)]; });
    for (let i = 0; i < rim.length - 1; i++) {
      const [p, q] = [rim[i], rim[i + 1]];
      steel.push(at(0, sg * half, HEAD_TOP), at(r1 * p[0], r1 * p[1], HEAD_TOP), at(r1 * q[0], r1 * q[1], HEAD_TOP));
    }
    if (half) { const u = r1 * Math.cos(a0), v = sg * half; ink(at(-u, v, HEAD_FLOOR), at(u, v, HEAD_FLOOR), at(u, v, HEAD_TOP), at(-u, v, HEAD_TOP), INK); }
  }
  // the slot is painted on its floor: its shaded wall and floor dark, the wall that faces the light grey
  if (half) {
    const L = r1 * Math.cos(a0), strip = (v0, v1, g0, g1) => ink(at(-L, v0, HEAD_FLOOR), at(L, v0, HEAD_FLOOR), at(L, v1, HEAD_FLOOR), at(-L, v1, HEAD_FLOOR), g0, g1);
    strip(-half, 0.1 * half, INK, INK); strip(0.1 * half, 0.25 * half, INK, 1.1); strip(0.25 * half, half, 1.1, 1.5);
  }
  for (let i = 0; i < segs; i++) {   // the line of shadow round the head
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs, ro = r + 0.03, p = (q, t, x) => at(q * Math.cos(t), q * Math.sin(t), x);
    ink(p(ro, a, 0.012), p(ro, b, 0.012), p(r1, b, HEAD_TOP), p(r1, a, HEAD_TOP), 0.4);
  }
  return { steel: flat(steel), dark: flat(dark, greys) };
}

/** Link k in its own frame, pushed onto `out` through `lay`. p: its pitch, s0: its screw's distance along the band. */
function addLink(out, lay, { k, q, p, s0, slotted }) {
  const at = (y) => rowsAt(bandWidth(s0 + y)), here = { brushed: [], polished: [], dark: [] }, dark = here.dark, side = {};
  const shO = shades(q.outer, [{ e: [-R, 0], d: [-1, 0] }, { e: [p - R - GAP, 0], d: [1, 0] }]), shC = shades(q.centre, [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [p + R, 0], d: [1, 0] }]);
  const uRef = [p / 2, q.top(p / 2), s0 + p / 2];
  for (const i of [0, 1, 2]) side[i - 1] = bar(i === 1 ? q.centre : q.outer, i === 1 ? shC : shO, (y) => at(y)[i].x0, (y) => at(y)[i].x1, uRef, i - 1, here, q, p);
  if (slotted) {
    for (const [to, end] of [[HEAD_SIDE, screwEnd(HEAD_R, 0.45 + 1.9 * k)], [-HEAD_SIDE, screwEnd(END_R, null)]]) {
      const f = side[to], lean = Math.atan((f(-0.3, 0) - f(0.3, 0)) / 0.6);
      const seat = (g) => g.rotateZ((to < 0 ? Math.PI : 0) + lean).translate(f(0, 0), 0, 0);
      here.polished.push(seat(end.steel)); dark.push(seat(end.dark));
    }
  }
  // Fillers. Every joint gap is centred on the screw line whatever the turn, so they are fixed shapes: a disc about the
  // screw between the rows, a web along the link between them, and a tongue across each end gap into the next round.
  const h = 0.2, yo = p - R - GAP, yc = R + GAP;
  const disc = Array.from({ length: 24 }, (_, i) => { const a = 2 * Math.PI * i / 24; return [(R - 0.17) * Math.cos(a), (R - 0.17) * Math.sin(a)]; });
  const lo = [], hi = [];
  for (let i = 0; i <= 10; i++) {
    const y = yc + 0.12 + (yo - yc - 0.24) * i / 10, inb = 0.42 + 0.6 * (1 - smooth(Math.min(y - yc, yo - y) / 0.9));
    lo.push([y, q.under(y) + inb]); hi.unshift([y, q.top(y) - inb]);
  }
  const tongue = (a, b) => [[a, -h], [b, -h], [b, h], [a, h]], r0 = at(0), rm = at(p / 2), re = at(yo);
  for (const sg of [-1, 1]) {
    dark.push(prism(disc, sg * (r0[1].x1 - BURY), sg * (r0[2].x0 + BURY)));
    dark.push(prism([...lo, ...hi], sg * (rm[1].x1 - BURY), sg * (rm[2].x0 + BURY)));
    dark.push(prism(tongue(yo - 0.4, yo + GAP + 0.4), sg * (re[1].x1 - BURY), sg * (re[2].x1 - RIM), true));
  }
  dark.push(prism(tongue(R - 0.4, yc + 0.4), r0[1].x0 - BURY, r0[1].x1 + BURY));
  for (const key of Object.keys(here)) for (const g of here[key]) out[key].push(g.applyMatrix4(lay));
}

/**
 * The band is smooth where the joints are a full link apart: the kit's check, up to the last of those joints. The kit
 * measures along equal pitches, so the short link's first joint is checked apart, from the link on either side of it.
 */
function checkSmooth(L, h, E, profs, turn0) {
  const placedAs = (key) => profs.map((q, k) => placeLink(L, k, q[key])), outer = placedAs('outer'), centre = placedAs('centre'), N = profs.length, bad = [];
  const full = L.pitches.findIndex(p => p !== B.pitch), last = full < 0 ? N : full;
  const band = checkBand(L, { outer: [E.shoulder(8), ...outer], centre: [E.tab(0), ...centre], thickness: THICK, turn0, from: 0, to: last - 0.2, limits: LIMITS });
  bad.push(...band.failures);
  let short = null;
  if (full >= 0) {
    const one = (k) => ({ pins: [L.pins[k], L.pins[k + 1]], heading: [L.heading[k]], headHeading: L.heading[k + 1] ?? L.headHeading, turns: [L.turns[k]], opts: { pitch: L.pitches[k] } });
    const both = [0, 1].map(i => checkBand(one(full - 1 + i), { outer: outer.slice(full - 1, full + 1), centre: centre.slice(full - 1, full + 1), thickness: THICK, turn0: L.turns[full - 2 + i], from: i ? 0 : 0.6, to: i ? 0.6 : 1, limits: LIMITS }));
    both.forEach(b => bad.push(...b.failures.map(f => `at the short link: ${f}`)));
    short = { ripple: Math.max(...both.map(b => b.ripple.worst)), step: Math.max(...both.map(b => b.step)), mismatch: Math.max(...both.map(b => b.mismatch)) };
  }
  // no bar runs into the next one of its row
  let room = Infinity;
  for (const row of [[...outer], [...centre]]) row.slice(1).forEach((q, k) => { room = Math.min(room, polyGap(row[k], q)); });
  room = Math.min(room, polyGap(outer[0], E.shoulder(8)), polyGap(centre[0], E.tab(0)));
  if (!(room > GAP - 0.05)) bad.push(`two links of a row are ${room.toFixed(3)} apart, not ${GAP}`);
  return { bad: bad.map(f => `${h ? 6 : 12} o'clock half: ${f}`), figures: { ripple: band.ripple.worst, step: band.step, mismatch: band.mismatch, seam: band.seam, short, room: +room.toFixed(3) }, first: outer[0] };
}

export function buildBracelet({ M, report } = {}) {
  const { halves, failures: loopFaults, summary } = solveBand(), faults = [...loopFaults];
  const E = endLinkProfiles(), line = Math.atan2(E.d0[1], E.d0[0]), turn0s = halves.map(L => L.heading[0] - line);
  const profs = halves.map((L, h) => linkBends(L, turn0s[h], { follow: FOLLOW }).map((b, k) => knuckleLink({
    pitch: linkPitch(k, h), r: R, gap: GAP, bendA: b.bendA + CROWN_TURN, bendB: b.bendB + CROWN_TURN, lipTop: LIP_TOP, lipUnder: LIP_UNDER, step: 0.42, nArc: 26, nLip: 10 })));
  const checks = halves.map((L, h) => checkSmooth(L, h, E, profs[h], turn0s[h]));
  checks.forEach(c => faults.push(...c.bad));
  const endCheck = checkEndLink(E, halves[0].pins[0]);
  faults.push(...endCheck.bad);
  // the tab may not hang below the first link beside it under the lugs
  const along = (poly) => poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length]; return Array.from({ length: 20 }, (_, j) => [a[0] + (b[0] - a[0]) * j / 20, a[1] + (b[1] - a[1]) * j / 20]); });
  const lowest = (poly) => Math.max(...along(poly).filter(p => p[0] < D.lugTipY && p[0] > 20).map(p => lugUnder(p[0]) - p[1]));
  const hang = { shoulder: lowest(E.shoulder(8)), tab: lowest(E.tab(0)), link: Math.min(...checks.map(c => lowest(c.first))) };
  if (hang.shoulder > 0) faults.push('the end link\'s shoulders hang below the lugs');
  if (hang.tab > hang.link + 0.05) faults.push('the end link\'s tab hangs below the link beside it');

  const group = new THREE.Group();
  group.name = 'bracelet';
  const joint = new THREE.MeshStandardMaterial({ name: 'bracelet joints', color: 0x565759, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, vertexColors: true, side: THREE.DoubleSide });
  // the stage's lamps are blue on one side and cream on the other: the dark parts keep their grey
  joint.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    const vec3 EYE = vec3(0.2126, 0.7152, 0.0722);
    reflectedLight.directDiffuse = vec3(dot(reflectedLight.directDiffuse, EYE)); reflectedLight.indirectDiffuse = vec3(dot(reflectedLight.indirectDiffuse, EYE));
    reflectedLight.directSpecular = vec3(dot(reflectedLight.directSpecular, EYE)); reflectedLight.indirectSpecular = vec3(dot(reflectedLight.indirectSpecular, EYE));`); };
  joint.customProgramCacheKey = () => 'explorer-ii-226570-joints';
  const mats = { brushed: M && M.brushedAO, polished: M && M.polishedAO, dark: joint }, end = endLinkGeometry(E, bandWidth(0) / 2 - RIM);
  let triangles = 0, drawCalls = 0;
  halves.forEach((L, h) => {
    const half = new THREE.Group(), out = { brushed: [end.brushed.clone()], polished: [], dark: [end.dark.clone()] };
    half.name = h ? 'bracelet, 6 o\'clock half' : 'bracelet, 12 o\'clock half';
    half.rotation.z = h * Math.PI;
    profs[h].forEach((q, k) => {
      const lay = new THREE.Matrix4().makeRotationX(L.heading[k]).setPosition(0, L.pins[k][0], L.pins[k][1]);
      addLink(out, lay, { k, q, p: L.pitches[k], s0: L.s[k], slotted: SLOTTED[h].includes(k) });
    });
    for (const key of Object.keys(out)) {
      const g = merge(out[key]);
      if (!g) { faults.push(`the ${key} parts of the ${h ? 6 : 12} o'clock half did not merge`); continue; }
      if (!g.attributes.position.array.every(Number.isFinite) || !g.attributes.normal.array.every(Number.isFinite)) faults.push(`the ${key} steel of the ${h ? 6 : 12} o'clock half has a point that is not a number`);
      const m = new THREE.Mesh(g, mats[key]);
      m.name = `${half.name}, ${key}`;
      m.castShadow = key !== 'dark' && key !== 'polished'; m.receiveShadow = true; // the sides' shadow falls inside the tops' own
      half.add(m);
      triangles += g.index.count / 3; drawCalls++;
    }
    group.add(half);
  });

  if (report) {
    if (!Array.isArray(report.warnings)) report.warnings = [];
    const deg = (v) => +(v / DEG).toFixed(1);
    report.bracelet = {
      ...summary, failures: faults, linksPerHalf: halves.map(L => L.pitches.length), pitches: halves.map(L => L.pitches), thickness: THICK,
      turn0Deg: turn0s.map(deg), jointsDeg: summary.turnsDeg, band: checks.map(c => c.figures), endLink: endCheck.figures,
      belowLugs: Object.fromEntries(Object.entries(hang).map(([k, v]) => [k, +v.toFixed(2)])), triangles, drawCalls,
    };
    report.warnings.push(...faults.map(f => `bracelet: ${f}`));
  }
  return { group, dispose: () => joint.dispose() };
}
