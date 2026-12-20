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
