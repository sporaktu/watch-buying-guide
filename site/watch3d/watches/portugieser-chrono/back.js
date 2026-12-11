// The case back and the movement seen through it: a steel ledge with four screws, a raised engraved ring
// round a sapphire window, and calibre 69355 behind the glass (rotor, striped bridges, column wheel).
// Everything here is built facing +Z, as you would hold the watch to look at its back, and the whole group
// is turned half a turn at the end. Heights are measured up from the caseband's underside.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, arc, roundPoly, polyArea, insetPoly, bevelPlate, merge, xform, rng } from '../../kit/geo.js';
import { arcLetters, onCircle, polar } from '../../kit/type.js';
import { D } from './dims.js';

const LEDGE = -D.backLedgeZ;      // height of the flat ledge that carries the screws
const FACE = -D.backZ;            // height of the engraved ring's face
const GLASS = FACE - 0.1;         // the sapphire sits a little below the ring
const RING_IN = D.backRingR0, RING_OUT = D.backRingR1 - 0.35;   // the flat, engraved part of the ring
const TEXT_R = (RING_IN + RING_OUT) / 2, CAP = 1.1;
const RING_HALF = 16.5;           // half-extent of the ring's engraving canvas, mm
const MOVE_HALF = 12.5;           // half-extent of the bridges' canvas, mm
const ROTOR_HALF = 11.5;          // half-extent of the rotor's canvas, mm
const SCREW_BORE = 0.8;           // the counterbore round each case screw, kept inside the room dims.js checks
const MOVE_TURN = -8 * DEG;       // the movement sits turned a little in the case, as on the watch photographed
const ROTOR_REST = 73.5 * DEG;    // where the rotor rests, so that its engraving and the bridges' both show

// heights inside the movement
const PLATE_Z = 0.25, BRIDGE_Z = 1.05, ROTOR_Z0 = 1.42, ROTOR_Z1 = 1.62;

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(loose));
const texture = (canvas, srgb, aniso) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
};
/** A texture for parts whose UVs are millimetres from the centre; the canvas covers +-half. */
const mmTexture = (canvas, srgb, aniso, half) => {
  const t = texture(canvas, srgb, aniso);
  t.repeat.set(1 / (2 * half), 1 / (2 * half));
  t.offset.set(0.5, 0.5);
  return t;
};
/**
 * A canvas whose drawing units are millimetres from its centre, +Y up, as kit/type.js mmCanvas makes, but drawn
 * by the processor: the graphics card's canvas came back blank after stroking arcs on the machine this was built on.
 */
function mmCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}
/** Points on an arc, angles in degrees anticlockwise from +X. */
const arcDeg = (r, a0, a1, n, cx = 0, cy = 0) => arc(cx, cy, r, a0 * DEG, a1 * DEG, n);
const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

/**
 * A flat plate with a chamfered edge and any number of openings: the outline rises from z0 as a wall, then
 * chamfers in by `bevel` to a flat top at z1. Returns the top and the edge apart, so the top can be grained
 * and the chamfer polished. Curved edges are shaded smooth and corners stay sharp. UVs are (x, y) in mm.
 */
function plate(outline, holes, z0, z1, bevel) {
  const ccw = p => (polyArea(p) < 0 ? p.slice().reverse() : p);
  // every loop is walked with the metal on its left: the outline anticlockwise, the openings clockwise
  const loops = [ccw(outline), ...holes.map(h => ccw(h).reverse())];
  const tops = loops.map(l => insetPoly(l, bevel));
  const P = [], N = [], U = [];
  const flat = tops.flat();
  const faces = THREE.ShapeUtils.triangulateShape(
    tops[0].map(p => new THREE.Vector2(p[0], p[1])),
    tops.slice(1).map(l => l.map(p => new THREE.Vector2(p[0], p[1]))),
  );
  for (const [a, b, c] of faces) {
    const A = flat[a], B = flat[b], C = flat[c];
    const up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    for (const v of up ? [A, B, C] : [A, C, B]) { P.push(v[0], v[1], z1); N.push(0, 0, 1); U.push(v[0], v[1]); }
  }
  const EP = [], EN = [], EU = [];
  const zm = z1 - bevel, s = Math.SQRT1_2;
  loops.forEach((loop, li) => {
    const n = loop.length, top = tops[li];
    const out = loop.map((p, i) => {
      const q = loop[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    });
    // the normal an edge uses at one of its ends: shared with its neighbour unless the corner is sharp
    const at = (edge, other) => {
      const a = out[edge], b = out[(other + n) % n];
      if (a[0] * b[0] + a[1] * b[1] < 0.8) return a;
      const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
      return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
    };
    const put = (v, z, nx, ny, nz) => { EP.push(v[0], v[1], z); EN.push(nx, ny, nz); EU.push(v[0], v[1]); };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, na = at(i, i - 1), nb = at(i, i + 1);
      const wall = [[loop[i], z0, na, 0], [loop[j], z0, nb, 0], [loop[j], zm, nb, 0], [loop[i], zm, na, 0]];
      const cham = [[loop[i], zm, na, 1], [loop[j], zm, nb, 1], [top[j], z1, nb, 1], [top[i], z1, na, 1]];
      for (const q of [wall, cham]) {
        for (const k of [0, 1, 2, 0, 2, 3]) {
          const [v, z, nn, slope] = q[k];
          if (slope) put(v, z, nn[0] * s, nn[1] * s, s); else put(v, z, nn[0], nn[1], 0);
        }
      }
    }
  });
  const geo = (p, nn, u) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    return g;
  };
  return { top: geo(P, N, U), edge: geo(EP, EN, EU) };
}

