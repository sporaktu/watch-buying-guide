// Case back of the Ranger 39: solid, screwed in. From the case inward: a short wall going up into the case, a narrow
// plain dark lip, the coin edge (the whole sloping wall: flat satin teeth with a sharp V between each pair), the flat
// field with the lettering cut into it and a fine engraved circle, and a plain straight-brushed centre.
// Lettering clockwise, tops to the edge: shield, TUDOR GENEVE, shield, CALIBRE MANUFACTURE, twice. Nothing else.
//
// Built facing +Z inside a group turned half a turn about Y, so text drawn the normal way reads right from behind.
// Heights h here are therefore h = -z, and angles are degrees clockwise from 12 as seen from behind.
import * as THREE from '../../vendor/three.module.js';
import { satinLight } from './finish.js';
import { DEG, BRUSH_TILE, lathe, rng } from '../../kit/geo.js';
import { drawShield, drawArcText, textWidth, SHIELD_W } from './emblem.js';

export default (size) => {
  const { D, own } = size;

  // NOT IN DIMS: every figure here. [R] read off Fratello's 36 mm back, as ratios to the engraved circle; [E] estimate.
  const BACK = own('back', 'BACK', {
    cap: 0.95,                                        // [E] the lead's test setting; capitals; backTextR0..R1 is the band they are centred in
    pen: { v: 0.12, h: 0.08, gap: 0.2 },              // [E] the lead's test setting, in capitals
    shieldH: 1.18,                                    // [R]
    lineR: D.backLineR + 0.01, lineW: 0.085,          // [R] the engraved circle
    lipH: 0.2,                                        // [R] the plain lip under the case, from the 39's side picture
    groove: { top: 0.13, foot: 0.24, depth: 0.22 },   // [E] width of a V at the lip and at the field, and its depth
    cut: 0.06,                                        // [E] depth of the engraving
    grainDeg: 12,                                     // [E] the centre's brushing, from 3 to 9 o'clock
    // Worn & Wound's picture of the 39 has the shield between "...FACTURE" and "TUDOR..." toward the crown, which is
    // 270 here: that puts TUDOR GENEVE's middle at 306 and 126.
    words: [['CALIBRE MANUFACTURE', 36], ['TUDOR GENEVE', 126], ['CALIBRE MANUFACTURE', 216], ['TUDOR GENEVE', 306]],
  });

  const TOP = -D.backZ;                               // h of the flat field, the part nearest the wrist
  const FEET = (D.backTextR0 + D.backTextR1 - BACK.cap) / 2;
  const MID = FEET + BACK.cap / 2;
  const SEGS = 4 * D.backTeeth;                            // round the back; 4 to a tooth, so neighbouring meshes share points
  const PHASE = -9;                                   // deg: where the first tooth and the first map quarter begin
  const R_IN = D.backLineR - 0.04;                    // centre disc | lettered ring
  const R_RING = D.backEdgeR - BACK.groove.depth;     // the field's circle at the foot of the sawtooth
  const at = (r, deg, h) => [r * Math.sin(deg * DEG), r * Math.cos(deg * DEG), h];

  /** The four shields stand midway between the end of one run of words and the start of the next. */
  function layout() {
    const half = BACK.words.map(([s]) => textWidth('slab', s, BACK.pen) * BACK.cap / 2 / MID / DEG);
    let clear = Infinity;
    const shields = BACK.words.map(([, deg], i) => {
      const j = (i + 1) % 4, from = deg + half[i], to = BACK.words[j][1] + (j ? 0 : 360) - half[j];
      clear = Math.min(clear, ((to - from) * DEG * MID - SHIELD_W * BACK.shieldH) / 2);
      return ((from + to) / 2) % 360;
    });
    return { shields, clear };
  }

  // The ring's two maps. The layout repeats after half a turn, so two quarters are drawn, each turned to lie across the
  // top of its own half of the canvas, and every quarter of the ring reads one of them: about 100 pixels a millimetre.
  function ringMaps(renderer, shields) {
    const W = Math.min(2048, renderer.capabilities.maxTextureSize);
    const xMax = D.backEdgeR * Math.SQRT1_2 + 0.15, yTop = D.backEdgeR + 0.05, yLow = R_IN * Math.SQRT1_2 - 0.1;
    const k = W / (2 * xMax), tileH = Math.ceil((yTop - yLow) * k), H = tileH * 2, n = W * H;
    const canvas = () => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      return [c, c.getContext('2d', { willReadFrequently: true })];
    };

    const [, x] = canvas();
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.fillStyle = x.strokeStyle = '#fff';
    for (let t = 0; t < 2; t++) {
      const turn = BACK.words[t][1];
      x.save();
      x.beginPath(); x.rect(0, t * tileH, W, tileH); x.clip();
      x.setTransform(k, 0, 0, -k, W / 2, t * tileH + yTop * k); // millimetres, +y up
      x.lineWidth = BACK.lineW;
      x.beginPath(); x.arc(0, 0, BACK.lineR, 0, Math.PI * 2); x.stroke();
      for (const [str, deg] of BACK.words) drawArcText(x, 'slab', str, FEET, deg - turn, BACK.cap, BACK.pen);
      for (const deg of shields) {
        const a = (deg - turn) * DEG;
        x.save();
        x.translate(MID * Math.sin(a), MID * Math.cos(a));
        x.rotate(-a);
        drawShield(x, BACK.shieldH, 0, 0, 0.012);
        x.restore();
      }
      x.restore();
    }

    const src = x.getImageData(0, 0, W, H).data;
    const blur = (from, R) => { // box blur across, then down
      const mid = new Float32Array(n), out = new Float32Array(n);
      const pass = (a, b, len, lines, step, stride) => {
        for (let l = 0; l < lines; l++) {
          const o = l * stride, get = (i) => a[o + Math.min(len - 1, Math.max(0, i)) * step];
          let sum = 0;
          for (let i = -R; i <= R; i++) sum += get(i);
          for (let i = 0; i < len; i++) { b[o + i * step] = sum / (2 * R + 1); sum += get(i + R + 1) - get(i - R); }
        }
      };
      pass(from, mid, W, H, 1, W);
      pass(mid, out, H, W, W, 1);
      return out;
    };
    const mask = new Float32Array(n), noise = new Float32Array(n), rand = rng(79950);
    for (let i = 0; i < n; i++) { mask[i] = src[i * 4] / 255; noise[i] = rand() - 0.5; }
    const cut = blur(mask, 2), grain = blur(noise, 1);
    // Heights in mm: the cut, and a fine even satin with no direction, unlike the turned step and the brushed centre.
    const height = new Float32Array(n);
    for (let i = 0; i < n; i++) height[i] = -BACK.cut * cut[i] + grain[i] * 0.0042 * (1 - cut[i]);

    const [colC, col] = canvas(), [nrmC, nrm] = canvas();
    const C = col.createImageData(W, H), N = nrm.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let i = 0; i < W; i++) {
        const p = y * W + i, q = p * 4;
        const du = (height[y * W + Math.min(W - 1, i + 1)] - height[y * W + Math.max(0, i - 1)]) * k / 2;
        const dv = (height[Math.max(0, y - 1) * W + i] - height[Math.min(H - 1, y + 1) * W + i]) * k / 2;
        const l = Math.hypot(du, dv, 1);
        N.data[q] = (0.5 - du / l / 2) * 255; N.data[q + 1] = (0.5 - dv / l / 2) * 255; N.data[q + 2] = (0.5 + 0.5 / l) * 255;
        // the floor of a cut is dark; its walls keep their light, so the edge that faces a lamp shines
        const m = cut[p], grey = (248 + grain[p] * 30) * (1 - 0.74 * m * (2 - m) * m);
        C.data[q] = C.data[q + 1] = C.data[q + 2] = grey;
        C.data[q + 3] = N.data[q + 3] = 255;
      }
    }
    col.putImageData(C, 0, 0);
    nrm.putImageData(N, 0, 0);

    const texture = (c, srgb) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    };
    // uv of the point at radius r, `rel` degrees from the middle of quarter t
    const uv = (r, rel, t) => {
      const lx = r * Math.sin(rel * DEG), ly = r * Math.cos(rel * DEG);
      return [0.5 + lx * k / W, 1 - (t * tileH + (yTop - ly) * k) / H];
    };
    return { map: texture(colC, true), normalMap: texture(nrmC, false), uv, size: [W, H], pxPerMm: k };
  }

  const geometry = (pos, nor, uv, extra = null) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (extra) g.setAttribute('color', new THREE.Float32BufferAttribute(extra, 3));
    return g;
  };

  /** The flat lettered ring, in four quarters that share the two drawn ones. */
  function ringGeo(maps) {
    const pos = [], nor = [], uvs = [], idx = [], per = SEGS / 4;
    for (let q = 0; q < 4; q++) {
      const base = pos.length / 3;
      for (let j = 0; j <= per; j++) {
        const rel = -45 + j * 360 / SEGS, deg = BACK.words[0][1] + q * 90 + rel;
        for (const r of [R_IN, R_RING]) {
          pos.push(...at(r, deg, TOP)); nor.push(0, 0, 1); uvs.push(...maps.uv(r, rel, q % 2));
        }
      }
      for (let j = 0; j < per; j++) {
        const a = base + j * 2; // inner, outer, next inner, next outer
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    // the sawtooth: between the V grooves the field runs on out to backEdgeR
    const pitch = 360 / D.backTeeth, gB = BACK.groove.foot / 2 / D.backEdgeR / DEG;
    for (let k = 0; k < D.backTeeth; k++) {
      const a0 = PHASE + k * pitch, q = Math.floor((((a0 + pitch / 2 - PHASE) % 360) + 360) % 360 / 90);
      const base = pos.length / 3;
      for (const [r, deg] of [...[0, 1, 2, 3, 4].map((j) => [R_RING, a0 + j * pitch / 4]), [D.backEdgeR, a0 + gB], [D.backEdgeR, a0 + pitch - gB]]) {
        const rel = ((deg - BACK.words[0][1] - q * 90) % 360 + 540) % 360 - 180;
        pos.push(...at(r, deg, TOP)); nor.push(0, 0, 1); uvs.push(...maps.uv(r, rel, q % 2));
      }
      for (const t of [[0, 1, 5], [1, 2, 5], [5, 2, 6], [2, 3, 6], [3, 4, 6]]) idx.push(...t.map((v) => base + v));
    }
    const g = geometry(pos, nor, uvs);
    g.setIndex(idx);
    return g;
  }

  /**
   * The coin edge: flat lands on a straight cone from backR at the lip to backEdgeR at the field, parted by V grooves
   * that run its whole height. The sawtooth they leave in the field's edge is ringGeo's. Flat facets.
   */
  function coinGeo() {
    const pos = [], nor = [], uvs = [], col = [];
    const P = (r, deg, h, shade) => ({ p: at(r, deg, h), uv: [deg * DEG * D.backEdgeR / BRUSH_TILE, (r + h) / BRUSH_TILE], shade });
    const tri = (a, b, c) => { // every face here looks toward the wrist, at least a little
      const u = b.p.map((v, i) => v - a.p[i]), w = c.p.map((v, i) => v - a.p[i]);
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (n[2] < 0) { [b, c] = [c, b]; n = n.map((v) => -v); }
      const l = Math.hypot(...n);
      for (const q of [a, b, c]) { pos.push(...q.p); nor.push(n[0] / l, n[1] / l, n[2] / l); uvs.push(...q.uv); col.push(q.shade, q.shade, q.shade); }
    };
    const { top, foot, depth } = BACK.groove, pitch = 360 / D.backTeeth;
    const gT = top / 2 / D.backR / DEG, gB = foot / 2 / D.backEdgeR / DEG; // half a groove, in degrees
    for (let k = 0; k < D.backTeeth; k++) {
      const a0 = PHASE + k * pitch, ac = a0 + pitch / 2, a1 = a0 + pitch;
      const T0 = P(D.backR, a0 + gT, BACK.lipH, 0.95), T1 = P(D.backR, a1 - gT, BACK.lipH, 0.95);
      const B0 = P(D.backEdgeR, a0 + gB, TOP, 0.95), B1 = P(D.backEdgeR, a1 - gB, TOP, 0.95);
      tri(T0, T1, B1); tri(T0, B1, B0);
      // the V after this land: two dark flanks down to its floor, and the little end it has against the lip
      const [t1, b1] = [P(D.backR, a1 - gT, BACK.lipH, 0.12), P(D.backEdgeR, a1 - gB, TOP, 0.12)];
      const [t2, b2] = [P(D.backR, a1 + gT, BACK.lipH, 0.12), P(D.backEdgeR, a1 + gB, TOP, 0.12)];
      const [tf, bf] = [P(D.backR - depth, a1, BACK.lipH, 0.05), P(D.backEdgeR - depth, a1, TOP, 0.05)];
      tri(t1, tf, bf); tri(t1, bf, b1); tri(tf, t2, b2); tri(tf, b2, bf);
      tri(t1, t2, tf);
    }
    return geometry(pos, nor, uvs, col);
  }

  async function buildBack({ M, renderer, report }) {
    const group = new THREE.Group();
    group.name = 'back';
    const face = new THREE.Group();
    face.name = 'back, facing the wrist';
    face.rotation.y = Math.PI;
    group.add(face);

    // The wall, 0.3 up into the case, and the plain lip below the case's face. Dark, so it reads as a shadow line.
    const lipGeo = lathe([[[D.backR, -0.3], [D.backR, BACK.lipH]]], { segs: SEGS });
    lipGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(lipGeo.attributes.position.count * 3).fill(0.4), 3));

    const centreGeo = new THREE.CircleGeometry(R_IN, SEGS);
    const p = centreGeo.attributes.position, t = centreGeo.attributes.uv;
    // seen from behind: +x right, +y up
    const c = Math.cos(BACK.grainDeg * DEG), s = Math.sin(BACK.grainDeg * DEG);
    for (let i = 0; i < p.count; i++) t.setXY(i, (p.getX(i) * c + p.getY(i) * s) / BRUSH_TILE, (p.getY(i) * c - p.getX(i) * s) / BRUSH_TILE);
    centreGeo.translate(0, 0, TOP);

    const { shields, clear } = layout();
    const maps = ringMaps(renderer, shields);
    const ring = satinLight(M.satin.clone());
    ring.name = 'case back lettered ring';
    ring.map = maps.map;
    ring.normalMap = maps.normalMap;
    ring.normalScale = new THREE.Vector2(1, 1);
    ring.anisotropy = 0;
    ring.roughness = 0.5;   // flat like the centre: at full strength it blanks out at some angles
    ring.color = M.satin.color.clone().multiplyScalar(0.9);

    // The centre is dead flat, so at some angles all of it mirrors one bright panel of the studio and goes blank white. A
    // rougher satin that takes less of the studio keeps its grain and a mid-grey there, as in the photographs.
    const plain = satinLight(M.brushed.clone());
    plain.name = 'case back centre satin';
    plain.roughness = 0.56; plain.normalScale = new THREE.Vector2(0.5, 0.5);

    for (const [name, geo, mat] of [
      ['case back lip', lipGeo, M.brushedAO],
      ['case back coin edge', coinGeo(), M.brushedAO],
      ['case back lettering', ringGeo(maps), ring],
      ['case back centre', centreGeo, plain],
    ]) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      face.add(mesh);
    }

    if (report) {
      let triangles = 0;
      face.children.forEach(({ geometry: g }) => { triangles += (g.index || g.attributes.position).count / 3; });
      report.back = {
        teeth: D.backTeeth, triangles, draws: face.children.length, map: maps.size, pxPerMm: Math.round(maps.pxPerMm),
        shieldsAt: shields.map((a) => +a.toFixed(1)), shieldClear: +clear.toFixed(2),
      };
      if (clear < 0.25) report.warnings.push(`back: only ${clear.toFixed(2)} mm between a shield and the lettering`);
      if (triangles > 60000) report.warnings.push(`back: ${triangles} triangles, budget 60000`);
    }

    const dispose = () => { maps.map.dispose(); maps.normalMap.dispose(); ring.dispose(); };
    return { group, dispose };
  }

  return { buildBack };
};
