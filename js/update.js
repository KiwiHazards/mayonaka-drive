// The website version only: notices that a newer build has been put online, and loads it. GitHub Pages stamps every file with the time of each
// release, so the page's own "last modified" tells: nothing has to be written down for a release. Asks for index.html's headers and the game's
// own files, never anything else. Shown on the start screen (js/intro.js), once on the road and in the pause menu (js/menu.js).
const FIRST = 4000, // ms after the page has loaded
  EVERY = 5 * 60000,
  AGAIN = 60000; // at least this long between two questions, however often the page is looked at again

/** Is the page online (its Last-Modified header) newer than the one that runs (document.lastModified)? A second of slack */
export const newer = (online, mine) => Date.parse(online) - Date.parse(mine) > 1000;
/** Every file of the game the page names: modules, styles, scripts. html: index.html as text, base: its address */
export function filesOf(html, base) {
  const out = new Set();
  for (const [tag, url] of html.matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)="([^"]+)"[^>]*>/g)) {
    const u = new URL(url, base);
    if (u.origin === new URL(base).origin && !/rel="(?:preconnect|canonical)"/.test(tag)) out.add(u.href);
  }
  return [...out];
}

/** kit: {fetch, now(), mine: when the running page was made, page: its address, kept(): addresses of the files used before,
 *  found(): there is a newer one, go(): load the page again} */
export function createUpdate(kit) {
  let asked = -Infinity;
  const self = {
    found: false,
    state: '', // '', 'loading' or 'failed'
    async check() {
      if (self.found || kit.now() - asked < AGAIN) return self.found;
      asked = kit.now();
      try {
        const r = await kit.fetch(kit.page, { method: 'HEAD', cache: 'no-store' });
        const at = r.ok && r.headers.get('last-modified');
        if (at && newer(at, kit.mine) && !self.found) {
          self.found = true;
          kit.found();
        }
      } catch {} // no connection: asked again later
      return self.found;
    },
    /** Browsers keep the files for ten minutes, so loading the page again could bring the old game, or half of it: fetch them all first */
    async load() {
      if (self.state === 'loading') return;
      self.state = 'loading';
      kit.said?.();
      const get = async u => {
        const r = await kit.fetch(u, { cache: 'no-cache' });
        const text = await r.text(); // to the end, or the browser does not keep it
        if (!r.ok && r.status !== 404) throw Error(u); // 404: a file the new build no longer has
        return text;
      };
      // headers only: these never come from the copy for playing offline (sw.js), which would answer for a website out of reach
      const there = async () => {
        if (!(await kit.fetch(kit.page, { method: 'HEAD', cache: 'no-store' })).ok) throw Error('not there');
      };
      try {
        await there();
        const list = new Set(filesOf(await get(kit.page), kit.page));
        for (const u of (await kit.kept().catch(() => [])) || []) list.add(u);
        await Promise.all([...list].map(get)); // all at once: a few at a time would wait for the game's frames in between
        await there();
      } catch {
        self.state = 'failed';
        kit.said?.();
        return;
      }
      kit.go();
    },
    get words() {
      return (
        { loading: 'Loading the new version', failed: 'No connection. Try again' }[self.state] || 'Update available. Reload to see changes'
      );
    },
  };
  return self;
}

/** The one the game uses. Inside another page, in tests and on a computer's own files it does nothing (?updates: switched on for a test) */
export const update = (() => {
  if (typeof document === 'undefined') return createUpdate({});
  const tell = () => dispatchEvent(new Event('update-news')),
    page = new URL('index.html', document.baseURI).href,
    self = createUpdate({
      fetch: (...a) => fetch(...a),
      now: () => performance.now(),
      mine: document.lastModified,
      page,
      kept: async () => {
        const all = await (await caches.open('mayonaka')).keys(); // the copy for playing offline, sw.js
        return all.map(r => r.url).filter(u => u.startsWith(new URL('.', page).href) && !/index\.html|\/$/.test(u.split(/[?#]/)[0]));
      },
      found: tell,
      said: tell,
      go: () => location.reload(),
    });
  const asks = new URLSearchParams(location.search);
  if (!window.claude && window === window.top && !asks.has('dev') && (location.protocol === 'https:' || asks.has('updates'))) {
    const look = () => document.hidden || self.check();
    addEventListener('load', () => setTimeout(look, FIRST));
    setInterval(look, EVERY);
    document.addEventListener('visibilitychange', look);
  }
  return self;
})();