/** A slotted steel screw head of radius r, its top at z1; the slot lies at `deg`. Returns the head and the slot's floor. */
function screw(r, z0, z1, deg, at = [0, 0]) {
  const slot = r * 0.17, a0 = Math.asin(slot / r);
  const half = arc(0, 0, r, a0, Math.PI - a0, 14);
  const place = { rz: deg * DEG, t: [at[0], at[1], 0] };
  const head = join([bevelPlate(half, z0, z1, 0.05), xform(bevelPlate(half, z0, z1, 0.05), { rz: Math.PI })]);
  const floor = new THREE.CircleGeometry(r * 0.97, 24);
  floor.translate(0, 0, z1 - Math.min(0.16, r * 0.3));
  return { head: xform(head, place), floor: xform(loose(floor), place) };
}

/** IWC in serif capitals as filled shapes (the page carries no serif face), `cap` tall and centred on the origin. */
function serifIWC(x, cap, gap = 0.16) {
  const poly = pts => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
  const serif = (cx, y, w) => poly([[cx - w / 2, y], [cx + w / 2, y], [cx + w / 2, y + 0.07], [cx - w / 2, y + 0.07]]);
  // a slanted stroke between the baseline and the cap line, `w` wide measured across the page
  const stroke = (x0, x1, w) => poly([[x0 - w / 2, 1], [x0 + w / 2, 1], [x1 + w / 2, 0], [x1 - w / 2, 0]]);
  const wI = 0.44, wW = 1.3, wC = 0.92, total = wI + wW + wC + 2 * gap;
  x.save();
  x.scale(cap, cap);
  x.translate(-total / 2, -0.5);
  // I
  stroke(wI / 2, wI / 2, 0.19); serif(wI / 2, 0, wI); serif(wI / 2, 0.93, wI);
  // W: thick strokes fall, thin strokes rise
  x.translate(wI + gap, 0);
  stroke(0.2, 0.44, 0.19); stroke(0.66, 0.44, 0.08); stroke(0.66, 0.9, 0.19); stroke(1.12, 0.9, 0.08);
  serif(0.2, 0.93, 0.4); serif(0.66, 0.93, 0.36); serif(1.12, 0.93, 0.34);
  // C: a ring that is heavy on the left and thins to its two ends, with a beak on the upper one
  x.translate(wW + gap, 0);
  const cOut = [], cIn = [];
  for (let i = 0; i <= 40; i++) {
    const a = (42 + 276 * i / 40) * DEG;
    cOut.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.52 * Math.sin(a)]);
    cIn.push([0.54 + 0.34 * Math.cos(a), 0.5 + 0.44 * Math.sin(a)]);
  }
  poly([...cOut, ...cIn.reverse()]);
  poly([[0.8, 0.62], [0.88, 0.62], [0.88, 0.93], [0.8, 0.8]]);
  x.restore();
}

// ---------------------------------------------------------------------------------------------- the steel

/** The engraving on the ring, drawn once for colour and once for depth. */
function paintRing(x, ink) {
  x.fillStyle = ink; x.strokeStyle = ink;
  const type = { weight: 600, tracking: 0.19 };
  // clockwise from the top as you look at the back; the stretch from 124 to 168 degrees is where the
  // serial number sits on the watch and is left plain
  arcLetters(x, 'IWC PORTUGIESER', TEXT_R, 0, CAP, type);
  arcLetters(x, 'CHRONOGRAPH', TEXT_R, 84.5, CAP, type);
  arcLetters(x, 'INTL. WATCH CO.', TEXT_R, 275.5, CAP, type);
  arcLetters(x, '3 BAR', TEXT_R, 191, CAP, { ...type, inward: true });
  for (const deg of [315, 45, 124, 168, 236]) {
    const p = polar(TEXT_R, deg);
    x.beginPath(); x.arc(p[0], p[1], 0.16, 0, TAU); x.fill();
  }
  // the small fish outline to the left of 3 BAR, nose to the left
  onCircle(x, TEXT_R, 213, () => {
    x.lineWidth = 0.13; x.lineCap = 'round';
    x.beginPath();
    x.moveTo(1.35, -0.52);
    x.bezierCurveTo(0.25, 0.9, -0.9, 0.6, -1.3, 0);
    x.bezierCurveTo(-0.9, -0.6, 0.25, -0.9, 1.35, 0.52);
    x.stroke();
  }, true);
}

