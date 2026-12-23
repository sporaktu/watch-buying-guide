// The snow dial: one plate whose relief is worked out in snow.js, with its prints, the applied markers and GS, the date,
// and the sunk power-reserve fan with its hand. Sizes from dims.js; the rest was read off the flattened macros.
//
// The snow is relief, not a picture: the plate itself is bent by the soft swells, and everything finer reaches the light
// through a normal map worked out from the same heights. A second map holds how much of the sky each hollow sees. So it
// turns with the light: nearly plain white square on, fine grey ripples and furrows when the light rakes across it.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, roundPoly, bevelPlate, merge, xform } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { kept } from '../../kit/kept.js';
import { D, smoothRun } from './dims.js';
import { GS_DIAL, NAME, markShapes, plainText, plainArc, plainWidth } from './letters.js';
import { facets, plain } from './facet.js';
import { snowHeights, soften } from './snow.js';

const RAD = Math.PI / 180, HALF = D.dialR + 0.2, N = 2048;
const FAN_DEPTH = D.prDrop;
const FLOOR = D.dialZ - FAN_DEPTH;
const SNOW_SLOPE = 2.7;             // [E] set so the snow's contrast in the front view is that of the maker's front picture (0.038 here, 0.035 there)
const WHITE = '#eceeef';

// --- outlines -----------------------------------------------------------------------------------------------------------

/** Outline of the fan, anticlockwise: arc, the two straight sides prSide outside the pivot's lines, the round end. */
function fanOutline(grow = 0) {
  const R = D.prR + grow, s = D.prSide + grow, h = D.prHub + grow, a0 = D.prEmpty * RAD, a1 = D.prFull * RAD, rc = 0.28 + grow, pts = [];
  const side = (a, r, off) => [D.prX + r * Math.cos(a) + off * Math.sin(a), D.prY + r * Math.sin(a) - off * Math.cos(a)];
  const e = Math.asin(s / R);
  const foot = Math.sqrt(h * h - s * s);                    // where a side runs into the round end
  // right side upwards, then the arc from the empty mark round to the full one, then back to the round end
  const p0 = side(a0, foot, s), p1 = side(a0, R * Math.cos(e), s), p2 = side(a1, R * Math.cos(e), -s), p3 = side(a1, foot, -s);
  const arcPts = [];
  for (let i = 1; i < 60; i++) { const a = a0 - e + (a1 - a0 + 2 * e) * i / 60; arcPts.push([D.prX + R * Math.cos(a), D.prY + R * Math.sin(a), 0]); }
  pts.push(...roundPoly([[...p0, 0], [...p1, rc], ...arcPts, [...p2, rc], [...p3, 0]], 0, 6));
  // round end: a plain circle about the pivot, from the full side's foot under it to the right side's foot
  const from = Math.atan2(p3[1] - D.prY, p3[0] - D.prX);
  let to = Math.atan2(p0[1] - D.prY, p0[0] - D.prX);
  while (to < from) to += 2 * Math.PI;
  for (let i = 1; i < 40; i++) { const a = from + (to - from) * i / 40; pts.push([D.prX + h * Math.cos(a), D.prY + h * Math.sin(a)]); }
  return pts;
}
/** Signed distance to a closed outline (negative inside) and the nearest point on it. */
function nearest(poly, x, y) {
  let best = 1e9, bx = 0, by = 0, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [x1, y1] = poly[i], [x0, y0] = poly[j], dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1e-9;
    const t = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / l)), px = x0 + t * dx, py = y0 + t * dy, d = (x - px) ** 2 + (y - py) ** 2;
    if (d < best) { best = d; bx = px; by = py; }
    if ((y1 > y) !== (y0 > y) && x < (x0 - x1) * (y - y1) / (y0 - y1) + x1) inside = !inside;
  }
  return { d: (inside ? -1 : 1) * Math.sqrt(best), x: bx, y: by };
}

// --- the snow plate ----------------------------------------------------------------------------------------------------

