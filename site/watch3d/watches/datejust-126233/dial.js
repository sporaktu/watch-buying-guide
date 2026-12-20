// The Datejust 36 dial: champagne sunray, ten diamond hour markers in gold settings, a coronet at 12, the
// date window at 3 with its rotating date disc, printed wording, and the rehaut engraved ROLEX all round.
// One painter runs twice: colour (4096) and surface roughness (2048). Canvas textures are flipped vertically.
import * as THREE from '../../vendor/three.module.js';
import { DEG, gridGeo, bevelPlate, merge } from '../../kit/geo.js';
import { mmCanvas, digits, letters, polar } from '../../kit/type.js';
import { D } from './dims.js';
import { coronetShapes } from './coronet.js';
import { makeGold } from './finish.js';

const HALF = D.dialR + 0.05;
const CHAMPAGNE = '#e8c98a';
const CHAMPAGNE_DARK = '#cfa55c';
const INK = '#3a2c14'; // dark brown print on champagne
const MARKER_R = 12.1;  // [E] radius of the diamond markers' centres
const DIAMOND_HOURS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11]; // 12 is the coronet, 3 is the date

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Sunray: radial rays alternating light and dark champagne, plus the minute track and wording. */
function paintDial(x, surface) {
  // Base.
  x.fillStyle = surface ? '#8a8a8a' : CHAMPAGNE;
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  // Rays.
  const rays = 120;
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2, a1 = ((i + 0.5) / rays) * Math.PI * 2;
    x.beginPath();
    x.moveTo(0, 0);
    x.arc(0, 0, HALF, -a0, -a1);
    x.closePath();
    const even = i % 2 === 0;
    if (surface) x.fillStyle = even ? '#959595' : '#7d7d7d';
    else x.fillStyle = even ? '#f2d69e' : CHAMPAGNE_DARK;
    x.fill();
  }
  if (surface) return;
  // Minute track: 60 marks, hour marks longer and wider.
  x.strokeStyle = INK; x.fillStyle = INK;
  for (let i = 0; i < 60; i++) {
    const hour = i % 5 === 0;
    const r0 = hour ? D.trackR0 - 0.35 : D.trackR0;
    const [x0, y0] = polar(r0, i * 6), [x1, y1] = polar(D.trackR1, i * 6);
    x.lineWidth = hour ? 0.22 : 0.1;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
  }
  // Wording. Coronet at 12 is geometry; ROLEX under it, DATEJUST below the centre.
  x.fillStyle = INK;
  x.save(); x.translate(0, 9.6); letters(x, 'ROLEX', 1.5, { weight: 600, tracking: 0.12 }); x.restore();
  x.save(); x.translate(0, -3.4); letters(x, 'DATEJUST', 1.15, { weight: 500, tracking: 0.14 }); x.restore();
  x.save(); x.translate(0, -5.6); letters(x, 'SUPERLATIVE CHRONOMETER', 0.62, { weight: 500, tracking: 0.08 }); x.restore();
  x.save(); x.translate(0, -6.5); letters(x, 'OFFICIALLY CERTIFIED', 0.62, { weight: 500, tracking: 0.08 }); x.restore();
  x.save(); x.translate(0, -11.6); letters(x, 'SWISS MADE', 0.7, { weight: 500, tracking: 0.12 }); x.restore();
  // Date window frame: a dark aperture at 3 o'clock.
  x.fillStyle = '#1a1408';
  x.fillRect(D.dateR - D.dateW / 2, -D.dateH / 2, D.dateW, D.dateH);
}

