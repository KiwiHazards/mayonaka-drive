// What the browser's clearing of memory took, read from a trace of it: tools/page.mjs with TRACE=1, tools/page/frames.js.
// Lengths are of the clock; in brackets what the processor worked on it: the rest is the machine being busy with others.
import fs from 'fs';
const f1 = x => (x / 1000).toFixed(1),
  mb = x => Math.round(x / 1048576);
/** The part of a collection's length that each kind of work in it took (main thread only) */
const PARTS = {
  'closing canvases and the like': ['CppGC.SweepInvokePreFinalizers'], // what a dead canvas, its context and so on do on their way out
  'marking the browser’s things': ['CppGC.AtomicMark', 'CppGC.AtomicWeak', 'CppGC.AtomicCompact'],
  'marking ours': ['V8.GC_MC_MARK'],
  'finishing the last one': ['V8.GC_HEAP_ENSURE_SWEEPING_COMPLETED'],
  moving: ['V8.GC_MC_EVACUATE'],
  clearing: ['V8.GC_MC_CLEAR'],
};
export function table(buf, keep) {
  if (keep) fs.writeFileSync(keep, buf);
  const all = JSON.parse(buf).traceEvents,
    main = all.find(e => e.name.startsWith('leg '));
  if (!main) return 'no marks "leg NAME" in the trace';
  const ev = all.filter(e => e.pid === main.pid && e.tid === main.tid && e.ts).sort((a, b) => a.ts - b.ts),
    out = [],
    legs = [];
  for (const e of ev) {
    if (e.name.startsWith('leg ')) legs.push({ name: e.name.slice(4), from: e.ts });
    else if (e.name === 'leg-end' && legs.length) legs.at(-1).to = e.ts;
  }
  const X = ev.filter(e => e.ph === 'X'),
    sum = (l, k = 'dur') => l.reduce((a, e) => a + (e[k] || 0), 0),
    big = l => l.reduce((a, e) => (e.dur > a.dur ? e : a), { dur: 0, tdur: 0 });
  let n = 0;
  const major = X.filter(e => e.name === 'MajorGC'),
    minor = X.filter(e => e.name === 'MinorGC');
  for (const L of legs) {
    const has = e => e.ts >= L.from && e.ts <= L.to,
      M = major.filter(has),
      m = minor.filter(has),
      step = X.filter(e => has(e) && e.name === 'V8.GCIncrementalMarking');
    out.push(
      `${L.name}: ${M.length} full collections, longest ${f1(big(M).dur)} ms [${f1(big(M).tdur || 0)}]; ${m.length} small, longest ${f1(big(m).dur)} ms [${f1(big(m).tdur || 0)}], together ${f1(sum(m))}; steps of marking between them ${f1(sum(step))}, longest ${f1(big(step).dur)}`,
    );
    for (const e of M) out.push('    ' + tell(e));
  }
  function tell(e) {
    n++;
    const inside = X.filter(x => x !== e && x.ts >= e.ts && x.ts + x.dur <= e.ts + e.dur + 1);
    return `${f1(e.dur)} ms [${f1(e.tdur || 0)}], ${mb(e.args.usedHeapSizeBefore)} to ${mb(e.args.usedHeapSizeAfter)} MB (${e.args.type}): ${Object.entries(PARTS)
      .map(([k, names]) => [k, sum(inside.filter(x => names.includes(x.name)))])
      .filter(p => p[1] > 500)
      .map(([k, v]) => `${k} ${f1(v)}`)
      .join(', ')}`;
  }
  const rest = major.filter(e => !legs.some(L => e.ts >= L.from && e.ts <= L.to));
  out.push(`outside the stretches: ${rest.length} full collections, longest ${f1(big(rest).dur)} ms [${f1(big(rest).tdur || 0)}]`, ...rest.map(e => '    ' + tell(e)));
  out.push(`all: ${major.length} full collections, ${f1(sum(major))} ms, ${n} of them told above; ${minor.length} small, ${f1(sum(minor))} ms`);
  return out.join('\n');
}