/** The plate as a fine grid with the fan and the date window cut out: grid points near an edge are moved onto it. */
function plateGeo(swell, holes) {
  const c = 0.17, n = Math.ceil(D.dialR / c) + 1, W = 2 * n + 1, id = new Int32Array(W * W).fill(-1), P = [], U = [], idx = [];
  const boxes = holes.map((h) => [Math.min(...h.map((p) => p[0])) - 0.3, Math.max(...h.map((p) => p[0])) + 0.3, Math.min(...h.map((p) => p[1])) - 0.3, Math.max(...h.map((p) => p[1])) + 0.3]);
  const inHole = (x, y) => holes.some((h, i) => x > boxes[i][0] && x < boxes[i][1] && y > boxes[i][2] && y < boxes[i][3] && nearest(h, x, y).d < 0);
  const at = (x, y) => { const i = Math.min(N - 1, Math.max(0, Math.round((x + HALF) / (2 * HALF) * N - 0.5))), j = Math.min(N - 1, Math.max(0, Math.round((y + HALF) / (2 * HALF) * N - 0.5))); return swell[j * N + i]; };
  const point = (i, j) => {
    const k = j * W + i;
    if (id[k] >= 0) return id[k];
    let x = (i - n) * c, y = (j - n) * c, edge = 0;
    const r = Math.hypot(x, y);
    if (Math.abs(r - D.dialR) < 0.72 * c || r > D.dialR) { x *= D.dialR / r; y *= D.dialR / r; }
    holes.forEach((h, q) => {
      if (x < boxes[q][0] || x > boxes[q][1] || y < boxes[q][2] || y > boxes[q][3]) return;
      const e = nearest(h, x, y);
      if (Math.abs(e.d) < 0.72 * c) { x = e.x; y = e.y; edge = 1; }
    });
    P.push(x, y, D.dialZ + (edge ? 0 : at(x, y))); U.push((x + HALF) / (2 * HALF), (y + HALF) / (2 * HALF));
    return (id[k] = P.length / 3 - 1);
  };
  for (let j = 0; j < W - 1; j++) for (let i = 0; i < W - 1; i++) {
    const x = (i - n + 0.5) * c, y = (j - n + 0.5) * c;
    if (Math.hypot(x, y) > D.dialR + 0.2 * c || inHole(x, y)) continue;
    const a = point(i, j), b = point(i + 1, j), d = point(i, j + 1), e = point(i + 1, j + 1);
    if ((i + j) & 1) idx.push(a, b, e, a, e, d); else idx.push(a, b, d, b, e, d);
  }
  const g = new THREE.BufferGeometry(), nrm = new Float32Array(P.length);
  for (let i = 2; i < nrm.length; i += 3) nrm[i] = 1;        // the map holds the slopes, swells included
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

async function snowMaps(renderer) {
  const [normalPic, skyPic, swellPic, print] = await kept('grand-seiko-snowflake', 'dial', [], () => {
    const h = snowHeights(N, HALF), swell = soften(h, N, 7), wide = soften(h, N, 22), d = 2 * HALF / N;
    const normal = new Uint8Array(N * N * 4), sky = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, i0 = i ? k - 1 : k, i1 = i < N - 1 ? k + 1 : k, j0 = j ? k - N : k, j1 = j < N - 1 ? k + N : k;
      const gx = -(h[i1] - h[i0]) / (2 * d) * SNOW_SLOPE, gy = -(h[j1] - h[j0]) / (2 * d) * SNOW_SLOPE, l = 1 / Math.sqrt(1 + gx * gx + gy * gy);
      normal[k * 4] = 127.5 + 127.5 * gx * l; normal[k * 4 + 1] = 127.5 + 127.5 * gy * l; normal[k * 4 + 2] = 127.5 + 127.5 * l; normal[k * 4 + 3] = 255;
      // how open the hollow is: against its near and its wider surroundings
      sky[k] = 255 * Math.min(1, Math.max(0.3, 1 - 16 * Math.max(0, swell[k] - h[k]) - 9 * Math.max(0, wide[k] - swell[k])));
    }
    return [{ data: normal, width: N, height: N }, { data: sky, width: N, height: N }, { data: swell, width: N, height: N }, printCanvas()];
  });
  const tex = (data, format) => {
    const t = new THREE.DataTexture(data, N, N, format);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 1; t.unpackAlignment = 1; t.needsUpdate = true;
    return t;
  };
  return { normal: tex(normalPic.data, THREE.RGBAFormat), sky: tex(skyPic.data, THREE.RedFormat), swell: swellPic.data, print };
}

