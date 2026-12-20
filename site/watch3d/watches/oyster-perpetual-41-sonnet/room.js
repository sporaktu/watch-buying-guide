// A bright, soft studio of the part's own, for the polished steel that is seen in the kit's dim studio and comes out grey:
// the bezel dome and the rehaut ring. Each caller owns the render target it gets back and disposes it.
import * as THREE from '../../vendor/three.module.js';

// The room the steel reflects: one bright, soft studio in front of and above the watch with a dark behind, as a
// photograph of the real ring shows (the kit's studio is dim in front, so a mirror dome in it comes out grey with dark
// rings). Tone is a function of the angle from the dial's axis (a = 0 straight at the viewer): bright from 25 to 110
// degrees, a little less dead ahead, then falling to dark past 125 degrees, which is what the outermost sliver of the
// dome, turned edge-on, sees. A slow lean to the upper left keeps a gradient round the ring.
export function makeRoom(renderer) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float a = degrees(acos(clamp(d.z, -1.0, 1.0)));
        float t = mix(0.74, 1.0, smoothstep(0.0, 28.0, a));
        t *= 1.0 - smoothstep(100.0, 135.0, a) * 0.9;
        float lean = 1.0 + 0.16 * dot(vec2(d.x, d.y), normalize(vec2(-0.5, 0.8)));
        gl_FragColor = vec4(vec3(1.0, 0.995, 0.985) * t * lean * 1.45, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), mat);
  scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0, 0.1, 100, { size: 256 });
  pmrem.dispose();
  sky.geometry.dispose(); mat.dispose();
  return rt;
}

// A photographer's studio for the bezel, which has to read as mirror-polished steel from every side: a pale room, a
// few soft boxes with edges (so the highlights have a shape and slide round the dome as the watch turns), and dark flags
// (so there is a darker band here and there, and a dark outer edge where the dome turns away). The kit's own studio is
// dim in front of the watch, which left the bezel grey; makeRoom above is one flat bright, which left it white plastic.
// World +Z is out of the dial towards the viewer, +Y is 12 o'clock, +X is 3 o'clock.
const GLSL_BOX = `
  float box(vec3 d, vec3 c, vec3 up, vec2 hw, float soft) {
    c = normalize(c);
    vec3 r = normalize(cross(up, c)); vec3 u = cross(c, r);
    float k = dot(d, c);
    if (k <= 0.05) return 0.0;
    vec2 p = vec2(dot(d, r), dot(d, u)) / k;
    vec2 e = 1.0 - smoothstep(hw - soft, hw + soft, abs(p));
    return e.x * e.y;
  }`;

export function makeStudio(renderer) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir;
      ${GLSL_BOX}
      void main() {
        vec3 d = normalize(vDir);
        // the room: pale in front and above, darker below and behind
        float front = smoothstep(-0.55, 0.45, d.z);
        float v = mix(0.05, 0.62, front) * mix(0.72, 1.12, smoothstep(-0.6, 0.8, d.y));
        vec3 up = vec3(0.0, 1.0, 0.0);
        v += 1.25 * box(d, vec3(0.0, 0.05, 1.0), up, vec2(1.1, 0.8), 0.45);          // the wide wall behind the camera
        v += 2.6 * box(d, vec3(-0.55, 0.65, 0.65), up, vec2(0.42, 0.30), 0.10);      // key soft box, upper left
        v += 2.2 * box(d, vec3(0.85, 0.15, 0.55), up, vec2(0.09, 0.55), 0.035);      // tall strip at the right
        v += 1.8 * box(d, vec3(0.05, 1.0, 0.25), up, vec2(0.8, 0.30), 0.18);         // overhead bank
        v += 1.1 * box(d, vec3(-0.9, -0.05, 0.30), up, vec2(0.10, 0.50), 0.04);      // strip at the left
        v *= 1.0 - 0.9 * box(d, vec3(0.55, -0.55, 0.65), up, vec2(0.36, 0.28), 0.12); // dark flag, low right
        v *= 1.0 - 0.8 * box(d, vec3(-0.7, -0.25, 0.65), up, vec2(0.17, 0.22), 0.08); // dark flag, low left
        v *= 1.0 - 0.6 * smoothstep(-0.05, -0.65, d.z);                               // the back of the room, which a dome turned edge-on mirrors
        gl_FragColor = vec4(vec3(1.0, 0.995, 0.985) * v * 1.35, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), mat);
  scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0, 0.1, 100, { size: 256 });
  pmrem.dispose();
  sky.geometry.dispose(); mat.dispose();
  return rt;
}
