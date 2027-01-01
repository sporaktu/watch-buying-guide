// How much of a day's light is left where a watch is, for a shader that draws light of its own: a room painted into it, or a least brightness for its
// metal. Such light is not in the scene, so nothing else takes it down when the evening comes. 1 by day, and everywhere but on the wrist, where the
// strength of the scene says it (kit/wrist.js, dusken()).
//   fading(m)   the material m asks for it before each of its frames; what it did before is done first. A clone must ask again.
//   fade(s)     puts it into the shader s, in onBeforeCompile, as the number `left`.
// envMapIntensity goes down with the same light, so envMapIntensity / left is what it is by day.
const left = { value: 1 };
export const leftIn = (scene) => (scene.children.some((o) => o.name === 'wrist') ? Math.max(1e-4, Math.min(1, scene.environmentIntensity)) : 1);
export function fading(m) {
  const before = Object.hasOwn(m, 'onBeforeRender') ? m.onBeforeRender : null;
  m.onBeforeRender = function (renderer, scene, ...more) { if (before) before.call(this, renderer, scene, ...more); left.value = leftIn(scene); };
  return m;
}
export const fade = (s) => { s.uniforms.left = left; s.fragmentShader = `uniform float left;\n${s.fragmentShader}`; };
