// Three thin hands of tempered blue steel. Each is a slim bar with a ridge down its middle, so that its two slopes answer the light
// separately (the macro of ref. 234 shows one light and one dark side and a thin line between), pointed at the end; round stepped hubs;
// a plain steel pin through the middle ones and a small steel tube in the seconds hand.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';

const BEAT = 6;            // 21,600 an hour: six steps a second [P]
const RIDGE = 0.03;        // half width of the rounded line where the two slopes meet [E]

/** A ridged bar along +Y. rows: [y, half width] from one end to the other; it stands from z0 to z0 + t at the ridge. */
function bar(rows, z0, t) {
  const strips = [], low = z0 + t * 0.42;
  const section = ([y, w]) => {
    const h = Math.min(1, w / 0.12), top = low + (z0 + t - low) * h, r = Math.min(RIDGE, w * 0.3);      // the ridge comes down as the point narrows
    return [[-w, y, z0], [-w, y, low], [-r, y, top - 0.006 * h], [0, y, top], [r, y, top - 0.006 * h], [w, y, low], [w, y, z0]];
  };
  const S = rows.map(section);
  for (let k = 0; k < 6; k++) {
    const P = [], I = []; S.forEach((s) => P.push(...s[k], ...s[k + 1]));
    for (let i = 0; i < S.length - 1; i++) { const a = 2 * i; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); strips.push(g);
  }
  // blunt ends
  for (const [s, up] of [[S[0], false], [S[S.length - 1], true]]) {
    const P = s.flat(), I = []; for (let k = 1; k < 6; k++) I.push(...(up ? [0, k, k + 1] : [0, k + 1, k]));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); strips.push(g);
  }
  const g = merge(strips), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[2 * i] = p.getX(i) / 9; uv[2 * i + 1] = p.getY(i) / 9; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** A round boss from z0 to z1 with a rolled edge of radius e and a bore, its top falling by `dish` towards the bore. */
function boss(r, bore, z0, z1, e = 0.07, dish = 0) {
  const roll = Array.from({ length: 8 }, (_, i) => { const a = i / 7 * Math.PI / 2; return [r - e + e * Math.cos(a), z1 - e + e * Math.sin(a)]; });
  return lathe([[[r, z0], ...roll], [[r - e, z1], [bore, z1 - dish]], [[bore, z1 - dish], [bore, z0]], [[bore, z0], [r, z0]]], { segs: 72 });
}

export function buildHands({ F, D }) {
  const group = new THREE.Group(); group.name = 'hands';
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
  const make = (name, parts, y = 0) => { const g = new THREE.Group(); g.name = name; g.position.y = y; for (const p of parts) g.add(p); group.add(g); return g; };
  const long = (len, w) => [[0.5, w / 2], [len - D.point, w / 2], [len - D.point * 0.35, w * 0.2], [len, 0.008]];

  const hz = D.hourZ, mz = D.minuteZ, sz = D.smallZ, end = D.dialTop + D.pinTop;
  const hour = make('hour', [mesh(merge([bar(long(D.hourLen, D.hourWide), hz, D.hourT)]), F.hand, 'hour hand'), mesh(boss(D.hourHub, D.pinR, hz - 0.03, hz + D.hourT + 0.08), F.hand, 'hour hub')]);
  const minute = make('minute', [
    mesh(bar(long(D.minuteLen, D.minuteWide), mz, D.minuteT), F.hand, 'minute hand'),
    mesh(boss(D.minuteHub, D.pinR, mz - 0.03, mz + D.minuteT + 0.05), F.hand, 'minute hub'),
    mesh(boss(D.minuteHub - 0.2, D.pinR, mz + D.minuteT, mz + D.minuteT + 0.12, 0.05), F.handEdge, 'minute collar'),
  ]);
  const w = D.smallWide / 2;
  const seconds = make('seconds', [
    mesh(bar([[-D.smallTail, w], [D.smallLen - 0.12, w * 0.8], [D.smallLen, w * 0.55]], sz, D.smallT), F.hand, 'seconds hand'),
    mesh(boss(D.smallHub, D.smallPin, sz - 0.02, sz + D.smallT + 0.05, 0.05), F.hand, 'seconds hub'),
    mesh(lathe([[[D.smallPin, sz], [D.smallPin, sz + D.smallT + 0.06], [D.smallPin - 0.03, sz + D.smallT + 0.09], [0.1, sz + D.smallT + 0.09]]], { segs: 40 }), F.pin, 'seconds pin'),
    mesh(lathe([[[0.1, sz + D.smallT + 0.09], [0.1, sz + 0.02], [0, sz + 0.02]]], { segs: 32 }), F.dark, 'seconds pin hole'),
  ], D.subY);
  // the middle pin: a steel plug with a softly domed, polished end
  const r = D.pinR, dome = []; for (let i = 0; i <= 8; i++) { const q = r - 0.04 - (r - 0.04) * i / 8; dome.push([q, end - 0.05 * (q / r) ** 2]); }
  const cap = mesh(lathe([[[r, D.dialTop], [r, end - 0.09], [r - 0.012, end - 0.06], ...dome]], { segs: 56 }), F.pin, 'cap');
  group.add(cap);

  const turn = (g, share) => { g.rotation.z = -2 * Math.PI * share; };
  const tick = (date) => {
    const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT) / BEAT, m = date.getMinutes() + s / 60;
    turn(seconds, s / 60); turn(minute, m / 60); turn(hour, ((date.getHours() % 12) + m / 60) / 12);
  };
  return { group, tick };
}
