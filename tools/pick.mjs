// node tools/pick.mjs [quick] [SINCE=origin/main] [DRY=1] [ALL=1] [JOBS=3] : runs the tests that fit what was changed, and only those. Exits with 1.
// Changed means: everything since the branch left SINCE, committed or not. On main after a push give the commit before it: SINCE=HEAD~1.
//   quick  before a push, about half a minute: list of modules, syntax, names that do not exist, Japanese characters, and does the game start
//   (none) after the push: quick, then the Node tests that load a changed file, then the parts of tools/check.sh that concern it
// Node tests are found by themselves: a test belongs to every file it imports, directly or through others. The slow ones (SLOW below) run in full
// only when a file they are about was changed, otherwise a short version. ALL=1 runs every Node test in full.
// A test that fails is run again on the old code: "failed before too" is not your doing, "NEW" is.
// Page tests (tools/page) need arguments and eyes, so they are only named at the end.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn, execFileSync } from 'child_process';
const root = path.resolve(new URL('..', import.meta.url).pathname),
  args = process.argv.slice(2),
  opt = Object.fromEntries(args.filter(a => a.includes('=')).map(a => a.split('='))),
  quick = args.includes('quick'),
  jobs = +(opt.JOBS || Math.max(1, Math.min(3, os.cpus().length - 1)));
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).trim();

/** Slow tests. own: changed files that want the full run; else: arguments of the short run, or null to leave it out */
const SLOW = {
  slips: { own: /^js\/(slips|career|sell)\.js/, else: ['500'] },
  school: { own: /^js\/(school|drive|crash)\.js/, else: ['ONLY=rules'] },
  leadline: { own: /^js\/(leadline|racingline|net|ramps|turnoff|farroad)\.js/, else: null },
  ramps: { own: /^js\/(ramps|onramps|net|turnoff|skyline|farroad|places)\.js/, else: null },
  line: { own: /^js\/(racingline|drive|net|farroad)\.js/, else: null },
  gen: { own: /^js\/(gen|setup|drive)\.js/, else: null, minutes: 40 },
  car: { own: /^js\/(cars\/.*|carlist|drive|crash)\.js/, else: null },
  nightly: { own: /^js\/nightly\.js/, else: null },
  setup: { own: /^js\/(setup|drift|drive)\.js/, else: null },
  slides: { own: /^js\/(drive|crash|real|cars\/.*)\.js/, else: null },
  gutter: { own: /^js\/(gutter|drive|passroad)\.js/, else: null },
  xclass: { own: /^js\/(myths|drive)\.js/, else: null },
};
/** Tests that need the old code to compare with */
const COMPARE = new Set(['physics']);
/** Files of tools/ that are no tests by themselves; chapter5 wants a build from before chapter 5 */
const PARTS = new Set(['pick', 'start', 'preload', 'reads', 'simlib', 'school-sim', 'train-fit', 'gctable', 'climb', 'mouth', 'chapter5']);
/** Parts of tools/check.sh. They draw with no graphics card, so each only for what it is about */
const SUITES = [
  ['keys', /^(js\/(menu|main|keys|keys-ui|intro|title|aside|rules-ui|saves|career|account|sync|readable)\.js|index\.html)/], // the saves too
  ['soak', /^js\/(drive|campaign|crash|net|road|farroad|cams|main)\.js/],
  ['casual', /^(js\/(main|kit|render|road|cars|cams|fx|music|lod|pack|headshadow|poolshape)\.js|js\/districts\/(roppongi|shinjuku|bay)\.js|vendor\/)/],
];

// ---------------------------------------------------------------- what was changed
const since = opt.SINCE || 'origin/main',
  base = git('merge-base', since, 'HEAD'),
  changed = [...new Set([...git('diff', '--name-only', base).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean))],
  there = changed.filter(f => fs.existsSync(path.join(root, f)));
console.log(`${changed.length} files changed since ${since} (${base.slice(0, 7)})`);
if (!changed.length) {
  console.log('Nothing to test. Already pushed? Give the commit before it: SINCE=HEAD~1');
  process.exit(0);
}
const scripts = there.filter(f => /^(js|tools)\/.*\.m?js$/.test(f)),
  game = changed.some(f => /^(js|vendor|styles)\/|^[\w-]+\.(css|html)$|^sw\.js$/.test(f));

