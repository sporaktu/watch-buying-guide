// Where the site lives, and its GitHub repository: the one setting to change when the address moves.
// After changing SITE_URL (or REPO_URL), run: node tools/embeds.mjs --pages
export const SITE_URL = 'https://sporaktu.github.io/watch-buying-guide/';
export const SITE_NAME = "Gray's watch box";
// Matches the GitHub repository automatically when SITE_URL is on *.github.io/<repo>/; set explicitly if you use a custom domain and also rename the repo.
const gh = /^https:\/\/([^/.]+)\.github\.io\/([^/]+)\/$/.exec(SITE_URL);
export const REPO_URL = gh ? `https://github.com/${gh[1]}/${gh[2]}/` : 'https://github.com/sporaktu/watch-buying-guide/';