function ringTextures(aniso) {
  const colour = mmCanvas(4096, RING_HALF);
  colour.x.fillStyle = '#e8e9eb'; colour.x.fillRect(-RING_HALF, -RING_HALF, 2 * RING_HALF, 2 * RING_HALF);
  // fine circular graining
  const rnd = rng(37);
  for (let i = 0; i < 2600; i++) {
    const r = RING_IN - 0.3 + rnd() * (RING_OUT - RING_IN + 0.6), a = rnd() * TAU;
    colour.x.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(40,44,50,0.07)';
    colour.x.lineWidth = 0.012 + rnd() * 0.02;
    colour.x.beginPath(); colour.x.arc(0, 0, r, a, a + 0.25 + rnd() * 1.2); colour.x.stroke();
  }
  paintRing(colour.x, '#34373c');
  const depth = mmCanvas(2048, RING_HALF);
  depth.x.fillStyle = '#ffffff'; depth.x.fillRect(-RING_HALF, -RING_HALF, 2 * RING_HALF, 2 * RING_HALF);
  depth.x.filter = 'blur(1px)';
  paintRing(depth.x, '#000000');
  return { map: texture(colour.c, true, aniso), bump: texture(depth.c, false, aniso) };
}

/**
 * One quarter of the ledge with the counterbore for its screw. The grain runs round the watch, so the ledge is cut
 * into narrow strips along radii: a strip that crosses the bore is two pieces, one inside it and one outside, and
 * the strips' ends follow the bore's circle. (Large triangles here would each have a grain of their own.)
 */
function ledgeQuarter(k, r0, r1) {
  const a0 = k * 90 * DEG, a1 = a0 + 90 * DEG, mid = a0 + 45 * DEG;
  const half = Math.asin(SCREW_BORE / D.backScrewR);          // the bore lies between mid - half and mid + half
  const touch = D.backScrewR * Math.cos(half);                // where the two radii that graze the bore touch it
  const phis = [];
  const run = (from, to, n) => { for (let i = 0; i < n; i++) phis.push(from + (to - from) * i / n); };
  run(a0, mid - half, 84); run(mid - half, mid + half, 64); run(mid + half, a1, 84); phis.push(a1);
  /** The radii at which the strip's edge at phi stops and starts again: the bore's two crossings, or one point. */
  const gap = (phi) => {
    const d = phi - mid, across = D.backScrewR * Math.sin(d), h2 = SCREW_BORE * SCREW_BORE - across * across;
    if (h2 <= 1e-12) return [touch, touch];
    const along = D.backScrewR * Math.cos(d), h = Math.sqrt(h2);
    return [along - h, along + h];
  };
  const reps = Math.round(TAU * D.backScrewR / 9);
  const P = [], N = [], U = [];
  const put = (phi, r) => {
    P.push(r * Math.cos(phi), r * Math.sin(phi), LEDGE); N.push(0, 0, 1); U.push(phi / TAU * reps, r / 9);
  };
  for (let i = 0; i + 1 < phis.length; i++) {
    const pa = phis[i], pb = phis[i + 1], ga = gap(pa), gb = gap(pb);
    for (const [la, ha, lb, hb] of [[r0, ga[0], r0, gb[0]], [ga[1], r1, gb[1], r1]]) {
      put(pa, la); put(pb, hb); put(pb, lb);
      put(pa, la); put(pa, ha); put(pb, hb);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

function steel(M, aniso) {
  const group = new THREE.Group();
  group.name = 'back-steel';
  const R = D.backR, SEG = 360;
  const ledgeIn = D.backRingR1 + 0.22;
  const polished = [], satin = [], shadow = [];

  // the flange's outer wall, the polished chamfer on its edge, and the ledge
  satin.push(lathe([[[R, 0], [R, LEDGE - 0.18]]], { segs: SEG }));
  polished.push(lathe([[[R, LEDGE - 0.18], [R - 0.18, LEDGE]]], { segs: SEG }));
  for (let k = 0; k < 4; k++) satin.push(ledgeQuarter(k, ledgeIn, R - 0.18));

  // the raised ring's outer wall with a small fillet at its foot, and the chamfer up to the face
  const foot = arc(ledgeIn, LEDGE + 0.22, 0.22, -Math.PI / 2, -Math.PI, 6);
  polished.push(lathe([
    [...foot, [D.backRingR1, FACE - 0.35]],
    [[D.backRingR1, FACE - 0.35], [RING_OUT, FACE]],
    [[RING_IN, FACE], [D.backGlassR, GLASS]],
  ], { segs: SEG }));

  // four screws on the diagonals, their heads a little below the ledge and their slots at different angles
  const slots = [18, 74, -31, 52];
  slots.forEach((deg, k) => {
    const a = (45 + 90 * k) * DEG, at = [D.backScrewR * Math.cos(a), D.backScrewR * Math.sin(a)];
    const bore = lathe([[[SCREW_BORE, LEDGE], [SCREW_BORE, LEDGE - 0.5]], [[SCREW_BORE, LEDGE - 0.5], [0, LEDGE - 0.5]]], { segs: 48 });
    shadow.push(xform(bore, { t: [at[0], at[1], 0] }));
    const s = screw(SCREW_BORE - 0.05, LEDGE - 0.5, LEDGE - 0.07, deg, at);
    polished.push(s.head); shadow.push(s.floor);
  });

  // the wall under the glass, down to the movement
  shadow.push(lathe([[[D.backGlassR, GLASS], [D.backGlassR, PLATE_Z]]], { segs: SEG }));

  // the engraved face: its own steel, grained round the ring, with the lettering sunk into it
  const face = gridGeo(5, SEG, (i, j, out) => {
    const r = RING_IN + (RING_OUT - RING_IN) * i / 4, a = TAU * j / SEG;
    out[0] = r * Math.cos(a); out[1] = r * Math.sin(a); out[2] = FACE;
  }, (i, j, out) => {
    const r = RING_IN + (RING_OUT - RING_IN) * i / 4, a = TAU * j / SEG;
    out[0] = 0.5 + r * Math.cos(a) / (2 * RING_HALF); out[1] = 0.5 + r * Math.sin(a) / (2 * RING_HALF);
  }, { closedJ: true });
  // tangents point outward, across the grain, which is the way a circular grain spreads its highlight
  const pos = face.attributes.position, tan = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const l = Math.hypot(pos.getX(i), pos.getY(i));
    tan[i * 4] = pos.getX(i) / l; tan[i * 4 + 1] = pos.getY(i) / l; tan[i * 4 + 3] = 1;
  }
  face.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
  const tex = ringTextures(aniso);
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9cbce, metalness: 1, roughness: 0.3, anisotropy: 0.55,
    map: tex.map, bumpMap: tex.bump, bumpScale: 0.45,
  });

  group.add(mesh(join(polished), M.polished, 'back-polished'));
  group.add(mesh(join(satin), M.satin, 'back-satin'));
  group.add(mesh(join(shadow), M.rehaut, 'back-recesses'));
  group.add(mesh(face, faceMat, 'back-engraved-ring'));
  return group;
}

