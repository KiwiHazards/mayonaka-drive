// node tools/request.mjs : the address js/request.js makes of a request. Exits with 1 on a fault.
import { address, MOST } from '../js/request.js';
let bad = 0;
const ok = (v, what, got = '') => {
  if (!v) bad++;
  console.log(v ? 'ok  ' : 'FAIL', what, v ? '' : got);
};
const read = (...a) => {
  const u = new URL(address(...a));
  return { at: u.origin + u.pathname, title: u.searchParams.get('title'), body: u.searchParams.get('body'), keys: [...u.searchParams.keys()].join(), n: u.href.length };
};
const a = read('  A taxi with & and # in it\nmore = better  ', ['Shinjuku', '', undefined, 'Kagero']);
ok(a.at === 'https://github.com/KiwiHazards/mayonaka-drive/issues/new', 'the right page', a.at);
ok(a.title === 'Request: A taxi with & and # in it', 'the first line is the title', a.title);
ok(a.body === 'A taxi with & and # in it\nmore = better\n\n---\nFrom the game: Shinjuku, Kagero', 'all of it is in the text, and where from', a.body);
ok(a.keys === 'title,body', 'nothing a visitor may not set: GitHub answers 404 to labels from a stranger', a.keys);
ok(read('x').body === 'x', 'nothing to add, nothing added');
ok(read('あ'.repeat(5000), ['Tokyo Bay']).n < 8000, 'the longest one in Japanese still fits', read('あ'.repeat(5000)).n);
ok(read('🚗'.repeat(MOST)).title.length < 160 && read('🚗'.repeat(99)).title.endsWith('🚗…'), 'a title is cut between letters');
process.exit(bad ? 1 : 0);
