// The `apart` of a watch that is sold in versions (families/assemble.js, kit/versions.js): its parts, made when they are first asked for and for the version
// then worn, and put away when another is put on. While the parts are shown the watch itself is not.
//
//   file     the file that takes the watch apart, by its path from kit/. Its makeParts() is given what given() returns, and { watch, stand, join, pause }
//   group    the watch's group, in which the parts are laid
//   sides()  the groups that are the watch itself
export function takenApart({ file, group, sides, given }) {
  let parts = null, making = null, gone = false;
  const stand = (on) => { for (const g of sides()) g.visible = on; };
  const apart = {
    /** The parts, laid in the watch's group but not shown yet. join: brings a file by its path from kit/ (kit/load.js), which an import() here would have
     *  fetched ahead with the watch's own files. pause(): awaited as they are made. */
    make: (join, pause) => (making ||= join(file).then((mod) => mod.makeParts({ ...given(), watch: group, stand, join, pause })).then((p) => {
      if (gone) { p.dispose(); return null; }
      parts = p; parts.root.visible = false; group.add(parts.root); return parts;
    }).catch((err) => { making = null; throw err; })),
    show(on) { stand(!on); if (parts) parts.root.visible = parts.bodies.visible = parts.shown = on; },
    /** Put away: another version is put on, and its parts are others. */
    drop() { apart.show(false); if (parts) parts.dispose(); parts = making = null; },
  };
  return {
    apart,
    /** Before another version is put on. False when wanted() says that it no longer is. */
    async cleared(wanted) { if (!making) return true; await making.catch(() => null); if (!wanted()) return false; apart.drop(); return true; },
    tick(...now) { if (parts) parts.tick(...now); },
    dispose() { gone = true; if (parts) parts.dispose(); },
  };
}
