// The folding clasp with the T-fit catch, drawn closed: one rigid body across the seam at the bottom of the loop.
//
// It owns everything between the two pins N: the outer-row end pieces that wrap each pin, the pins and their screw
// heads, the catch plate, the cover, the T-fit block and the blades. The last links' centre bars turn on the pins and
// are the bracelet's. The T-fit slides at the 6 o'clock end: the side walls run on beside the end pieces there (the
// "ears" of Tudor's closed picture), and the slot in the tray's floor lies next to the block as in the 36 mm picture.
//
// Drawn in the clasp's own frame: x across, y along (12 o'clock +y), `o` outward from the pin line. The outside faces
// -Z, so the whole is turned half a turn about Y at the end. That flips x: clasp +x is the watch's 9 o'clock side.
import * as THREE from '../../vendor/three.module.js';
import { satinLight } from './finish.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, insetPoly } from '../../kit/geo.js';
import { plate, screw } from '../../kit/finishes.js';
import { knuckleLink, linkBends } from '../../kit/knuckle.js';
import band from './band.js';
import { drawText, textWidth, PRINT } from './emblem.js';

export default (size) => {
  const { BAND, CLASP: C, rowsAt, solveBand } = size.part(band);

  const PIN = BAND.head, R = BAND.thicknessUp, HW = C.width / 2, XI = HW - C.wall, T = BRUSH_TILE;

  // NOT IN DIMS: read off measure/catch.png at 67 px a mm (its 18.8 mm cover is 1260 px), or estimated where marked.
  const K = {
    endOuter: XI - 0.1,   // the 6 o'clock end pieces reach the ears but for a 0.1 slit (3.36 mm wide, links 3.0)
    notchX: 5.45,         // half the notch in the plate that holds the centre end piece
    tongueX: 5.3,         // half the centre end piece
    moonGap: 0.45,        // the dark crescent
    face: 1.95,           // ESTIMATE: cover's outer face at its ends; a link's is 1.55
    floor: [1.18, 1.38],  // ESTIMATE: the tray's floor; its underside clears the centre knuckle under the cover's end
    bow: 0.35,            // ESTIMATE: the clasp's lengthwise arch
    lip: -1.4,            // ESTIMATE: wrist edge of the side walls
    earTop: 1.62,         // ESTIMATE: ears a little lower than the plate, level with the end pieces
    cross: [11.4, 16.1],  // [36 mm picture, scaled] the plain cross plate
    block: [-12.8, -6.6], // [36 mm picture, scaled] the sliding block
    blade: 6.6,           // [36 mm picture, scaled] blade width
    screwR: 0.62,         // the sunk hole for a pin's screw head
  };
  const G = 0.07;         // broken edges
  const MID = (C.y0 + C.y1) / 2, SPAN = (C.y1 - C.y0) / 2;
  const bow = (y) => K.bow * Math.max(0, 1 - ((y - MID) / SPAN) ** 2);

  /** Non-indexed geometry from flat arrays. */
  function geo(P, N, U) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    return g;
  }

  /**
   * A solid between c0 and c1 whose outline runs from lo(a) to hi(a) over the columns `as`, both faces' edges broken.
   *   plane 'xy': a = x, b = y, c = o (plates).   plane 'yo': a = y, b = o, c = x (walls, end pieces, blades).
   *   hole { a, b, r, depth }: a round sunk hole in the c1 face.   front: return the c1 face apart (for lettering).
   * Grain runs along y on the faces and along the outline on the edges.
   */
  function solid(as, lo, hi, c0, c1, { plane = 'yo', bevel = G, nb = 1, hole = null, arch = false, front = false, end = 0 } = {}) {
    const f = (v) => (typeof v === 'function' ? v : () => v), L = f(lo), H = f(hi), n = as.length - 1;
    const ring = [];
    for (let i = 0; i <= n; i++) ring.push([as[i], L(as[i], i)]);
    for (let j = 1; j < nb; j++) ring.push([as[n], L(as[n], n) + (H(as[n], n) - L(as[n], n)) * j / nb]);
    for (let i = n; i >= 0; i--) ring.push([as[i], H(as[i], i)]);
    for (let j = nb - 1; j > 0; j--) ring.push([as[0], L(as[0], 0) + (H(as[0], 0) - L(as[0], 0)) * j / nb]);
    const m = ring.length, bv = ring.map(p => (typeof bevel === 'function' ? bevel(p[0]) : bevel)), unit = insetPoly(ring, 1);
    const ins = ring.map((p, i) => [p[0] + (unit[i][0] - p[0]) * bv[i], p[1] + (unit[i][1] - p[1]) * bv[i]]);
    if (end) ins[n][0] = ins[n + 1][0] = as[n] - end;   // a smaller break at the far end than along the length
    const map = plane === 'xy' ? (a, b, c) => [a, b, c] : (a, b, c) => [c, a, b];
    const P = [], N = [], U = [], FP = [], FN = [], FU = [];
    const faceUV = plane === 'xy' ? (a, b) => [b / T, a / T] : (a, b) => [a / T, b / T];
    const tri = (pts, c, s, p = P, nn = N, u = U) => {
      const [A, B, D] = pts, up = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]);
      if (Math.abs(up) < 1e-9) return;
      for (const q of (up > 0) === (s > 0) ? pts : [A, D, B]) { p.push(...map(q[0], q[1], c)); nn.push(...map(0, 0, s)); u.push(...faceUV(q[0], q[1])); }
    };
    const face = (c, s, p, nn, u) => {
      for (let i = 0; i < n; i++) {
        const b0 = ins[i], b1 = ins[i + 1], t0 = ins[2 * n + nb - i], t1 = ins[2 * n + nb - i - 1];
        const mix = (q, r, t) => [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t];
        for (let j = 0; j < nb; j++) {
          const q = [mix(b0, t0, j / nb), mix(b1, t1, j / nb), mix(b1, t1, (j + 1) / nb), mix(b0, t0, (j + 1) / nb)];
          tri([q[0], q[1], q[2]], c, s, p, nn, u); tri([q[0], q[2], q[3]], c, s, p, nn, u);
        }
      }
    };
    face(c0, -1);
    if (hole) {
      const nh = 40, circ = Array.from({ length: nh }, (_, i) => [hole.a + hole.r * Math.cos(2 * Math.PI * i / nh), hole.b + hole.r * Math.sin(2 * Math.PI * i / nh)]);
      const V = (l) => l.map(q => new THREE.Vector2(q[0], q[1])), all = [...ins, ...circ];
      for (const t of THREE.ShapeUtils.triangulateShape(V(ins), [V(circ.slice().reverse())])) {
        tri(t.map(i => (i < m ? ins[i] : all[m + nh - 1 - (i - m)])), c1, 1);
      }
      circ.forEach((q, i) => {
        const r = circ[(i + 1) % nh], nq = [(hole.a - q[0]) / hole.r, (hole.b - q[1]) / hole.r], nr = [(hole.a - r[0]) / hole.r, (hole.b - r[1]) / hole.r];
        const arc = 2 * Math.PI * hole.r / nh / T;
        const put = (v, w, c, k) => { P.push(...map(v[0], v[1], c)); N.push(...map(w[0], w[1], 0)); U.push(k * arc, c / T); };
        put(r, nr, c1 - hole.depth, i + 1); put(q, nq, c1 - hole.depth, i); put(q, nq, c1, i);
        put(r, nr, c1 - hole.depth, i + 1); put(q, nq, c1, i); put(r, nr, c1, i + 1);
      });
    } else if (front) face(c1, 1, FP, FN, FU);
    else face(c1, 1);
    // the rim: broken edge, wall, broken edge. Normals are shared round curves and split at corners.
    const nor = ring.map((p, i) => { const q = ring[(i + 1) % m], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
    const len = [0]; ring.forEach((p, i) => { const q = ring[(i + 1) % m]; len.push(len[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
    const real = (i, d) => { let k = (i + m) % m; while (len[k + 1] - len[k] < 1e-6) k = (k + d + m) % m; return nor[k]; };
    const share = (a, b) => { const d = a[0] * b[0] + a[1] * b[1]; if (d < 0.8) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    const lo0 = () => c0, lo1 = (i) => c0 + bv[i], hi0 = (i) => c1 - bv[i], hi1 = () => c1;
    const bands = [[ins, lo0, -0.92, 0.38, ring, lo1, -0.38, 0.92], [ring, lo1, 0, 1, ring, hi0, 0, 1], [ring, hi0, 0.38, 0.92, ins, hi1, 0.92, 0.38]];
    for (let i = 0; i < m; i++) {
      if (len[i + 1] - len[i] < 1e-6) continue;
      const k = (i + 1) % m, na = share(nor[i], real(i - 1, -1)), nb2 = share(nor[i], real(i + 1, 1));
      for (const [A, ca, za, ra, B, cb, zb, rb] of bands) {
        const put = (q, w, c, z, r, s) => { P.push(...map(q[0], q[1], c)); N.push(...map(w[0] * r, w[1] * r, z)); U.push(s / T, c / T); };
        put(A[i], na, ca(i), za, ra, len[i]); put(A[k], nb2, ca(k), za, ra, len[i + 1]); put(B[k], nb2, cb(k), zb, rb, len[i + 1]);
        put(A[i], na, ca(i), za, ra, len[i]); put(B[k], nb2, cb(k), zb, rb, len[i + 1]); put(B[i], na, cb(i), zb, rb, len[i]);
      }
    }
    const out = [geo(P, N, U)];
    if (front) out.push(geo(FP, FN, FU));
    if (arch) out.forEach(lift);
    return front ? out : out[0];
  }

  /** Lay a geometry on the clasp's arch, normals leaning with it. */
  function lift(g) {
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), k = (bow(y + 1e-3) - bow(y - 1e-3)) / 2e-3;
      p.setZ(i, p.getZ(i) + bow(y));
      const ny = n.getY(i) - k * n.getZ(i), l = Math.hypot(n.getX(i), ny, n.getZ(i)) || 1;
      n.setXYZ(i, n.getX(i) / l, ny / l, n.getZ(i) / l);
    }
    return g;
  }

  const lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  /** Columns from a to b, bunched like a circle's within r of a rounded end. */
  const nose = (a, r, n = 14) => Array.from({ length: n + 1 }, (_, i) => a + r * (1 - Math.cos(Math.PI / 2 * i / n)));
  const circle = (d, r) => Math.sqrt(Math.max(0, r * r - d * d));
  const plain = (g) => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k); return h; };
  const toX = (g) => g.rotateX(Math.PI / 2).rotateZ(Math.PI / 2);          // built facing +z, turned to face +x, its +x to +y
  const rod = (r, x0, x1, y, o, n = 20) => plain(new THREE.CylinderGeometry(r, r, x1 - x0, n)).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, o);

  /** TUDOR cut into the plate: the kit's own grain with the letters' sunk floor and slopes drawn over it, one texture pair. */
  function engraved(M, x0, x1, y0, y1) {
    const W = 768, H = Math.round(W * (x1 - x0) / (y1 - y0)), kx = (x1 - x0) / H, ky = (y1 - y0) / W;
    const cv = document.createElement('canvas'); cv.width = H; cv.height = W;
    const x = cv.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#000'; x.fillRect(0, 0, H, W);
    // canvas: +x is clasp +x, up is clasp +y; letter tops toward -y is half a turn
    x.setTransform(1 / kx, 0, 0, -1 / ky, -x0 / kx, y1 / ky);
    x.translate(0, C.textY); x.rotate(Math.PI);
    const { gaps } = PRINT.TUDOR, v = 0.185, h = 0.11, cap = C.textCap;
    let wide = textWidth('slab', 'TUDOR', { v, gap: 0 }) * cap;
    wide += gaps.reduce((s, g) => s + g, 0) * cap;
    x.scale(C.textW / wide, 1);
    x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    drawText(x, 'slab', 'TUDOR', 0, 0, cap, { v, h, gaps });
    const src = x.getImageData(0, 0, H, W).data;
    let a = new Float32Array(W * H);
    for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) a[i * W + j] = src[((W - 1 - j) * H + i) * 4] / 255;   // row = x, column = y
    const sharp = a, rad = Math.max(1, Math.round(0.035 / ky));
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) {
      const b = new Float32Array(W * H);
      for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) {
        let s = 0;
        for (let k = -rad; k <= rad; k++) s += a[Math.min(H - 1, Math.max(0, i + k * dy)) * W + Math.min(W - 1, Math.max(0, j + k * dx))];
        b[i * W + j] = s / (2 * rad + 1);
      }
      a = b;
    }
    const bn = M.brushN.image, bc = M.brushC.image, col = new Uint8Array(W * H * 4), nrm = new Uint8Array(W * H * 4), depth = 0.11;
    const wrap = (v2, n) => ((Math.floor(v2 * n) % n) + n) % n;
    for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) {
      const k = i * W + j, q = (wrap((x0 + i * kx) / T * M.brushN.repeat.y, bn.height) * bn.width + wrap((y0 + j * ky) / T, bn.width)) * 4;
      const gy = -(a[i * W + Math.min(W - 1, j + 1)] - a[i * W + Math.max(0, j - 1)]) * depth / (2 * ky);
      const gx = -(a[Math.min(H - 1, i + 1) * W + j] - a[Math.max(0, i - 1) * W + j]) * depth / (2 * kx);
      const s = M.brushed.normalScale.x, nx = (bn.data[q] / 127.5 - 1) * s - gy, ny = (bn.data[q + 1] / 127.5 - 1) * s - gx, l = Math.hypot(nx, ny, 1);
      nrm.set([(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255], k * 4);
      const g = bc.data[q] * (1 - 0.62 * sharp[k]); col.set([g, g, g, 255], k * 4);
    }
    const tex = (d, srgb) => {
      const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
      Object.assign(t, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: M.maxAniso, needsUpdate: true });
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const mat = satinLight(M.brushed.clone());
    mat.map = tex(col, true); mat.normalMap = tex(nrm, false); mat.normalScale = new THREE.Vector2(1, 1);
    return mat;
  }

  /** A slotted screw head sunk in a flank that faces +x. */
  function head(x, y, bin) {
    const s = screw([0, 0], K.screwR - 0.05, -0.5, -0.12, 35, { slot: 0.2, bevel: 0.05 });
    bin.polished.push(plain(toX(s.head)).translate(x, y, 0));
    bin.dark.push(plain(toX(s.slot)).translate(x, y, 0));
  }

  async function buildClasp({ M, report }) {
    const warn = [];
    for (const [k, v] of Object.entries(C)) if (typeof v === 'number' && !Number.isFinite(v)) warn.push(`clasp: CLASP.${k} is not a number`);
    const { L } = solveBand(), N = BAND.segments;
    const bin = { brushed: [], satin: [], dark: [], polished: [], letters: [], groove: [] };
    const [f0, f1] = K.floor, top = K.face, gw = C.grooveW / 2, rows = rowsAt(BAND.widthClasp).filter(r => r.outer);
    const plateO = { plane: 'xy', nb: 16, arch: true };

    // ---- the tray's floor, and the dark that shows through grooves, seam and crescent ----
    const FY0 = C.plateY0 + 0.15, FY1 = C.y1 - 0.12;
    bin.satin.push(solid(lin(-XI - 0.2, XI + 0.2, 2), FY0, FY1, f0, f1, plateO));
    bin.dark.push(solid(lin(-HW + 0.06, HW - 0.06, 2), FY0, FY1, f1 - 0.03, f1 + 0.02, { ...plateO, bevel: 0.01 }));
    bin.dark.push(solid(lin(-HW + 0.1, HW - 0.1, 2), C.plateY1 - 0.03, C.coverY0 + 0.03, f1, top - 0.2, { ...plateO, bevel: 0.01, nb: 1 }));
    for (const s of [-1, 1]) bin.groove.push(solid([s * C.grooveX - 0.25, s * C.grooveX + 0.25], C.tongueY1 + 0.1, C.y1 - 0.06, f1 - 0.02, top - 0.27, { ...plateO, bevel: 0.01, nb: 30 }));
    // the long slot in the floor is a dark patch: the cover behind it is whole
    const slotY = K.block[1] + 1.7;
    bin.groove.push(solid(lin(-4.7, 4.7, 2), slotY - 0.65, slotY + 0.65, f0 - 0.02, f0 + 0.05, { ...plateO, bevel: 0.01, nb: 2 }));

    // ---- the cover: two side bands and a centre panel with the finger cut-out ----
    const EDGE = HW - 0.01;   // the walls carry the flank, so no joint shows along it
    const skin = f1 - 0.02, half = C.grooveX - gw;
    for (const s of [-1, 1]) {
      const xs = [s * (C.grooveX + gw), s * EDGE].sort((a, b) => a - b);
      bin.brushed.push(solid(lin(...xs, 2), C.coverY0, C.y1, skin, top, { ...plateO, nb: 30 }));
      // the plate's side parts, notched for the centre end piece, inner corner rounded
      const r = 0.25, cols = [C.grooveX + gw, K.notchX - 0.002, K.notchX, ...nose(K.notchX, r, 6).slice(1), EDGE];
      const lo = (x) => { const u = Math.abs(x); if (u < K.notchX - 0.001) return C.tongueY1 + 0.03; const d = K.notchX + r - u; return C.plateY0 + (d > 0 ? r - circle(d, r) : 0); };
      bin.brushed.push(solid(s > 0 ? cols : cols.map(v => -v).reverse(), lo, C.plateY1, skin, top, { ...plateO, nb: 8 }));
    }
    const mh = C.moonW / 2, mr = (mh * mh + C.moonDepth ** 2) / (2 * C.moonDepth), mc = C.coverY0 + C.moonDepth - mr;
    const cols = [-half, ...lin(-mh, mh, 40), half];
    bin.brushed.push(solid(cols, (x) => (Math.abs(x) < mh ? mc + circle(x, mr) : C.coverY0), (x) => C.y1 + 0.12 * (1 - (x / half) ** 2), skin, top, { ...plateO, nb: 30 }));
    // the half-moon's satin floor, a tongue of the catch plate a little below its face
    const ir = mr - K.moonGap, y9 = C.plateY1 - 0.12, ih = circle(y9 - mc, ir) - 0.02;
    bin.brushed.push(solid(lin(-ih, ih, 32), y9, (x) => mc + circle(x, ir), skin, top - 0.16, { ...plateO, nb: 4 }));
    // the engraved middle of the plate
    const ty0 = C.tongueY1 + 0.03, [body, face] = solid(lin(-half, half, 2), ty0, C.plateY1, skin, top, { ...plateO, nb: 8, front: true });
    bin.brushed.push(body);
    { const p = face.attributes.position, u = face.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getY(i) - ty0) / (C.plateY1 - ty0), (p.getX(i) + half) / (2 * half)); }
    bin.letters.push(face);

    // ---- side walls with rolled wrist edges, and the ears beside the 6 o'clock end pieces ----
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [XI, HW] : [-HW, -XI];
      const wy = [...lin(C.plateY0, C.plateY1 - 0.002, 6), C.plateY1, C.coverY0, ...lin(C.coverY0 + 0.002, C.y1, 30)];
      bin.brushed.push(solid(wy, -0.6, (y) => (y > C.plateY1 - 0.001 && y < C.coverY0 + 0.001 ? skin + 0.02 : top - 0.015), a, b, { arch: true }));
      const er = 0.7;
      // the ears' ends are cut on a slant toward the wrist, as in the 36 mm picture
      const cutAt = (y) => Math.max(K.lip, K.earTop - er - 0.02 - (y - C.y0) * 0.76);
      // The rolled wrist edge is one piece from the slant to the far end, its rounding growing from the ear's 0.1 to 0.25.
      // Ear and wall stop short of it, so neither stands out of the rounding.
      const ry = C.y0 + 1.6, slant = (y) => (y > ry ? Math.max(cutAt(y), cutAt(ry)) + 0.26 : cutAt(y));
      const roll = (y) => 0.1 + 0.15 * Math.min(1, Math.max(0, (y - ry) / 1.5));
      bin.brushed.push(solid([...lin(ry - 0.25, C.y0 + 3.6, 24), ...lin(C.y0 + 3.6, C.y1, 34).slice(1)], cutAt, (y) => (y < C.plateY0 ? 0.6 : 0), a, b, { bevel: roll, end: G, arch: true }));
      const ear = [...nose(C.y0, er, 8), ...lin(C.y0 + er, ry, 6).slice(1), ry + 0.002, ...lin(ry + 0.1, C.plateY0 + 0.4, 6)];
      const crest = (y) => K.earTop - er + (y < C.y0 + er ? circle(C.y0 + er - y, er) : er);
      bin.brushed.push(solid(ear, slant, crest, a, b, { bevel: 0.1, arch: true }));
      // the small pin through the wall near the hinge end
      const pin = (list, rad, out) => list.push(rod(rad, Math.min(s * (HW - 0.3), s * (HW + out)), Math.max(s * (HW - 0.3), s * (HW + out)), C.y1 - 3.2, 0));
      pin(bin.dark, 0.38, 0.012); pin(bin.polished, 0.29, 0.03);
    }

    // ---- end pieces round pin N of each half ----
    const pill = (sg, inner, x0, x1, hole) => {
      const ys = [...nose(-PIN - R, R, 16), ...lin(-PIN, -inner, 4).slice(1)].map(y => (sg > 0 ? -y : y));
      if (sg > 0) ys.reverse();
      const h = (y) => (Math.abs(y) > PIN ? Math.max(0.004, circle(Math.abs(y) - PIN, R)) : R);
      return solid(ys, (y) => -h(y), h, x0, x1, { hole: hole ? { a: sg * PIN, b: 0, r: K.screwR, depth: 0.5 } : null });
    };
    const inner6 = -(K.block[0] - 1.2);
    for (const r of rows) {
      const nine = r.x0 > 0;                               // clasp +x is the watch's 9 o'clock side
      const x6 = nine ? [r.x0, K.endOuter] : [-K.endOuter, r.x1];
      bin.brushed.push(pill(-1, inner6, ...x6, nine), pill(1, K.cross[1] - 0.3, r.x0, r.x1, nine));
      if (nine) { head(K.endOuter, -PIN, bin); head(r.x1, PIN, bin); }
    }
    for (const y of [-PIN, PIN]) bin.polished.push(rod(0.45, -rows[1].x1 + 0.8, rows[1].x1 - 0.8, y, 0));
    // the slit between end piece and ear is closed past the pin
    for (const s of [-1, 1]) bin.dark.push(solid([-PIN + 0.75, C.plateY0 + 0.4], 0, 1.1, Math.min(s * (K.endOuter - 0.05), s * (XI + 0.05)), Math.max(s * (K.endOuter - 0.05), s * (XI + 0.05)), { bevel: 0.01 }));

    // the centre end piece in the plate's notch, rolled at both ends
    {
      const a = C.tongueY0 + 0.12, b = C.tongueY1 - 0.02, r = 0.55, t = top + 0.1;   // 0.12: the knuckle turns behind it
      const ys = [...nose(a, r, 8), ...nose(-b, r, 8).map(y => -y).reverse()];
      const up = (y) => t - r + circle(Math.max(0, a + r - y, y - (b - r)), r);
      bin.brushed.push(solid(ys, (y) => (y > FY0 ? f0 : 0.95), up, -K.tongueX, K.tongueX, { arch: true }));
    }

    // ---- inside, toward the wrist ----
    const rowIn = rows[1].x0 + 0.2, under = -R;
    // 6 o'clock: the bar that ties the two end pieces, and the square with the spring's window
    bin.satin.push(solid([-PIN + 2.1, -inner6], under, -0.5, -rowIn, rowIn));
    const sq = 3.4, win = 1.6, sy0 = -inner6 - 0.05, sy1 = K.block[0] + 4.7;
    const sqCols = [-sq, -win - 0.002, -win, win, win + 0.002, sq];
    bin.satin.push(solid(sqCols, sy0, (x) => (Math.abs(x) > win + 0.001 ? sy1 : sy0 + 1.4), under - 0.02, -0.4, { plane: 'xy' }));
    // the sliding block: notched round the square, two short slots with bright pins near each long edge
    const bx = XI - 0.15, [b0, b1] = K.block, sw = 0.42, notch = 1.15, xin = sq + 0.12, slots = [b0 + 1.42, b1 - 1.42];
    const rightSide = [[xin, b0], [bx, b0]];
    for (const y of slots) {
      rightSide.push([bx, y - sw]);
      for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + Math.PI * i / 10; rightSide.push([bx - notch + sw - sw * Math.cos(t), y + sw * Math.sin(t)]); }
      rightSide.push([bx, y + sw]);
    }
    rightSide.push([bx, b1]);
    const mirror = rightSide.map(([x, y]) => [-x, y]).reverse();
    const slab = plate([...rightSide, ...mirror, [-xin, sy1 + 0.12], [xin, sy1 + 0.12]], { z0: 0.4, z1: 1.4, bevel: 0.05 });
    for (const part of [slab.top, slab.edge]) {
      const g = plain(part).rotateY(Math.PI), p = g.attributes.position, u = g.attributes.uv;   // its face to the wrist
      // mapped wall by wall: with one mapping for all, U stands still on a wall that faces along y and the grain turns to noise
      const v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3();
      for (let i = 0; i < p.count; i += 3) {
        v.forEach((q, k) => q.fromBufferAttribute(p, i + k));
        n.crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0])).normalize();
        const ax = Math.abs(n.x), ay = Math.abs(n.y), flat = Math.abs(n.z) > 0.6;
        v.forEach((q, k) => u.setXY(i + k, (flat || ax >= ay ? q.y : q.z) / T, (flat || ay > ax ? q.x : q.z) / T));
      }
      bin.satin.push(g);
    }
    for (const s of [-1, 1]) for (const y of slots) bin.polished.push(rod(0.22, Math.min(s * (bx - notch - 0.1), s * bx), Math.max(s * (bx - notch - 0.1), s * bx), y, -1.0));
    bin.dark.push(solid([-bx, bx], sy0 + 0.1, b1 - 0.1, -0.42, -0.3, { plane: 'xy', bevel: 0.01 }));
    // spring and the small cross pin
    {
      class Coil extends THREE.Curve { getPoint(t) { const a = t * 11 * Math.PI; return new THREE.Vector3(-1.25 + 2.5 * t, 0.85 * Math.cos(a), 0.62 * Math.sin(a)); } }
      const y = (sy0 + 1.4 + sy1) / 2;
      bin.polished.push(plain(new THREE.TubeGeometry(new Coil(), 132, 0.17, 7)).translate(0, y, -0.86));
      bin.polished.push(plain(new THREE.CylinderGeometry(0.17, 0.17, 1.3, 14)).translate(0.95, sy1 + 0.2, -1.32));
    }
    // 12 o'clock: the plain cross plate, tied to the end pieces and to the walls
    bin.satin.push(solid(lin(-XI - 0.1, XI + 0.1, 2), ...K.cross, -1.3, -0.65, { plane: 'xy' }));
    // blades: two gently bent strips folded flat on each other, ending in the catch block
    const e0 = b1 + 0.9, e1 = K.cross[0] + 1.6, bend = (y) => 0.18 * (1 - ((y - (e0 + e1) / 2) / ((e1 - e0) / 2)) ** 2);
    const strip = (y0, y1, o0, o1, w) => bin.satin.push(solid(lin(y0, y1, 24), (y) => o0 + bend(y), (y) => o1 + bend(y), -w / 2, w / 2, { bevel: 0.1 }));
    strip(e0, e1, -1.85, -1.2, K.blade);
    strip(e0, K.cross[0] + 0.5, -0.95, -0.35, K.blade - 0.8);
  // its two lugs stand a little proud of the blade with rounded ends: sunk and square, the blade cut their lit ends to slivers
    const lr = 1.1, l1 = e0 + 2.6, lugY = [...nose(e0, lr, 10), ...nose(-l1, lr, 10).map(y => -y).reverse()];
    const lugLo = (y) => -1.97 + lr - circle(Math.max(0, e0 + lr - y, y - (l1 - lr)), lr);
    for (const x of [-K.blade / 2 - 1, K.blade / 2 - 0.05]) bin.satin.push(solid(lugY, lugLo, 0.35, x, x + 1.05, { bevel: 0.12 }));
    bin.polished.push(rod(0.3, -K.blade / 2 - 1.02, K.blade / 2 + 1.02, e0 + 1.2, -0.6));

    // ---- meshes ----
    const group = new THREE.Group(); group.name = 'clasp';
    const cut = engraved(M, -half, half, ty0, C.plateY1), groove = satinLight(M.satin.clone()), mats = { ...M, letters: cut, groove };
    groove.color.multiplyScalar(0.16);   // the grooves read a dark grey on Tudor's picture, not black
    let triangles = 0;
    for (const [k, list] of Object.entries(bin)) {
      const g = mergeGeometries(list, false);
      if (!g) throw new Error(`clasp: ${k} did not merge`);
      if (g.attributes.position.array.some(v => !Number.isFinite(v))) warn.push(`clasp: ${k} has a point that is not a number`);
      triangles += g.attributes.position.count / 3;
      const mesh = new THREE.Mesh(g.rotateY(Math.PI).translate(0, 0, L.seam[1]), mats[k]);
      mesh.name = `clasp-${k}`; mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }

    // ---- does any of it stand inside the last link? ----
    const { bendA, bendB } = linkBends(L)[N - 1], gap = BAND.endGap;
    const link = knuckleLink({ pitch: BAND.pitch, r: R, gap, bendA, bendB }), h = L.heading[N - 1], from = L.pins[N - 1];
    const within = (poly, y, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const p = poly[i], q = poly[j]; if ((p[1] > z) !== (q[1] > z) && y < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
    const core = { outer: insetPoly(link.outer, 0.03), centre: insetPoly(link.centre, 0.03) };
    let trespass = 0; const where = new Set();
    for (const m of group.children) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = Math.abs(p.getX(i)), dy = Math.abs(p.getY(i)) - from[0], dz = p.getZ(i) - from[1];
        const s = dy * Math.cos(h) + dz * Math.sin(h), z = -dy * Math.sin(h) + dz * Math.cos(h);
        const ctr = x < rows[1].x0 - BAND.rowGap - 0.02, out = x > rows[1].x0 + 0.02 && x < rows[1].x1 - 0.02;
        if ((ctr && Math.hypot(Math.abs(p.getY(i)) - PIN, p.getZ(i) - L.seam[1]) > 0.5 && within(core.centre, s, z)) || (out && within(core.outer, s, z))) {
          trespass++; where.add(`${m.name} ${p.getX(i).toFixed(1)},${p.getY(i).toFixed(1)},${(L.seam[1] - p.getZ(i)).toFixed(1)}`);
        }
      }
    }
    if (Math.abs(Math.abs(L.pins[N][0]) - PIN) > 1e-6) warn.push('clasp: pin N is not where band.js says the clasp ends');
    if (trespass) warn.push(`clasp: ${trespass} points stand inside the last links (${[...where].slice(0, 4).join('; ')})`);
    if (report) {
      report.clasp = { triangles, drawCalls: group.children.length, trespass };
      if (warn.length) (report.warnings ??= []).push(...warn);
    }
    return { group, dispose() { cut.map.dispose(); cut.normalMap.dispose(); cut.dispose(); groove.dispose(); } };
  }

  return { buildClasp };
};
