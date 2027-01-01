# The Side projects page

`/side-projects/` has a card for each project in `site/data/projects.json`, in the file's order. `tools/embeds.mjs` writes the
cards into `site/side-projects/index.html`, between `projects:start` and `projects:end`.

An entry has five fields, all needed:

| Field | What it is |
|---|---|
| `title` | The project's name |
| `line` | A sentence or two on what a visitor can do there |
| `picture` | The picture's name: `site/img/<picture>.webp` (1600 x 1000) and `site/img/<picture>-800w.webp` (800 x 500) |
| `alt` | What the picture shows, for someone who can't see it |
| `address` | The project's folder under `site/`, ending in a slash, such as `garage/` |

To add a project:

1. Add its entry to `site/data/projects.json`.
2. Make its picture. For a page that draws in 3D, add its view to `SHOTS` in `tools/project-picture.mjs`, then run
   `watch3d-render 120 node tools/project-picture.mjs <picture>`. The same command makes a picture again after the project changes.
3. Run `watch3d-render 280 node tools/embeds.mjs`, then `node tools/data.mjs`. The page's share card shows the first project's picture.
4. Give the project's page a link back to `side-projects/`, and the small foot link to the Legal page
   (`<p class="legal-foot"><a href="../legal/">Legal</a></p>`; `tools/data.mjs` checks every page for it).

With an odd number of projects the first card is as wide as the page, so no card sits beside a gap.
