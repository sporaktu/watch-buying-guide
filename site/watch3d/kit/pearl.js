// Mother-of-pearl for dials, shared by the watches that have it: the clouds of a shell as data, drawn once with a fixed seed, and the
// way they light up and die down as the light and the eye move over them. A dial reads the clouds in its shader (the Datejust's
// dial.js), or has them painted in its own canvas (pearlOver) and only the shine added (pearlShine).
import * as THREE from '../vendor/three.module.js';

const TINTS = [[152, 151, 148], [146, 147, 145], [111, 113, 110], [147, 124, 122], [110, 140, 118], [114, 128, 146], [136, 135, 122]];
const LAYERS = [[70, 200, 0.5], [260, 85, 0.26], [350, 40, 0.1]];
const PX = 1024;

/**
 * Soft clouds of white with faint grey, pink and green, flat along the shell's growth. Half grey is the ground's own colour; the shares
 * are read by eye off the maker's picture of the Datejust 126234-0019 [E]. seed: which piece of shell.
 */
export function pearlCanvas(seed = 126234) {
  const S = PX, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, S, S);
  for (const [count, size, alpha] of LAYERS) for (let i = 0; i < count; i++) {
    const [r, g, b] = TINTS[Math.floor(next() * TINTS.length)], w = size * (0.5 + next());
    x.save(); x.translate(next() * S, next() * S); x.rotate(-0.35 + 0.5 * (next() - 0.5)); x.scale(1, 0.45);
    // a scallop: thickest at its upper edge, which stays crisp, and fading below
    const fade = x.createRadialGradient(0, w * 0.45, w * 0.1, 0, w * 0.2, w);
    fade.addColorStop(0, `rgba(${r},${g},${b},0)`); fade.addColorStop(0.68, `rgba(${r},${g},${b},${alpha})`); fade.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = fade; x.beginPath(); x.arc(0, w * 0.2, w, 0, 2 * Math.PI); x.fill();
    x.restore();
  }
  return c;
}

/** The clouds as a texture of plain numbers. */
export function pearlTexture(seed) {
  const t = new THREE.CanvasTexture(pearlCanvas(seed));
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** What each cloud does by itself as the light and the eye move: p its three numbers, lean where the two meet, in the dial's own plane. */
export const PEARL_SHINE = 'float pearlShine( vec3 p, vec2 lean ) { return 1.0 + 0.09 * sin( 31.0 * p.r + 19.0 * p.g + 11.0 * lean.x + 7.0 * lean.y ); }\n';

/** Paints the shell over a dial's canvas, whose unit is the mm: from -half to half, in the ground's colour. gain: how much louder than the plain clouds;
 *  tint: how much of their pink, green and blue is kept, the rest being plain light and dark. */
export function pearlOver(x, half, { seed, ground, gain = 1, tint = 1 }) {
  const c = pearlCanvas(seed), q = c.getContext('2d'), d = q.getImageData(0, 0, PX, PX), base = new THREE.Color(ground);
  const table = ['r', 'g', 'b'].map((k) => Uint8ClampedArray.from({ length: 256 }, (_, v) => {
    const l = Math.min(1, base[k] * Math.max(0, 1 + gain * (v / 127.5 - 1)));
    return 255 * (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055);
  }));
  for (let i = 0; i < d.data.length; i += 4) {
    const grey = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3;
    for (let k = 0; k < 3; k++) d.data[i + k] = table[k][Math.round(grey + tint * (d.data[i + k] - grey))];
  }
  q.putImageData(d, 0, 0);
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, -half, -half, 2 * half, 2 * half);
}

/** Gives a painted shell its play of light. material: the dial plate's, mapped from -half to half. Returns the texture, for the caller to free. */
export function pearlShine(material, { seed } = {}) {
  const clouds = pearlTexture(seed);
  material.onBeforeCompile = (s) => {
    s.uniforms.uPearl = { value: clouds };
    s.vertexShader = `varying vec3 vShellX; varying vec3 vShellY;\n${s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vShellX = normalize( ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz ); vShellY = normalize( ( modelViewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );`)}`;
    s.fragmentShader = `varying vec3 vShellX; varying vec3 vShellY; uniform sampler2D uPearl;\n${PEARL_SHINE}${s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 eye = normalize( vViewPosition ), p = texture2D( uPearl, vMapUv ).rgb;
        diffuseColor.rgb *= pearlShine( p, vec2( dot( eye, vShellX ), dot( eye, vShellY ) ) ); }`)}`;
  };
  material.customProgramCacheKey = () => 'mother-of-pearl';
  return clouds;
}
