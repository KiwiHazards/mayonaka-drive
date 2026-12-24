// node tools/sync.mjs [N=5000] [SEED=1] [SHOW=1] : one save on every device (js/sync.js with the real js/saves.js) against a
// made-up GitHub. N random sequences of two or three devices playing, going offline, closing in the middle of a request,
// getting wrong answers and broken files, then everything is brought together. Exits with 1 if progress was lost without
// a question, the key turned up anywhere but the request header, or anything threw. No real request is ever made.
// PORT=8220 node tools/sync.mjs browser [OUT] : the same in the game itself, with GitHub's address answered inside
// Playwright: no request at all without a set-up, two devices through the Save account window, stills of it.
import { createSaves } from '../js/saves.js';
import { createSync, createBackups, toBase64, fromBase64, hash, decide } from '../js/sync.js';

globalThis.window = {};
globalThis.document = { addEventListener() {} };
globalThis.addEventListener = () => {};
const N = +(process.argv[2] || 5000),
  SEED = +(process.argv[3] || 1),
  SHOW = !!process.argv[4],
  KEY = 'github_pat_MADEUP0000000000000000000000',
  REPO = 'someone/mayonaka-save';
let failures = 0;
const fail = (what, more = '') => {
  if (failures++ < 12) console.log('FAIL', what, more);
};
process.on('unhandledRejection', e => fail('unhandled rejection', e.stack));
const rng = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const tick = () => new Promise(f => setImmediate(f));
const tokens = save => Object.keys(save?.log || {});

/** GitHub: one repository, one file */
function server() {
  let n = 0;
  const hub = {
    private: true,
    seen: new Map(), // what each page was last told
    file: null,
    writes: 0,
    put(content) {
      hub.file = { content, sha: 'sha' + ++n };
      hub.writes++;
      return hub.file.sha;
    },
    save() {
      try {
        const o = JSON.parse(fromBase64(hub.file.content));
        return o.game === 'mayonaka' && o.save.cars ? o.save : null;
      } catch {
        return null;
      }
    },
    answer(url, opts, page) {
      const u = new URL(url);
      if (u.origin !== 'https://api.github.com') fail('request to', u.origin);
      if (url.includes(KEY) || opts.body?.includes(KEY) || (opts.body && fromBase64(JSON.parse(opts.body).content).includes('github_pat_'))) fail('the key left the header');
      if (opts.headers.Authorization !== 'Bearer ' + KEY) return [401, { message: 'Bad credentials' }];
      if (opts.cache !== 'no-store') fail('a request that the browser may answer from its own store');
      if (u.pathname === '/repos/' + REPO) {
        return [200, { private: hub.private }];
      }
      if (u.pathname !== `/repos/${REPO}/contents/mayonaka-save.json`) return [404, { message: 'Not Found' }];
      if (opts.method !== 'PUT') return hub.file ? [200, { sha: hub.file.sha, encoding: 'base64', content: hub.file.content.replace(/.{60}/g, '$&\n') }] : [404, { message: 'This repository is empty.' }];
      if (hub.seen.get(page) === false) fail('a save was sent to a repository just seen to be public');
      const b = JSON.parse(opts.body);
      if (hub.file && !b.sha) return [422, { message: '"sha" wasn\'t supplied.' }];
      if ((hub.file?.sha || undefined) !== b.sha) return [409, { message: 'does not match' }];
      const made = !hub.file;
      return [made ? 201 : 200, { content: { sha: hub.put(b.content) } }];
    },
  };
  return hub;
}
const reply = (status, json, left) => ({ status, headers: { get: () => left ?? '4999' }, json: async () => (json === undefined ? JSON.parse('<html>') : json) });

/** A device: its storage outlives its pages */
function device(world, name) {
  const data = new Map(),
    d = { name, data, offline: false, page: null, playing: false };
  return d;
}
const stored = d => {
  try {
    return JSON.parse(d.data.get('mayonaka.campaign'));
  } catch {
    return null;
  }
};