// ---------------------------------------------------------------- who loads what
const graph = new Map();
/** Every module a file names, in an import or in any text that ends in .js and is a file (the tests build some of their paths) */
function named(f) {
  if (graph.has(f)) return graph.get(f);
  const out = new Set(),
    src = fs.readFileSync(path.join(root, f), 'utf8'),
    tool = f.startsWith('tools/');
  graph.set(f, out);
  const add = q => /\.m?js$/.test(q) && fs.existsSync(path.join(root, q)) && out.add(q);
  for (const [, q] of src.matchAll(/(?:from|import)\s*\(?\s*['"`](\.[^'"`]+)['"`]/g)) add(path.posix.join(path.posix.dirname(f), q));
  if (tool) for (const [, q] of src.replace(/^\s*(\/\/|\*).*$/gm, '').matchAll(/['"`](?:\.\.?\/|\/)?((?:js|tools)\/[\w/-]+\.m?js)['"`]/g)) add(q);
  // `js/${f}.js` and resolve(d, 'js', f): any quoted word that is a file of js/
  if (tool && /js\/\$\{|'js',/.test(src)) for (const [, q] of src.matchAll(/['"`]([\w/-]+?)(?:\.js)?['"`]/g)) add(`js/${q}.js`);
  return out;
}
function reach(f) {
  const seen = new Set([f]);
  for (const q of seen) for (const n of named(q)) seen.add(n);
  return seen;
}

// ---------------------------------------------------------------- running
const out = path.join(root, 'tools/out/pick');
fs.mkdirSync(out, { recursive: true });
const run = (name, cmd, a, cwd = root, env = {}, minutes = 10) =>
  new Promise(go => {
    const t = Date.now(),
      log = path.join(out, name.replace(/\W+/g, '-') + '.txt'),
      fd = fs.openSync(log, 'w'),
      c = spawn(cmd, a, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', fd, fd] }),
      stop = setTimeout(() => c.kill(), minutes * 60000);
    const end = code => {
      clearTimeout(stop);
      fs.closeSync(fd);
      go({ name, cmd, a, ok: code === 0, code, log, sec: (Date.now() - t) / 1000, text: fs.readFileSync(log, 'utf8') });
    };
    c.on('error', () => end('not found'));
    c.on('exit', (code, signal) => end(code ?? signal));
  });
const fails = [],
  T0 = Date.now();
const tell = (r, note = '') => {
  console.log(`${r.ok ? 'ok  ' : 'BAD '} ${r.sec.toFixed(1).padStart(6)} s  ${r.name}${note && '  ' + note}`);
  if (!r.ok) fails.push(r);
};
const tail = r =>
  r.text
    .trim()
    .split('\n')
    .slice(-6)
    .map(l => '        ' + l.slice(0, 200))
    .join('\n');

/** The names every browser and Node have; anything else that is never declared stops the game where it is met */
const GLOBALS =
  'window document navigator location localStorage sessionStorage console performance fetch caches screen innerWidth innerHeight devicePixelRatio matchMedia getComputedStyle setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame queueMicrotask addEventListener removeEventListener dispatchEvent Event CustomEvent KeyboardEvent MouseEvent PointerEvent Element HTMLElement Node Image ImageData Path2D CSS URL URLSearchParams Blob File FileReader Response Request Headers AbortController AbortSignal TextEncoder TextDecoder btoa atob crypto MutationObserver ResizeObserver IntersectionObserver AudioContext OffscreenCanvas OffscreenCanvasRenderingContext2D DOMMatrix FontFace structuredClone WebGL2RenderingContext Worker self clients skipWaiting process Buffer history alert confirm';
async function names(list) {
  const cfg = path.join(out, 'names.config.mjs');
  const rules = { 'no-undef': 'error', 'no-const-assign': 'error', 'no-dupe-args': 'error', 'no-import-assign': 'error' };
  const globals = Object.fromEntries(GLOBALS.split(' ').map(k => [k, 'readonly']));
  const set = [
    {
      files: ['**/*.js'],
      languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals },
      linterOptions: { reportUnusedDisableDirectives: 'off' },
      rules,
    },
  ];
  fs.writeFileSync(cfg, 'export default ' + JSON.stringify(set));
  const r = await run('names that do not exist', 'npx', ['--yes', 'eslint@9', '--no-inline-config', '-c', cfg, ...list]);
  if (!r.ok && !/no-undef|no-const|no-dupe|no-import|Parsing error/.test(r.text))
    return console.log('--   names were not checked: eslint did not run (no network?)');
  tell(r);
  if (!r.ok) console.log(tail(r));
}
if (opt.DRY !== '1') {
  const first = [run('list of modules', 'node', ['tools/preload.mjs']).then(r => tell(r, r.text.trim().split('\n').pop().slice(0, 90)))];
  for (const f of scripts.filter(f => f.startsWith('tools/page/') === false))
    first.push(
      new Promise(go => {
        const c = spawn('node', ['--check', '--input-type=module'], { stdio: ['pipe', 'ignore', 'pipe'] });
        let err = '';
        c.stderr.on('data', d => (err += d));
        c.on('exit', code => {
          if (code) tell({ ok: false, sec: 0, name: 'syntax of ' + f, text: err });
          go();
        });
        fs.createReadStream(path.join(root, f)).pipe(c.stdin);
      }),
    );
  const mine = scripts.filter(f => f.startsWith('js/'));
  if (mine.length) first.push(names(mine));
  if (game) first.push(run('the game starts', 'node', ['tools/start.mjs']).then(r => (tell(r), r.ok || console.log(tail(r)))));
  first.push(run('Japanese characters', 'python3', ['tools/glyphs.py']).then(r => tell({ ...r, ok: r.ok && !r.text.trim() }, r.text.trim().slice(0, 80))));
  await Promise.all(first);
}
const end = () => {
  console.log(`${fails.length ? fails.length + ' FAILED' : 'all passed'}, ${((Date.now() - T0) / 1000).toFixed(0)} s. Full output: tools/out/pick`);
  process.exit(fails.length ? 1 : 0);
};
if (quick) end();

// ---------------------------------------------------------------- Node tests
let oldDir = null;
/** The code as it was, in a worktree of its own for as long as this runs */
const old = () => {
  if (!oldDir) {
    oldDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-'));
    execFileSync('git', ['worktree', 'add', '-q', '--detach', '--force', oldDir, base], { cwd: root, stdio: 'ignore' });
    process.on('exit', () => {
      try {
        git('worktree', 'remove', '--force', oldDir);
      } catch {}
    });
  }
  return oldDir;
};
const tools = fs.readdirSync(path.join(root, 'tools')).filter(f => f.endsWith('.mjs')),
  todo = [],
  left = [];
for (const f of tools) {
  const name = f.slice(0, -4),
    src = fs.readFileSync(path.join(root, 'tools', f), 'utf8');
  if (PARTS.has(name) || (/playwright/.test(src) && !['car', 'update', 'replay', 'sync'].includes(name))) continue;
  const mods = reach('tools/' + f);
  if (opt.ALL !== '1' && !changed.some(c => mods.has(c))) continue;
  const slow = SLOW[name],
    full = !slow || opt.ALL === '1' || changed.some(c => slow.own.test(c) || c === 'tools/' + f);
  if (!full && !slow.else) left.push(name);
  else
    todo.push({ name, a: COMPARE.has(name) ? [opt.DRY === '1' ? 'OLD' : old()] : full ? [] : slow.else, slow: full && slow ? 1 : 0, minutes: slow?.minutes });
}
todo.sort((a, b) => b.slow - a.slow); // the long ones first, so that none is left alone at the end
const suites = SUITES.filter(([, r]) => changed.some(c => r.test(c))).map(s => s[0]);
console.log(`${todo.length} Node tests: ${todo.map(t => t.name + (t.a.length ? ` (${t.a})` : '')).join(' ') || 'none'}`);
if (left.length) console.log(`left out, slow and about something else: ${left.join(' ')}`);
console.log(`in the browser: ${suites.join(' ') || 'nothing'}`);
const stems = new Set(changed.filter(f => /^js\//.test(f)).map(f => path.basename(f, '.js').replace(/-(ui|world|look|screen|lines|drive)$/, '')));
const pages = fs.readdirSync(path.join(root, 'tools/page')).filter(f => stems.has(f.slice(0, -3)));
const byHand = () =>
  pages.length && console.log(`page tests by these names, if it is worth it (arguments: docs/ref/tools.md): ${pages.map(f => 'page/' + f).join(' ')}`);
if (opt.DRY === '1') {
  byHand();
  process.exit(0);
}
process.on('SIGINT', () => process.exit(130));
const queue = todo.slice();
await Promise.all(
  Array.from({ length: jobs }, async () => {
    for (let t; (t = queue.shift());) {
      const r = await run(t.name, 'node', [`tools/${t.name}.mjs`, ...t.a], root, {}, t.minutes);
      if (r.ok) {
        tell(r);
        continue;
      }
      const was = fs.existsSync(path.join(old(), 'tools', t.name + '.mjs'))
        ? await run('before-' + t.name, 'node', [`tools/${t.name}.mjs`, ...t.a], old())
        : null;
      if (was && !was.ok) console.log(`old  ${r.sec.toFixed(1).padStart(6)} s  ${t.name}  failed before too`);
      else (tell(r, was ? 'NEW: it passed on the old code' : 'a new test'), console.log(tail(r)));
    }
  }),
);

// ---------------------------------------------------------------- in the browser, one after the other: each uses several processes itself
const port = 8300 + (process.pid % 600) * 2;
for (const s of suites) {
  const a = ['tools/check.sh', s];
  if (s === 'casual') a.push(old());
  const r = await run('check-' + s, 'bash', a, root, { PORT: String(port), SLOW: process.env.SLOW || '3' }, 15);
  r.ok = r.ok && !/FAILED, exit|^BAD|\bFAIL\b|is taken by another/m.test(r.text);
  tell(r);
  console.log(tail(r));
}
byHand();
end();
