// How finely the shapes are cut into triangles. 1 is the full truck; a lighter level sets it lower before anything is built. The outlines and
// the surfaces stay the same, and so do the normals: what goes is steps in rounded edges and corners, and rows of the nets.
export const detail = { k: 1 };
/** A number of steps, never fewer than `least`. */
export const fewer = (n, least = 1) => (detail.k >= 1 ? n : Math.max(Math.min(n, least), Math.round(n * detail.k)));
/** A distance between points: longer when there are to be fewer of them. */
export const wider = (d) => d / detail.k;
