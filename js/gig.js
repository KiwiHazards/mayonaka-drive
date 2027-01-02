// A night of the house campaign on the road (`camp.gig`): starting a set, the dance floor on the HUD, what brings people, and the end of
// it. Floors, nights and the rules: js/clubnights.js. The screens: js/club-screen.js. Who is on the road meanwhile: js/gigtraffic.js. Draws
// no chance itself and touches nothing of the drive.
import { Set_, floorOf, nextNight, nightOf, nightOpen, settle, starsOf } from './clubnights.js';
import { clubOf } from './club.js';
import { thin } from './gigtraffic.js';

const TILES = 24,
  TAP = 1.5; // seconds between two presses of nitro that count

export function createGig(E, camp) {
  let el,
    u = {},
    set = null,
    tip = 0,
    shown = 0,
    hit = 0, // since nitro last counted
    burnt = false,
    odd = false;
  const mk = (tag, cls, ...c) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.append(...c);
    return e;
  };
  const put = (e, v) => e.textContent !== v && (e.textContent = v);

  function build() {
    el = mk(
      'div',
      '',
      mk('div', 'gg-head', (u.level = mk('b', 'gg-level')), (u.name = mk('span', 'gg-name')), (u.clock = mk('span', 'gg-clock'))),
      (u.floor = mk(
        'div',
        'gg-floor',
        ...(u.tiles = Array.from({ length: TILES }, () => mk('i'))),
        ...(u.marks = [0, 1, 2].map(() => mk('u'))),
      )),
      mk('div', 'gg-foot', (u.people = mk('b')), (u.say = mk('span', 'gg-say'))),
    );
    el.id = 'gig';
    el.hidden = true;
    u.floor.setAttribute('aria-hidden', 'true');
    E.stage.append(el);
  }
  function draw() {
    const n = set.night,
      most = n.need[2],
      lit = Math.min(TILES, Math.floor((set.people / most) * TILES)),
      won = set.stars,
      left = Math.ceil(set.left);
    put(u.clock, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    el.classList.toggle('soon', left <= 10);
    put(u.people, `${Math.floor(set.people)}${won < 3 ? ` / ${n.need[won]}` : ''} people`);
    u.tiles.forEach((t, i) => t.classList.toggle('on', i < lit));
    u.marks.forEach((m, i) => m.classList.toggle('on', i < won));
    if (set.last && set.last.id !== shown) {
      shown = set.last.id;
      tip = 1.8;
      put(u.say, `${set.last.text} +${set.last.k}`);
      u.say.classList.toggle('liked', set.last.liked);
    } else if (tip <= 0) {
      u.say.classList.remove('liked');
      put(u.say, set.idle > 4 ? 'They are leaving. Do something' : set.like.name);
    }
    const hide = E.busy();
    if (el.hidden !== hide) el.hidden = hide;
  }
  function off() {
    set = null;
    if (el) el.hidden = true;
  }
  const gig = {
    get on() {
      return !!set;
    },
    /** The set being played, a Set_ of js/clubnights.js */
    get now() {
      return set;
    },
    wave: 0, // patterns of traffic so far (js/gigtraffic.js)
    /** What came of the last one, for the screen `clubresult`: { night, floor, people, stars, best, got, next, why } */
    result: null,
    /** Why a night cannot start now, or '' */
    why() {
      if (!clubOf(camp.career.state).open) return 'The door is still shut';
      if (!camp.career.state.current) return 'You need a car first';
      if (camp.mode === 'grid' || camp.mode === 'run') return 'Finish the event first';
      if (camp.battle.on) return 'Finish the battle first';
      if (camp.police.busy) return 'Lose the police first';
      if (camp.taxi?.riding) return 'Drop your passenger first';
      if (camp.jump?.on || camp.tdrive?.on || camp.school?.on) return 'Get back to your own car first';
      if (camp.legend?.busy) return 'Not now. Try again in free roam';
      return '';
    },
    /** Start a night where the car stands. Called in free roam with no menu open (js/main.js `clubNight`) */
    start(id) {
      const n = nightOf(id);
      if (!n || gig.why() || camp.mode !== 'roam' || !nightOpen(camp.career.state, id)) return false;
      if (!clubOf(camp.career.state).on) camp.club.set('on', true);
      if (!el) build();
      const f = floorOf(n.floor);
      set = new Set_(n);
      gig.result = null;
      gig.wave = 0;
      thin(camp);
      shown = hit = 0;
      burnt = false;
      tip = 7;
      el.style.setProperty('--c', f.colour);
      put(u.level, f.level);
      put(u.name, n.name);
      put(u.say, set.like.tip);
      u.say.classList.remove('liked');
      u.marks.forEach((m, i) => (m.style.left = (n.need[i] / n.need[2]) * 100 + '%'));
      E.gigTune(n.song);
      E.P.sfx?.('unlock');
      draw();
      return true;
    },
    /** Over before its time: nothing is lost, nothing is won */
    leave(why) {
      if (!set) return;
      off();
      E.gigTune(null);
      if (why) E.pop(why, 'warn');
    },
    feat(name, pts, once) {
      if (set) set.feat(name, pts, once, once && !!E.P.onBeat?.());
    },
    touch(v) {
      set?.touch(v);
    },
    step(dt) {
      if (!set) return;
      if (camp.mode !== 'roam' || camp.battle.on) return gig.leave();
      if (camp.harm.out || camp.towing) return gig.leave('The night is over: your car is wrecked');
      if (camp.police.state === 'chase') return gig.leave('The night is over: the police are here');
      const b = camp.body;
      hit += dt;
      if (b.burning && !burnt && hit > TAP) {
        hit = 0;
        gig.feat('Nitro hit', 90, true);
      }
      burnt = b.burning;
      tip -= dt;
      odd = !odd; // nitro in flow state counts half (js/flow-ui.js)
      if (set.step(dt, b.speed * 3.6, b.burning && (odd || !camp.flow?.on))) return draw();
      const { night, people, stars } = set,
        st = camp.career.state,
        best = starsOf(st, night.id);
      off();
      gig.result = {
        night,
        floor: floorOf(night.floor),
        people: Math.floor(people),
        stars,
        best,
        got: settle(st, night.id, stars),
        next: null,
      };
      const next = nextNight(st);
      gig.result.next = next && nightOpen(st, next.id) ? next : null;
      if (stars > best) camp.save();
      dispatchEvent(new Event('club-changed'));
      E.P.sfx?.(stars ? 'unlock' : 'deny');
      E.gigDone();
    },
    /** js/rewind.js: the floor empties again with the car */
    keep(r) {
      const t = r.value(set ? set.t : NaN),
        people = r.value(set ? set.people : NaN),
        smooth = r.value(set ? set.smooth : NaN),
        wave = r.value(gig.wave);
      if (r.back) gig.wave = wave;
      if (r.back && set && t === t) Object.assign(set, { people, smooth }); // the clock does not go back: the record plays on
    },
  };
  return gig;
}