// ------------------------------------------------------------------------------------------- the movement

/** Overlapping circular graining for the base plate, as a height map that tiles every 2.4 mm. */
function perlage(aniso) {
  const size = 256, c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, size, size);
  const spot = (cx, cy) => {
    const r = size * 0.31, g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, '#989898'); g.addColorStop(0.3, '#b0b0b0'); g.addColorStop(0.55, '#8e8e8e');
    g.addColorStop(0.78, '#c4c4c4'); g.addColorStop(0.96, '#505050'); g.addColorStop(1, '#808080');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
  };
  for (let j = -1; j <= 4; j++) for (let i = -1; i <= 4; i++) spot((i + (j % 2 ? 0.5 : 0)) * size / 2, j * size / 4);
  const t = texture(c, false, aniso);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 2.4, 1 / 2.4);
  return t;
}

/** The words on the bridges, all with their feet to the rim. */
function paintBridges(x, ink) {
  x.fillStyle = ink;
  const type = { weight: 500, tracking: 0.12, inward: true };
  arcLetters(x, 'ADJUSTED TO FIVE (5) POS.', 7.3, -20, 0.58, type);
  arcLetters(x, 'TWENTY-SEVEN (27) JEWELS', 5.5, -27, 0.58, type);
  arcLetters(x, 'C. 69355', 5.5, 219, 0.58, type);
  arcLetters(x, 'INTL. WATCH CO.', 7.3, 188, 0.58, type);
}

// circular Geneva stripes: bands of this width, counted out from the centre
const STRIPE = 1.85, STRIPE_R0 = 0.85;

function bridgeTextures(aniso) {
  const band = (x, light, dark) => {
    for (let k = 0; STRIPE_R0 + k * STRIPE < MOVE_HALF * 1.45; k++) {
      const r0 = STRIPE_R0 + k * STRIPE, r1 = r0 + STRIPE;
      const g = x.createRadialGradient(0, 0, r0, 0, 0, r1);
      g.addColorStop(0, light); g.addColorStop(0.92, dark); g.addColorStop(1, light);
      x.fillStyle = g;
      x.beginPath(); x.arc(0, 0, r1, 0, TAU); x.arc(0, 0, r0, 0, TAU, true); x.fill();
    }
  };
  const colour = mmCanvas(2048, MOVE_HALF);
  band(colour.x, '#eeeff0', '#cdd0d3');
  const rnd = rng(11);
  for (let i = 0; i < 2200; i++) {
    const r = 1 + rnd() * 12, a = rnd() * TAU;
    colour.x.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(30,34,40,0.08)';
    colour.x.lineWidth = 0.015 + rnd() * 0.03;
    colour.x.beginPath(); colour.x.arc(0, 0, r, a, a + 0.15 + rnd() * 0.5); colour.x.stroke();
  }
  paintBridges(colour.x, '#2c2e32');
  const depth = mmCanvas(2048, MOVE_HALF);
  band(depth.x, '#ffffff', '#b8b8b8');
  depth.x.filter = 'blur(0.8px)';
  paintBridges(depth.x, '#000000');
  return { map: mmTexture(colour.c, true, aniso, MOVE_HALF), bump: mmTexture(depth.c, false, aniso, MOVE_HALF) };
}

