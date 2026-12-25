// The three hands. Hour and minute: a finely brushed flat top between polished slopes, widest just behind the centre, with a
// short tail that narrows again; the hour hand has a sunk grained strip down its middle. The seconds hand is a slim rounded
// needle with a tail that widens to a slanting cut. The two long ones bend down a little towards the ring, as the maker's do.
// Boss of the seconds hand: SLGB009 a polished cap in a blue ring; SLGH031 blue with a small steel tube; the green and the
// black one all steel. Shapes read off the maker's front pictures (15.7 px/mm) and the SLGB009's three-quarter one.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { Facets } from '../gs-lake-suwa/facets.js';
import { D, HANDS as H } from './dims.js';

// NOT IN DIMS: [y, half width, width of the slope there], tail to tip. [R] front pictures of the SLGB009 and SLGH031
const HOUR = [[-H.hour.tail, 0.385, 0.05], [-0.2, 1.42, 0.2], [H.hour.tip, H.hour.tipW / 2, 0.17]];
const MINUTE = [[-H.minute.tail, 0.2, 0.05], [-1.03, 0.787, 0.19], [H.minute.tip, H.minute.tipW / 2, 0.15]];
const STRIP = [0.12, 0.05];                   // [R], [E] half width and depth of the hour hand's strip
const THICK = 0.2, FALL = 0.13;               // [E] a hand's body, and how far its slopes come down
const BEND = 0.2, BEND_FROM = 8;              // [R] caseside: the two long tips hang about this much
const RING = 0.56, CAP = 0.37, TUBE = 0.22;   // [R] seconds hand's boss, SLGB009's cap, SLGH031's tube

const sag = (y, tip) => (y <= BEND_FROM ? 0 : -BEND * ((y - BEND_FROM) / (tip - BEND_FROM)) ** 2);
/** The stations with more between them where the hand bends. */
const stations = (rows, bent) => {
  const out = [];
  rows.forEach((a, i) => {
    out.push(a);
    const b = rows[i + 1], n = bent && b && b[0] > BEND_FROM ? 14 : 1;
    if (b) for (let k = 1; k < n; k++) out.push(a.map((v, j) => v + (b[j] - v) * k / n));
  });
  return out;
};

function blade(rows, top, { bent = false, strip = null } = {}) {
  const slopes = new Facets(), face = new Facets(), grain = new Facets(), tip = rows[rows.length - 1][0];
  const st = stations(rows, bent).map(([y, w, b]) => {
    const z = top;
    return { y, w, f: w - b, z, foot: z - FALL * Math.min(1, b / 0.15), under: z - THICK };
  });
  const c = strip ? strip[0] : 0, d = strip ? strip[1] : 0;
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i], b = st[i + 1];
    for (const s of [1, -1]) {
      face.face([[s * c, a.y, a.z], [s * c, b.y, b.z], [s * b.f, b.y, b.z], [s * a.f, a.y, a.z]], [0, 0, 1]);
      slopes.face([[s * a.w, a.y, a.foot], [s * b.w, b.y, b.foot], [s * b.f, b.y, b.z], [s * a.f, a.y, a.z]], [s, 0, 0.5]);
      slopes.face([[s * a.w, a.y, a.under], [s * b.w, b.y, b.under], [s * b.w, b.y, b.foot], [s * a.w, a.y, a.foot]], [s, 0, 0]);
      if (c) slopes.face([[s * c, a.y, a.z], [s * c, b.y, b.z], [s * c, b.y, b.z - d], [s * c, a.y, a.z - d]], [-s, 0, 0]);
    }
    if (c) grain.face([[-c, a.y, a.z - d], [c, a.y, a.z - d], [c, b.y, b.z - d], [-c, b.y, b.z - d]], [0, 0, 1]);
    slopes.face([[-a.w, a.y, a.under], [a.w, a.y, a.under], [b.w, b.y, b.under], [-b.w, b.y, b.under]], [0, 0, -1]);
  }
  for (const [e, s] of [[st[0], -1], [st[st.length - 1], 1]]) for (const q of [1, -1]) {
    if (c) slopes.face([[0, e.y, e.under], [q * c, e.y, e.under], [q * c, e.y, e.z - d], [0, e.y, e.z - d]], [0, s, 0]);
    slopes.face([[q * c, e.y, e.under], [q * e.w, e.y, e.under], [q * e.w, e.y, e.foot], [q * e.f, e.y, e.z], [q * c, e.y, e.z]], [0, s, 0]);
  }
  // bent once the faces know which way they look, so the slope along the bend is one mirror and not a row of small ones
  const bend = (g) => { const p = g.attributes.position; if (bent) for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + sag(p.getY(i), tip)); return g; };
  return { slopes: bend(slopes.geometry()), face: bend(face.geometry()), grain: c ? grain.geometry() : null };
}

