// Words cut into a metal plate, as one thin layer a hair above it: frosted floors, one side of each cut in shade, the other catching light.
import * as THREE from '../../vendor/three.module.js';
import { widest } from './finish.js';

/** words(x, grow) draws them in mm, y up, in the colour that is set, grow mm fatter; bend(y): how much higher than `top` a bent plate stands at y.
 *  Gives { mesh, own }: own to be disposed of. */
export function engrave({ W, H, top, F, renderer, words, bend }) {
  const wide = widest(renderer, 2048), px = wide / Math.max(W, H);
  const canvas = () => { const c = document.createElement('canvas'); c.width = Math.round(W * px); c.height = Math.round(H * px); return c; };
  const draw = (c, color, dx = 0, dy = 0, grow = 0) => { const x = c.getContext('2d'); x.setTransform(px, 0, 0, -px, c.width / 2 + dx * px, c.height / 2 - dy * px); x.fillStyle = x.strokeStyle = color; words(x, grow); };
  const color = canvas(), relief = canvas(), b = relief.getContext('2d');
  draw(color, 'rgb(255,255,255)', 0.018, -0.018, 0.03); draw(color, 'rgb(70,70,72)', -0.014, 0.014, 0.02); draw(color, 'rgb(158,158,160)');
  b.fillStyle = '#fff'; b.fillRect(0, 0, relief.width, relief.height); draw(relief, '#000');
  const map = new THREE.CanvasTexture(color), bumpMap = new THREE.CanvasTexture(relief); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = bumpMap.anisotropy = 8;
  const cut = new THREE.MeshPhysicalMaterial({ color: F.base, map, bumpMap, bumpScale: 1.2, metalness: 1, roughness: 0.5, transparent: true, depthWrite: false });
  const plane = new THREE.PlaneGeometry(W, H, 1, bend ? 48 : 1); if (bend) { const p = plane.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, bend(p.getY(i))); plane.computeVertexNormals(); }
  const mesh = new THREE.Mesh(plane, cut); mesh.name = 'back words'; mesh.position.z = top + 0.02; mesh.receiveShadow = true; mesh.renderOrder = 2;
  return { mesh, own: [map, bumpMap, cut] };
}