/** The rotor's engraving in its own frame (weight downwards), feet to the rim. */
function paintRotor(x, ink) {
  x.fillStyle = ink; x.strokeStyle = ink;
  x.lineWidth = 0.07; x.lineJoin = 'miter';
  const frame = (c0, c1) => {
    x.beginPath();
    x.arc(0, 0, 10.75, (90 - c0) * DEG, (90 - c1) * DEG, true);
    x.arc(0, 0, 9.45, (90 - c1) * DEG, (90 - c0) * DEG, false);
    x.closePath(); x.stroke();
  };
  frame(98, 175); frame(186, 261);
  const type = { weight: 500, inward: true };
  arcLetters(x, 'MADE IN SWITZERLAND', 10.1, 136.5, 0.72, { ...type, fit: 12.3 });
  arcLetters(x, 'IWC SCHAFFHAUSEN', 10.1, 223.5, 0.72, { ...type, fit: 11.9 });
  // the roundel: PROBUS SCAFUSIA round a pointed oval that holds IWC
  x.save();
  x.translate(0, -7.1);
  x.lineWidth = 0.06;
  x.beginPath(); x.arc(0, 0, 2.1, 0, TAU); x.stroke();
  x.beginPath(); x.arc(0, 0, 1.45, 27.8 * DEG, 152.2 * DEG); x.stroke();
  x.beginPath(); x.arc(0, 0, 1.45, 207.8 * DEG, 332.2 * DEG); x.stroke();
  x.beginPath();
  x.arc(0, -1.705, 2.705, 39.07 * DEG, 140.93 * DEG);
  x.arc(0, 1.705, 2.705, 219.07 * DEG, 320.93 * DEG);
  x.closePath(); x.stroke();
  serifIWC(x, 0.78, 0.13);
  arcLetters(x, 'PROBUS', 1.78, 0, 0.36, { weight: 600, tracking: 0.2 });
  arcLetters(x, 'SCAFUSIA', 1.78, 180, 0.36, { weight: 600, tracking: 0.2, inward: true });
  x.restore();
}

function rotorTextures(aniso) {
  const colour = mmCanvas(2048, ROTOR_HALF);
  colour.x.fillStyle = '#eeeff0'; colour.x.fillRect(-ROTOR_HALF, -ROTOR_HALF, 2 * ROTOR_HALF, 2 * ROTOR_HALF);
  // straight brushing across the whole rotor
  const rnd = rng(5);
  colour.x.save();
  colour.x.rotate(-50 * DEG);
  for (let i = 0; i < 2600; i++) {
    const y = (rnd() * 2 - 1) * ROTOR_HALF * 1.45, x0 = (rnd() * 2 - 1) * ROTOR_HALF * 1.45;
    colour.x.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(40,44,50,0.09)';
    colour.x.lineWidth = 0.015 + rnd() * 0.03;
    colour.x.beginPath(); colour.x.moveTo(x0, y); colour.x.lineTo(x0 + 2 + rnd() * 9, y); colour.x.stroke();
  }
  colour.x.restore();
  paintRotor(colour.x, '#2f3135');
  const depth = mmCanvas(2048, ROTOR_HALF);
  depth.x.fillStyle = '#ffffff'; depth.x.fillRect(-ROTOR_HALF, -ROTOR_HALF, 2 * ROTOR_HALF, 2 * ROTOR_HALF);
  depth.x.filter = 'blur(0.8px)';
  paintRotor(depth.x, '#000000');
  return { map: mmTexture(colour.c, true, aniso, ROTOR_HALF), bump: mmTexture(depth.c, false, aniso, ROTOR_HALF) };
}

/** A ruby in a polished steel setting, its top at z. */
function jewel(at, r, z) {
  const setting = lathe([[[r * 1.75, z - 0.3], [r * 1.75, z - 0.05], [r * 1.6, z], [r * 1.12, z], [r * 1.02, z - 0.08]]], { segs: 40 });
  // a shallow dome, listed from its rim to its middle so that it faces up
  const stone = lathe([[[r * 1.02, z - 0.1], [r * 0.85, z - 0.07], [r * 0.45, z - 0.03], [0.0001, z - 0.02]]], { segs: 40 });
  return { setting: xform(setting, { t: [at[0], at[1], 0] }), stone: xform(stone, { t: [at[0], at[1], 0] }) };
}

