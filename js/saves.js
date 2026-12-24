// Campaign saves: a copy in this browser at once, and the player's own private copy in the page's database when it is offered.
const KEY = 'mayonaka.campaign';
const parse = t => {
  try {
    const o = typeof t === 'string' ? JSON.parse(t) : t;
    return o && typeof o === 'object' && o.cars ? o : null;
  } catch {
    return null;
  }
};
/** The browser's own storage, asked for each time: it may be refused altogether */
export const browser = {
  get: k => localStorage.getItem(k),
  set: (k, v) => localStorage.setItem(k, v),
  remove: k => localStorage.removeItem(k),
};
export function createSaves(box = browser) {
  const stored = () => {
    try {
      return parse(box.get(KEY));
    } catch {
      return null;
    }
  };
  let far = 0,
    first = 0, // when the copy found at start was made
    doc = null,
    busy = false,
    queued = null,
    kept = false,
    sent = 0,
    timer = 0;
  let local = stored();
  first = local?.at || 0;
  const tell = what => saves.on?.(what);
  const push = async () => {
      clearTimeout(timer);
      timer = 0;
      if (!doc || busy || !queued) return false;
      const o = queued;
      queued = null;
      busy = true;
      tell('saving');
      let ok = true;
      try {
        await doc.set({ save: JSON.stringify(o), at: o.at });
      } catch {
        ok = false;
        queued ||= o; // tried again with the next save
      }
      busy = false;
      tell(ok ? 'saved' : 'failed');
      sent = Date.now();
      if (queued && ok) later();
      return ok;
    },
    later = () => {
      timer ||= setTimeout(push, Math.max(0, 9000 - (Date.now() - sent)));
    };
  const open = async () => {
    // nothing is written until the stored copy has been read
    const use = window.claude?.use;
    if (!use) return null;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    const d = db.doc(`data/users/${id}/campaign`);
    const snap = await new Promise((ok, no) => {
      let off = null,
        done = false;
      const end = f => {
        done = true;
        off?.();
        f();
      };
      off = d.onSnapshot(
        s => {
          if (!done && !s.metadata?.fromCache) end(() => ok(s));
        },
        e => {
          if (!done) end(() => no(e));
        },
      );
      if (done) off?.();
    });
    return { d, far: snap.exists ? parse(snap.data()?.save) : null };
  };
  const cloud = open().catch(() => null),
    saves = {
      get local() {
        return local;
      },
      on: null,
      name: typeof local?.name === 'string' ? local.name.slice(0, 14) : '',
      where: 'wait', // wait, account, browser or late
      get at() {
        return Math.max(local?.at || 0, far);
      },
      /** Write what is waiting without delay. False when no copy could be kept. */
      flush: async () => (doc && queued && !busy ? await push() : kept),
      settled: false,
      late: false,
      /** The newest save there is. Waits for the stored copy, but not for ever. */
      best: async (ms = 6000) => {
        const r = await Promise.race([cloud, new Promise(f => setTimeout(f, ms, 'slow'))]);
        if (r === 'slow') {
          saves.late = true;
          saves.where = 'late';
          // it may still answer: use it from then on, unless it holds progress this browser never had
          cloud.then(q => {
            if (!q || (q.far?.at || 0) > first) return;
            doc = q.d;
            saves.where = 'account';
          });
          return local;
        }
        saves.settled = true;
        saves.where = r ? 'account' : 'browser';
        if (r) {
          doc = r.d;
          far = r.far?.at || 0;
          if (r.far && (!local || (r.far.at || 0) > (local.at || 0))) {
            if (typeof r.far.name === 'string') saves.name = r.far.name.slice(0, 14);
            return r.far;
          }
        }
        return local;
      },
      put: state => {
        // `from` says which stored version this grew from (js/sync.js): it goes on with the save
        const o = { ...JSON.parse(JSON.stringify(state)), name: saves.name, at: Date.now(), ...(local?.from && { from: local.from }) };
        local = o;
        kept = true;
        try {
          box.set(KEY, JSON.stringify(o));
        } catch {
          kept = false;
        }
        tell('saving');
        if (doc) {
          queued = o;
          later();
        }
        tell(kept || doc ? 'saved' : 'failed');
        saves.changed?.();
      },
      changed: null,
      stored,
      /** Note what this save grew from. Another tab's newer copy in storage is left alone */
      mark: from => {
        if (!local) return;
        const was = stored();
        local = { ...local, from };
        if (was?.at > local.at) return;
        try {
          box.set(KEY, JSON.stringify(local));
        } catch {}
      },
      /** Take another device's save as this one's. False, and nothing changed, if it could not be kept */
      adopt: (save, from) => {
        const o = { ...save, from };
        try {
          box.set(KEY, JSON.stringify(o));
        } catch {
          return false;
        }
        local = o;
        kept = true;
        if (typeof o.name === 'string') saves.name = o.name.slice(0, 14);
        return true;
      },
    };
  addEventListener('pagehide', push);
  document.addEventListener('visibilitychange', () => document.hidden && push());
  return saves;
}
