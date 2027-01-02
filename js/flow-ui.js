// Flow state in the game (`camp.flow`), part of house mode: good driving in free roam fills the bar, a full bar fills one of three paper cups
// under it (`stock`) and begins again. Knocks take from the bar, never from a cup. One key or the meter itself drinks a cup, and for some seconds
// an automatic driver threads the car through everything with nitro that does not run out. The player leans left or right, and
// takes the wheel back with the brake or the same key. Rules and driver: js/flow.js. `k`, 0 to 1, is for the picture (js/club-ui.js).
// Draws no chance. Without it the drive is exactly as it was.
import { CUPS, Driver, gain, lasts, loss, tuned } from './flow.js';
import { clamp } from './kit.js';
import { nameOf } from './keys.js';
import { GARAGE } from './net.js';

const SOON = 1.7, // seconds before the end when the driver looks for a lane to hand over in
  WAIT = 11, // and waits this long for a straight road, slower and slower; whoever steers has it at once
  OUT = 1, // seconds in which the wheel goes back
  QUICK = 0.3, // when the player takes it
  RISE = 0.7,
  CRASH = 9; // m/s: after a blow like that it is over

// A cup of crushed ice with a straw, in pixels. S straw, L lid, C cup, W its stripe, I ice, H ice in the light
const CUP = [
    '.....SS..',
    '....SS...',
    '..LLSLL..',
    '.LHIIIIL.',
    '.LLLLLLL.',
    '.CIHIIIC.',
    '.CIIIIIC.',
    '.CWWWWWC.',
    '..CWWWC..',
    '..CIIIC..',
    '..CCCCC..',
  ],
  PAPER = { S: '#ff5ad0', L: '#f6efff', C: '#d9cdf0', W: '#fff6f0' },
  BARE = { S: '#6b5a8c', L: '#6b5a8c', C: '#6b5a8c', W: '#2b2340', I: '#120e1e', H: '#120e1e' },
  ICE = [
    ['#8a5cff', '#c9b0ff'], // grape, peach pink, melon soda
    ['#ff5a9e', '#ffc0dc'],
    ['#3fe0b0', '#c8fff0'],
  ];
function cup(paint) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = CUP[0].length;
  c.height = CUP.length;
  CUP.forEach((row, y) =>
    [...row].forEach((q, x) => {
      if (!paint[q]) return;
      g.fillStyle = paint[q];
      g.fillRect(x, y, 1, 1);
    }),
  );
  return c;
}