/** The fixed part of the movement: base plate, bridges, levers, column wheel, screws and jewels. */
function works(M, aniso) {
  const g = new THREE.Group();
  g.name = 'movement';
  g.rotation.z = MOVE_TURN;
  const tex = bridgeTextures(aniso);
  const bridgeMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4d5d7, metalness: 1, roughness: 0.3, map: tex.map, bumpMap: tex.bump, bumpScale: 0.35,
  });
  const plateMat = new THREE.MeshPhysicalMaterial({
    color: 0x74777c, metalness: 1, roughness: 0.34, bumpMap: perlage(aniso), bumpScale: 0.12, envMapIntensity: 0.85,
  });
  const ruby = new THREE.MeshPhysicalMaterial({ color: 0xa3123f, metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05 });
  const tops = [], polished = [], satin = [], shadow = [], dark = [], stones = [];
  const clock = (r, deg) => polar(r, deg);
  const sector = (r0, r1, c0, c1, n = 40) => [...arcDeg(r1, 90 - c0, 90 - c1, n), ...arcDeg(r0, 90 - c1, 90 - c0, n)];
  const addPlate = (outline, holes, z0, z1, bevel, top = tops) => {
    const p = plate(outline, holes, z0, z1, bevel);
    top.push(p.top); polished.push(p.edge);
  };
  const addScrew = (at, r, z1, deg) => {
    const s = screw(r, z1 - 0.3, z1, deg, at);
    polished.push(s.head); shadow.push(s.floor);
  };
  const addJewel = (at, r, z) => {
    const j = jewel(at, r, z);
    polished.push(j.setting); stones.push(j.stone);
  };

  // the base plate with its perlage
  const base = new THREE.CircleGeometry(D.backGlassR, 120);
  base.translate(0, 0, PLATE_Z);
  const bp = base.attributes.position, buv = base.attributes.uv;
  for (let i = 0; i < bp.count; i++) buv.setXY(i, bp.getX(i), bp.getY(i));
  g.add(mesh(base, plateMat, 'base-plate'));

  // the main bridge: a broad ring round the centre, open at the lower right over a wheel and bitten
  // away on the left round the column wheel
  const CW = clock(7.9, 260), BITE = 3.1, R1 = 8.35, R0 = 2.7;
  const cwDeg = Math.atan2(CW[1], CW[0]) / DEG + 360;
  const open = Math.acos((R1 * R1 + 7.9 * 7.9 - BITE * BITE) / (2 * R1 * 7.9)) / DEG;
  const p1 = [R1 * Math.cos((cwDeg - open) * DEG), R1 * Math.sin((cwDeg - open) * DEG)];
  const p2 = [R1 * Math.cos((cwDeg + open) * DEG), R1 * Math.sin((cwDeg + open) * DEG)];
  const b1 = Math.atan2(p1[1] - CW[1], p1[0] - CW[0]) / DEG, b2 = Math.atan2(p2[1] - CW[1], p2[0] - CW[0]) / DEG;
  const bridge = [
    ...arcDeg(R1, -28, cwDeg - open, 110),
    ...arcDeg(BITE, b1, b2 < b1 ? b2 : b2 - 360, 40, CW[0], CW[1]).slice(1, -1),
    ...arcDeg(R1, cwDeg + open, 312, 60),
    ...arcDeg(R0, 312, -28, 120),
  ];
  const screwsAt = [[clock(4.2, -23), 0.5, 20], [clock(6.9, 68), 0.5, 65], [clock(4.3, 160), 0.5, -40]];
  const jewelsAt = [[clock(6.4, -16), 0.3], [clock(6.8, 86), 0.3], [clock(4.0, 100), 0.24]];
  const seats = [
    ...screwsAt.map(([at, r]) => arc(at[0], at[1], r + 0.12, 0, TAU, 28).slice(0, 28)),
    ...jewelsAt.map(([at, r]) => arc(at[0], at[1], r * 1.75 + 0.1, 0, TAU, 28).slice(0, 28)),
  ];
  addPlate(bridge, seats, PLATE_Z, BRIDGE_Z, 0.09);
  screwsAt.forEach(([at, r, deg]) => addScrew(at, r, BRIDGE_Z - 0.04, deg));
  jewelsAt.forEach(([at, r]) => addJewel(at, r, BRIDGE_Z - 0.03));
  // the floors of those seats
  for (const s of seats) {
    const c = [0, 0];
    for (const p of s) { c[0] += p[0] / s.length; c[1] += p[1] / s.length; }
    const disc = new THREE.CircleGeometry(Math.hypot(s[0][0] - c[0], s[0][1] - c[1]), 28);
    shadow.push(xform(disc, { t: [c[0], c[1], BRIDGE_Z - 0.32] }));
  }

  // the upper bridge near the rim, a step lower, with a large screw in a polished seat at its end
  addPlate(roundPoly(sector(8.9, 11.95, -24, 32, 30).map((p, i, a) => [p[0], p[1], i === 0 || i === 30 || i === 31 || i === a.length - 1 ? 0.35 : 0]), 0, 5),
    [], PLATE_Z, 0.85, 0.08);
  addScrew(clock(10.4, -14), 0.55, 0.93, 35);
  addScrew(clock(10.4, 22), 0.55, 0.93, -20);
  // the stepped plate at the lower left with its large screw
  const big = clock(7.6, 229);
  addPlate(roundPoly(sector(7.6, 11.7, 196, 246, 30).map((p, i, a) => [p[0], p[1], i === 0 || i === 30 || i === 31 || i === a.length - 1 ? 0.4 : 0]), 0, 5),
    [arc(big[0], big[1] , 1.3, 0, TAU, 36).slice(0, 36)], PLATE_Z, 0.9, 0.08);
  polished.push(xform(lathe([[[1.3, 0.55], [1.22, 0.62], [0.82, 0.7]]], { segs: 48 }), { t: [big[0], big[1], 0] }));
  addScrew(big, 0.8, 0.98, 12);
  addScrew(clock(10.3, 236), 0.5, 0.98, 70);

  // steel levers of the chronograph on the left, grained on top and polished on their edges
  const levers = [
    [[[-10.2, 7.6, 0.4], [-8.4, 8.2, 0.5], [-7.0, 6.6, 0.8], [-6.2, 4.6, 0.6], [-5.6, 3.2, 0.3], [-6.6, 2.6, 0.3], [-7.4, 4.2, 0.8], [-8.4, 5.6, 0.8], [-10.4, 6.2, 0.4]], [-9.3, 7.0], 0.82],
    [[[-9.6, -6.6, 0.4], [-8.0, -7.6, 0.4], [-6.9, -6.2, 0.4], [-7.3, -4.6, 0.3], [-8.3, -4.3, 0.3], [-9.0, -5.2, 0.4]], [-8.3, -6.2], 0.7],
  ];
  for (const [pts, at, top] of levers) {
    addPlate(roundPoly(pts, 0.3, 6), [], PLATE_Z, top, 0.06, satin);
    addScrew(at, 0.45, top + 0.1, 40 + at[1] * 9);
  }
  addPlate(roundPoly(sector(10.2, 11.4, 285, 333, 24).map((p, i, a) => [p[0], p[1], i === 0 || i === 24 || i === 25 || i === a.length - 1 ? 0.3 : 0]), 0, 5),
    [], PLATE_Z, 0.62, 0.06, satin);
  addScrew(clock(10.8, 300), 0.42, 0.72, -15);

  // the column wheel: six pillars standing on a disc, held by a capped screw
  const pillars = [];
  for (let i = 0; i < 6; i++) pillars.push(xform(plate(sector(1.45, 2.25, -14, 14, 6), [], 0.42, 1.0, 0.05).edge, { rz: i * 60 * DEG + 0.3, t: [CW[0], CW[1], 0] }));
  for (let i = 0; i < 6; i++) pillars.push(xform(plate(sector(1.45, 2.25, -14, 14, 6), [], 0.42, 1.0, 0.05).top, { rz: i * 60 * DEG + 0.3, t: [CW[0], CW[1], 0] }));
  polished.push(...pillars);
  polished.push(xform(lathe([[[2.45, PLATE_Z], [2.45, 0.38], [2.4, 0.42], [1.2, 0.42]], [[1.2, 0.42], [1.2, 1.02], [1.12, 1.1], [0.6, 1.1]]], { segs: 64 }), { t: [CW[0], CW[1], 0] }));
  addScrew(CW, 0.68, 1.2, 28);

  // a dark wheel seen in the bridge's opening, and a steel wheel under the upper left
  const gear = (at, r, teeth, depth) => {
    const pts = [];
    for (let i = 0; i < teeth * 4; i++) {
      const a = TAU * i / (teeth * 4), rr = r - (i % 4 < 2 ? 0 : depth);
      pts.push([at[0] + rr * Math.cos(a), at[1] + rr * Math.sin(a)]);
    }
    return pts;
  };
  const wheel = clock(6.2, 128);
  const w = plate(gear(wheel, 2.7, 56, 0.2), [arc(wheel[0], wheel[1], 0.5, 0, TAU, 20).slice(0, 20)], 0.4, 0.55, 0.02);
  dark.push(w.top, w.edge);
  addJewel(wheel, 0.26, 0.72);
  const w2 = plate(gear(clock(9.3, 300), 1.9, 40, 0.18), [], 0.3, 0.42, 0.02);
  dark.push(w2.top, w2.edge);

  g.add(mesh(join(tops), bridgeMat, 'bridges'));
  g.add(mesh(join(polished), M.polished, 'movement-polished'));
  g.add(mesh(join(satin), M.satin, 'levers'));
  g.add(mesh(join(shadow), M.rehaut, 'movement-recesses'));
  g.add(mesh(join(dark), new THREE.MeshPhysicalMaterial({ color: 0x6a665e, metalness: 1, roughness: 0.4, envMapIntensity: 0.6 }), 'wheels'));
  g.add(mesh(join(stones), ruby, 'jewels'));
  return g;
}

