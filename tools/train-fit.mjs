// The last train against recorded drives: node tools/train-fit.mjs FILE...
// FILE is what `tools/page.mjs OUT page/train.js PART=record ... THIN=1 DRIVER=racer` prints (KS, SEEDS and ONLY choose the drives).
// The train holds no car back, so a drive recorded once can be run through any timetable. For each line and pace: how often the
// driver made every station (bronze), the seconds early, and for each leg the metres between car and train, least/middle/most,
// with the share of the time within 120 m. 0 is beside it.
import { readFileSync } from 'node:fs';
import * as T from '../js/train.js';
import { CARS, PITCH } from '../js/districts/tracks.js';
import { EVENTS } from '../js/career.js';

const rows = process.argv.slice(2).flatMap(f => JSON.parse(readFileSync(f, 'utf8').replace(/^[\s\S]*?REC /, '')));
for (const e of EVENTS.filter(x => x.type === 'train')) {
  const mine = rows.filter(r => r.id === e.id);
  if (!mine.length) continue;
  const d = T.distances(e),
    of = {};
  for (const r of mine) {
    const par = x => r.par[+x.id.split(':')[1]],
      run = new T.Run(d, T.timetable(e, par), T.legTimes(e, par)),
      row = (of[r.k] ||= { n: 0, made: 0, early: [], gaps: d.map(() => []) });
    let i = 0,
      ok = true;
    const reach = t => {
      while (ok && i < d.length && r.made[i] != null && r.made[i] <= t) ok = run.step(r.made[i], d[i++])?.made != null;
    };
    for (let k = 0; k < r.gone.length && ok; k++) {
      const t = k / 2;
      reach(t);
      if (i >= d.length) break;
      ok &&= run.step(t, Math.min(r.gone[k], d[i] - 1))?.missed == null;
      const ahead = run.nose(t) - r.gone[k],
        tail = ahead - CARS * PITCH;
      row.gaps[i].push(Math.abs(tail > 0 ? tail : Math.min(0, ahead)));
    }
    reach(Infinity);
    row.n++;
    if (ok && run.done) (row.made++, row.early.push(Math.round(run.early)));
  }
  console.log(`${e.id}: doors ${T.timetable(e, x => mine[0].par[+x.id.split(':')[1]]).join(' ')} s a leg, silver ${e.target[1]}, gold ${e.target[2]}`);
  for (const k of Object.keys(of).sort()) {
    const { n, made, early, gaps } = of[k],
      legs = gaps.map(a => {
        a.sort((x, y) => x - y);
        const within = Math.round((100 * a.filter(x => x <= 120).length) / a.length);
        return a.length ? `${a[0].toFixed(0)}/${a[a.length >> 1].toFixed(0)}/${a.at(-1).toFixed(0)} (${within}%)` : '-';
      });
    console.log(`  pace ${k}: made ${made}/${n}, early ${early.join(' ') || '-'}\n    ${legs.join(' | ')}`);
  }
}
