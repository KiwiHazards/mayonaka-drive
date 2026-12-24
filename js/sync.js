// One save on every device, on the website only: the save is one file in a private repository of the owner's, read and
// written through GitHub's contents API. Off until set up. These are the rules alone: fetch and storage are handed in,
// so tools/sync.mjs runs them in Node. The window is in account.js.
//
// The local save carries `from`: what it grew from ({r: repository, sha, h: hash of that version, past: hashes before
// it, sent: hashes sent but not yet answered}). It lives inside the stored save, so the two can never get out of step.
// The file carries the hashes of the versions before it, so that a device takes it without asking only if it really
// grew from what that device has. No clock decides anything.
const API = 'https://api.github.com/repos/',
  FILE = 'mayonaka-save.json',
  SET = 'mayonaka.sync', // repository and key, on this device only
  BACK = 'mayonaka.backup',
  MINUTE = 60000,
  KEEP = 6,
  PAST = 400; // versions remembered: hours of play

const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o),
  canon = v =>
    Array.isArray(v)
      ? '[' + v.map(canon).join() + ']'
      : isObj(v)
        ? '{' +
          Object.keys(v)
            .sort()
            .filter(k => v[k] !== undefined)
            .map(k => JSON.stringify(k) + ':' + canon(v[k]))
            .join() +
          '}'
        : (JSON.stringify(v) ?? 'null');

/** A save without what says when and where it was kept */
export const bare = ({ from, at, ...s }) => s;
const without = ({ from, ...s }) => s;

/** The same progress gives the same text, whatever the order of the keys */
export function hash(save) {
  const t = canon(bare(save));
  let a = 0x811c9dc5,
    b = 0x1000193;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x85ebca6b);
  }
  return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36) + '.' + t.length;
}

export const toBase64 = text => {
  const bytes = new TextEncoder().encode(text);
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};
export const fromBase64 = t =>
  new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0)));

export const hasCars = s => isObj(s?.cars) && Object.keys(s.cars).length > 0;

/** What to do with this device's save and the stored one: none, same, push, take or ask */
export function decide(local, there, repo) {
  if (!there) return local && hasCars(local) ? 'push' : 'none';
  if (!local) return 'take';
  const h = hash(local);
  if (h === there.h) return 'same';
  const from = local.from?.r === repo ? local.from : null;
  if (!from && !hasCars(local)) return 'take';
  // the stored one is still what this grew from, or is what this device itself sent
  if (from && (there.sha === from.sha || there.h === from.h || from.sent?.includes(there.h))) return 'push';
  // nothing has happened here since: the other device is ahead. A save that was started over is still asked about
  // (a file put back by hand, or written over a broken one, may not have grown from this: ask)
  if (from && h === from.h && there.past.includes(h)) return hasCars(local) && !hasCars(there.save) ? 'ask' : 'take';
  if (!from && !hasCars(there.save)) return 'push';
  return 'ask';
}

/**
 * True if `read`, what this copy of the game makes of `save`, has lost nothing of it. A save from a newer copy must not
 * be taken and sent back thinner. Empty things may go, and numbers and words may only grow: anything else is a loss.
 */
export function keeps(save, read) {
  if (save === read) return true;
  if (Array.isArray(save)) return Array.isArray(read) && read.length >= save.length && save.every((v, i) => keeps(v, read[i]));
  if (isObj(save)) return Object.keys(save).every(k => (read && k in read ? keeps(save[k], read[k]) : empty(save[k])));
  return typeof save === 'number' && typeof read === 'number' && read >= save;
}
const empty = v => !v || (typeof v === 'object' && Object.values(v).every(empty));

/** Saves that something else replaced, kept on this device. store: {get, set}, both may throw */
export function createBackups(store, now = Date.now) {
  const list = () => {
    try {
      const a = JSON.parse(store.get(BACK));
      return Array.isArray(a) ? a.filter(x => isObj(x?.save?.cars)) : [];
    } catch {
      return [];
    }
  };
  return {
    list,
    /** why 'choice': the one not chosen, thrown out after the others. False if it could not be kept */
    add(save, why = 'replaced') {
      try {
        const s = without(save),
          h = hash(s),
          old = list(),
          was = old.find(x => x.h === h),
          a = [{ h, why: was?.why === 'choice' ? 'choice' : why, kept: now(), save: s }, ...old.filter(x => x.h !== h)];
        while (a.length > KEEP) {
          let i = a.length - 1;
          while (i > 0 && a[i].why === 'choice') i--;
          a.splice(i || a.length - 1, 1);
        }
        for (;;) {
          try {
            store.set(BACK, JSON.stringify(a));
            return true;
          } catch (e) {
            // full: the oldest of the ordinary ones makes room, never a chosen-over one
            let i = a.length - 1;
            while (i > 0 && a[i].why === 'choice') i--;
            if (!i) throw e;
            a.splice(i, 1);
          }
        }
      } catch {
        return false;
      }
    },
  };
}