/** The winding rotor in its own frame, weight downwards: hub, three spokes, two long openings and the weight. */
function rotor(M, aniso) {
  const g = new THREE.Group();
  g.name = 'rotor';
  const R = 11.35, TOP = 1.15, LOW = -1.55, HUB = 3.4;
  const edge = Math.asin(TOP / R) / DEG, boss = Math.asin(TOP / HUB) / DEG;
  // the outline: the straight top edge with the hub rising over it, then the weight's rim
  const outline = roundPoly([
    [R * Math.cos(edge * DEG), TOP, 0.25],
    [HUB * Math.cos(boss * DEG), TOP, 0.9],
    ...arcDeg(HUB, boss + 14, 180 - boss - 14, 30).map(p => [p[0], p[1], 0]),
    [-HUB * Math.cos(boss * DEG), TOP, 0.9],
    [-R * Math.cos(edge * DEG), TOP, 0.25],
    ...arcDeg(R, 180 + edge + 2, 360 - edge - 2, 170).map(p => [p[0], p[1], 0]),
  ], 0, 8);
  // the two long openings either side of the middle spoke, and a slot in each side spoke
  const R_IN = 4.4, R_OUT = 7.7, SPOKE = 22;
  const aOut = -Math.asin(-LOW / R_OUT) / DEG, aIn = -Math.asin(-LOW / R_IN) / DEG;
  const opening = roundPoly([
    [R_IN * Math.cos(aIn * DEG), LOW, 0.45],
    [R_OUT * Math.cos(aOut * DEG), LOW, 0.45],
    ...arcDeg(R_OUT, aOut - 5, -90 + SPOKE + 5, 40).map(p => [p[0], p[1], 0]),
    [R_OUT * Math.cos((-90 + SPOKE) * DEG), R_OUT * Math.sin((-90 + SPOKE) * DEG), 0.45],
    [R_IN * Math.cos((-90 + SPOKE) * DEG), R_IN * Math.sin((-90 + SPOKE) * DEG), 0.45],
    ...arcDeg(R_IN, -90 + SPOKE + 8, aIn - 8, 24).map(p => [p[0], p[1], 0]),
  ], 0, 6);
  const slot = roundPoly([[4.7, -0.7], [8.1, -0.7], [8.1, 0.3], [4.7, 0.3]], 0.3, 6);
  const flip = p => p.map(q => [-q[0], q[1]]);
  const body = plate(outline, [opening, flip(opening), slot, flip(slot)], ROTOR_Z0, ROTOR_Z1, 0.07);
  const tex = rotorTextures(aniso);
  g.add(mesh(body.top, new THREE.MeshPhysicalMaterial({
    color: 0xdcdddf, metalness: 1, roughness: 0.32, map: tex.map, bumpMap: tex.bump, bumpScale: 0.3,
  }), 'rotor-plate'));

  // the underside, so the openings do not show a hollow shell from a low angle
  // (the rotor is the same left and right, so its top turned over about the middle line is its underside)
  const under = xform(plate(outline, [opening, flip(opening), slot, flip(slot)], ROTOR_Z0, ROTOR_Z0, 0).top, { ry: Math.PI, t: [0, 0, 2 * ROTOR_Z0] });

  // the bearing: a polished ring round a sunk, grained disc with three screws about a jewel
  const polished = [body.edge], shadow = [];
  polished.push(lathe([
    [[2.55, ROTOR_Z1], [2.55, ROTOR_Z1 + 0.1], [2.45, ROTOR_Z1 + 0.17], [2.12, ROTOR_Z1 + 0.17], [2.05, ROTOR_Z1 + 0.1]],
    [[2.05, ROTOR_Z1 + 0.1], [2.05, ROTOR_Z1 + 0.05]],
  ], { segs: 96 }));
  g.add(mesh(lathe([[[2.05, ROTOR_Z1 + 0.05], [0.4, ROTOR_Z1 + 0.05]]], { segs: 96, tile: 3 }), M.satin, 'rotor-bearing'));
  for (let i = 0; i < 3; i++) {
    const a = (90 + 120 * i) * DEG;
    const s = screw(0.56, ROTOR_Z1, ROTOR_Z1 + 0.15, 25 + 47 * i, [1.2 * Math.cos(a), 1.2 * Math.sin(a)]);
    polished.push(s.head); shadow.push(s.floor);
  }
  const j = jewel([0, 0], 0.24, ROTOR_Z1 + 0.13);
  polished.push(j.setting);
  g.add(mesh(join(polished), M.polished, 'rotor-polished'));
  g.add(mesh(join([...shadow, under]), M.rehaut, 'rotor-recesses'));
  g.add(mesh(j.stone, new THREE.MeshPhysicalMaterial({ color: 0xa3123f, metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05 }), 'rotor-jewel'));
  return g;
}

