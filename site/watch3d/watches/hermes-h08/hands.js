// The H08's hands, lying toward 12 and turned by rotation.z alone: rounded batons with satin tops and polished edges, the hour hand with a
// long channel of lume, the minute hand with lume at its end and an open slot inside it; a slim seconds hand with a framed triangle of color
// and, on its tail, a rounded square with a round hole. Outlines [R]: work/hands.png (049628WW00_front_101) and dial-hands-beyondthedial-15.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, DEG } from './dims.js';
import { GLOW } from './finish.js';
import { eased, inset } from './numerals.js';
import { Mould, back } from './dial-solids.js';

const EDGE = 0.045;                        // [E] width of the polished slope
const LOW = 0.06;                          // [E] how far lume and color lie under the top; [R] a clear shadow at the channel's rim in SJX's macro
const ARM = [0.19, 0.115];                 // [R] half width of the seconds hand at its hub and at its ends
const COLLAR = 1.05;                       // [E] radius of the bright tubes under the hubs

const arc = (cx, cy, r, a, b, step = 8) => { const n = Math.ceil(Math.abs(b - a) / step); return Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * DEG; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }); };
/** A slot with round ends as a hole. */
const slot = ([y0, y1, w]) => back([...arc(0, y1 - w / 2, w / 2, 0, 180, 15), ...arc(0, y0 + w / 2, w / 2, 180, 360, 15)]);
/** A baton with its hub: w half wide, round at the end by r. */
const baton = (L, w, hub, r) => { const a = Math.acos(w / hub) / DEG; return [...arc(w - r, L - r, r, 0, 90), ...arc(r - w, L - r, r, 90, 180), ...arc(0, 0, hub, 180 - a, 360 + a, 4)]; };