/**
 * kit: {fetch, store: {get, set, remove}, local(), stored(), mark(from), adopt(save, from), playing(asked by hand),
 *       fresh(): keep what is under way before the save is read,
 *       ask(here, there) -> 'here' | 'there' | null, reads(save), changed(), now(), later(fn, ms), cancel(t)}
 */
export function createSync(kit) {
  const now = kit.now || Date.now,
    later = kit.later || ((f, ms) => setTimeout(f, ms)),
    cancel = kit.cancel || clearTimeout,
    backups = createBackups(kit.store, now);
  let state = 'off',
    at = 0, // when the two were last seen to agree
    held = false, // "decide later" was chosen
    checked = '', // the repository seen to be private since the page opened
    closed = '',
    tried = -MINUTE,
    wait = MINUTE,
    timer = 0,
    asking = false,
    queue = Promise.resolve();

  const config = () => {
    try {
      const c = JSON.parse(kit.store.get(SET));
      return typeof c?.repo === 'string' && typeof c.key === 'string' ? c : null;
    } catch {
      return null;
    }
  };
  /** Still set up the same way: asked after every wait, because syncing may have been stopped meanwhile */
  const still = c => {
    const d = config();
    return d?.repo === c.repo && d.key === c.key;
  };
  const set = s => {
    state = s;
    if (s === 'ok') at = now();
    kit.changed?.();
    return s;
  };

  /** One request. The key goes in the header of a request to GitHub and nowhere else. status 0: no answer */
  async function call(c, path, opts = {}) {
    try {
      const r = await kit.fetch(API + c.repo + path, {
        ...opts,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: 'Bearer ' + c.key,
          ...(opts.body && { 'Content-Type': 'application/json' }),
        },
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        ...(!opts.keepalive && globalThis.AbortSignal?.timeout && { signal: AbortSignal.timeout(20000) }),
      });
      let json = null;
      try {
        json = await r.json();
      } catch {}
      return { status: r.status, json, left: r.headers?.get('x-ratelimit-remaining') };
    } catch {
      return { status: 0 };
    }
  }
  const why = r => {
    if (r.status === 429 || (r.status === 403 && (r.left === '0' || /rate limit/i.test(r.json?.message)))) {
      wait = 10 * MINUTE;
      return 'later';
    }
    return { 401: 'key', 403: 'denied', 404: 'norepo' }[r.status] || (r.status >= 500 ? 'later' : 'offline');
  };

  /** The stored file, or 'broken' (not ours, or damaged) or 'newer' (from a later version of the game) */
  function read(json) {
    try {
      if (json.encoding !== 'base64') return 'broken';
      const o = JSON.parse(fromBase64(json.content));
      if (o?.game !== 'mayonaka' || !isObj(o.save) || !isObj(o.save.cars)) return 'broken';
      const save = without(o.save);
      if (o.v !== 1 || (kit.reads && !kit.reads(save))) return 'newer';
      return {
        sha: json.sha,
        save,
        h: hash(save),
        past: Array.isArray(o.past) ? o.past.filter(x => typeof x === 'string').slice(-PAST) : [],
      };
    } catch {
      return 'broken';
    }
  }

  const note = (repo, sha, h, past) => kit.mark({ r: repo, sha, h, past, sent: [] });

  /** Send this device's save over `over`: the version {sha, h, past} being replaced (none: a new file) */
  async function push(c, over, keepalive) {
    const local = kit.local(),
      save = without(local),
      h = hash(save),
      from = local.from?.r === c.repo ? local.from : { r: c.repo },
      sha = over?.sha,
      was = over?.h ? over : from, // a new file, or one that could not be read: go on from what this device knew
      past = [...(was.past || []), ...(was.h && was.h !== h ? [was.h] : [])].slice(-PAST);
    // remembered before sending: an answer that never arrives must not look like another device's work
    kit.mark({ ...from, sent: [...(from.sent || []).filter(x => x !== h), h].slice(-6) });
    const body = JSON.stringify({
      message: 'Save',
      content: toBase64(JSON.stringify({ game: 'mayonaka', v: 1, save, past })),
      ...(sha && { sha }),
    });
    if (body.length > 900000) return { status: 413 };
    const r = await call(c, '/contents/' + FILE, { method: 'PUT', body, ...(keepalive && body.length < 60000 && { keepalive: true }) });
    if ((r.status === 200 || r.status === 201) && r.json?.content?.sha && still(c)) note(c.repo, r.json.content.sha, h, past);
    return r;
  }

  /** Put the stored save in this one's place. Never without a copy of what was here */
  function take(c, there, reason) {
    for (const s of [kit.stored?.(), kit.local()]) if (s && hasCars(s) && hash(s) !== there.h && !backups.add(s, reason)) return 'full';
    return kit.adopt(there.save, { r: c.repo, sha: there.sha, h: there.h, past: there.past, sent: [] }) ? 'ok' : 'full';
  }

  async function round(c, manual, overwrite) {
    for (let turn = 0; turn < 5; turn++) {
      let r = await call(c, '');
      if (!still(c)) return state;
      if (r.status !== 200 || !r.json) return set(why(r));
      if (r.json.private !== true) {
        checked = '';
        return set('public');
      }
      checked = c.repo;
      r = await call(c, '/contents/' + FILE);
      if (!still(c)) return state;
      let there = null,
        sha;
      if (r.status === 200) {
        if (!r.json) return set('offline');
        sha = r.json.sha;
        there = read(r.json);
        if (there === 'newer') return set('newer');
        if (there === 'broken') {
          if (!overwrite || !kit.local() || !hasCars(kit.local())) return set('broken');
          there = null;
        }
      } else if (r.status !== 404) return set(why(r));
      // from here to the next wait nothing else can run: the save read now is the one acted on
      if (manual) kit.fresh?.();
      const local = kit.local(),
        what = there ? decide(local, there, c.repo) : sha ? 'push' : decide(local, null, c.repo);
      if (what === 'none') return set('ok');
      if (what === 'same') {
        note(c.repo, there.sha, there.h, there.past);
        return set('ok');
      }
      if (what === 'push') {
        r = await push(c, there || { sha });
        if (!still(c)) return state;
        if (r.status === 200 || r.status === 201) return set(r.json?.content?.sha ? 'ok' : 'offline');
        if (r.status === 409 || r.status === 422) continue; // another device wrote in between: read again
        return set(r.status === 404 ? 'denied' : why(r));
      }
      if (kit.playing(manual)) return set('waiting'); // nothing is replaced on the road
      if (what === 'take') return set(take(c, there, 'replaced'));
      if (held && !manual) return set('held');
      asking = true;
      set('held');
      let choice = null;
      try {
        choice = await kit.ask(without(local), there.save);
      } catch {}
      asking = false;
      if (!still(c)) return state;
      held = choice !== 'here' && choice !== 'there';
      if (held) return set('held');
      if (kit.playing(manual)) return set('waiting');
      kit.fresh?.();
      if (choice === 'there') return set(take(c, there, 'choice'));
      if (!backups.add(there.save, 'choice')) return set('full');
      note(c.repo, there.sha, there.h, there.past); // this device's now counts as the newer one; the next turn sends it
      manual = true;
    }
    return set('later');
  }

  /** True when there is something here that the repository has not been told */
  const unsent = c => {
    const l = kit.local();
    return !!l && (l.from?.r !== c.repo || hash(l) !== l.from.h);
  };

  function run(manual = false, overwrite = false) {
    return (queue = queue.then(async () => {
      try {
        const c = config();
        if (!c) return set('off');
        tried = now();
        wait = MINUTE;
        const s = await round(c, manual, overwrite);
        if (s === 'ok' && still(c) && unsent(c)) touched();
        return s;
      } catch {
        asking = false;
        return set('offline');
      }
    }));
  }

  /** A save was kept on this device: send it, at most once a minute */
  function touched() {
    const c = config();
    if (!c || timer || asking || !unsent(c)) return;
    timer = later(
      () => {
        timer = 0;
        run();
      },
      Math.max(0, tried + wait - now()),
    );
  }

  if (config()) state = 'ok';

  return {
    backups,
    get on() {
      return !!config();
    },
    get repo() {
      return config()?.repo || '';
    },
    get state() {
      return config() ? state : 'off';
    },
    get at() {
      return at;
    },
    get asking() {
      return asking;
    },
    /** Look, and take or send whichever is ahead. Asks only if "decide later" was not chosen */
    start: () => run(false),
    /** The same, asked for by hand */
    now: () => run(true),
    /** The stored file cannot be read and the owner says to write over it */
    repair: () => run(true, true),
    touched,
    /** The page is being hidden or closed: one request with what was last seen, if the browser lets it go */
    closing() {
      try {
        const c = config(),
          l = kit.local();
        if (!c || !l || asking || checked !== c.repo || !['ok', 'offline', 'later'].includes(state)) return;
        const from = l.from;
        if (from?.r !== c.repo || !from.sha || hash(l) === from.h || closed === from.sha + hash(l)) return;
        closed = from.sha + hash(l);
        push(c, from, true).catch(() => {});
      } catch {}
    },
    /** Keep repository and key, once GitHub has shown that the repository is private */
    async setup(repo, key) {
      try {
        repo = String(repo)
          .trim()
          .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
          .replace(/(\.git)?\/*$/, '');
        key = String(key).trim();
        if (/github_pat_|ghp_/.test(repo) || !/^[A-Za-z0-9-]+\/[\w.-]+$/.test(repo) || /\/\.\.?$/.test(repo)) return 'badrepo';
        if (!/^github_pat_\w{20,}$/.test(key)) return 'badkey'; // the older kind of key opens every repository
        const c = { repo, key },
          r = await call(c, '');
        if (r.status !== 200 || !r.json) return why(r);
        if (r.json.private !== true) return 'public';
        try {
          kit.store.set(SET, JSON.stringify(c));
        } catch {
          return 'full';
        }
        held = false;
        return await run(true);
      } catch {
        return 'offline';
      }
    },
    stop() {
      try {
        kit.store.remove(SET);
      } catch {}
      cancel(timer);
      timer = 0;
      held = false;
      checked = closed = '';
      set('off');
    },
  };
}