/** A page open on a device. `world.queue` holds what is under way, resolved in random order */
function open(world, d) {
  const page = { dead: false, asking: false, timers: [], full: false };
  const box = {
    get: k => (d.data.has(k) ? d.data.get(k) : null),
    set: (k, v) => {
      if (page.dead) throw new Error('gone');
      if (page.full) throw new Error('QuotaExceededError');
      if (k !== 'mayonaka.sync' && v.includes(KEY)) fail('the key was stored outside its own entry', k);
      d.data.set(k, v);
    },
    remove: k => d.data.delete(k),
  };
  const saves = createSaves(box);
  let state = saves.local ? strip(saves.local) : { cars: {}, log: {} };
  const sync = createSync({
    store: box,
    local: () => saves.local,
    stored: saves.stored,
    mark: saves.mark,
    adopt: (o, from) => {
      if (page.dead) return false;
      if (d.playing) fail('a save was replaced while playing');
      if (!saves.adopt(o, from)) return false;
      state = strip(saves.local);
      return true;
    },
    playing: () => d.playing,
    fresh: () => {},
    ask: (here, there) =>
      new Promise(done => {
        page.asking = true;
        world.queue.push({
          page,
          go: () => {
            page.asking = false;
            const r = world.rand(),
              pick = world.calm ? (r < 0.5 ? 'here' : 'there') : r < 0.35 ? 'here' : r < 0.7 ? 'there' : null;
            // what the person was shown and turned down is theirs to lose
            if (pick) for (const t of tokens(pick === 'here' ? there : here)) world.turnedDown.add(t);
            world.asked++;
            done(pick);
          },
        });
      }),
    now: () => world.time,
    later: (f, ms) => {
      page.timers.push({ at: world.time + ms, f });
      return page.timers.length;
    },
    cancel: () => {},
    fetch: (url, opts) =>
      new Promise((ok, no) => {
        if (page.dead) return;
        const serve = () => {
          const hub = world.hub;
          if (d.offline) return no(new TypeError('Failed to fetch'));
          const r = world.calm ? 1 : world.rand();
          const put = opts.method === 'PUT';
          if (r < 0.03) return ok(reply([401, 403, 404, 409, 422, 429, 500][(world.rand() * 7) | 0], { message: 'made up' }));
          if (r < 0.035) return ok(reply(403, { message: 'API rate limit exceeded' }, '0'));
          if (r < 0.05) return ok(reply(200, undefined)); // a hotel's sign-in page
          if (r < 0.06) return ok(reply(200, {}));
          const [status, json] = hub.answer(url, opts, page);
          if (r < 0.08) return put ? no(new TypeError('lost on the way back')) : no(new TypeError('Failed to fetch'));
          if (r < 0.09) return ok(reply(500, { message: 'after the write' }));
          if (json?.private !== undefined) world.hub.seen.set(page, json.private);
          ok(reply(status, json));
        };
        world.queue.push({
          page,
          go: () => {
            // closed in the middle: the request may still arrive, the answer never does
            if (!world.calm && world.rand() < 0.015) {
              if (!d.offline && world.rand() < 0.5) world.hub.answer(url, opts, page);
              die(world, d);
              return;
            }
            serve();
          },
        });
        // a request sent while the page closes reaches the server even so
        if (opts.keepalive) {
          world.queue.pop();
          if (!d.offline) world.hub.answer(url, opts, page);
        }
      }),
  });
  page.saves = saves;
  page.sync = sync;
  page.state = () => state;
  page.put = () => saves.put(state);
  page.play = token => {
    state.cars.momo ||= { parts: {} };
    state.log ||= {};
    state.log[token] = 1;
    saves.put(state);
    if (tokens(stored(d)).includes(token)) world.kept.add(token);
  };
  page.wipe = () => {
    for (const t of tokens(state)) world.turnedDown.add(t);
    state = { cars: {}, log: {} };
    saves.put(state);
  };
  saves.changed = () => sync.touched();
  d.page = page;
  return page;
}
const strip = ({ from, at, name, ...s }) => JSON.parse(JSON.stringify(s));
function die(world, d) {
  if (d.page) d.page.dead = true;
  d.page = null;
  d.playing = false;
}
const config = d => d.data.set('mayonaka.sync', JSON.stringify({ repo: REPO, key: KEY }));

/** Run what is under way, in random order, until nothing is */
async function drain(world) {
  for (let i = 0; i < 400; i++) {
    await tick();
    if (!world.queue.length) return;
    const [q] = world.queue.splice((world.rand() * world.queue.length) | 0, 1);
    if (!q.page.dead) q.go();
  }
  fail('never settles', 'seed ' + world.seed);
}

