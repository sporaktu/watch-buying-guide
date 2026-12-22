// Dial: the plate (sunray or lacquer, faces.js) and its print, the applied gold markers and coronet, the date seen in its
// window, and the engraved ring between dial and crystal (the rehaut).
// All print is drawn in millimetres on canvases; everything with height is real geometry.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, gridGeo, bevelPlate, roundPoly, insetPoly, merge, xform, rng } from '../../kit/geo.js';
import { DEG, polar, letters, arcLetters, onCircle } from '../../kit/type.js';
import { coronetShapes, drawCoronet } from './coronet.js';
import { faceOf } from './faces.js';
import { WORN } from './finish.js';
import { twin } from '../datejust/finish.js';

/** The part made for a size (size.js). */
export default (size) => {
  const { own, D } = size;

  // One canvas carries the dial and, outside it, the rehaut's engraving as seen from the front. The rehaut reads the
  // canvas GUARD further out than it stands, so the slate of the dial and the white of the steel never bleed together.
  const HALF = own('dial', 'HALF', 14.9);
  const GUARD = 0.25;
  const SLATE_R = D.dialR + 0.1;

  // The date as it is SEEN through the lens (the kit's glass does not bend light): a stated trick. Sizes read from the
  // square-on picture: the white of the disc, and round it the window's sloping frame, wider above and below.
  const DATE = own('dial', 'DATE', { x: D.dateX, w: 4.75, h: 3.1, frameX: 0.42, frameY: 0.6, rim: 0.07, numeral: 2.15, stretch: 0.9, slope: 0.2, drop: 0.3, round: 0.1,
    onTrack: false });   // true: the window's frame reaches into the minute track, which then has no mark at 3 (the 37)
  // Near white, as the markers are in daylight; the kit's lume is cream. hands.js uses the same.
  const LUME = 0xd4d6d2;

  // Applied markers. Their sizes over the surround are in dims.js; these are the surround's own.
  const MARKER = own('dial', 'MARKER', {
    top: D.markerTop - D.dialZ,   // the surround's crest, above the dial
    rim: 0.25,                    // width of the rounded surround of a plot (2.55 over it, 2.05 of lume)
    barRim: 0.22, triRim: 0.24,
    bead: 0.12,                   // how far the surround's crest stands above its two edges
    sink: 0.05,                   // the lume's top, under the crest
    round: 0.2,                   // corner radius of the bars and the triangle, over the surround
  });
  const CORONET = own('dial', 'CORONET', { h: 1.85, y: 6.45, top: 0.2 });

  // The sunray plate: a metal brushed in rays from the centre. Its colours are in faces.js.
  const SUNRAY = { metal: 0.9, rough: 0.38, anisotropy: 0.9, rays: 9000 };
  const LACQUER = { rough: 0.42 };          // the black dial: a satin coat, no rays
  const ROSE_PRINT = '#e0ab92';             // ROLEX in gold powder, on the watches with Everose markers

  // ---------------------------------------------------------------------------------------------
  // the serif wordmark: five letters drawn as outlines, 1 tall, thick stems, thin arms and slab serifs.
  // Each takes its stem thickness `t`: 0.25 for the printed wordmark, less for the rehaut's engraving.

  const S = 0.085;          // slab serifs and thin strokes
  const X0 = 0.17;          // where a stem's left edge stands, leaving room for its serif
  const box = (x, x0, y0, x1, y1) => { x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.fill(); };
  const poly = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
  /** The small curve that eases a stem into its serif, in the corner (cx, cy) opening towards (sx, sy). */
  function bracket(x, cx, cy, sx, sy, r = 0.07) {
    x.beginPath();
    x.moveTo(cx - sx * 0.01, cy - sy * 0.01); x.lineTo(cx + sx * r, cy - sy * 0.01);
    x.quadraticCurveTo(cx, cy, cx - sx * 0.01, cy + sy * r);
    x.closePath(); x.fill();
  }
  function stem(x, t) {
    box(x, X0, 0, X0 + t, 1);
    bracket(x, X0, S, -1, 1); bracket(x, X0 + t, S, 1, 1); bracket(x, X0, 1 - S, -1, -1);
  }
  /** An arm ending in an upright serif `rise` tall: along the foot (dir 1) or the head (dir -1) of the letter. */
  function arm(x, x1, rise, dir) {
    const y = dir > 0 ? 0 : 1;
    x.beginPath();
    x.moveTo(0, y); x.lineTo(x1, y); x.lineTo(x1, y + dir * rise); x.lineTo(x1 - 0.07, y + dir * rise);
    x.bezierCurveTo(x1 - 0.085, y + dir * rise * 0.5, x1 - 0.15, y + dir * S, x1 - 0.27, y + dir * S);
    x.lineTo(0, y + dir * S);
    x.closePath(); x.fill();
  }
  const GLYPH = {
    R: { w: 1.36, draw(x, t) {
      const i = X0 + t - 0.02, c = 1.17 - t - 0.01;   // the bowl's inside starts at i and turns at c
      stem(x, t);
      box(x, 0, 0, X0 + t + 0.18, S); box(x, 0, 1 - S, 0.5, 1);
      x.beginPath();
      x.moveTo(i, 1); x.lineTo(0.76, 1);
      x.bezierCurveTo(1.02, 1, 1.17, 0.9, 1.17, 0.735); x.bezierCurveTo(1.17, 0.57, 1.02, 0.47, 0.76, 0.47);
      x.lineTo(i, 0.47); x.closePath();
      x.moveTo(i, 1 - S); x.lineTo(c - 0.19, 1 - S);
      x.bezierCurveTo(c - 0.05, 1 - S, c, 0.84, c, 0.735); x.bezierCurveTo(c, 0.63, c - 0.05, 0.47 + S, c - 0.19, 0.47 + S);
      x.lineTo(i, 0.47 + S); x.closePath();
      x.fill('evenodd');
      x.beginPath();        // the leg, curving down to a foot that runs out to the right
      x.moveTo(0.58, 0.53); x.lineTo(0.8, 0.53);
      x.bezierCurveTo(1.0, 0.48, 1.09, 0.36, 1.12, 0.2); x.bezierCurveTo(1.135, 0.115, 1.19, S, 1.36, S);
      x.lineTo(1.36, 0); x.lineTo(1.05, 0);
      x.bezierCurveTo(0.93, 0, 1.13 - t, 0.06, 1.115 - t, 0.17); x.bezierCurveTo(1.09 - t, 0.34, 0.76, 0.44, 0.58, 0.47);
      x.closePath(); x.fill();
    } },
    O: { w: 1.38, draw(x, t) {
      x.beginPath();
      x.ellipse(0.69, 0.5, 0.69, 0.515, 0, 0, TAU);
      x.moveTo(0.68 - t + 0.69, 0.5); x.ellipse(0.69, 0.5, 0.68 - t, 0.515 - S, 0, 0, TAU);
      x.fill('evenodd');
    } },
    L: { w: 1.18, draw(x, t) {
      stem(x, t);
      box(x, 0, 1 - S, X0 + t + 0.18, 1); bracket(x, X0 + t, 1 - S, 1, -1);
      arm(x, 1.18, 0.4, 1);
    } },
    E: { w: 1.2, draw(x, t) {
      stem(x, t);
      arm(x, 1.12, 0.34, -1); arm(x, 1.2, 0.38, 1);
      box(x, X0 + t - 0.02, 0.47, 0.8, 0.47 + S); box(x, 0.73, 0.35, 0.815, 0.675);
    } },
    X: { w: 1.38, draw(x, t) {
      const d = t + 0.05;
      poly(x, [[0.22, 1], [0.22 + d, 1], [0.9 + d, 0], [0.9, 0]]);
      poly(x, [[0.2, 0], [0.3, 0], [1.16, 1], [1.06, 1]]);
      box(x, 0.05, 1 - S, 0.39 + d, 1); box(x, 0.86, 1 - S, 1.34, 1); box(x, 0.02, 0, 0.5, S); box(x, 0.72, 0, 1.08 + d, S);
    } },
  };
  const PRINT_STEM = 0.25, ENGRAVE_STEM = 0.16;

  /** The wordmark `h` tall and `width` wide in all, centred on (cx, cy): the letters are narrowed to leave `gap` (in
   *  letter heights) between them. Uses fillStyle. */
  function wordmark(x, cx, cy, h, width, gap = 0.085) {
    const word = [...'ROLEX'].map(ch => GLYPH[ch]);
    const squeeze = (width / h - gap * (word.length - 1)) / word.reduce((s, g) => s + g.w, 0);
    x.save();
    x.translate(cx - width / 2, cy - h / 2); x.scale(h, h);
    for (const g of word) {
      x.save(); x.scale(squeeze, 1); g.draw(x, PRINT_STEM / Math.sqrt(squeeze)); x.restore();
      x.translate(g.w * squeeze + gap, 0);
    }
    x.restore();
  }

  // ---------------------------------------------------------------------------------------------
  // drawing helpers (millimetres, +Y up, angles clockwise from 12)

  function tick(x, deg, r0, r1, w) {
    const a = polar(r0, deg), b = polar(r1, deg);
    x.lineWidth = w; x.lineCap = 'butt';
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
  }
  function disc(x, r, fill) { x.fillStyle = fill; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); }

  /** A line of Jost capitals `width` wide, centred on (cx, y). Letters too wide for it are narrowed, never overlapped. */
  function line(x, str, cx, y, cap, width, weight = 500) {
    x.font = `${weight} ${(cap / 0.7) * 100}px Jost`;
    const natural = [...str].reduce((s, ch) => s + x.measureText(ch).width / 100, 0);
    const squeeze = Math.min(1, (width * 0.94) / natural);
    x.save();
    x.translate(cx, y); x.scale(squeeze, 1);
    letters(x, str, cap, { weight, fit: width / squeeze });
    x.restore();
  }

  // SWISS and MADE stand in the outer half of the minute track, either side of a small coronet at 6 o'clock; the four
  // minute marks above them (28, 29, 31, 32) are cut short and the mark at 30 gives way to the coronet.
  const SWISS_R = own('dial', 'SWISS_R', 13.14), SWISS_CAP = own('dial', 'SWISS_CAP', 0.33);
  // The printed lines: middle of the line above the centre, height of a capital, width.
  const PRINTED = own('dial', 'PRINTED', { rolex: [4.75, 1.1, 6.9], oyster: [3.5, 0.5, 10.2], name: [-4.75, 0.8, 9.4], chronometer: [-5.8, 0.47, 10.6], certified: [-6.7, 0.47, 8.2] });
  const ENGRAVE_R = (D.dialR + D.rehautR) / 2 + GUARD;

  /** The fine rays of the brushing: thin light and dark streaks running out from the centre. */
  function rays(x, pal) {
    const r = rng(11);
    x.lineCap = 'butt';
    for (let n = 0; n < SUNRAY.rays; n++) {
      const a = r() * TAU, r0 = r() * r() * 9, r1 = Math.min(SLATE_R, r0 + 2 + r() * 12);
      x.strokeStyle = (n & 1) ? pal.rayLight : pal.rayDark;
      x.globalAlpha = 0.02 + 0.05 * r();
      x.lineWidth = 0.008 + 0.02 * r() * r();
      x.beginPath(); x.moveTo(r0 * Math.sin(a), r0 * Math.cos(a)); x.lineTo(r1 * Math.sin(a), r1 * Math.cos(a)); x.stroke();
    }
    x.globalAlpha = 1;
  }

  /**
   * Paint the dial and the rehaut's engraving. `pal` supplies the paints, so the same drawing gives the colour
   * texture and, with another palette, the surface texture (print can then never drift from its finish).
   */
  function paintDial(x, pal) {
    x.fillStyle = pal.steel; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    disc(x, SLATE_R, pal.ground);
    if (pal.rayLight) rays(x, pal);

    // minute track: 60 marks, a little bolder at the hours
    x.strokeStyle = pal.print;
    for (let i = 0; i < 60; i++) {
      if (i === 15 && DATE.onTrack) continue;
      if (i === 30) continue;
      const short = Math.abs(i - 30) <= 2;
      tick(x, i * 6, D.trackR0, short ? SWISS_R - SWISS_CAP / 2 - 0.07 : D.trackR1, i % 5 === 0 ? 0.15 : 0.085);
    }

    x.fillStyle = pal.word;
    wordmark(x, 0, ...PRINTED.rolex);
    x.fillStyle = pal.print;
    line(x, 'OYSTER PERPETUAL DATE', 0, ...PRINTED.oyster);
    x.fillStyle = pal.accent;
    line(x, 'YACHT-MASTER', 0, ...PRINTED.name, 400);
    x.fillStyle = pal.print;
    line(x, 'SUPERLATIVE CHRONOMETER', 0, ...PRINTED.chronometer);
    line(x, 'OFFICIALLY CERTIFIED', 0, ...PRINTED.certified);
    arcLetters(x, 'SWISS', SWISS_R, 187.55, SWISS_CAP, { weight: 500, inward: true, fit: 1.9 });
    arcLetters(x, 'MADE', SWISS_R, 172.5, SWISS_CAP, { weight: 500, inward: true, fit: 1.95 });
    drawCoronet(x, 0, -SWISS_R + 0.03, 0.66);

    // rehaut: one letter over each minute mark, tops outward, reading clockwise; a coronet at 12; the gap at 6 is
    // where the real ring carries a serial, and stays plain. On the right X stands at the hours, on the left R.
    x.fillStyle = pal.engrave;
    onCircle(x, ENGRAVE_R, 0, () => { x.scale(0.95, 0.76); drawCoronet(x, 0, 0, 1); });
    for (let i = 1; i < 60; i++) {
      if (i > 25 && i < 35) continue;
      const g = GLYPH['ROLEX'[i <= 25 ? (i - 1) % 5 : i % 5]];
      onCircle(x, ENGRAVE_R, i * 6, () => { x.scale(0.7, 0.56); x.translate(-g.w / 2, -0.5); g.draw(x, ENGRAVE_STEM); });
    }
  }

  const PRINT = '#f3f3ee';
  /** The paints of a dial: face is its row of faces.js, rose says that ROLEX is printed in gold, engrave the rehaut's lettering. */
  const colours = (face, rose, engrave) => ({ ground: face.sunray || face.lacquer, rayLight: face.rayLight, rayDark: face.rayDark, print: PRINT, word: rose ? ROSE_PRINT : PRINT, accent: face.accent, steel: '#ffffff', engrave });
  // Red is height (the rehaut's engraving is sunk), green is roughness, blue is how far the surface is metal.
  const byte = (v) => Math.round(255 * v);
  const PAINT = 'rgb(255,150,0)', REST = { print: PAINT, word: PAINT, accent: PAINT, steel: 'rgb(255,14,255)', engrave: 'rgb(0,135,255)' };
  const LACQUERED = { ground: `rgb(255,${byte(LACQUER.rough)},0)`, ...REST };
  const BRUSHED = {
    ground: `rgb(255,${byte(SUNRAY.rough)},${byte(SUNRAY.metal)})`,
    rayLight: `rgb(255,${byte(SUNRAY.rough - 0.12)},${byte(SUNRAY.metal)})`,
    rayDark: `rgb(255,${byte(SUNRAY.rough + 0.14)},${byte(SUNRAY.metal)})`,
    ...REST,
  };

  /**
   * The kit's mmCanvas, but drawn in software. On the graphics card a 4096 canvas came out wholly blank after one
   * large even-odd fill with curves (the O of the wordmark), with no message; a software canvas cannot fail that way.
   */
  function softCanvas(size, half) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d', { willReadFrequently: true });
    const k = size / (2 * half);
    x.setTransform(k, 0, 0, -k, size / 2, size / 2);
    return { c, x, k };
  }

  function canvasTexture(canvas, { srgb = true, aniso = 8 } = {}) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = aniso;
    return t;
  }

  /**
   * Which way the brushing spreads the light at each point of the plate: across the rays, that is, round the centre.
   * A lamp then lights two opposite wedges of the dial, which turn as the watch or the light does.
   */
  function sunrayMap(size = 512) {
    const data = new Uint8Array(size * size * 4);
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const xm = ((i + 0.5) / size * 2 - 1) * HALF, ym = ((j + 0.5) / size * 2 - 1) * HALF;
        const r = Math.hypot(xm, ym) || 1e-6, k = (j * size + i) * 4;
        data[k] = Math.round(127.5 - 127.5 * ym / r);
        data[k + 1] = Math.round(127.5 + 127.5 * xm / r);
        data[k + 2] = 255;
        data[k + 3] = 255;
      }
    }
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  /**
   * A STATED TRICK, for the rehaut alone: what it mirrors. The real ring stands inside the watch and mirrors the lit
   * dial, the crystal and its own far wall, so it reads bright from every side; the studio's map knows only a dark room
   * and a few lamps, and left it grey or black. This is a pale tent in front of the dial (+Z), with a brighter patch
   * up and to the left, where the key lamp is, some dim patches and a few hard edges, so the polish has something to show.
   */
  function tentMap(renderer) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#3c3e42'; x.fillRect(0, 0, 512, 256);
    const glow = (cx, cy, r0, r1, rgb, a = 1) => {
      const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1);
      g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    };
    glow(384, 128, 60, 150, '226,228,231');     // +Z is at three quarters of the way along, on the horizon
    glow(440, 78, 8, 52, '255,255,255');
    glow(322, 142, 4, 40, '70,74,80', 0.8);
    glow(404, 186, 4, 36, '84,88,94', 0.7);
    glow(372, 84, 2, 26, '96,100,106', 0.5);
    // hard edges, as the studio's lamps have: a mirror shows them crisp, and that is what says "polished"
    x.fillStyle = '#ffffff'; x.fillRect(346, 60, 64, 16);
    x.fillStyle = 'rgba(58,62,68,0.85)'; x.fillRect(352, 96, 7, 84); x.fillRect(428, 110, 5, 70);
    const flat = new THREE.CanvasTexture(c);
    flat.mapping = THREE.EquirectangularReflectionMapping;
    flat.colorSpace = THREE.SRGBColorSpace;
    // Blurred for every roughness here and now, at build time. Left to the renderer, that work runs inside the first
    // frame and the frame's triangle count (the report's) comes out short.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromEquirectangular(flat);
    pmrem.dispose(); flat.dispose();
    target.texture.addEventListener('dispose', () => target.dispose());   // the stage frees the texture; this frees the rest
    return target.texture;
  }

  /** Texture coordinates on the dial canvas for geometry in plan, read `push` further from the centre than it stands. */
  function dialUV(g, push = 0) {
    const p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), r = Math.hypot(px, py) || 1, k = (r + push) / r;
      uv[i * 2] = 0.5 + px * k / (2 * HALF);
      uv[i * 2 + 1] = 0.5 + py * k / (2 * HALF);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }

  // ---------------------------------------------------------------------------------------------
  // date

  const rectAt = (cx, cy, w, h) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];

  /** A strip of flat faces between two outlines of the same count, facing into the opening. */
  function collar(a, za, b, zb) {
    const P = [], n = a.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      P.push(a[i][0], a[i][1], za, a[j][0], a[j][1], za, b[i][0], b[i][1], zb);
      P.push(a[j][0], a[j][1], za, b[j][0], b[j][1], zb, b[i][0], b[i][1], zb);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    return g;
  }

  function dateDisc(aniso) {
    const pad = 0.4, w = DATE.w + 2 * pad, h = DATE.h + 2 * pad;
    const c = document.createElement('canvas');
    c.width = 768; c.height = Math.round(768 * h / w);
    const x = c.getContext('2d', { willReadFrequently: true }), k = c.width / w;
    const map = canvasTexture(c, { aniso });
    const draw = (day) => {
      x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
      x.fillStyle = '#f2f1ec'; x.fillRect(-w / 2, -h / 2, w, h);
      // the dial's thickness shades the disc along the window's edges, most under the top and left (the key lamp's side)
      const shade = (x0, y0, x1, y1, a) => {
        const gr = x.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, `rgba(20,22,28,${a})`); gr.addColorStop(1, 'rgba(20,22,28,0)');
        x.fillStyle = gr; x.fillRect(-w / 2, -h / 2, w, h);
      };
      shade(0, DATE.h / 2 + 0.05, 0, DATE.h / 2 - 0.4, 0.3);
      shade(-DATE.w / 2 - 0.05, 0, -DATE.w / 2 + 0.3, 0, 0.16);
      // bold round black figures: Jost, semi-bold, a little narrowed to the real ones' width
      x.fillStyle = '#0b0c0e';
      x.save();
      x.scale(DATE.stretch, 1);
      letters(x, String(day), DATE.numeral, { weight: 600 });
      x.restore();
      map.needsUpdate = true;
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 }));
    mesh.name = 'date disc';
    mesh.position.set(DATE.x, 0, D.dialZ - DATE.drop);
    mesh.receiveShadow = true;
    return { mesh, draw };
  }

  // ---------------------------------------------------------------------------------------------
  // applied furniture

  /** A smooth skin over outlines of the same count: rings[j] = [outline, z], from the outer foot up and over inwards. */
  function loft(rings) {
    const ni = rings[0][0].length, nj = rings.length;
    return gridGeo(ni, nj,
      (i, j, out) => { const p = rings[j][0][i]; out[0] = p[0]; out[1] = p[1]; out[2] = rings[j][1]; },
      (i, j, out) => { out[0] = i / ni; out[1] = j / (nj - 1); }, { closedI: true });
  }

  /** Cross-section of a surround `w` wide: [distance in from the outer edge, height], a wall and a rounded bead. */
  function beadProfile(w) {
    const { top: H, bead: b } = MARKER, out = [[0, -0.05], [0, H - b - 0.06]];
    for (let n = 0; n <= 12; n++) {
      const t = Math.PI * (1 - n / 12);
      out.push([w / 2 + (w / 2) * Math.cos(t), H - b + b * Math.sin(t)]);
    }
    return out;
  }

  /** A round plot: a turned surround with a rounded crest, and its lume, slightly domed, just under the crest. */
  function plotMarker() {
    const R = D.plotD / 2, { top: H, rim: W, sink } = MARKER, L = R - W + 0.015, T = H - sink;
    const metal = lathe([beadProfile(W).map(([d, z]) => [R - d, z])], { segs: 112 });
    const lume = lathe([
      [[L, H - 0.2], [L, T - 0.022]],
      [[L, T - 0.022], [L - 0.025, T - 0.008], [L - 0.1, T - 0.002], [0, T]],
    ], { segs: 80 });
    return { metal, lume };
  }

  /** A marker with straight sides (bar or triangle) from its sharp outline, anticlockwise: its surround and its lume. */
  function polyMarker(sharp, rim) {
    const { top: H, round, sink } = MARKER;
    const rings = beadProfile(rim).map(([d, z]) => [roundPoly(insetPoly(sharp, d), Math.max(round - d, 0.035), 8), z]);
    const lume = bevelPlate(roundPoly(insetPoly(sharp, rim - 0.015), 0.04, 3), H - 0.2, H - sink, 0.025, { drop: 0.012 });
    return { metal: loft(rings), lume };
  }

  function furniture(M, report) {
    const metal = [], lume = [];
    const flat = (g) => (g.index ? g.toNonIndexed() : g);
    const add = (m, turn = 0, at = null) => {
      for (const [list, g] of [[metal, m.metal], [lume, m.lume]]) list.push(xform(flat(g), { rz: turn, t: at }));
    };
    // triangle at 12, its point towards the centre (rounding the point shortens it, so the outline is drawn longer)
    const half = D.triW / 2, slant = Math.hypot(half, D.triR1 - D.triR0);
    const sharp = MARKER.round * (slant / half - 1);
    add(polyMarker([[-half, D.triR1], [0, D.triR0 - sharp], [half, D.triR1]], MARKER.triRim));
    // bars at 6 and 9
    const b = D.barW / 2;
    for (const hour of [6, 9]) add(polyMarker([[-b, D.barR0], [b, D.barR0], [b, D.barR1], [-b, D.barR1]], MARKER.barRim), -hour * 30 * DEG);
    // round plots at the other hours; nothing at 3, where the date is
    for (const hour of [1, 2, 4, 5, 7, 8, 10, 11]) {
      const at = polar(D.plotR, hour * 30);
      add(plotMarker(), 0, [at[0], at[1], 0]);
    }
    // the coronet above the wordmark, applied metal
    for (const shape of coronetShapes(CORONET.h, 0, CORONET.y, 24)) {
      const g = bevelPlate(shape, -0.02, CORONET.top, 0.022, { drop: 0.035 });
      g.deleteAttribute('uv');
      metal.push(g);
    }
    for (const g of [...metal, ...lume]) g.deleteAttribute('uv');

    const g = new THREE.Group();
    g.name = 'applied markers';
    g.position.z = D.dialZ;
    const a = new THREE.Mesh(merge(metal), M.gold), l = new THREE.Mesh(merge(lume), M.white);
    a.name = 'marker surrounds and coronet'; l.name = 'marker lume';
    a.castShadow = true; a.receiveShadow = true; l.receiveShadow = true;
    g.add(a, l);
    if (!(MARKER.sink > 0.02 && MARKER.sink < MARKER.bead)) report.warnings.push('dial: the lume does not stand just under its surround\'s crest');
    return g;
  }

  // ---------------------------------------------------------------------------------------------

  function buildDial({ M, F, renderer, report, model }) {
    const face = faceOf(model), everose = WORN[model.metal].applied === 'everose';
    const group = new THREE.Group();
    group.name = 'dial';
    const size = Math.min(4096, renderer.capabilities.maxTextureSize);
    const aniso = M.maxAniso;
    if (document.fonts) {
      for (const weight of [400, 500, 600]) {
        if (!document.fonts.check(`${weight} 40px Jost`)) report.warnings.push(`dial: Jost ${weight} is not loaded, the lettering fell back to another face`);
      }
    }

    const colour = softCanvas(size, HALF);
    paintDial(colour.x, colours(face, everose, '#8e9096'));
    const surface = softCanvas(size / 2, HALF);
    paintDial(surface.x, face.sunray ? BRUSHED : LACQUERED);
    const map = canvasTexture(colour.c, { aniso });
    // the wordmark's row, from the centre line to the X: some of it must be print
    const probe = colour.x.getImageData(size / 2, Math.round(size / 2 - 4.75 * colour.k), Math.round(3.4 * colour.k), 1).data;
    let lit = 0;
    for (let i = 0; i < probe.length; i += 4) lit = Math.max(lit, probe[i]);
    if (lit < 200) report.warnings.push('dial: the print did not reach the canvas (the wordmark\'s row holds no white)');
    const surf = canvasTexture(surface.c, { srgb: false, aniso });

    const gold = F.applied;   // white gold, or the gold of the case
    const white = M.lume.clone();
    white.name = 'lume';
    white.color.set(LUME);

    // plate: brushed in rays or lacquered, cut away for the date
    const fw = DATE.w + 2 * DATE.frameX, fh = DATE.h + 2 * DATE.frameY;
    const outer = roundPoly(rectAt(DATE.x, 0, fw, fh), DATE.round + 0.16, 6);
    const step = roundPoly(rectAt(DATE.x, 0, fw - 2 * DATE.rim, fh - 2 * DATE.rim), DATE.round + 0.12, 6);
    const inner = roundPoly(rectAt(DATE.x, 0, DATE.w, DATE.h), DATE.round, 6);
    const shape = new THREE.Shape();
    shape.absarc(0, 0, D.dialR + 0.15, 0, TAU, false);
    const hole = new THREE.Path();
    outer.forEach((p, i) => (i ? hole.lineTo(p[0], p[1]) : hole.moveTo(p[0], p[1])));
    hole.closePath();
    shape.holes.push(hole);
    // A metal whose roughness is far greater across the rays than along them (the anisotropy map says which way that
    // is at each point). The print's share of the same maps is not metal and has no grain.
    const slate = new THREE.MeshPhysicalMaterial({
      map, roughnessMap: surf, metalnessMap: surf, roughness: 1, metalness: 1,
      ...(face.sunray ? { anisotropy: SUNRAY.anisotropy, anisotropyMap: sunrayMap() } : {}),
    });
    slate.name = `${model.dial} plate and print`;
    const plate = new THREE.Mesh(dialUV(new THREE.ShapeGeometry(shape, 240)), slate);
    plate.name = 'dial plate';
    plate.position.z = D.dialZ;
    plate.receiveShadow = true;
    group.add(plate);

    // date: a thin polished rim, the window's sloping frame, its walls, and the white disc below
    const z = D.dialZ;
    const rim = new THREE.Mesh(collar(outer, z + 0.001, step, z - 0.03), gold);
    rim.name = 'date window rim';
    const frameMat = new THREE.MeshPhysicalMaterial({ color: face.frame, roughness: 0.42, metalness: 0.8 });
    frameMat.name = 'date window frame';
    const frame = new THREE.Mesh(merge([
      collar(step, z - 0.03, inner, z - DATE.slope),
      collar(inner, z - DATE.slope, inner, z - DATE.drop - 0.02),
    ]), frameMat);
    frame.name = 'date window frame and walls';
    frame.receiveShadow = true; rim.receiveShadow = true;
    const date = dateDisc(aniso);
    const dateGroup = new THREE.Group();
    dateGroup.name = 'date';
    dateGroup.add(rim, frame, date.mesh);
    group.add(dateGroup);

    // rehaut: a bright polished cone, a touch bowed so its reflection turns across the width, engraved all round
    // of the case's metal
    const steel = twin(F.case.polished);
    steel.name = 'rehaut';
    steel.map = map; steel.roughnessMap = surf; steel.roughness = 1; steel.bumpMap = surf; steel.bumpScale = 0.05;
    steel.envMap = tentMap(renderer); steel.envMapIntensity = 1.25;
    const r1 = D.rehautR, z1 = D.rehautZ, r0 = D.dialR, z0 = D.dialZ + 0.02;
    const len = Math.hypot(r1 - r0, z1 - z0), nr = -(z1 - z0) / len, nz = (r1 - r0) / len;
    const cone = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, bow = 0.03 * 4 * u * (1 - u);
      cone.push([r1 + (r0 - r1) * u + nr * bow, z1 + (z0 - z1) * u + nz * bow]);
    }
    // listed from the top outer edge down to the dial, so it faces inward and up
    const ring = lathe([[[r1 + 0.1, z1], [r1 + 0.03, z1], [r1, z1]], cone], { segs: 288 });
    // A STATED TRICK, as on the GMT: the kit's metal mirrors only the room. The real ring, seen from the front, mirrors
    // the dial and by it the light above, and reads bright. So its shading normals are leaned back from the true
    // 53 degrees to between 25 (at the dial) and 10 (at the top), and it mirrors the wall and lamps in front instead.
    // And it mirrors a light tent of its own (tentMap), not the dark room: see there.
    {
      const p = ring.attributes.position, n = ring.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        if (n.getZ(i) > 0.99) continue;   // the flat lip at the top
        const px = p.getX(i), py = p.getY(i), r = Math.hypot(px, py);
        const u = Math.min(1, Math.max(0, (p.getZ(i) - z0) / (z1 - z0))), lean = (25 - 15 * u) * DEG;
        n.setXYZ(i, -px / r * Math.sin(lean), -py / r * Math.sin(lean), Math.cos(lean));
      }
    }
    const rehaut = new THREE.Mesh(dialUV(ring, GUARD), steel);
    rehaut.name = 'rehaut';
    rehaut.receiveShadow = true;
    group.add(rehaut);

    group.add(furniture({ gold, white }, report));

    // Heights from the dial up: print is in the plate itself, so nothing shares a plane with it.
    const order = [
      ['the date disc', D.dialZ - DATE.drop], ['the dial', D.dialZ], ['the applied coronet', D.dialZ + CORONET.top],
      ['the lume', D.markerTop - MARKER.sink], ['the markers\' crests', D.markerTop], ['the hour hand\'s underside', D.hourZ - 0.12],
    ];
    for (let i = 1; i < order.length; i++) {
      if (!(order[i][1] - order[i - 1][1] >= 0.02)) report.warnings.push(`dial: ${order[i][0]} does not stand clear above ${order[i - 1][0]}`);
    }
    if (!(D.rehautZ < D.gasketZ)) report.warnings.push('dial: the rehaut reaches the gasket');
    if (!(DATE.x + fw / 2 < (DATE.onTrack ? D.trackR1 : D.trackR0 - 0.3))) report.warnings.push('dial: the date window reaches the minute track');
    if (!(Math.abs(DATE.x - D.lensX) + fw / 2 < D.lensHalfX && fh / 2 < D.lensHalfY)) report.warnings.push('dial: the date window is not wholly under the lens');

    const pxPerMm = size / (2 * HALF);
    if (0.47 * pxPerMm < 20) report.warnings.push(`dial: 0.47 mm capitals get only ${(0.47 * pxPerMm).toFixed(0)} pixels`);
    report.dial = { texture: size, pixelsPerMm: +pxPerMm.toFixed(1), smallCapsPixels: +(0.47 * pxPerMm).toFixed(0), date: null, dateSeenAt: DATE.x };

    let day = 0;
    const tick = (now) => {
      const d = now.getDate();
      if (d !== day) { day = d; date.draw(d); report.dial.date = d; }
    };
    // the light tent the rehaut mirrors is this dial's own; the display case may have put its room in the material's place
    const tent = steel.envMap, dispose = () => tent.dispose();
    return { group, tick, dispose };
  }

  return { buildDial };
};
