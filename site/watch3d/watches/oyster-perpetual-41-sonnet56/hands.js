// Hands of the Oyster Perpetual 41: two broad white-gold batons with a two-facet roof and a lume insert, a plain
// steel seconds needle with a square bar for its tail, and the cap with its pip over the pivot.
// Every hand is drawn pointing at 12 (+Y) and turned about Z. The Z figures in dims.js are UNDERSIDES.
// The time comes from the Date passed to tick(); nothing moves by dt, so a frozen clock needs no special case.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { tentSteel } from './tent.js';

const BEAT = 8;          // calibre 3230, 28,800 beats an hour
const AIR = 0.1;         // between things that pass each other
const GLASS_AIR = 0.2;   // under the crystal

// NOT IN DIMS: the blades' widths are read off the maker's front picture of this watch, each hand turned upright
// about the pivot: straight tapers, [at the end of the tail, at the tip], dims' hourW / minuteW at the middle plus and
// minus half the taper. Lume is [start, end] from the pivot and its full width, its share of the blade read off
// mono_2020_124300_6.jpg.
const HOUR = { len: D.hourLen, tail: D.hourTail, widths: [D.hourW + 0.28, D.hourW - 0.28], lume: [4.95, 8.5], lumeW: 0.72 };
const MINUTE = { len: D.minuteLen, tail: D.minuteTail, widths: [D.minuteW + 0.31, D.minuteW - 0.31], lume: [4.9, 13.4], lumeW: 0.6 };

// Blade section, above its underside (estimate: 0.15 mm is all the room there is with 0.25 between hands).
const EDGE = 0.04;       // height of the side walls
const RIDGE = 0.125;     // height of the centre ridge
const LUME_TOP = 0.15;   // top of the lume insert

// The facets' normals are not the metal's real slope (a trick, stated): 0.085 mm of roof cannot turn a mirror far
// enough to show two tones from straight in front. tick() turns each half of a roof so that, from whatever angle,
// it mirrors the middle of the white tent (tent.js), and gives the half that faces down a smaller share of that
// light. The hands read as polished white gold, one half white and the other light grey, however the watch is held.
const LIT = 0.5;              // the lit half's share: a little under white, so the lume on it still shows
const SHADE = 0.15;           // the darker half's share
const SEC_SHADE = 0.3;        // the needle is so narrow that a dark half would read as a black hair

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// NOT IN DIMS: the seconds hand, same photograph. Needle widths at the pivot and at the point; the tail is a
// parallel, square-ended bar.
const NEEDLE = { len: D.secondsLen, tail: 0, widths: [0.46, 0.14] };
const COUNTERWEIGHT = { len: 0, tail: D.secondsTail, widths: [0.72, 0.72] };
const HUB = { hour: 1.12, minute: 1.08, seconds: 0.72, pip: 0.29 };   // radii seen round the pivot (same photograph)
const CAP_HIGH = 0.14;   // D.capZ is the cap's underside, as the other hand heights are; this is its thickness
const PIP_HIGH = 0.11;

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
};

/** Flat-faced triangles. Each face is wound anticlockwise seen from outside; `n` overrides its normal. */
function facets() {
  const P = [], N = [], U = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const face = (pts, n = null) => {
    let nn = n;
    if (!nn) {
      a.fromArray(pts[0]); b.fromArray(pts[1]); c.fromArray(pts[2]);
      nn = b.sub(a).cross(c.sub(a)).normalize().toArray();
    }
    for (let i = 1; i + 1 < pts.length; i++) {
      for (const p of [pts[0], pts[i], pts[i + 1]]) { P.push(...p); N.push(...nn); U.push(p[0], p[1]); }
    }
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.length).fill(1), 3));
    return g;
  };
  return { face, geometry };
}

/** A baton from -tail to len with a ridged roof, its underside at z0. */
function baton({ len, tail, widths: [wTail, wTip] }, z0) {
  const f = facets();
  const ze = z0 + EDGE, zr = z0 + RIDGE;
  const a = wTail / 2, b = wTip / 2, y0 = -tail, y1 = len;
  f.face([[-a, y0, ze], [0, y0, zr], [0, y1, zr], [-b, y1, ze]]);                  // left half of the roof: vertices 0..5
  f.face([[0, y0, zr], [a, y0, ze], [b, y1, ze], [0, y1, zr]]);                      // right half: vertices 6..11
  f.face([[a, y0, z0], [b, y1, z0], [b, y1, ze], [a, y0, ze]]);                         // right wall
  f.face([[-b, y1, z0], [-a, y0, z0], [-a, y0, ze], [-b, y1, ze]]);                     // left wall
  f.face([[-a, y0, z0], [a, y0, z0], [a, y0, ze], [0, y0, zr], [-a, y0, ze]]);          // square tail end
  f.face([[b, y1, z0], [-b, y1, z0], [-b, y1, ze], [0, y1, zr], [b, y1, ze]]);          // square tip
  f.face([[-a, y0, z0], [-b, y1, z0], [b, y1, z0], [a, y0, z0]]);                       // underside
  return f.geometry();
}

