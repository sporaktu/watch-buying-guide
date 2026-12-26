// Where the detailed map on the Headquarters page comes from: the one setting to change for another map server.
//
// TILES is the address of a TileJSON file, which says where the vector tiles are. They must follow the OpenMapTiles schema, as
// the drawing rules in hq-map.js do. The map asks nobody for letters or symbols: its names are drawn with the site's own
// typeface and it has no icons, so this address is all there is.
// After changing it, change the host in the two content security policies as well; docs/headquarters-map.md has the steps, and
// tools/data.mjs fails while they disagree.
export const TILES = 'https://tiles.openfreemap.org/planet';