/** Everything printed flat on the snow: the minute track, SPRING DRIVE and the line at the lower edge. */
function printCanvas() {
  const { c, x } = mmCanvas(4096, HALF);
  x.fillStyle = WHITE; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = '#1b1b1e';
  for (let m = 0; m < 60; m++) {
    if (m % 5 === 0 && m !== 15) continue;                    // a marker stands there
    x.save(); x.rotate(-m * 6 * RAD);
    if (m === 15) { const [a, b, w] = D.dateTick; x.fillRect(-w / 2, a, w, b - a); } else x.fillRect(-D.tickW / 2, D.tickR - D.tickLen / 2, D.tickW, D.tickLen);
    x.restore();
  }
  x.strokeStyle = '#1b2350'; x.lineCap = 'butt';
  plainText(x, 'SPRING DRIVE', 0, D.driveY, D.driveCap, { weight: 0.195, fit: D.driveW });
  x.strokeStyle = '#2a2a2e';
  // JAPAN is larger than the code after it; all of it stands on one circle just outside the minute track.
  // [str, degrees from 6 o'clock towards 3, cap, width over all]
  for (const [str, deg, cap, w] of [['JAPAN', -8.6, 0.42, 2.15], ['9R65-0BL0', 3.2, 0.34, 3.05], ['T', 10.9, 0.33, 0], ['2', 13.6, 0.33, 0]]) {
    const track = w ? (w - plainWidth(str, cap, 0)) / cap / (str.length - 1) : 0;
    plainArc(x, str, 15.38, 270 + deg, cap, { weight: 0.18, track, inward: true });
  }
  return c;
}

// --- applied parts -----------------------------------------------------------------------------------------------------

/** A marker at `deg` clockwise from 12: flat mirror top, a bevel on all four sides, a short upright flank under them. */
function marker(deg, wOut, wIn, side, end) {
  const r0 = D.markerR0, r1 = D.markerR1, zTop = D.markerTop, zMid = zTop - side * 0.9, z0 = D.dialZ - 0.12;
  const quad = (a, b, y0, y1, z) => [[-a, y0, z], [a, y0, z], [b, y1, z], [-b, y1, z]];
  const at = (y) => (wIn + (wOut - wIn) * (y - r0) / (r1 - r0)) / 2, yi = r0 + end, yo = r1 - end * 0.62;
  const g = facets([quad(wIn / 2, wOut / 2, r0, r1, z0), quad(wIn / 2, wOut / 2, r0, r1, zMid), quad(at(yi) - side, at(yo) - side, yi, yo, zTop)]);
  return xform(g, { rz: -deg * RAD });
}
function markers() {
  const list = [marker(0, D.marker12[0], D.marker12[1], 0.33, 0.35)];
  for (const a of [180, 270]) list.push(marker(a, D.markerQ[0], D.markerQ[1], 0.29, 0.34));
  for (const a of [30, 60, 120, 150, 210, 240, 300, 330]) list.push(marker(a, D.marker[0], D.marker[1], 0.24, 0.3));
  return list;
}