/** The lume insert: a flat-topped strip straddling the ridge, its sides sunk into the roof. */
function lumeStrip({ lume: [y0, y1], lumeW }, z0) {
  const f = facets();
  const w = lumeW / 2, c = 0.03, top = z0 + LUME_TOP, side = top - 0.015, low = z0 + EDGE;
  const O = [[-w, y0], [w, y0], [w, y1], [-w, y1]];
  const I = [[-w + c, y0 + c], [w - c, y0 + c], [w - c, y1 - c], [-w + c, y1 - c]];
  for (let i = 0; i < 4; i++) {
    const p = O[i], q = O[(i + 1) % 4], s = I[i], t = I[(i + 1) % 4];
    f.face([[...p, low], [...q, low], [...q, side], [...p, side]]);
    f.face([[...p, side], [...q, side], [...t, top], [...s, top]]);
  }
  f.face(I.map((p) => [...p, top]));
  return f.geometry();
}

/** A turned disc with a chamfered top edge from z0 to z1. */
const boss = (r, z0, z1, segs = 48) => lathe([
  [[0, z0], [r, z0]],
  [[r, z0], [r, z1 - 0.035]],
  [[r, z1 - 0.035], [r - 0.045, z1]],
  [[r - 0.045, z1], [0, z1]],
], { segs });

const Z = new THREE.Vector3(0, 0, 1);

/**
 * Gives a hand its turn(degrees, eye): it rotates the hand and re-turns and re-shades the two halves of every roof in
 * `roofs` (baton geometries) for where they then face. `eye` is the unit direction to the camera, in the watch's frame.
 */
function turner(hand, roofs, shade) {
  const n = new THREE.Vector3();
  hand.userData.turn = (degrees, eye) => {
    hand.rotation.z = -degrees * DEG;
    // halfway between the eye and the dial's axis, in the hand's own frame: a mirror set so shows the tent's middle
    n.copy(eye).applyAxisAngle(Z, degrees * DEG).add(Z).normalize();
    const left = smooth(-0.3, 0.3, Math.sin(degrees * DEG));   // 1 where the left half of the roof faces up
    [left, 1 - left].forEach((lit, k) => {
      const c = shade + (LIT - shade) * lit;
      for (const roof of roofs) {
        const { normal, color } = roof.attributes;
        for (let i = k * 6; i < k * 6 + 6; i++) { normal.setXYZ(i, n.x, n.y, n.z); color.setXYZ(i, c, c, c); }
        normal.needsUpdate = color.needsUpdate = true;
      }
    });
  };
  return hand;
}

function batonHand(mats, spec, z0, name, hubR, post) {
  const g = new THREE.Group();
  g.name = name;
  const blade = baton(spec, z0);
  g.add(mesh(blade, mats.blade, `${name} blade`));
  // hub and the tube it rides on
  g.add(mesh(merge([boss(hubR, z0 + 0.005, z0 + LUME_TOP - 0.005), lathe([[[post, z0 - 0.25], [post, z0 + 0.02]]], { segs: 24 })]), mats.steel, `${name} hub`));
  g.add(mesh(lumeStrip(spec, z0), mats.lume, `${name} lume`, false));
  return turner(g, [blade], SHADE);
}

/** The needle and its counterweight are two more roofed batons, without lume. */
function secondsHand(mats) {
  const g = new THREE.Group();
  g.name = 'seconds hand';
  const z0 = D.secondsZ;
  const needle = baton(NEEDLE, z0), bar = baton(COUNTERWEIGHT, z0);
  g.add(mesh(needle, mats.blade, 'seconds needle'), mesh(bar, mats.blade, 'seconds counterweight'));
  const hub = [
    boss(HUB.seconds, z0 + 0.005, z0 + LUME_TOP),
    lathe([[[0.3, D.minuteZ - 0.1], [0.3, z0 + 0.02]]], { segs: 24 }),
    lathe([[[0.22, z0 + LUME_TOP - 0.02], [0.22, D.capZ + 0.02]]], { segs: 24 }),   // the arbor the cap sits on
  ];
  g.add(mesh(merge(hub), mats.steel, 'seconds hub'));
  return turner(g, [needle, bar], SEC_SHADE);
}