async function sequence(seed) {
  const rand = rng(seed),
    world = { seed, rand, hub: server(), queue: [], time: 0, kept: new Set(), turnedDown: new Set(), asked: 0, calm: false },
    devices = Array.from({ length: 2 + (rand() < 0.4) }, (_, i) => device(world, 'ABC'[i]));
  let token = 0;
  const log = [];
  for (const d of devices) config(d);
  const steps = 20 + ((rand() * 120) | 0);
  for (let step = 0; step < steps; step++) {
    await tick();
    if (world.queue.length && rand() < 0.55) {
      const [q] = world.queue.splice((rand() * world.queue.length) | 0, 1);
      if (!q.page.dead) q.go();
      continue;
    }
    const d = devices[(rand() * devices.length) | 0],
      r = rand();
    let p = d.page;
    if (!p) {
      if (r < 0.7) {
        log.push(d.name + ' open');
        open(world, d).sync.start();
      }
      continue;
    }
    if (p.asking) continue; // the question is in the way of everything else
    world.time += rand() < 0.2 ? 70000 : 3000;
    for (const t of p.timers.splice(0)) t.at <= world.time ? t.f() : p.timers.push(t);
    const act =
      r < 0.4 ? 'play' : r < 0.46 ? 'drive' : r < 0.53 ? 'title' : r < 0.6 ? 'start' : r < 0.64 ? 'now' : r < 0.7 ? 'net' : r < 0.77 ? 'close' : r < 0.8 ? 'crash' : r < 0.82 ? 'hide' : r < 0.83 ? 'wipe' : r < 0.84 ? 'break' : r < 0.86 ? 'repair' : r < 0.87 ? 'public' : r < 0.89 ? 'full' : r < 0.9 ? 'stop' : 'play';
    log.push(d.name + ' ' + act);
    if (act === 'play') p.play('t' + ++token);
    else if (act === 'drive') d.playing = true;
    else if (act === 'title') {
      d.playing = false;
      p.sync.start();
    } else if (act === 'start') p.sync.start();
    else if (act === 'now') p.sync.now();
    else if (act === 'net') d.offline = !d.offline;
    else if (act === 'close') {
      p.sync.closing();
      die(world, d);
    } else if (act === 'crash') die(world, d);
    else if (act === 'hide') p.sync.closing();
    else if (act === 'wipe' && !d.playing) p.wipe();
    else if (act === 'break') {
      if (world.hub.file) world.hub.put(toBase64(rand() < 0.5 ? '{"game":"mayonaka","v":1,' : '{"other":true}'));
    } else if (act === 'repair') p.sync.repair();
    else if (act === 'public') world.hub.private = !world.hub.private;
    else if (act === 'full') p.full = !p.full;
    else if (act === 'stop') {
      p.sync.stop();
      config(d);
    }
  }
  // bring everything together: no more faults, every device open on the title with room
  world.calm = true;
  world.hub.private = true;
  for (const d of devices) {
    d.offline = false;
    d.playing = false;
    if (d.page) d.page.full = false;
  }
  await drain(world);
  for (let round = 0; round < 3; round++)
    for (const d of devices) {
      config(d);
      const p = d.page || open(world, d);
      p.full = false;
      world.time += 7200000;
      p.sync.now();
      await drain(world);
      if (p.sync.state === 'broken') {
        p.sync.repair();
        await drain(world);
      }
    }
  // and as each would be found when opened afresh, from storage alone
  for (let round = 0; round < 2; round++)
    for (const d of devices) {
      die(world, d);
      open(world, d).sync.start();
      await drain(world);
    }
  const there = world.hub.save(),
    where = `seed ${seed}: ${log.slice(-25).join(', ')}`;
  const owed = [...world.kept].filter(t => !world.turnedDown.has(t));
  if (owed.length && !there) return fail('nothing stored at the end', where);
  const gone = owed.filter(t => !tokens(there).includes(t));
  if (gone.length) fail('lost without a question', gone.join() + ' ' + where);
  if (there)
    for (const d of devices) {
      if (hash(strip(stored(d) || {})) !== hash(strip(there))) fail('devices disagree at the end', d.name + ' ' + where + (SHOW ? '\n' + d.page.sync.state + ' ' + JSON.stringify(stored(d)) + '\n' + JSON.stringify(there) : ''));
      if (d.page.sync.state !== 'ok') fail('not settled at the end', d.page.sync.state + ' ' + where);
    }
  if (SHOW) console.log(seed, log.length, 'tokens', token, 'asked', world.asked);
  return { asked: world.asked, writes: world.hub.writes, token };
}