export async function buildBack({ M, F, renderer, frozen, report }) {
  void F; void renderer;
  await document.fonts.load('500 40px Jost');
  await document.fonts.load('600 40px Jost');
  if (!document.fonts.check('500 40px Jost')) report.warnings.push('back: Jost is not loaded, the engraving fell back to another face');
  const aniso = M.maxAniso;
  const group = new THREE.Group();
  group.name = 'back';

  group.add(steel(M, aniso));
  group.add(works(M, aniso));
  const swing = rotor(M, aniso);
  swing.rotation.z = MOVE_TURN + ROTOR_REST;
  group.add(swing);

  const glass = new THREE.CircleGeometry(D.backGlassR, 180);
  glass.translate(0, 0, GLASS);
  const pane = mesh(glass, M.crystal, 'back-glass');
  pane.renderOrder = 20;
  group.add(pane);

  let count = 0;
  group.traverse(o => { if (o.isMesh) count += triangles(o.geometry); });
  report.back = { triangles: Math.round(count) };

  // seen from behind, 3 o'clock is on the left: a half turn about the 12-6 axis puts the lettering right
  group.rotation.y = Math.PI;

  // the rotor sways a few degrees about its rest; a frozen watch keeps it still
  let t = 0;
  const tick = (date, dt) => {
    if (frozen) return;
    t += dt;
    swing.rotation.z = MOVE_TURN + ROTOR_REST + 0.09 * Math.sin(t * 0.8);
  };
  return { group, tick };
}