function centreCap(mats) {
  const g = new THREE.Group();
  g.name = 'centre cap';
  const z0 = D.capZ, z1 = z0 + CAP_HIGH, r = D.capR, p = HUB.pip;
  // a flat, chamfered disc, very slightly dished to a crown so it is never one tone
  const disc = lathe([
    [[0, z0], [r, z0]],
    [[r, z0], [r, z1 - 0.07]],
    [[r, z1 - 0.07], [r - 0.09, z1 - 0.012]],
    [[r - 0.09, z1 - 0.012], [r * 0.7, z1 - 0.004], [p, z1]],
  ], { segs: 56 });
  const dome = [];
  for (let i = 0; i <= 6; i++) {
    const t = (i / 6) * Math.PI / 2;
    dome.push([p * Math.cos(t), z1 - 0.01 + (PIP_HIGH + 0.01) * Math.sin(t)]);
  }
  dome[6][0] = 0;
  g.add(mesh(disc, mats.steel, 'centre cap'), mesh(lathe([dome], { segs: 32 }), mats.steel, 'cap pip'));
  // the cap's flat top goes dark as soon as the watch is tilted: turn its normals as the hands' are turned
  const at = disc.attributes.position, a = disc.attributes.normal, built = a.array.slice();
  const top = [];
  for (let i = 0; i < at.count; i++) if (at.getZ(i) > z1 - 0.02) top.push(i);
  const n = new THREE.Vector3(), ray = new THREE.Vector3();
  g.userData.turn = (eye) => {
    for (const i of top) {
      n.fromArray(built, i * 3);
      ray.copy(n).multiplyScalar(2 * n.z).sub(Z);
      n.copy(eye).add(ray).normalize();
      a.setXYZ(i, n.x, n.y, n.z);
    }
    a.needsUpdate = true;
  };
  return g;
}

export async function buildHands({ M, report, tent }) {
  const group = new THREE.Group();
  group.name = 'hands';

  const steel = tentSteel(M, 'handSteel', tent);
  const blade = steel.clone();                  // the same, shaded half by half through the geometry's colours
  blade.name = 'handBlade';
  blade.vertexColors = true;
  const lume = M.lume.clone();                  // neutral white, as the dial's markers have it; the lume tag is kept
  lume.color.set(0xf2f5f3);
  const mats = { steel, blade, lume };

  const hour = batonHand(mats, HOUR, D.hourZ, 'hour hand', HUB.hour, 0.55);
  const minute = batonHand(mats, MINUTE, D.minuteZ, 'minute hand', HUB.minute, 0.42);
  const seconds = secondsHand(mats);
  const cap = centreCap(mats);
  group.add(hour, minute, seconds, cap);

  if (report) {
    const air = [
      ['hour hand over the markers', D.hourZ - D.markerTop, AIR],
      ['minute hand over the hour hand', D.minuteZ - (D.hourZ + LUME_TOP), AIR],
      ['seconds hand over the minute hand', D.secondsZ - (D.minuteZ + LUME_TOP), AIR],
      ['cap over the seconds hand', D.capZ - (D.secondsZ + LUME_TOP), AIR],
      ['pip under the crystal', D.glassUnder - (D.capZ + CAP_HIGH + PIP_HIGH), GLASS_AIR],
    ];
    for (const [what, gap, min] of air) {
      if (gap < min - 1e-6) report.warnings.push(`hands: ${what}: ${gap.toFixed(3)} mm, under ${min}`);
    }
  }

  const eye = new THREE.Vector3(), pivot = new THREE.Vector3(0, 0, D.minuteZ);

  /** The reader's local time: hour and minute hands move smoothly, the seconds hand in eighths of a second. */
  function tick(now, dt, camera) {
    if (camera) group.worldToLocal(eye.copy(camera.position)).sub(pivot).normalize();
    else eye.copy(Z);
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    hour.userData.turn(h * 30, eye);
    minute.userData.turn(m * 6, eye);
    seconds.userData.turn((Math.floor(s * BEAT + 1e-6) / BEAT) * 6, eye);
    cap.userData.turn(eye);
  }

  return { group, tick, dispose() { steel.dispose(); blade.dispose(); lume.dispose(); } };
}