/** The date's frame: a bevel outside, a narrow flat, a step sloping in to the window, a wall down to the ring. */
function dateFrame() {
  const [x0, x1, h] = D.dateFrame, [a0, a1, b] = D.dateHole, box = (l, r, v, z) => [[l, -v, z], [r, -v, z], [r, v, z], [l, v, z]];
  const top = D.dialZ + 0.42;
  return facets([
    box(x0, x1, h, D.dialZ - 0.12), box(x0, x1, h, top - 0.24), box(x0 + 0.24, x1 - 0.24, h - 0.24, top),
    box(a0 - 0.03, a1 + 0.03, b + 0.03, D.dialZ + 0.2), box(a0, a1, b, D.dialZ + 0.16), box(a0, a1, b, D.dialZ - D.dateDrop - 0.05),
  ], false);
}
/** The date ring where it shows, redrawn when the day changes. Figures: a plain wide grotesque; a single one is wider. */
function dateRing(F, snowWhite) {
  const [x0, x1, h] = D.dateHole, w = x1 - x0 + 0.5, t = 2 * h + 0.5, K = 192, c = document.createElement('canvas');
  c.width = Math.round(w * K); c.height = Math.round(t * K);
  const x = c.getContext('2d'), map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, t), new THREE.MeshPhysicalMaterial({ map, roughness: 0.55, metalness: 0, specularIntensity: 0.4 }));
  mesh.position.set((x0 + x1) / 2, 0, D.dialZ - D.dateDrop);
  mesh.receiveShadow = true; mesh.name = 'date ring';
  let day = 0;
  return { mesh, show(date) {
    const n = date.getDate();
    if (n === day) return;
    day = n;
    x.setTransform(K, 0, 0, -K, c.width / 2, c.height / 2);
    x.fillStyle = snowWhite; x.fillRect(-w, -t, 2 * w, 2 * t);
    x.strokeStyle = '#19191b';
    const s = String(n), cap = 1.62, wide = s.length === 1 ? 1.95 : 1.16;      // [R] the 6 is 2.4 wide, 15 is 2.75 over all
    x.save(); x.scale(wide, 1); plainText(x, s, 0, 0, cap, { weight: 0.135, track: s.length === 1 ? 0 : 0.1 }); x.restore();
    map.needsUpdate = true;
  } };
}

// --- the power-reserve fan ----------------------------------------------------------------------------------------------

/** Where the ribs begin, by angle: the ribbed band is a crescent, 1.5 wide at the full end and gone at the empty one. */
const ribStart = smoothRun([[90, 4.72], [94, 4.62], [105.8, 4.23], [121.5, 3.79], [145.6, 3.36], [165, 3.18], [215, 3.16]]);
function fanFloor(outline) {
  const inside = (x, y) => nearest(outline, x, y).d;
  // One polar sheet about the pivot. The part of it outside the outline runs in under the snow plate.
  const R1 = D.prR + 0.2, a0 = 68, a1 = 212, cols = 4 * 72 + 1, rows = 4 * 44, H = (r, a) => {
    const s = ribStart(a);
    if (r > s) {                                             // ribs: a flat land, then a round hollow
      const u = ((a - 184.6) / 5.45 % 1 + 1.5) % 1, hollow = u > 0.25 && u < 0.75 ? Math.cos((u - 0.5) * 2 * Math.PI) : 0;
      const lip = Math.min(1, (r - s) / 0.12);
      return hollow > 0 ? -0.085 * Math.sqrt(hollow) * lip : 0;
    }
    if (r > s - 0.1) return 0;                               // a smooth line between ribs and grooves
    const u = (r / 0.1) % 1; return -0.022 * (1 - Math.abs(2 * u - 1)) * Math.min(1, (s - 0.1 - r) / 0.05);
  };
  void inside;
  const flat = gridGeo(cols, rows, (i, j, o) => {
    const a = a0 + (a1 - a0) * i / (cols - 1), r = 0.3 + (R1 - 0.3) * j / (rows - 1);
    o[0] = D.prX + r * Math.cos(a * RAD); o[1] = D.prY + r * Math.sin(a * RAD); o[2] = FLOOR + H(r, a);
  }, (i, j, o) => { o[0] = 0; o[1] = 0; }, { flip: true });
  // the rest of the round end, behind the pivot
  const back = gridGeo(60, 60, (i, j, o) => {                 // far enough out to close the corners beside the straight sides
    const a = 205 + (435 - 205) * i / 59, r = 0.3 + (2.05 - 0.3) * j / 59, u = (r / 0.1) % 1;
    o[0] = D.prX + r * Math.cos(a * RAD); o[1] = D.prY + r * Math.sin(a * RAD); o[2] = FLOOR - 0.004 - 0.022 * (1 - Math.abs(2 * u - 1));
  }, (i, j, o) => { o[0] = 0; o[1] = 0; }, { flip: true });
  return merge([flat, back]);
}
/** The sloping wall round the fan, from the snow's edge down and in to the floor. */
function fanWall(outer, inner) {
  const n = outer.length;
  return gridGeo(n, 4, (i, j, o) => {
    const t = [0, 0.12, 0.9, 1][j], p = outer[i], q = inner[i];
    o[0] = p[0] + (q[0] - p[0]) * t; o[1] = p[1] + (q[1] - p[1]) * t; o[2] = D.dialZ + 0.004 - (FAN_DEPTH + 0.03) * [0, 0.05, 0.92, 1][j];
  }, (i, j, o) => { o[0] = 0; o[1] = 0; }, { closedI: true });
}
function reserveHand() {
  const L = D.prHand, z = D.prHubTop - 0.16, t = 0.2;
  // flat top, a bevel each side, and near the point a ridge that runs out to it
  const ring = (w0, w1, l, e, zz) => [[0.3, -w0, zz], [l, -w1, zz], [l + e, 0, zz], [l, w1, zz], [0.3, w0, zz]];
  const hand = facets([ring(0.23, 0.17, L - 0.3, 0.3, z - t), ring(0.23, 0.17, L - 0.3, 0.3, z - 0.07), ring(0.15, 0.09, L - 0.62, 0.34, z)], true, true);
  const hub = lathe([[[0.0, D.prHubTop], [0.42, D.prHubTop]].reverse(), [[0.48, D.prHubTop - 0.06], [0.42, D.prHubTop]], [[0.48, FLOOR - 0.05], [0.48, D.prHubTop - 0.06]]], { segs: 72 });
  return { hand, hub };
}