/** Needle and tail in one: a flattened round, its top flat in the middle, its sides rounded off. */
function needle([z0, z1]) {
  const S = H.seconds, tip = S.tip, h = z1 - z0;
  const sect = [[-1, 0], [-1, 0.4], [-0.86, 0.75], [-0.55, 0.95], [0, 1], [0.55, 0.95], [0.86, 0.75], [1, 0.4], [1, 0]];
  const st = [[-S.tail, S.tailW / 2, 1, 0.16], [-0.4, 0.16, 1, 0], [0, 0.15, 1, 0], [BEND_FROM, 0.105, 0.95, 0]];
  for (let k = 1; k <= 12; k++) { const t = k / 12; st.push([BEND_FROM + (tip - BEND_FROM) * t, 0.105 + (0.05 - 0.105) * t, 0.95 - 0.4 * t, 0]); }
  const P = [], N = [], U = [];
  // a: a station, k: a point of the section; the tail's end is cut on the slant by its fourth number
  const at = ([y, w, u, slant], k) => [sect[k][0] * w, y + slant * sect[k][0], z0 + sag(y, tip) + sect[k][1] * h * u];
  const normal = (w, k) => {                 // round about the hand, so that it shows one soft line of light
    if (k === 0) return [-1, 0, 0]; if (k === sect.length - 1) return [1, 0, 0];
    const a = sect[k - 1], b = sect[k + 1], n = [-(b[1] - a[1]) * h, (b[0] - a[0]) * w], l = Math.hypot(...n);
    return [n[0] / l, 0, n[1] / l];
  };
  const put = (p, n) => { P.push(...p); N.push(...n); U.push(p[1] / 4, p[0] / 4); };
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i], b = st[i + 1];
    for (let k = 0; k + 1 < sect.length; k++) {
      const q = [[a, k], [a, k + 1], [b, k + 1], [a, k], [b, k + 1], [b, k]];
      for (const [s, j] of q) put(at(s, j), normal(s[1], j));
    }
    for (const [s, j] of [[a, 0], [b, 0], [b, 8], [a, 0], [b, 8], [a, 8]]) put(at(s, j), [0, 0, -1]);
  }
  for (const [s, dir] of [[st[0], -1], [st[st.length - 1], 1]]) for (let k = 1; k + 1 < sect.length; k++) {
    for (const j of dir < 0 ? [0, k + 1, k] : [0, k, k + 1]) put(at(s, j), [0, dir, 0]);
  }
  const g = new THREE.BufferGeometry();
  // the faces above run anticlockwise seen from outside only when wound this way round
  for (let i = 0; i < P.length; i += 9) {
    const e = (o) => [P[i + o] - P[i], P[i + o + 1] - P[i + 1], P[i + o + 2] - P[i + 2]], a = e(3), b = e(6);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (n[0] * N[i] + n[1] * N[i + 1] + n[2] * N[i + 2] < 0) for (const [A, w] of [[P, 3], [N, 3], [U, 2]]) { const o = i / 3 * w; for (let j = 0; j < w; j++) [A[o + w + j], A[o + 2 * w + j]] = [A[o + 2 * w + j], A[o + w + j]]; }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

const plain = (g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
const all = (...g) => merge(g.map(plain));

export async function buildHands({ M, F, look }) {
  const strip = M.satin.clone(); strip.name = 'grained strip'; strip.color.multiplyScalar(0.55);   // [R] darker than the brushed tops from every side
  const { cut, top: brushed } = F.silver(look.tone === 'white' ? 'white' : 'dark');
  const group = new THREE.Group(), hands = {}, made = [], blue = look.seconds === 'blue', spring = look.cal === '9RB2';
  const hand = (name, parts) => {
    const g = new THREE.Group();
    g.name = name;
    for (const [geo, mat, label] of parts) { if (!geo) continue; const m = new THREE.Mesh(geo, mat); m.name = `${name}, ${label}`; m.castShadow = m.receiveShadow = true; g.add(m); made.push(geo); }
    group.add(g); hands[name] = g;
  };
  const ht = D.hourZ[1], mt = D.minuteZ[1], [s0, s1] = D.secondsZ, top = D.capTop;
  const hour = blade(HOUR, ht, { strip: STRIP }), minute = blade(MINUTE, mt, { bent: true });
  // each hand carries its own pipe, so nothing under the centre is open
  const hourPipe = lathe([[[0.95, D.dialZ - 0.05], [0.95, ht - THICK]]], { segs: 48 });
  const minutePipe = lathe([[[0.62, ht - 0.02], [0.62, mt - THICK]]], { segs: 40 });
  hand('hour', [[hour.face, brushed, 'brushed top'], [all(hour.slopes, hourPipe), cut, 'polished slopes'], [hour.grain, strip, 'grained strip']]);
  hand('minute', [[minute.face, brushed, 'brushed top'], [all(minute.slopes, minutePipe), cut, 'polished slopes']]);

  const b1 = s1 + 0.1, inner = spring ? CAP : blue ? TUBE : 0.43;     // top of the ring round the boss
  const boss = lathe([[[RING, s0 - 0.02], [RING, b1 - 0.05]], [[RING, b1 - 0.05], [RING - 0.06, b1]], [[RING - 0.06, b1], [inner, b1]], [[0.2, s0 - 0.02], [RING, s0 - 0.02]]], { segs: 56 });
  const post = lathe([[[0.34, mt - 0.05], [0.34, s0]]], { segs: 32 });
  const parts = [], dome = (r, z0, z1) => { const row = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI / 2; row.push([r * Math.cos(a), z0 + (z1 - z0) * Math.sin(a)]); } row[10][0] = 0; return lathe([row], { segs: 48 }); };
  let steel = [post];
  if (spring) parts.push([dome(CAP, b1 - 0.01, top), F.cap, 'cap']);
  else if (blue) {                                                     // a tube with its end open
    steel.push(lathe([[[TUBE, b1 - 0.02], [TUBE, b1 + 0.05]], [[TUBE, b1 + 0.05], [0.12, b1 + 0.05]]], { segs: 32 }));
    parts.push([plain(new THREE.CircleGeometry(0.125, 24).translate(0, 0, b1 + 0.02)), M.dark, 'end of the tube']);
  } else {
    steel.push(lathe([[[0.43, b1 - 0.02], [0.43, b1 + 0.06]], [[0.43, b1 + 0.06], [0.39, b1 + 0.09]]], { segs: 48 }));
    parts.push([plain(new THREE.CircleGeometry(0.39, 48).translate(0, 0, b1 + 0.09)), M.satin, 'cap']);
  }
  const body = all(needle([s0, s1]), boss);
  if (blue) parts.push([body, F.bluedHand, 'blued steel']); else steel.push(body);
  hand('seconds', [...parts, [all(...steel), cut, 'polished steel']]);

  return {
    group,
    tick(date) {
      const ms = date.getMilliseconds(), s = date.getSeconds() + (spring ? ms : Math.floor(ms / 100) * 100) / 1000;   // glides, or ten steps a second
      const mi = date.getMinutes() + s / 60, ho = date.getHours() % 12 + mi / 60;
      hands.seconds.rotation.z = -s * Math.PI / 30; hands.minute.rotation.z = -mi * Math.PI / 30; hands.hour.rotation.z = -ho * Math.PI / 6;
    },
    dispose() { for (const g of made) g.dispose(); strip.dispose(); },
  };
}