export function createFlow(E, camp) {
  const driver = new Driver(),
    spec = {};
  let phase = 'off', // off, on, calm (looking for a lane), out (the wheel goes back)
    left = 0,
    all = 1, // how long this one lasts
    over = 0, // seconds since its time was up
    out = 0,
    fade = OUT,
    gas0 = 0, // the bottle as it was
    steer0 = true, // the same for the steering
    brake0 = true,
    count = 0,
    said = 0, // seconds the words at the start still stand
    told = false;
  let el, big, u;
  const mk = (tag, cls, ...c) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      e.append(...c);
      return e;
    },
    put = (e, v) => e.textContent !== v && (e.textContent = v);

  function build() {
    u = {};
    el = mk(
      'button',
      '',
      (u.name = mk('span', 'fl-name')),
      (u.jp = mk('small', '', 'ゾーン')),
      (u.key = mk('kbd')),
      mk('span', 'fl-bar', (u.fill = mk('i'))),
      (u.row = mk('span', 'fl-cups', ...(u.cups = ICE.map(([I, H]) => mk('span', '', cup(BARE), cup({ ...PAPER, I, H })))))),
    );
    el.id = 'flow';
    el.type = 'button';
    el.hidden = true;
    u.jp.lang = 'ja';
    u.row.setAttribute('role', 'img');
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); // never the focus: Space and Enter are for driving
      f.press();
    });
    el.addEventListener('contextmenu', e => e.preventDefault());
    big = mk('div', '', (u.num = mk('b')), (u.say = mk('span')));
    big.id = 'flowturn';
    big.hidden = true;
    big.setAttribute('role', 'status');
    E.stage.append(el, big);
  }
  function draw() {
    const show = camp.mode === 'roam' && camp.club.now.on && !camp.battle.on && !E.busy() && !borrowed() && E.S.di !== GARAGE;
    if (!el) {
      if (!show || !E.stage?.append) return;
      build();
    }
    if (el.hidden === show) el.hidden = !show;
    const ready = phase === 'off' && f.stock > 0;
    el.disabled = !ready && phase === 'off';
    el.classList.toggle('ready', ready);
    el.classList.toggle('on', phase !== 'off');
    if (show) {
      put(
        u.name,
        phase === 'off'
          ? f.stock >= CUPS
            ? 'Flow full'
            : ready
              ? 'Flow state'
              : 'Flow'
          : phase === 'on'
            ? `Flow ${Math.max(1, Math.ceil(left))} s`
            : 'Your turn',
      );
      put(u.key, nameOf('flow'));
      u.fill.style.transform = `scaleX(${(phase === 'off' ? f.charge : clamp(left / all, 0, 1)).toFixed(3)})`;
      if (u.stock !== f.stock) {
        u.stock = f.stock;
        u.cups.forEach((c, n) => c.classList.toggle('full', n < f.stock));
        u.row.setAttribute('aria-label', `${f.stock} of ${CUPS} saved`);
      }
    }
    const words =
        phase === 'on' && said > 0
          ? 'Steer to lean. Brake to take the wheel'
          : phase === 'on' && left <= 3
            ? 'Get ready to drive'
            : phase === 'calm'
              ? 'Hands on the wheel'
              : phase === 'out'
                ? 'You drive'
                : '',
      n = phase === 'on' && said <= 0 && left <= 3 ? String(Math.ceil(left)) : phase === 'on' && said > 0 ? 'Flow state' : '';
    if (big.hidden !== !(show && words)) big.hidden = !(show && words);
    if (words) (put(u.num, n), put(u.say, words), big.classList.toggle('word', n.length > 1));
  }
  const borrowed = () => !!(camp.jump?.on || camp.tdrive?.on || camp.school?.on);
  /** Why it cannot start now, or '' */
  function why() {
    const { S } = E,
      b = camp.body;
    if (camp.mode !== 'roam' || !camp.club.now.on) return 'Flow state belongs to house mode';
    if (camp.battle.on) return 'Finish the battle first';
    if (camp.police.state !== 'calm') return 'Lose the police first';
    if (camp.taxi?.riding) return 'Not with a passenger';
    if (borrowed() || camp.legend?.busy || E.lesson?.()) return 'Not now';
    if (camp.harm.out || camp.towing || camp.fuel?.empty) return 'Your car is not up to it';
    if (S.di === GARAGE || camp.ramps.on || camp.far?.spur) return 'Wait for an open road';
    if (b.rev || Math.abs(Math.cos(b.psi)) < 0.8) return 'Point the car down the road first';
    return '';
  }
  function off() {
    phase = 'off';
    count = said = 0;
    driver.reset();
    if (el) (el.classList.remove('on'), (big.hidden = true));
  }
  /** The wheel goes back, in so many seconds */
  function giveBack(secs) {
    if (phase === 'off' || (phase === 'out' && out <= secs)) return;
    phase = 'out';
    fade = out = secs;
    E.P.sfx?.('go');
  }
  const f = {
    charge: 0, // the bar, 0 to 1
    stock: 0, // full cups: flow states saved up, 0 to CUPS
    k: 0, // 0 to 1: how much of it there is, eased
    share: 0, // of the wheel in the driver's hands
    driver,
    get on() {
      return phase !== 'off';
    },
    get phase() {
      return phase;
    },
    get left() {
      return left;
    },
    get ready() {
      return phase === 'off' && f.stock > 0 && !why();
    },
    why,
    /** The key, or the meter on a phone */
    press() {
      if (phase === 'on' || phase === 'calm') return giveBack(QUICK);
      if (phase === 'out' || !camp.club.now.on || E.busy()) return;
      const no = !f.stock ? `Flow is at ${Math.floor(f.charge * 100)} %. Near misses and slides fill it` : why();
      if (no || !f.start()) {
        E.P.sfx?.('deny');
        E.pop(no || 'Wait for an open road', 'warn');
      }
    },
    start(secs = lasts(camp.skill?.mult || 1)) {
      if (why()) return false;
      driver.reset();
      wet();
      if (!driver.begin(camp) || driver.left < 4) return (driver.reset(), false);
      phase = 'on';
      left = all = secs;
      over = 0;
      said = 2.6;
      count = 4;
      brake0 = steer0 = true;
      gas0 = camp.body.nitro;
      f.stock = Math.max(0, f.stock - 1);
      E.P.sfx?.('tier', 1);
      return true;
    },
    /** At once, without a word: a menu, an event, a journey */
    leave() {
      if (phase !== 'off') off();
      f.share = f.k = 0;
    },
    feat(pts, once) {
      if (phase !== 'off' || camp.mode !== 'roam' || camp.battle.on || !camp.club.now.on) return;
      if (f.stock >= CUPS) return; // no cup left to fill
      f.charge += gain(pts, once, once && !!E.P.onBeat?.());
      if (f.charge < 1) return;
      f.charge = 0;
      f.stock++;
      E.P.sfx?.('unlock');
      if (!told)
        E.pop(
          `${E.touch?.() ? 'Flow state is ready. Touch the meter' : `Flow state is ready. Press ${nameOf('flow')}`}, or save up to ${CUPS}`,
          'skill',
        );
      told = true;
    },
    /** A knock at v m/s: the bar loses, the cups never do */
    touch(v) {
      if (phase === 'off') f.charge = Math.max(0, f.charge - loss(v));
      else if (v > CRASH) giveBack(QUICK);
    },
    /** The car while it lasts: its own spec, or a better one */
    spec: s => tuned(s, phase === 'off' ? 0 : f.k, spec),
    /** What the player does becomes what the driver does. i: what js/campaign.js has read, changed in place */
    input(dt, i) {
      if (phase === 'off') return;
      const b = camp.body;
      if (i.brake > 0.3 && !brake0) giveBack(QUICK);
      brake0 = i.brake > 0.3;
      if (phase === 'calm' && !steer0 && Math.abs(i.steer) > 0.25) giveBack(OUT); // hands on the wheel
      steer0 = Math.abs(i.steer) > 0.25;
      if (phase === 'on' && ((left -= dt) < SOON || driver.left < 4.5)) phase = 'calm';
      if (phase === 'calm') {
        if (left > 0) left -= dt;
        const me = driver.me,
          lies =
            driver.straight &&
            Math.abs(me.y - driver.lane) < 0.7 &&
            Math.abs(me.c - me.a - Math.round((me.c - me.a) / 6.2832) * 6.2832) < 0.04;
        if (left <= 0 && ((lies && left > -9) || (over += dt) > WAIT)) giveBack(OUT);
      }
      if (phase === 'out' && (out -= dt) <= 0) {
        off();
        return;
      }
      f.share = phase === 'out' ? clamp(out / fade, 0, 1) : 1;
      wet();
      driver.ease = phase === 'calm' && over > 0.6;
      const d = driver.drive(camp, dt, phase === 'on' ? i.steer : 0, phase !== 'on');
      if (!d) return phase === 'out' ? off() : giveBack(QUICK);
      const x = f.share;
      i.steer = d.steer * x + i.steer * (1 - x);
      i.gas = Math.max(d.gas * x, i.gas * (1 - x));
      i.brake = phase === 'out' && x < 1 ? Math.max(d.brake * x, i.brake) : d.brake;
      i.nos = x === 1 ? d.nos : i.nos;
      i.hand = i.up = i.down = i.clutch = i.fine = 0;
      // the bottle stays as full as it was, and never less than half
      b.nitro = Math.max(b.nitro, gas0, (b.spec.nitro || 1) / 2);
      b.dry = false;
      if (x === 1) b.loose = 0; // and the tail never gets away
    },
    step(dt) {
      const bad = camp.mode !== 'roam' || camp.battle.on || camp.harm.out || camp.towing || borrowed();
      if (phase !== 'off') {
        if (bad || !camp.club.now.on) f.leave();
        else if (camp.police.state === 'chase' && phase !== 'out') {
          E.pop('The police are here. You drive', 'warn');
          giveBack(QUICK);
        } else if (camp.fuel?.empty) giveBack(QUICK);
        camp.body.nitro = Math.min(camp.body.nitro, camp.body.spec.nitro);
      }
      said -= dt;
      const n = Math.ceil(left);
      if (phase === 'on' && n <= 3 && n < count) {
        count = n;
        E.P.sfx?.('count');
      }
      const to = phase === 'on' || phase === 'calm' ? 1 : 0;
      f.k = to > f.k ? Math.min(to, f.k + dt / RISE) : Math.max(to, f.k - dt / (phase === 'out' ? fade : OUT));
      if (phase === 'off') f.share = 0;
      draw();
    },
    /** js/rewind.js: what it is filled with, and the cups. Going back ends it */
    keep(r) {
      r.num(f, 'charge');
      r.num(f, 'stock');
    },
  };
  function wet() {
    driver.wet = Math.max(E.S.rain * (1 - E.S.tun), camp.seasons.wet());
  }
  return f;
}