// --- the part -----------------------------------------------------------------------------------------------------------

/**
 * How the dial's white answers the lamps. White snow under a lamp runs far past what a screen can show, and its relief goes
 * with it: so light over uSnow.x climbs slowly instead of being cut off, and as much of the relief as that squeezes out is
 * put back from the angle between each grain and the key lamp. The display case lights the dial from all round, and warmly:
 * there the shading is drawn out about its usual brightness. Most of the lamps' tint is taken off.
 *
 * The snow's own colour is a mid grey, set for the studio's strong lamps. The room of the wrist view (kit/wrist.js, whose arm
 * is a child of the scene named 'wrist') is far dimmer, and there the dial came out grey beside other white dials: so on the
 * wrist its light is raised by WRIST, by day and at dusk, and the case's shading is left out.
 */
const WRIST = 1.7;
const onWrist = (scene) => scene.children.some((o) => o.name === 'wrist');
function white(m, uSnow, uCase) {
  const uWrist = m.userData.uWrist = { value: 0, lift: WRIST };   // 0: not on the wrist
  m.onBeforeRender = (_, scene) => { uWrist.value = onWrist(scene) ? uWrist.lift : 0; };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSnow, uCase, uWrist });
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uSnow; uniform vec2 uCase; uniform float uWrist;\nvoid main() {').replace('#include <opaque_fragment>', `
      {
        float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 ), shown = light;
        if ( uWrist > 0.0 ) shown = light * uWrist;
        #ifdef USE_ENVMAP
        else if ( envMapIntensity < 0.6 && diffuseColor.g > 0.4 ) shown = uCase.y * pow( light / 0.91, light < 0.91 ? uCase.x : 2.2 );
        #endif
        if ( shown > uSnow.x ) {
          float full = shown;
          shown = uSnow.x + uSnow.y * log( 1.0 + ( full - uSnow.x ) / uSnow.y );
          #if NUM_DIR_LIGHTS > 0
          vec3 lamp = directionalLights[ 0 ].direction;
          float relief = max( dot( normal, lamp ), 0.0 ) / max( dot( nonPerturbedNormal, lamp ), 0.25 );
          shown *= mix( 1.0, clamp( relief, 0.75, 1.15 ), uSnow.w * clamp( 2.0 * ( 1.0 - shown / full ), 0.0, 1.0 ) );
          #endif
        }
        outgoingLight = mix( outgoingLight, vec3( light ), uSnow.z ) * shown / light;
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'snowflake white';
}

