// node tools/preload.mjs [write] : the list of modules index.html asks for at once, so that a phone does not find them wave after wave.
// Without `write` it only checks the list against the imports (exits with 1). Run it with `write` after adding or removing a file in js/.
import fs from 'fs';
import path from 'path';
const root = new URL('..', import.meta.url).pathname,
  page = fs.readFileSync(root + 'index.html', 'utf8'),
  seen = new Map(),
  queue = [...page.matchAll(/<script type="module" src="([^"]+)"/g)].map(m => [m[1], 0]);
while (queue.length) {
  const [f, d] = queue.shift();
  if (seen.has(f)) continue;
  seen.set(f, d);
  const t = fs.readFileSync(root + f, 'utf8');
  for (const m of t.matchAll(/(?:^|[;}\s])(?:import|export)(?:\s*[\w$*{][^;'"()]*?from\s*|\s*)["'](\.[^'"]+\.js)["']/g)) queue.push([path.join(path.dirname(f), m[1]), d + 1]);
}
const list = [...seen].filter(([, d]) => d).map(([f]) => `<link rel="modulepreload" href="${f}">`),
  block = `<!-- modules: tools/preload.mjs -->\n${list.join('\n')}\n<!-- end of modules -->`,
  old = page.match(/<!-- modules: [\s\S]*<!-- end of modules -->/)?.[0];
if (process.argv[2] === 'write') fs.writeFileSync(root + 'index.html', old ? page.replace(old, () => block) : page.replace('</head>', () => block + '\n</head>'));
else if (old !== block) {
  console.log('index.html does not list the modules in use: run node tools/preload.mjs write');
  process.exit(1);
}
console.log(`${list.length} modules, ${Math.max(...seen.values())} waves without the list`);