// ---------- chosen cases ----------
async function cases() {
  const ok = (c, what) => c || fail(what);
  const world = { rand: () => 0.5, hub: server(), queue: [], time: 0, kept: new Set(), turnedDown: new Set(), asked: 0, calm: true };
  const [a, b] = [device(world, 'A'), device(world, 'B')];
  let p = open(world, a);
  const run = async x => {
    await tick();
    await drain(world);
    return x;
  };
  const setup = async (page, repo = REPO, key = KEY) => {
    const r = page.sync.setup(repo, key);
    await drain(world);
    return r;
  };
  ok((await setup(p, REPO, 'ghp_classic000000000000000000000')) === 'badkey', 'a classic key is refused');
  ok((await setup(p, KEY, KEY)) === 'badrepo', 'a key in the repository field is refused');
  ok((await setup(p, 'nonsense')) === 'badrepo', 'a name without a slash');
  world.hub.private = false;
  ok((await setup(p)) === 'public' && !a.data.has('mayonaka.sync'), 'a public repository is refused and the key not kept');
  world.hub.private = true;
  ok((await setup(p, REPO, 'github_pat_WRONG00000000000000000000')) === 'key' && !a.data.has('mayonaka.sync'), 'a wrong key is not kept');
  p.play('one');
  ok((await setup(p, 'https://github.com/' + REPO + '.git')) === 'ok' && tokens(world.hub.save()).join() === 'one', 'the first save goes up');
  let q = open(world, b);
  ok((await setup(q)) === 'ok' && tokens(stored(b)).join() === 'one' && !world.asked, 'an empty device takes it without asking');
  // at most one write a minute
  const w = world.hub.writes;
  for (let i = 0; i < 30; i++) {
    world.time += 2000;
    for (const t of q.timers.splice(0)) t.at <= world.time ? t.f() : q.timers.push(t);
    q.play('b' + i);
    await run();
  }
  ok(world.hub.writes - w <= 2, 'a write more often than once a minute: ' + (world.hub.writes - w));
  // closing sends at once
  q.sync.closing();
  ok(tokens(world.hub.save()).includes('b29'), 'closing sends the save');
  ok(world.hub.save() && !JSON.stringify(world.hub.save()).includes('github_pat_') && !('from' in world.hub.save()), 'nothing about syncing in the file');
  // the other device takes it on its next start, without a question
  p = open(world, a);
  await run(p.sync.start());
  ok(tokens(stored(a)).includes('b29') && !world.asked, 'the newer one is taken without asking');
  ok(createBackups(mapStore(a)).list().length === 1, 'what was replaced is kept');
  // both go on: asked once, and the other side is kept
  q = open(world, b);
  await run(q.sync.start());
  a.offline = true;
  p.play('only-a');
  q.play('only-b');
  await run(q.sync.now());
  a.offline = false;
  world.rand = () => 0.9; // "there"
  await run(p.sync.start());
  ok(world.asked === 1 && tokens(stored(a)).includes('only-b'), 'asked when both have gone on');
  ok(
    createBackups(mapStore(a))
      .list()
      .some(x => x.why === 'choice' && tokens(x.save).includes('only-a')),
    'the one not chosen is kept on the device',
  );
  // a second tab with an old save must not write over a newer one
  const one = open(world, a);
  await run(one.sync.start());
  const two = open(world, a);
  one.play('tab-one');
  await run(one.sync.now());
  two.play('tab-two');
  world.rand = () => 0.1; // "here"
  const asked = world.asked;
  await run(two.sync.now());
  ok(world.asked === asked + 1, 'an old tab asks before writing over');
  // no room for a backup: nothing replaced
  const r = open(world, b);
  b.data.delete('mayonaka.backup');
  const full = (r.full = true),
    before = stored(b);
  await run(r.sync.start());
  ok(full && r.sync.state === 'full' && JSON.stringify(stored(b)) === JSON.stringify(before), 'no backup, no replacing');
  // stop: the key is gone and nothing more is sent
  r.full = false;
  r.sync.stop();
  ok(!b.data.has('mayonaka.sync') && r.sync.state === 'off', 'stop removes the key');
  r.play('after');
  await run(r.sync.now());
  ok(!world.queue.length && !tokens(world.hub.save()).includes('after'), 'nothing sent after stopping');
  // a file from a later version is left alone
  const newer = toBase64(JSON.stringify({ game: 'mayonaka', v: 2, save: { cars: {} } }));
  world.hub.put(newer);
  p = open(world, a);
  await run(p.sync.repair());
  ok(p.sync.state === 'newer' && world.hub.file.content === newer, 'a newer file is left alone');
  // text outside ASCII there and back
  ok(fromBase64(toBase64('深夜ドライブ ¥ 🚗'.repeat(3000))) === '深夜ドライブ ¥ 🚗'.repeat(3000), 'UTF-8 through base64');
  ok(decide({ cars: { momo: {} }, cash: 1 }, { sha: 'x', h: 'y', past: [], save: { cars: { momo: {} } } }, REPO) === 'ask', 'never set up together: ask');
}
const mapStore = d => ({ get: k => d.data.get(k) ?? null, set: (k, v) => d.data.set(k, v) });