export async function buildDial({ F, renderer, report }) {
  const group = new THREE.Group(), out = [];
  group.name = 'dial';
  const add = (geo, mat, name, { cast = false, receive = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = receive; group.add(m); return m; };

  const fan = fanOutline(), fanIn = fanOutline(-0.13), [hx0, hx1, hh] = D.dateHole;
  const windowHole = [[hx0 - 0.12, -hh - 0.12], [hx1 + 0.12, -hh - 0.12], [hx1 + 0.12, hh + 0.12], [hx0 - 0.12, hh + 0.12]];
  const maps = await snowMaps(renderer), map = new THREE.CanvasTexture(maps.print);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 1;
  // silver plating under thin clear lacquer: white, with a broad soft shine that the grain breaks up
  const snow = new THREE.MeshPhysicalMaterial({ map, color: new THREE.Color(0.71, 0.71, 0.71), normalMap: maps.normal, aoMap: maps.sky, aoMapIntensity: 1, roughness: 0.46, metalness: 0.4, specularIntensity: 1 });
  snow.userData.sparkle = { room: 'soft', strength: 1 };
  const uSnow = snow.userData.uSnow = { value: new THREE.Vector4(0.72, 0.10, 0.75, 1.8) };   // shoulder from, its climb, tint taken off, relief given back
  const uCase = snow.userData.uCase = { value: new THREE.Vector2(1.5, 0.9) };                 // the case: how far the shading is drawn out, brightness
  white(snow, uSnow, uCase);
  add(plateGeo(maps.swell, [fan, windowHole]), snow, 'snow');
  out.push(map, maps.normal, maps.sky);

  const satin = new THREE.MeshPhysicalMaterial({ color: 0xc4c6c8, roughness: 0.36, metalness: 0.35, specularIntensity: 0.9, side: THREE.DoubleSide });
  white(satin, uSnow, { value: new THREE.Vector2(1, 1.1) });   // the fan is plain metal: only the glare is held down
  add(merge([fanFloor(fan), fanWall(fan, fanIn)]), satin, 'power reserve floor');

  const block = (deg, r) => xform(bevelPlate(roundPoly([[-0.525, -0.2], [0.525, -0.2], [0.525, 0.2], [-0.525, 0.2]], 0.07, 3), FLOOR - 0.12, FLOOR + 0.3, 0.05), { rz: deg * RAD, t: [D.prX + r * Math.cos(deg * RAD), D.prY + r * Math.sin(deg * RAD), 0] });
  const gs = markShapes(GS_DIAL, 1, 0, D.gsY).map((s) => plain(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelOffset: -0.045, bevelSegments: 1, curveSegments: 1 })).translate(0, 0, D.dialZ - 0.03));
  add(merge([...markers(), dateFrame(), plain(block(D.prEmpty, 4.05)), plain(block(D.prFull, 4.02)), ...gs]), F.rhodium, 'markers', { cast: true });

  // the name is printed thick enough to stand up from the snow
  const name = markShapes(NAME, D.nameW / 100, 0, D.nameY);
  add(merge(name.map((s) => plain(new THREE.ExtrudeGeometry(s, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.006, bevelSegments: 1, curveSegments: 1 })).translate(0, 0, D.dialZ - 0.03))), F.black, 'Grand Seiko', { cast: true });

  const ring = dateRing(F, WHITE);
  group.add(ring.mesh);

  const pr = reserveHand(), pointer = new THREE.Group();
  pointer.name = 'power reserve hand';
  for (const [g, n] of [[pr.hand, 'hand'], [pr.hub, 'hub']]) { const m = new THREE.Mesh(g, F.rhodium); m.name = `power reserve ${n}`; m.castShadow = m.receiveShadow = true; pointer.add(m); }
  pointer.position.set(D.prX, D.prY, 0);
  pointer.rotation.z = (D.prFull - 0.1 * (D.prFull - D.prEmpty)) * RAD;     // worn all day: just under full
  group.add(pointer);

  for (const g of group.children) if (g.geometry) { g.geometry.computeBoundingBox(); if (!Number.isFinite(g.geometry.boundingBox.min.x)) report.warnings.push(`dial: ${g.name} has no shape`); }
  return { group, tick(date) { ring.show(date); }, dispose() { for (const t of out) t.dispose(); } };
}
