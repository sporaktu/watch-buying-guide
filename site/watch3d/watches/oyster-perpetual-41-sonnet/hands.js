// Hands of the Oyster Perpetual 41: two polished Oystersteel batons, a thin seconds hand and the centre cap with its screw.
// Each steel hand is a two-faceted prism (a bright facet on the left of the ridge, a dark one on the right, as the maker's
// picture shows along the whole length); the Chromalight inlay of the hour and minute hands is separate geometry in M.lume,
// 0.02 above the ridge. The seconds hand carries no lume. Hands are drawn pointing to +Y and turned about Z.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { makeRoom } from './room.js';

const THICK = 0.12;        // each hand, underside to ridge (estimate: nothing in the pictures shows it)
const DROP = 0.07;         // how far the two facets fall from the ridge to the hand's edges
const PROUD = 0.02;        // inlay above the ridge
const BEAT = 8;            // calibre 3230: 28,800 beats an hour
const BRIGHT = 1.0, DARKF = 0.2, WALL = 1.0;   // vertex-colour tones of the steel (M.polishedAO multiplies them in)

// Measured on the maker front and the press front (28.0 px/mm and 26.98 px/mm); lengths are dims.js's.
const HOUR = { half: 0.9, tail: 1.2, ridge: 0.3, lume: [1.9, D.hourLen - 1.2], lumeHalf: 0.42, lumeX: -0.3 };
const MINUTE = { half: 0.85, tail: 1.2, ridge: 0.28, lume: [2.6, D.minuteLen - 1.3], lumeHalf: 0.4, lumeX: -0.28 };
// NOT IN DIMS: the tails of the hour and minute hands, 1.2 mm: the owner asked for almost no tail past the pivot, hidden
// under the cap (radius 0.9). The maker front shows stubs that end 85 px and 78 px from the pivot at 28 px/mm (3.1 and
// 2.9 mm), so this is shorter than the picture; it is stated in NOTES. The baton's thickness, the cap's 0.9 radius and the
// screw are from the 6x crop of the cap (disc 1.8 across, screw head about 0.45 across).
const SECONDS = { stations: [[-2.6, 0.4], [-0.1, 0.4], [0.7, 0.3], [D.secondsLen, 0.12]], ridge: 0.3 };

/**
 * A faceted prism along Y: `stations` are [y, half-width], symmetric about x = 0. The ridge sits at x = ridge * half-width,
 * the left facet (bright) falls to the left edge, the right facet (dark) to the right. Flat shaded, vertex-coloured.
 * Returns the geometry; the top ridge is at z1.
 */