/** sw.js keeps the game's own files and its font, and nothing else it is told of */
async function worker() {
  const on = {},
    kept = [];
  const self = { addEventListener: (n, f) => (on[n] = f), skipWaiting() {}, clients: { claim() {} } };
  const caches = { open: async () => ({ match: async () => null, add: async u => kept.push(u), put: async r => kept.push(r.url) }) };
  const { readFileSync } = await import('node:fs');
  new Function('self', 'caches', 'location', 'fetch', readFileSync(new URL('../sw.js', import.meta.url), 'utf8'))(self, caches, new URL('https://someone.github.io/game/sw.js'), async () => fail('sw.js fetched for another address'));
  const api = 'https://api.github.com/repos/' + REPO + '/contents/mayonaka-save.json';
  on.fetch({ request: { url: api, method: 'GET' }, respondWith: () => fail('sw.js answers for the API'), waitUntil() {} });
  let done;
  on.message({ data: [api, 'https://someone.github.io/game/js/main.js'], waitUntil: p => (done = p) });
  await done;
  if (kept.join() !== 'https://someone.github.io/game/js/main.js') fail('sw.js stored', kept.join());
}

if (process.argv[2] === 'browser') {
  await browse(process.argv[3] || 'tools/out/sync');
  process.exit(failures ? 1 : 0);
}
await worker();
await cases();
console.log('chosen cases:', failures ? failures + ' failed' : 'all hold');
let asked = 0,
  writes = 0,
  plays = 0;
for (let i = 0; i < N; i++) {
  try {
    const r = await sequence(SEED * 100000 + i);
    asked += r?.asked || 0;
    writes += r?.writes || 0;
    plays += r?.token || 0;
  } catch (e) {
    fail('threw', `seed ${SEED * 100000 + i} ${e.stack}`);
  }
}
console.log(`${N} sequences: ${plays} pieces of progress, ${writes} writes, ${asked} questions, ${failures} failures`);
process.exit(failures ? 1 : 0);

