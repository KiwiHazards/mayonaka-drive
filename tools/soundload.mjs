// node tools/soundload.mjs [SECONDS=50] [TUNE=3]   (PORT from the environment, needs a server)
// The work the sound makes, in shares of one processor core, for every ten seconds of a long listen: it must not grow. Plays
// js/music.js into an offline context, 60 frames a second, first the tune alone and then with every noise and effect. Exits with 1
// when the work of the last ten seconds is far above the first, or a sample is not a number.
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright');
const arg = (name, or) => +(process.argv.find(a => a.startsWith(name + '='))?.split('=')[1] ?? or);
const secs = arg('SECONDS', 50),
  tune = arg('TUNE', 3),
  browser = await pw.chromium.launch();
let failed = false;
for (const all of [false, true]) {
  const page = await browser.newPage();
  page.on('pageerror', e => ((failed = true), console.log('PAGE ERROR', e.message)));
  await page.goto(`http://localhost:${process.env.PORT || 8123}/tools/`); // any page without the game
  const r = await page.evaluate(
    async ({ secs, tune, all }) => {
      const RATE = 48000,
        ac = new OfflineAudioContext(2, secs * RATE, RATE),
        go = ac.resume.bind(ac),
        ticks = [],
        marks = [];
      ac.resume = () => Promise.resolve();
      window.AudioContext = function () {
        return ac;
      };
      window.setInterval = f => ticks.push(f);
      const { P, VOICES } = (await import('/js/music.js')).default,
        voices = Object.keys(VOICES),
        fx = ['shift', 'blowoff', 'backfire', 'hit', 'scrape', 'nitro', 'skill', 'bank', 'radio', 'cheer', 'win', 'near'],
        rnd = Math.random;
      P.volume(0.8);
      P.tune(tune);
      P.start();
      const frame = t => {
        if (t >= marks.length * 10) marks.push(performance.now());
        for (const f of ticks) f();
        if (!all) return;
        const rpm = 4500 + 3500 * Math.sin(t);
        P.engine({ on: true, voice: voices[(t / 5) | 0] || 'four', rpm, redline: 8500, load: rnd(), turbo: 1 });
        P.skid(Math.max(0, Math.sin(t * 2)), 0);
        P.siren({ on: true, kind: (t / 5) & 1, vol: rnd(), pan: 0, pitch: 1 });
        P.world(150, 0.5, 0, true, rpm, 1);
        if (rnd() < 0.1) P.sfx(fx[(rnd() * fx.length) | 0], 0.8);
        if (rnd() < 0.05) P.whoosh(0.5, 0.6);
      };
      for (let t = 0; t < secs - 0.02; t += 1 / 60) ac.suspend(t).then(() => (frame(t), go()));
      const d = (await ac.startRendering()).getChannelData(0);
      marks.push(performance.now());
      return { load: marks.slice(1).map((x, i) => (x - marks[i]) / 1e4), bad: d.some(x => !Number.isFinite(x)), peak: d.reduce((m, x) => Math.max(m, Math.abs(x)), 0) };
    },
    { secs, tune, all },
  );
  const grown = r.load.at(-1) / r.load[0],
    ok = grown < 1.6 && !r.bad && r.peak > 0.1;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${all ? 'everything' : 'tune alone'}: ${r.load.map(x => x.toFixed(2)).join(' ')} of a core, grown ${grown.toFixed(2)} times, peak ${r.peak.toFixed(2)}${r.bad ? ', NOT A NUMBER' : ''}`);
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
