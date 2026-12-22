// The dials of the Yacht-Master, a row of data for each: the plate's ground and finish, and what is coloured on it. dial.js paints them,
// hands.js takes the seconds hand from here. The ids are those of models.js.
//   sunray    a metal brushed in rays from the centre: its colour, and the light and dark of the single rays
//   lacquer   a plain dark coat, without rays: its colour
//   accent    the line YACHT-MASTER
//   seconds   the seconds hand's lacquer; none: it is of the applied markers' metal
//   frame     the sloping edge of the date's window, cut in the plate
// Colours are tuned until the page reads as Rolex's fronts of 2026 do (NOTES.md, Dials).
const RED = '#e2362b', RED_HAND = 0xd32a1c;

export const FACES = {
  // The slate runs from about 72 (of 255) across the rays' dark quarter to about 135 in the bright wedges.
  slate: { sunray: '#6a6a6d', rayLight: '#8d9098', rayDark: '#25272b', accent: '#45aee0', seconds: 0x2f9fdc, frame: 0x8b8d93 },
  blue: { sunray: '#265380', rayLight: '#6790bb', rayDark: '#091f38', accent: RED, seconds: RED_HAND, frame: 0x6f8fbd },
  chocolate: { sunray: '#6f4f40', rayLight: '#ab8470', rayDark: '#26170f', accent: RED, frame: 0xa27a64 },
  black: { lacquer: '#18181a', accent: RED, frame: 0x4a4a4c },
};

/** The dial of a version. name (models.js): the colour YACHT-MASTER is printed in, where a size prints it otherwise than the others do. */
export const faceOf = (model) => (model.name ? { ...FACES[model.dial], accent: model.name } : FACES[model.dial]);
