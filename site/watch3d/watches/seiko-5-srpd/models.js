// What the watch comes as. The first is the watch the page is about; the parts read their colours from here.
export const MODELS = [
  {
    ref: 'SRPD51', name: 'blue dial, blue bezel',
    // [R] sampled from the maker's front picture and three reviewers' photographs: the sunray runs from the lit streak to
    // the dark wedges; the insert is flatter and darker.
    dialLit: 0x24388a, dialDark: 0x10173a, chapter: 0x131c40, wall: 0x1a2658,
    insert: [[0, 360, 0x0c2a5c]],     // [from minute angle, to, colour] in degrees clockwise from 12
    seconds: 0xf2f3f2,
  },
];
export const modelOf = (ref) => MODELS.find(m => m.ref === ref) || MODELS[0];