async function browse(out) {
  const { createRequire } = await import('node:module'),
    { mkdirSync } = await import('node:fs');
  mkdirSync(out, { recursive: true });
  const pw = createRequire(import.meta.url)('playwright'),
    b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    hub = server(),
    slow = +(process.env.SLOW || 1),
    base = `http://localhost:${process.env.PORT || 8123}`,
    ok = (c, what) => (console.log(c ? 'ok  ' : 'FAIL', what), c || fail(what));
  const save = (cash, km) => ({ cash, fans: 20, at: Date.now() - 86400000, name: 'Kaze', cars: { momo: { parts: {} } }, current: 'momo', stats: { km } });
  const visit = async (seed, { width = 1280, height = 720, touch = false, artifact = false } = {}) => {
    const c = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, permissions: ['clipboard-read', 'clipboard-write'] }),
      p = (c.setDefaultTimeout(90000 * slow), await c.newPage()),
      away = [],
      said = [];
    p.on('pageerror', e => fail('page error', e.message));
    p.on('console', m => said.push(m.text()));
    c.on('requestfailed', r => r.url().includes('api.github') && console.log('   (request failed:', r.failure()?.errorText + ')'));
    c.on('request', r => !r.url().startsWith(base) && !/^(data|blob):|fonts\.(googleapis|gstatic)/.test(r.url()) && away.push(r.url()));
    // nothing ever leaves this machine
    await c.route(/^https:\/\/api\.github\.com\//, route => {
      const r = route.request(),
        h = r.headers(),
        [status, json] = hub.answer(r.url(), { method: r.method(), body: r.postData() || undefined, headers: { Authorization: h.authorization }, cache: 'no-store' }, p);
      route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(json) });
    });
    await p.addInitScript(
      ([seed, artifact]) => {
        if (seed && !sessionStorage.seeded) localStorage['mayonaka.campaign'] = seed;
        sessionStorage.seeded = 1;
        if (artifact) window.claude = { use: async () => null };
      },
      [seed && JSON.stringify(seed), artifact],
    );
    const load = async () => {
      await p.waitForFunction(() => document.querySelector('#choose[open]') || document.body.classList.contains('ready'), null, { timeout: 90000 * slow, polling: 500 });
      for (let i = 0; i < 120 && !(await p.evaluate(() => !!document.querySelector('.in-press.on, #choose[open]'))); i++) {
        if (!(await p.evaluate(() => !!document.querySelector('.in-start')))) await p.keyboard.press('Space');
        await p.waitForTimeout(400);
      }
      await p.waitForTimeout(600);
    };
    await p.goto(base + '/index.html');
    await load();
    const press = t => p.evaluate(t => [...document.querySelectorAll('dialog button, dialog summary')].find(e => e.textContent === t && e.offsetParent).click(), t);
    const wait = f =>
      p.waitForFunction(f, null, { timeout: 90000 * slow, polling: 500 }).catch(async e => {
        await p.screenshot({ path: out + '/stuck.png' });
        console.log('stuck', await p.evaluate(() => [__drive.camp().mode, document.body.className, document.querySelector('dialog[open]')?.id, document.querySelector('#account .told')?.textContent, localStorage['mayonaka.campaign']?.slice(-300)].join(' | ')), hub.save()?.cash, away.length);
        throw e;
      });
    // the start screen opens straight into the campaign; the save account is in its menu
    const campaign = async () => {
      await p.keyboard.press('Space');
      await wait(() => __drive.S.run && __drive.S.camp && !document.body.classList.contains('intro'));
      await p.waitForTimeout(800);
    };
    const account = async () => {
      await p.evaluate(() => {
        if (!__drive.menu().isOpen) __drive.menu().open('hub');
      });
      await p.waitForTimeout(600);
      await p.evaluate(() => document.querySelector('[data-k=account]').click());
      await p.waitForSelector('#account[open]');
    };
    return { c, p, away, said, load, press, account, campaign, wait, cash: () => p.evaluate(() => __drive.camp().career.state.cash) };
  };
  const setup = async v => {
    await v.account();
    await v.press('Sync my devices');
    await v.p.fill('#account input[placeholder="yourname/mayonaka-save"]', REPO);
    await v.p.fill('#account input[type=password]', KEY);
    await v.press('Start syncing');
  };
  const nowhere = (v, what) =>
    v.p.evaluate(key => [document.documentElement.outerHTML, location.href, ...[...document.querySelectorAll('input,textarea')].map(e => e.value), localStorage['mayonaka.campaign'] || '', localStorage['mayonaka.backup'] || ''].filter(t => t.includes(key.slice(0, 18))).length, KEY).then(n => ok(!n && !v.said.join().includes('github_pat_MADE'), 'the key is in no page, field, address, save or message: ' + what));

  const open = sel => phone.p.evaluate(sel => !!document.querySelector(sel), sel);
  const stored = v => v.p.evaluate(() => JSON.parse(localStorage['mayonaka.campaign']));
  const sent = async (v, cash) => {
    for (let i = 0; i < 60 && hub.save().cash !== cash; i++) await v.p.waitForTimeout(500);
  };

  // never set up: a whole visit without one request elsewhere
  let v = await visit(save(1000, 3));
  await v.campaign();
  await v.account();
  await v.press('Sync my devices');
  await v.p.screenshot({ path: out + '/steps-desktop.png' });
  await v.press('Move a save by code');
  await v.press('Copy my code');
  await v.press('Load code');
  ok(await v.p.evaluate(() => /Save loaded/.test(document.querySelector('#account .say').textContent) && document.querySelectorAll('#account .kept button').length === 1), 'load by code is one press and keeps what was there');
  await v.p.evaluate(() => (document.querySelector('#account textarea').value = ''));
  await v.press('Paste');
  await v.wait(() => document.querySelector('#account textarea').value.length > 100);
  ok(true, 'paste is one press');
  await v.press('Close');
  await v.p.evaluate(() => {
    __drive.menu().close();
    const c = __drive.camp();
    c.career.state.cash += 5;
    c.save();
    document.dispatchEvent(new Event('visibilitychange'));
    dispatchEvent(new Event('pagehide'));
  });
  await v.p.waitForTimeout(3000);
  ok(!v.away.length, 'no request at all without a set-up: ' + (v.away.join() || 'none'));
  await v.c.close();

  // inside the artifact the whole thing is hidden
  v = await visit(save(1000, 3), { artifact: true });
  await v.campaign();
  await v.account();
  ok(await v.p.evaluate(() => !document.querySelector('#account .sync')), 'hidden in the artifact');
  await v.c.close();

  // computer: set up, the save goes up
  const pc = await visit(save(111000, 40));
  await pc.campaign();
  hub.private = false;
  await setup(pc);
  await pc.wait(() => /public/.test(document.querySelector('#account .told').textContent));
  ok(!hub.file && (await pc.p.evaluate(() => !localStorage['mayonaka.sync'])), 'a public repository: said so, nothing sent, key not kept');
  hub.private = true;
  await pc.press('Start syncing');
  await pc.wait(() => /Syncing with/.test(document.querySelector('#account .told').textContent));
  ok(hub.save()?.cash === 111000, 'the computer sends its save');
  await nowhere(pc, 'computer');
  await pc.p.screenshot({ path: out + '/syncing-desktop.png' });
  await pc.press('Close');

  // phone, new: takes it without a question, and drives on in it
  const phone = await visit(null, { width: 390, height: 844, touch: true });
  await phone.campaign();
  await setup(phone);
  await phone.wait(() => __drive.camp().career.state.cash === 111000 && __drive.camp().mode === 'roam');
  ok(!(await open('#choose')), 'the phone takes it without a question');
  await phone.p.screenshot({ path: out + '/syncing-phone.png' });
  await phone.press('Close');

  // the computer plays on; the phone gets it when opened again, before anything is pressed
  await pc.p.evaluate(() => {
    __drive.menu().close();
    const c = __drive.camp();
    c.career.state.cash = 222000;
    c.save();
  });
  await sent(pc, 222000);
  if (hub.save().cash !== 222000) await pc.p.evaluate(() => dispatchEvent(new Event('pagehide')));
  await pc.p.waitForTimeout(800);
  ok(hub.save().cash === 222000, 'the computer sends what was played');
  await phone.p.reload();
  await phone.load();
  await phone.wait(() => __drive.camp().career.state.cash === 222000);
  ok(!(await open('#choose')) && !(await phone.p.evaluate(() => __drive.S.run)), 'the phone has the newer one on its start screen');

  // both go on (the phone played without a connection meanwhile)
  await phone.p.evaluate(() => {
    const s = JSON.parse(localStorage['mayonaka.campaign']);
    localStorage['mayonaka.campaign'] = JSON.stringify({ ...s, cash: 222500, at: Date.now() });
  });
  hub.put(toBase64(JSON.stringify({ game: 'mayonaka', v: 1, past: [], save: { ...save(333000, 55), at: Date.now() } })));
  await phone.p.reload();
  await phone.load();
  await phone.wait(() => document.querySelector('#choose[open]') && document.querySelector('#intro.open'));
  await phone.p.keyboard.press('Escape'); // "decide later", and then it is asked for again by hand
  await phone.p.waitForTimeout(1000);
  ok(!(await open('#choose')) && !(await phone.p.evaluate(() => __drive.S.run)), 'the question is over the start screen and Escape starts nothing');
  await phone.load();
  await phone.campaign();
  await phone.account();
  await phone.press('Sync my devices');
  await phone.press('Sync now');
  await phone.wait(() => document.querySelector('#choose[open]'));
  await phone.p.screenshot({ path: out + '/choose-phone.png' });
  await phone.p.setViewportSize({ width: 844, height: 390 });
  await phone.p.screenshot({ path: out + '/choose-phone-wide.png' });
  await phone.p.setViewportSize({ width: 1280, height: 720 });
  await phone.p.screenshot({ path: out + '/choose-desktop.png' });
  await phone.press('Keep this one'); // the first: this device
  await sent(phone, 222500);
  ok((await phone.cash()) === 222500 && hub.save().cash === 222500, `this device kept and sent: ${await phone.cash()} ${hub.save().cash}`);
  ok(await phone.p.evaluate(() => JSON.parse(localStorage['mayonaka.backup']).some(x => x.why === 'choice' && x.save.cash === 333000)), 'the other is a backup on the device');
  await phone.press('Close');
  await phone.p.evaluate(() => __drive.menu().close());

  // a newer one arrives while driving about: it waits, and Sync now brings it in
  const from = (await stored(phone)).from;
  hub.put(toBase64(JSON.stringify({ game: 'mayonaka', v: 1, past: [...from.past, from.h], save: { ...(({ from, ...s }) => s)(await stored(phone)), cash: 666000, at: Date.now() } })));
  await phone.p.evaluate(() => dispatchEvent(new Event('online')));
  await phone.p.evaluate(() => {
    const c = __drive.camp();
    c.career.state.cash += 1;
    c.save();
  });
  await phone.p.waitForTimeout(2500);
  ok(!(await open('dialog[open]')) && (await phone.cash()) === 222501 && hub.save().cash === 666000, 'nothing is replaced or asked on the road, nothing written over');
  await phone.account();
  await phone.press('Sync my devices');
  await phone.press('Sync now');
  await phone.wait(() => document.querySelector('#choose[open]')); // both have gone on by now
  await phone.p.evaluate(() => document.querySelectorAll('#choose section button')[1].click());
  await phone.wait(() => __drive.camp().career.state.cash === 666000 && __drive.S.camp && __drive.camp().mode === 'roam');
  await phone.p.waitForTimeout(1000);
  ok((await stored(phone)).cash === 666000 && hub.save().cash === 666000, 'the stored one is taken while driving about, and stays');
  await phone.press('Close');

  // a save from a newer copy of the game is left alone
  const newer = toBase64(JSON.stringify({ game: 'mayonaka', v: 1, past: [], save: { ...save(1, 1), somethingNew: { n: 1 } } }));
  hub.put(newer);
  await phone.account();
  await phone.press('Sync my devices');
  await phone.press('Sync now');
  await phone.wait(() => /newer version/.test(document.querySelector('#account .told').textContent));
  ok(hub.file.content === newer && (await phone.cash()) === 666000, 'a save with something this copy does not know is left alone');
  await phone.press('Close');

  // a key that has expired: the game goes on, a note in the window only
  await phone.p.evaluate(() => (localStorage['mayonaka.sync'] = localStorage['mayonaka.sync'].replace('MADEUP', 'GONE00')));
  await phone.p.reload();
  await phone.load();
  await phone.campaign();
  await phone.p.waitForTimeout(1000);
  ok(!(await open('dialog[open]')) && (await phone.cash()) === 666000, 'an expired key: nothing on the road, the game goes on');
  await phone.p.setViewportSize({ width: 844, height: 390 });
  await phone.account();
  await phone.press('Sync my devices');
  ok(await phone.p.evaluate(() => /key no longer works/.test(document.querySelector('#account .told').textContent)), 'the window says the key no longer works');
  await phone.p.evaluate(() => document.querySelector('#account .told').scrollIntoView({ block: 'center' }));
  await phone.p.screenshot({ path: out + '/expired-phone-wide.png' });
  await phone.press('Stop syncing here');
  ok(await phone.p.evaluate(() => !localStorage['mayonaka.sync']), 'stop syncing here removes the key');
  const n = phone.away.length;
  await phone.press('Close');
  await phone.p.evaluate(() => {
    __drive.menu().close();
    const c = __drive.camp();
    c.career.state.cash += 1;
    c.save();
  });
  await phone.p.waitForTimeout(1500);
  ok(phone.away.length === n, 'and no request after it');
  ok(![...pc.away, ...phone.away].some(u => !u.startsWith('https://api.github.com/repos/' + REPO) || u.includes('github_pat')), 'only the repository was ever asked');
  console.log(failures ? failures + ' failures' : 'all hold', 'stills in', out);
  await b.close();
}
