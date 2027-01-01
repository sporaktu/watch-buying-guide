// What each dial of the Cushion looks like: colors, finish, numerals, print. No three.js here. Colors are what the screen shows by day, sRGB,
// [R] Hamilton's fronts (press/timescapeusa/*_soldier) and its close pictures (ref/maker/*/0*-detail.jpg), the middle of both where they differ.
//   ground          the plate; finish: 'sunray' brushed from the middle, 'gloss' lacquer with a quiet sunburst, 'matt' sandblasted, 'enamel' smooth and glossy
//   shade           where the brushing lies along the light: the darkest part of the fan
//   numerals        'leaning' or 'square' in lume with a line round them, 'roman' in black without lume; line: the color of that line
//   ink             the print. bold: how much wider (+) or thinner (-) it is printed than it was traced, in mm on each side
//   rings           how strongly the fine circles in the small seconds show, 1 on the silver dial
//   seconds         'steel': a polished small seconds hand, on the black dial only [R] Hamilton's front, its close picture and Fratello's macro 29; else black lacquer
//   lume, handLume  the filling of the numerals and of the hands, which is paler; glow: its light in the dark
// Lume: every Arabic dial's numerals and all hands. Hamilton's press release: "Silver dial with sunray finishing and Arabic numerals and Super-LumiNova";
// Fratello: the silver dial "features more extravagant luminous Arabic numerals"; Time+Tide: "the Arabic numeral dials use lume on both the central hands
// and hour markers, while the Roman numeral dial only includes Super-LumiNova on the central hands". Only the black one was ever pictured in the dark.
export const FACES = {
  // front: (247,243,234) in the light, (190,185,175) in the shade; close picture (212,209,203) and (168,165,158)
  silver: { finish: 'sunray', ground: 0xf0ece4, shade: 0xbab6ae, numerals: 'leaning', line: 0x151516, ink: 0x1a1a1b, bold: 0.004, rings: 1, lume: 0xf7f3e9, handLume: 0xf9f6ee, glow: '#8fe6b8' },
  // (11,12,14) to (22,23,25) on the front, an even (40,40,40) in the close picture
  black: { finish: 'gloss', ground: 0x1c1c1e, shade: 0x0e0e10, numerals: 'square', line: 0x7b7b7a, ink: 0xeeeeec, bold: 0.008, rings: 1, lume: 0xcfdf9c, handLume: 0xe2ebb9, seconds: 'steel', glow: '#8dffb0' },
  beige: { finish: 'matt', ground: 0xe4e0d2, numerals: 'square', line: 0x1b1a18, ink: 0x1f1e1c, bold: 0, rings: 0.12, lume: 0xd2dca2, handLume: 0xe6edba, glow: '#8dffb0' },
  roman: { finish: 'enamel', ground: 0xf7f6f4, numerals: 'roman', line: 0x141415, ink: 0x1c1c1d, bold: 0, rings: 0, handLume: 0xf1f3ea, glow: '#8fe6b8' },
};
export const faceOf = (name) => { const f = FACES[name]; if (!f) throw new Error(`no face ${name}`); return f; };