export function buildHands({ F, face, report }) {
  const group = new THREE.Group(), warn = (t) => report.warnings.push(`hands: ${t}`);
  const mesh = (to, g, m, name, casts = true) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = casts; o.receiveShadow = true; to.add(o); return o; };
  // the glass-fiber versions' seconds hand is painted, all the others are metal or coated metal
  const painted = face.grain === 'coarse';
  // [R] bead-smooth satin in the macros, no lines to be seen
  // half its light is its own color: a flat metal top turned black or white as the lamps went round
  const satin = (color) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color).multiplyScalar(0.8), metalness: 0.45, roughness: 0.42 });
  const bright = (color) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.16 });
  const paint = (color) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.45 });
  const topM = satin(face.hand), sideM = bright(face.hand);
  const glow = (m) => { if (face.glows !== false) m.userData.lume = { color: GLOW, strength: 0.9 }; return m; };

  /** A hand's body: holes go through, wells hold something lying LOW under the top. */
  const body = (o, name, outline, z0, t, { holes = [], wells = [], top = topM, side = sideM, fill = null }) => {
    const z1 = z0 + t, tops = new Mould(true), sides = new Mould(true), lip = inset(outline, EDGE);
    sides.strip(outline, z0, outline, z1 - EDGE).strip(outline, z1 - EDGE, lip, z1);
    for (const h of holes) sides.strip(h, z0, h, z1);
    for (const h of wells) sides.strip(h, z1 - LOW, h, z1);
    let lost = tops.cap(lip, [...holes, ...wells], z1); lost += sides.cap(outline, holes, z0, false);
    if (lost > 0.01) warn(`the ${name} hand misses ${lost.toFixed(3)} mm2`);
    mesh(o, sides.geometry(), side, `${name} hand edges`); mesh(o, tops.geometry(), top, `${name} hand`, false);
    if (fill) { const f = new Mould(); for (const h of wells) f.cap(back(h), [], z1 - LOW); mesh(o, f.geometry(), fill, `${name} hand ${name === 'seconds' ? 'color' : 'lume'}`, false); }
  };
  const collar = (o, z0, z1, m, r = COLLAR) => mesh(o, lathe([[[r, z0], [r, z1]]], { segs: 48 }), m, 'collar');
  const hands = ['hour', 'minute', 'seconds'].map((name) => { const o = new THREE.Group(); o.name = name; group.add(o); return o; });

  const lume = glow(new THREE.MeshStandardMaterial({ color: face.handLume, roughness: 0.6 }));
  body(hands[0], 'hour', baton(D.hourL, D.hourW / 2, D.hourHub, 0.48), D.hourZ, D.handT, { wells: [slot(D.hourLume)], fill: lume });
  collar(hands[0], D.dialZ - 0.02, D.hourZ + 0.02, sideM);
  body(hands[1], 'minute', baton(D.minL, D.minW / 2, D.minHub, 0.42), D.minZ, D.handT, { holes: [slot(D.minSlot)], wells: [slot(D.minLume)], fill: lume });
  collar(hands[1], D.hourZ + D.handT - 0.02, D.minZ + 0.02, sideM);

  const [a0, a1] = ARM, [ty, tw] = D.secTri, [ry, rw] = D.secRing, R = D.secHub, up = Math.acos(a0 / R) / DEG, h = tw / 2, q = rw / 2, tail = D.secTail;
  const ring = eased([[-q, -ry], [-q, -tail], [q, -tail], [q, -ry]], () => 0.55);     // [R] the ring's corners
  const outline = [[a1, ty], [h, ty], [0.05, D.secL], [-0.05, D.secL], [-h, ty], [-a1, ty], ...arc(0, 0, R, 180 - up, 180 + up), [-a1, -ry], ...ring, [a1, -ry], ...arc(0, 0, R, -up, up)];
  const tri = back([[0.51, ty + 0.2], [0, 7.62], [-0.51, ty + 0.2]]), hole = arc(0, -(ry + tail) / 2, 0.55, 360, 0, 12).slice(1);   // [R]
  const secTop = painted ? paint(face.second) : satin(face.second), secSide = painted ? secTop : bright(face.second);
  body(hands[2], 'seconds', outline, D.secZ, D.secT, { holes: [hole], wells: [tri], top: secTop, side: secSide, fill: new THREE.MeshStandardMaterial({ color: face.tip, roughness: 0.6 }) });
  const hubM = face.hubTop === undefined ? secSide : bright(face.hubTop);
  collar(hands[2], D.minZ + D.handT - 0.02, D.secZ + 0.02, hubM, 0.8);
  if (face.hubTop !== undefined) { const disc = new Mould(true), l = arc(0, 0, R + 0.005, 0, 356, 4), z = D.secZ + D.secT; disc.cap(l, [], z + 0.02); mesh(hands[2], disc.geometry(), satin(face.hubTop), 'seconds hand hub'); mesh(hands[2], lathe([[[R + 0.005, D.secZ - 0.01], [R + 0.005, z + 0.02]]], { segs: 48 }), hubM, 'seconds hand hub edge'); }
  // the pivot stands still: a small tube with a hollow end. [R] SJX's macro
  const p = D.pivotR, z = D.pivotZ, s = D.secZ + D.secT - 0.05;
  mesh(group, lathe([[[p, s], [p, z - 0.04]], [[p, z - 0.04], [p - 0.04, z], [p * 0.6, z]], [[p * 0.6, z], [p * 0.5, z - 0.07]], [[p * 0.5, z - 0.07], [0.005, z - 0.1]]], { segs: 32 }), F.metals.titanium.polished, 'pivot');

  const tick = (d) => {
    const s = d.getSeconds() + Math.floor(d.getMilliseconds() / 1000 * D.beats) / D.beats, m = d.getMinutes() + s / 60, hr = d.getHours() % 12 + m / 60;
    [hr / 12, m / 60, s / 60].forEach((t, i) => { hands[i].rotation.z = -t * 2 * Math.PI; });
  };
  return { group, tick };
}
