// The fluted ring's tones: 120 flat mirror faces on the 40, each one tone, near white beside near black all the way round [R] F.
//
// The method is the Datejust's (families/datejust/finish.js, `striped`): a room baked into a map is too soft for such stripes, so a face's tone is
// looked up by the direction it mirrors, and as the watch turns the stripes run through the faces. Two things are this watch's own:
//   the tones      read face by face on Rolex's front of the 127334-0001, whose flutes are wider and steeper than the Datejust's; the 36's flutes
//                  stand at angles of their own, so it brings its own tables (its dims.js), read on the front of the 127234-0001;
//   the case       the display case dims a metal's drawn light to an eighth, which left gray beside brown. There the stripes keep IN_CASE of their
//                  studio strength by day and fade with the case at night, while the case's lamps still flash over them.
const STRIPES = [
  'wzzzyyyyccc661133444ssvvyyyyyyyyyyyyzzzzzzzzzzzoonnff888wwzzzzxxx99aa11100000zzxxxtt111000jj222666aa666www66655333xxxzzzzzxxxxxx44aaa6666666zzzw',
  'wwwzzzzwwwrrmm6666644qquuxxzzzzxx666jjqqppttttuuttttuuummttxxzzzyyttlllaa99977zzzyyuuuoonnnqqq55555yyyyyywwwwwuuuuuuxxiiiiiiyywwwpppbbbbbaabbbrr',
];
const IN_CASE = 0.8;         // by eye beside F: the light faces nearly white, the dark ones dark
const LAMPS = 0.6;           // the share of the case's own light the faces take: more, and the dark faces turn brown
const CASE_DAY = 1 / 8;      // envMapIntensity of a metal in the case by day (kit/display.js, GAIN)

/** The light that the stage's tone curve turns into this tone of the picture, 0 to 35 (as the Datejust's). */
function lightFor(tone) {
  const c = Math.min(0.96, tone / 35), v = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return v <= 0.76 ? (v < 0.04 ? Math.sqrt(v / 6.25) : v + 0.04) : 0.0576 / (1 - v) + 0.56;
}

/** Changes a twin of the Datejust's F.flutes in place. */
export function landDwellerFlutes(m, size) {
  const stripes = size.own('flutes', 'STRIPES', STRIPES);
  const own = m.envMap, level = { value: 0 }, before = m.onBeforeCompile, key = m.customProgramCacheKey(), was = m.onBeforeRender;
  const onWrist = (scene) => scene.children.some((o) => o.name === 'wrist room');
  m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: LAMPS } };
  m.onBeforeRender = function (r, scene, ...rest) { was?.call(this, r, scene, ...rest); level.value = m.envMap === own || onWrist(scene) ? 0 : IN_CASE * Math.min(1, m.envMapIntensity / (CASE_DAY * LAMPS)); };
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.uniforms.fluteLevel = level;
    let text = sh.fragmentShader; const all = text.length;
    stripes.forEach((s, i) => { text = text.replace(new RegExp(`const float STRIPE_${'AB'[i]}\\[[^;]*;`), `const float STRIPE_${'AB'[i]}[ ${s.length} ] = float[ ${s.length} ]( ${[...s].map((h) => lightFor(parseInt(h, 36)).toFixed(3)).join(', ')} );`); });
    text = text.replace('vec3( tone * envMapIntensity )', 'vec3( tone * max( envMapIntensity, fluteLevel ) )');
    if (text.length === all || !text.includes('fluteLevel')) console.warn('land-dweller flutes: the Datejust stripes were not found, the bezel keeps plain steel');
    sh.fragmentShader = 'uniform float fluteLevel;\n' + text;
  };
  m.customProgramCacheKey = () => `${key}|land-dweller flutes ${size.D.flutes}`;
  return m;
}