function blade(stations, ridge, z0, z1) {
  const P = [], C = [];
  const cz = (z0 + z1) / 2;
  const edgeZ = z1 - DROP;
  const tri = (A, B, Cc, centre, tone) => {
    {
      const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(Cc, A));
      const mid = new THREE.Vector3().add(A).add(B).add(Cc).multiplyScalar(1 / 3).sub(centre);
      const vs = n.dot(mid) >= 0 ? [A, B, Cc] : [A, Cc, B];
      for (const v of vs) { P.push(v.x, v.y, v.z); C.push(tone, tone, tone); }
    }
  };
  const quad = (a, b, c, d, centre, tone) => { tri(a, b, c, centre, tone); tri(a, c, d, centre, tone); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sec = (s) => {
    const [y, w] = s, rx = ridge * w;
    return [V(-w, y, z0), V(-w, y, edgeZ), V(rx, y, z1), V(w, y, edgeZ), V(w, y, z0)];
  };
  for (let i = 0; i + 1 < stations.length; i++) {
    const a = sec(stations[i]), b = sec(stations[i + 1]);
    const centre = V(0, (stations[i][0] + stations[i + 1][0]) / 2, cz);
    quad(a[0], b[0], b[1], a[1], centre, WALL);        // left wall
    quad(a[1], b[1], b[2], a[2], centre, BRIGHT);      // bright facet
    quad(a[2], b[2], b[3], a[3], centre, DARKF);       // dark facet
    quad(a[3], b[3], b[4], a[4], centre, WALL);        // right wall
    quad(a[4], b[4], b[0], a[0], centre, WALL);        // underside
  }
  const cap = (s, y2) => {   // an end face
    const e = sec(s), centre = V(0, y2, cz);
    quad(e[0], e[1], e[2], e[4], centre, 0.7);
    tri(e[4], e[2], e[3], centre, 0.7);
  };
  cap(stations[0], stations[1][0]);
  cap(stations[stations.length - 1], stations[stations.length - 2][0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();    // not indexed, so every face keeps its own normal
  return g;
}

/** The inlay: a flat strip, its sides sunk into the steel, its top PROUD above the ridge. */
function inlay(x, half, y0, y1, ridgeZ) {
  const t = ridgeZ + PROUD, b = ridgeZ - DROP - 0.02;
  const g = new THREE.BoxGeometry(half * 2, y1 - y0, t - b);
  g.translate(x, (y0 + y1) / 2, (t + b) / 2);
  return g.toNonIndexed();
}

const mesh = (geo, mat, name, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
};

function baton(M, spec, len, topZ, name) {
  const g = new THREE.Group();
  g.name = name;
  const z1 = topZ, z0 = z1 - THICK;
  g.add(mesh(blade([[-spec.tail, spec.half], [len, spec.half]], spec.ridge / spec.half, z0, z1), M.polishedAO, name + ' steel'));
  g.add(mesh(inlay(spec.lumeX, spec.lumeHalf, spec.lume[0], spec.lume[1], z1), M.lume, name + ' lume', false));
  return g;
}

function secondsHand(M) {
  const g = new THREE.Group();
  g.name = 'seconds';
  const z1 = D.secondsZ;
  g.add(mesh(blade(SECONDS.stations, SECONDS.ridge / 0.3, z1 - THICK, z1), M.polishedAO, 'seconds steel'));
  return g;
}

/** The pivot: a post from the dial up through the hands, and the polished cap (diameter 1.8) with its screw. */
function centreCap(M) {
  const top = D.capZ, R = 0.9;
  const post = lathe([[[0.5, D.dialZ + 0.1], [0.5, D.secondsZ - 0.1]]], { segs: 32 });
  const body = lathe([
    [[R, D.secondsZ - 0.06], [R, top - 0.2]],
    [[R, top - 0.2], [R - 0.05, top - 0.12], [R - 0.2, top - 0.055], [0.3, top - 0.02]],
    [[0.3, top - 0.02], [0.27, top - 0.012], [0.25, top - 0.002]],
    [[0.25, top - 0.002], [0.25, top], [0.07, top], [0.0, top - 0.04]],
  ], { segs: 48 });
  for (const gm of [post, body]) {
    const pos = gm.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getY(i)), z = pos.getZ(i);
      const dark = (r < 0.08 && z > top - 0.06) ? 0.05 : (r < 0.3 && z > top - 0.03) ? 0.8 : (gm === post ? 0.5 : 1.0);
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = dark;
    }
    gm.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const g = new THREE.Group();
  g.name = 'cap';
  g.add(mesh(merge([post.index ? post.toNonIndexed() : post, body.index ? body.toNonIndexed() : body]), M.polishedAO, 'cap steel'));
  return g;
}

export function buildHands({ M, F, renderer, frozen = false, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  // Hand steel: the kit's polished steel with a little roughness, so a facet turned from the lamps shows grey, not black.
  const steel = M.polishedAO.clone();
  steel.roughness = 0.22; steel.envMapIntensity = (steel.envMapIntensity ?? 1) * 1.6;
  steel.color.multiplyScalar(1.1);
  // Its own bright room, so a facet or a wall turned from the lamps still shows bright steel, not a black outline.
  const room = renderer ? makeRoom(renderer) : null;
  if (room) { steel.envMap = room.texture; steel.envMapIntensity = 0.75; }
  M = { ...M, polishedAO: steel };
  const hour = baton(M, HOUR, D.hourLen, D.hourZ, 'hour');
  const minute = baton(M, MINUTE, D.minuteLen, D.minuteZ, 'minute');
  const seconds = secondsHand(M);
  const cap = centreCap(M);
  group.add(hour, minute, seconds, cap);

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };

  /** Local time of `date`: the hour hand creeps with the minutes, the seconds hand steps eight times a second. */
  function tick(date) {
    const s = date.getSeconds() + date.getMilliseconds() / 1000;
    const m = date.getMinutes();
    turn(hour, (date.getHours() % 12) * 30 + m * 0.5 + s / 120);
    turn(minute, m * 6 + s * 0.1);
    turn(seconds, Math.floor(s * BEAT + 1e-6) / BEAT * 6);
  }
  tick(new Date());

  const dispose = () => { steel.dispose(); if (room) room.dispose(); group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); };
  void F; void renderer; void frozen; void report;
  return { group, tick, dispose };
}
