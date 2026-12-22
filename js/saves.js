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
export function createSaves() {
  let doc = null,
    busy = false,
    queued = null,
    sent = 0,
    timer = 0;
  const local = parse(
    (() => {
      try {
        return localStorage[KEY];
      } catch {
        return null;
      }
    })(),
  );
  const push = async () => {
      clearTimeout(timer);
      timer = 0;
      if (!doc || busy || !queued) return;
      const o = queued;
      queued = null;
      busy = true;
      try {
        await doc.set({ save: JSON.stringify(o), at: o.at });
      } catch {}
      busy = false;
      sent = Date.now();
      if (queued) later();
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
      local,
      settled: false,
      late: false,
      /** The newest save there is. Waits for the stored copy, but not for ever. */
      best: async (ms = 6000) => {
        const r = await Promise.race([cloud, new Promise(f => setTimeout(f, ms, 'slow'))]);
        if (r === 'slow') {
          saves.late = true;
          return local;
        }
        saves.settled = true;
        if (r) {
          doc = r.d;
          if (r.far && (!local || (r.far.at || 0) > (local.at || 0))) return r.far;
        }
        return local;
      },
      put: state => {
        const o = { ...JSON.parse(JSON.stringify(state)), at: Date.now() };
        try {
          localStorage[KEY] = JSON.stringify(o);
        } catch {}
        if (doc) {
          queued = o;
          later();
        }
      },
    };
  addEventListener('pagehide', push);
  document.addEventListener('visibilitychange', () => document.hidden && push());
  return saves;
}
