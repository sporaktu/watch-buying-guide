// The engraved rehaut and the steel ledge under the crystal's edge. They are the same whatever dial they stand round, so they are
// a part of their own and are built once.
// The rehaut has its true shape, but its shading normals lean towards the viewer: a true mirror that steep would show only the
// dark back of the studio. Its letters are a normal map alone, same steel and same gloss as the ground. A stated trick, as on the
// bezel and the hands: the steel here mirrors a small room of its own, because the kit's studio turns it grey.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, arc } from '../../kit/geo.js';
import { drawCoronet } from './coronet.js';
import { SERIF, serif, cutNormals } from './print.js';

const step = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

/** The part file for one size of the Oyster Perpetual (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  /** An even light grey ahead, with a soft fall from the middle outward that gives the engraving its light and dark. */
  const steelLight = (x, y, z) => {
    const away = Math.acos(THREE.MathUtils.clamp(z, -1, 1)) / DEG, round = Math.atan2(y, x);
    const near = 0.35 - 0.0038 * Math.min(away, 60) + 0.018 * Math.sin(round) + 0.035 * Math.cos(3 * round + 0.6);
    return Math.max(0.01, near + (0.6 - near) * step(62, 92, away) - 0.5 * step(100, 130, away));
  };

  // One letter to a minute, tops outward; nothing from 26 to 34, where the real watch has its serial number.
  const RING = Array.from({ length: 60 }, (_, i) => (i === 0 ? '*' : i <= 25 ? 'ROLEX'[(i - 1) % 5] : i >= 35 ? 'ROLEX'[i % 5] : ' '));
  const CELLS = ' *ROLEX', CELL_W = 256, CELL_H = 210;
  const LEAN = [64, 80];            // degrees up from the dial's plane that the shading normals point, foot and top
  const FLOOR = D.dialZ - 0.22;     // the rehaut runs on below the plate
  /** The engraving as a normal map: one cell to each character, cut with soft edges. */
  function engraving(aniso) {
    const w = CELL_W * CELLS.length, c = document.createElement('canvas');
    c.width = w; c.height = CELL_H;
    const x = c.getContext('2d', { willReadFrequently: true });
    const cellMM = TAU * (D.dialR + D.rehautR) / 2 / 60, tallMM = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ);
    x.fillStyle = '#000'; x.fillRect(0, 0, w, CELL_H); x.fillStyle = '#fff';
    [...CELLS].forEach((ch, i) => {
      if (ch === ' ') return;
      x.save();
      x.translate((i + 0.5) * CELL_W, CELL_H); x.scale(CELL_W / cellMM, -CELL_H / tallMM);
      const cap = 0.72, y0 = (tallMM - cap) / 2;
      if (ch === '*') drawCoronet(x, 0, tallMM / 2, 0.84);
      else { const half = SERIF[ch][0] * cap * 0.44; serif(x, ch, -half, half, y0, cap); }
      x.restore();
    });
    cutNormals(x, w, CELL_H, 34, 2.5);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = aniso;
    return t;
  }
  function rehautGeometry(per = 8, rows = 5) {
    const P = [], N = [], U = [], I = [];
    const dr = D.rehautR - D.dialR, dz = D.rehautZ - D.dialZ;
    for (let m = 0; m < 60; m++) {
      const cell = CELLS.indexOf(RING[m]), base = P.length / 3;
      for (let i = 0; i <= per; i++) {
        const a = (m - 0.5 + i / per) * 6 * DEG, s = Math.sin(a), c = Math.cos(a);
        for (let j = -1; j <= rows; j++) {
          const t = Math.max(0, j / rows), r = D.dialR + dr * t, e = (LEAN[0] + (LEAN[1] - LEAN[0]) * t) * DEG;
          P.push(r * s, r * c, j < 0 ? FLOOR : D.dialZ + dz * t);
          N.push(-Math.cos(e) * s, -Math.cos(e) * c, Math.sin(e));
          U.push((cell + 0.01 + 0.98 * i / per) / CELLS.length, 0.004 + 0.992 * t);
        }
      }
      const n = rows + 2;
      for (let i = 0; i < per; i++) for (let j = 0; j < rows + 1; j++) {
        const a = base + i * n + j, b = a + n;
        I.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    return g;
  }
  /** The rounded lip on top of the rehaut (the thin bright line) and the ledge out to the bezel. */
  function ledgeGeometry() {
    const r = D.rehautR, z = D.rehautZ, lip = 0.045;
    const end = [D.ledgeR, D.ledgeZ], start = [r + 0.13, z + 0.01];
    const sag = 0.032, face = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; face.push([start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t - sag * 4 * t * (1 - t)]); }
    // listed from the outside in: that is anticlockwise for a face that looks up
    return lathe([face.reverse(), [[start[0], start[1]], ...arc(r + lip, z, lip, 20 * DEG, 200 * DEG, 10)]], { segs: 240 });
  }

  function buildRehaut({ M, F }) {
    const group = new THREE.Group(), room = F.room('rehaut', steelLight, 192, 128);
    const add = (g, mat, name) => { const o = new THREE.Mesh(g, mat); o.name = name; o.receiveShadow = true; group.add(o); };
    const steel = F.rehaut.clone(), bright = F.rehaut.clone();
    for (const m of [steel, bright]) { m.color.set(0xf2f2f1); m.envMap = room.texture; m.userData = { ...m.userData, steel: true }; }      // steel: plain steel in the real room (kit/real-room.js)
    steel.envMapIntensity = 1.52; bright.envMapIntensity = 3.3; steel.roughness = 0.26;
    // the stage's lamps are warm, and a point of light on a cut letter sparkles: these two take their light from the room alone
    for (const m of [steel, bright]) m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.0); reflectedLight.directDiffuse = vec3(0.0);');
    };
    steel.normalMap = engraving(M.maxAniso);
    add(rehautGeometry(), steel, 'rehaut');
    add(ledgeGeometry(), bright, 'ledge');
    return { group };
  }

  return { buildRehaut };
};
