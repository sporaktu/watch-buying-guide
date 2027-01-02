// Cuts swept outward from a round movement's middle, as Tudor mills them on the lower lands of its bridges: near the rim they run steeply out, near the
// middle they lie almost along it. kit/finishes.js winds its spirals evenly; the same bands, only how fast they turn with the radius is another.
const WOUND = ['( 1.0 - 0.1 * far *', 'float ph = atan( d.y, d.x ) / 6.2831853 * arms + r * twist;', 'vec2 gp = er * twist + et *'];
const SWEPT = (rim, more, line) => [`( 1.0 - ${line.toFixed(3)} * far *`, `float off = r - ${rim.toFixed(3)}; twist -= ${more.toFixed(3)} * off; float ph = atan( d.y, d.x ) / 6.2831853 * arms + off * ( uFinP.y - ${(more / 2).toFixed(3)} * off );`, WOUND[2]];

/** F: makeFinishes(M). arms: cuts all round. rim: the radius in mm where they start. steep: turns of the pattern per mm there; more: how many are added for each mm inward. line: how dark the
 *  line between two cuts is. */
export function sweptCuts(F, { arms = 200, rim = 14.3, steep = 1.4, more = 3.1, line = 0.1, ...o } = {}) {
  const m = F.snail({ arms, twist: steep, ...o }), own = m.userData.finish, was = m.onBeforeCompile, to = SWEPT(rim, more, line);
  m.onBeforeCompile = (s, renderer) => {
    was.call(m, s, renderer); if (!WOUND.every((w) => s.fragmentShader.includes(w))) { console.warn('swept-cuts: kit/finishes.js has changed, the cuts stay evenly wound'); return; }
    WOUND.forEach((w, i) => { s.fragmentShader = s.fragmentShader.replace(w, to[i]); });
  };
  const key = `${own.key}-swept-${rim}-${more}-${line}`; m.customProgramCacheKey = () => key;
  Object.assign(own, { hook: m.onBeforeCompile, key });
  return m;
}