function dialTexture(size, surface) {
  const { c, x } = mmCanvas(size, HALF);
  paintDial(x, surface);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = surface ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** A faceted brilliant stone: an octagonal table, a wider girdle and a pavilion to a culet, as flat
 *  triangles so each facet catches the light on its own. Local axes: x tangential, y radial. */
function facetedStone(rx, ry, zTable, zGirdle, zCulet) {
  const ring = (r, z) => Array.from({ length: 8 }, (_, k) => {
    const a = k * Math.PI / 4;
    return [r[0] * Math.cos(a), r[1] * Math.sin(a), z];
  });
  const table = ring([rx * 0.35, ry * 0.35], zTable);
  const girdle = ring([rx, ry], zGirdle);
  const culet = [0, 0, zCulet];
  const tris = [];
  const tri = (a, b, c) => tris.push(a, b, c);
  for (let k = 0; k < 8; k++) {
    const k1 = (k + 1) % 8;
    tri(table[k], table[k1], girdle[k1]);      // crown facet
    tri(table[k], girdle[k1], girdle[k]);      // crown facet
    tri(girdle[k], girdle[k1], culet);         // pavilion facet
    tri([0, 0, zTable], table[k], table[k1]);  // table
  }
  const pos = new Float32Array(tris.flat());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals(); // non-indexed: each facet keeps its own normal
  return geo;
}

/** A diamond marker: a raised gold base plate, a faceted stone held by four gold prongs, pointing radially. */
function diamondMarker(gold, stoneMat) {
  const g = new THREE.Group();
  const outline = [[0, 1.05], [0.75, 0], [0, -1.05], [-0.75, 0]];
  g.add(mesh(bevelPlate(outline, D.dialZ + 0.02, D.markerTop - 0.32, 0.1, { drop: 0.06 }), gold.polished, 'diamond setting'));
  g.add(mesh(facetedStone(0.55, 0.8, D.markerTop, D.markerTop - 0.3, D.markerTop - 0.36), stoneMat, 'diamond'));
  // Four prongs at the girdle's axis points, rising just above the girdle to grip the stone.
  const prongGeo = new THREE.BoxGeometry(0.26, 0.26, D.markerTop - 0.01 - (D.dialZ + 0.02));
  for (const [px, py] of [[0, 0.8], [0, -0.8], [0.55, 0], [-0.55, 0]]) {
    const p = mesh(prongGeo, gold.polished, 'diamond prong');
    p.position.set(px, py, (D.dialZ + 0.02 + D.markerTop - 0.01) / 2);
    g.add(p);
  }
  return g;
}

/** The date window: a cream card showing the current day, repainted by tick() when the day changes.
 *  A rotating ring of 31 numbers cannot fit a 3.4 x 2.6 mm window legibly, so the card is drawn for
 *  the day in view, as the GMT's date card is. */
function dateDisc() {
  const size = 512, half = D.dateW / 2;
  const { c, x } = mmCanvas(size, half);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0 });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(D.dateW, D.dateH), mat);
  disc.name = 'date disc';
  disc.position.set(D.dateR, 0, D.dateZ);
  let lastDay = 0;
  const paint = (day) => {
    if (day === lastDay) return;
    lastDay = day;
    x.fillStyle = '#f5ecd2'; x.fillRect(-half, -half, 2 * half, 2 * half);
    x.fillStyle = '#1a1408';
    digits(x, String(day), 2.3, { weight: 0.16 }); // fills the 3.4 x 2.6 window; the raised dome reads as the magnifier
    tex.needsUpdate = true;
  };
  paint(26);
  return { disc, paint };
}

/** The rehaut: a sloped ring from the dial edge to the crystal, engraved ROLEX all round. */
function rehaut(M) {
  const size = 2048;
  const c = document.createElement('canvas');
  c.width = size; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#8f9499'; x.fillRect(0, 0, size, 128);
  x.fillStyle = '#5a5e63';
  x.font = '600 72px Jost, sans-serif';
  x.textBaseline = 'middle';
  const word = 'ROLEX  ';
  const w = x.measureText(word).width;
  for (let px = 0; px < size; px += w) x.fillText(word, px, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  const mat = M.rehaut.clone();
  mat.map = tex;
  const segs = 240, bands = 3;
  const geo = gridGeo(bands + 1, segs, (i, j, o) => {
    const f = i / bands;
    const r = D.dialR + (D.rehautR - D.dialR) * f;
    const a = (j / segs) * Math.PI * 2;
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = D.dialZ + (D.rehautZ - D.dialZ) * f;
  }, (i, j, o) => { o[0] = j / segs; o[1] = i / bands; }, { closedJ: true });
  const m = new THREE.Mesh(geo, mat);
  m.name = 'rehaut';
  return m;
}

export function buildDial({ M, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const gold = makeGold(M);
  const plateMat = new THREE.MeshPhysicalMaterial({
    map: dialTexture(4096, false), roughnessMap: dialTexture(2048, true),
    roughness: 1.0, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.25,
  });
  const plate = mesh(new THREE.CircleGeometry(D.dialR + 0.02, 160), plateMat, 'dial plate');
  plate.position.z = D.dialZ;
  group.add(plate);
  // Coronet at 12, in gold relief.
  const coronet = merge(coronetShapes(2.6, 0, 0, 16).map(poly => bevelPlate(poly, D.dialZ + 0.02, D.markerTop - 0.3, 0.08, { drop: 0.05 })));
  const cor = mesh(coronet, gold.polished, 'dial coronet');
  cor.position.set(0, MARKER_R, 0);
  group.add(cor);
  // Diamond markers.
  const stoneMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe9f5, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.75, envMapIntensity: 2.5, flatShading: true });
  for (const hour of DIAMOND_HOURS) {
    const [px, py] = polar(MARKER_R, hour * 30);
    const m = diamondMarker(gold, stoneMat);
    m.position.set(px, py, 0);
    m.rotation.z = -hour * 30 * DEG + Math.PI / 2; // diamond's long axis radial
    group.add(m);
  }
  const { disc, paint } = dateDisc();
  group.add(disc);
  group.add(rehaut(M));
  if (report) report.dial = { markers: DIAMOND_HOURS.length, dateDisc: true, rehaut: 'ROLEX' };
  const tick = (date) => paint(date.getDate());
  return { group, tick };
}
