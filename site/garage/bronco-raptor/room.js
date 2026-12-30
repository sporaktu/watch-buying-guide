/** What of the truck is open just now (stage.js says so): its doors, its top or the front of it. */
export const sky = { doors: false, top: false, back: false };
/** From low behind the truck its grille is not seen; with the top off, from the height of the open cabin a line of it is. */
export const nose = (p) => !(p.x > 3700 && Math.abs(p.z) < 1400 && p.y < (sky.top ? 1200 : 3000));
/** Whether an eye beside the truck looks in through its open sides: from under that height it looks at the running gear instead. */
export const looksIn = (p) => sky.doors && Math.abs(p.z) > 850 && p.y > 330 && p.x > -400 && p.x < 3700;
/** Whether the cabin is to be drawn in full for an eye outside: near it, and looking in through the open sides or from above through the open top. */
export const opened = (p) => Math.hypot(p.x - 1900, p.y - 900, p.z) < 3400 && (looksIn(p) || (sky.top && p.y > 1250 && (sky.back || p.x < 2700)));
// The room inside the truck, [x, y, z] from and to: an eye in it is inside.
export const ROOM_BOX = [[660, 60, -800], [3620, 1450, 800]];
export const within = (p, [a, b] = ROOM_BOX) => p.x > a[0] && p.x < b[0] && p.y > a[1] && p.y < b[1] && p.z > a[2] && p.z < b[2];
/** Groups that nobody sees from in there: the nose, what lies under the floor, the sills and bumpers. */
export const OUTSIDE = /^(front|under|gear|part (front|suspension|rear)-.*|part add-(winch|sliders|xbrace|grille))$/;
