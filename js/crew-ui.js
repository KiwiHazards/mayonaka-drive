// Your crew in the game: the card, the screen with the four seats, one page for each of them, and a race for a friend.
// The road is js/crew-road.js, the rules js/crew.js, the words js/crew-lines.js. Styles: crew.css.
import * as C from './crew.js';
import { LINES } from './crew-lines.js';
import { RIVALS, CAR_STATS } from './career.js';
import * as rules from './rules.js';
import { say } from './perks.js';
import { portrait, mini } from './crew-faces.js';
import { createRoad } from './crew-road.js';
import { race } from './rise-ui.js';
import { nameOf } from './keys.js';

const first = id => RIVALS[id].name.split(' ')[0],
  SEAL = { spotter: '見', blocker: '止', tow: '先', scout: '聞', fixer: '直', caller: '話' };
/** Something waits on this screen: somebody who would join, or a step that can be done here */
const open = s => {
  const w = C.willing(s);
  if (w.length) return w[0];
  return C.members(s).find(id => ['race', 'last'].includes(C.story(s, id).kind) && C.story(s, id).ready) || null;
};
export const card = {
  id: 'crew',
  name: 'Your crew',
  jp: '仲間',
  line(career) {
    const s = career.state,
      n = C.joined(s).length,
      w = C.willing(s)[0],
      o = open(s);
    if (w) return `${first(w)} would ride with you`;
    if (!n) return 'Beat a rival on the road, then ask them along';
    if (o) return `${first(o)} has something to ${C.story(s, o).kind === 'race' ? 'ask' : 'tell you'}`;
    return `${n} of ${C.IDS.length} ride with you`;
  },
  alert: career => !!open(career.state),
  share: career => (C.joined(career.state).length ? C.share(career.state) : null),
};

// ---------------------------------------------------------------- pieces
const lamps = (h, n) =>
  h(
    'span',
    { class: 'cw-lamps', role: 'img', 'aria-label': `Loyalty ${n} of 5` },
    Array.from({ length: 5 }, (_, i) => h('i', { class: i < n ? 'on' : '' })),
  );
const seal = (h, move) => h('span', { class: 'cw-seal', lang: 'ja', 'aria-hidden': 'true', text: SEAL[move] });
const yen = n => '¥' + Math.round(n).toLocaleString('en');
let swap = null; // who is about to take a seat, while all four are taken
let at = null; // whose page was open last: the focus comes back to them

function touched(kit) {
  kit.rise.changed();
  kit.camp.rewind.clear();
  kit.rise.parts.crew.ready?.();
  kit.act('changed');
}

/** One of the four seats */
function seatCard(kit, id, i) {
  const { h, button, go, career } = kit,
    s = career.state;
  if (!id)
    return button(
      [h('span', { class: 'cw-rest' }), h('b', { text: 'Free seat' }), h('small', { lang: 'ja', text: '空席' })],
      () => {
        const x = C.willing(s)[0] || C.joined(s).find(q => !C.seated(s, q));
        if (x) go('crew', (at = x));
        else (kit.sound('deny'), kit.pop('Beat a rival on the road, then ask them along'));
      },
      { class: 'cw-seat empty', 'data-k': 'seat' + i },
    );
  const p = C.PEOPLE[id],
    st = C.story(s, id),
    news = ['race', 'last'].includes(st.kind) && st.ready;
  return button(
    [
      h('span', { class: 'cw-rest' }),
      portrait(id),
      h('span', { class: 'cw-jp', lang: 'ja', 'aria-hidden': 'true', text: RIVALS[id].jp }),
      seal(h, p.move),
      h('b', { text: first(id) }),
      h('small', { text: C.MOVES[p.move].name }),
      lamps(h, C.loyalty(s, id)),
      news ? h('i', { class: 'rs-dot', 'aria-label': 'Has something to say' }) : null,
    ],
    () => {
      if (swap) {
        C.seat(s, swap, id);
        kit.sound('ok');
        kit.pop(`${first(swap)} rides with you, ${first(id)} waits at the garage`, 'good');
        at = swap;
        swap = null;
        touched(kit);
        kit.render();
      } else go('crew', (at = id));
    },
    { class: `cw-seat cw-${p.move}` + (swap ? ' pick' : ''), 'data-k': 'seat' + i, 'data-first': (at ? id === at : !i) || null },
  );
}
/** Somebody behind the seats: waiting, willing, or still to be beaten */
function behind(kit, id) {
  const { h, button, go, career } = kit,
    s = career.state,
    has = C.joined(s).includes(id),
    can = C.willing(s).includes(id);
  return button(
    [
      mini(id),
      h('b', { text: has || can || C.beaten(s, id) ? first(id) : '?' }),
      has ? lamps(h, C.loyalty(s, id)) : null,
      can ? h('i', { class: 'rs-dot', 'aria-label': 'Would ride with you' }) : null,
    ],
    () => {
      swap = null;
      go('crew', (at = id));
    },
    {
      class: `cw-mini cw-${C.PEOPLE[id].move} ` + (has ? 'has' : can ? 'can' : 'not'),
      'data-k': 'p-' + id,
      'aria-label': `${RIVALS[id].name}, ${has ? 'waits at the garage' : can ? 'would ride with you' : 'not yet beaten'}`,
      'data-first': !swap && at === id ? true : null,
    },
  );
}
function together(kit) {
  const { h, career } = kit,
    s = career.state,
    sum = C.perks(s) || {},
    all = Object.entries(sum).filter(([, v]) => Math.abs(v) >= 0.005);
  if (!all.length) return null;
  return h(
    'div',
    { class: 'cw-sum' },
    h('span', {}, 'All four together ', h('small', { lang: 'ja', text: '四人の力' })),
    h(
      'ul',
      {},
      all.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([k, v]) => h('li', { text: say(k, v) })),
    ),
  );
}
function goal(kit) {
  const { h, career, num } = kit,
    n = C.next(career.state);
  if (!n || C.willing(career.state).length) return null;
  const r = RIVALS[n.id];
  return h(
    'p',
    { class: 'cw-next' },
    h('span', { text: 'Next ' }),
    h('b', { text: r.name }),
    n.beat
      ? ` Beat them on the road first: flash your lights behind their ${CAR_STATS[r.car].name.split(' ').slice(1).join(' ')}, or win their race.`
      : ` ${num(n.fans)} more fans, or driver level ${C.LEVEL[C.PEOPLE[n.id].tier]}.`,
  );
}

/** Its own screen. arg: nobody, an id, or {id, last: true} for what they tell you in the end */
export function screen(kit, arg) {
  if (arg?.last) return told(kit, arg.id);
  if (arg && C.PEOPLE[arg]) return page(kit, arg);
  const { h, panel, button, career, back } = kit,
    s = career.state,
    four = C.members(s),
    rest = C.IDS.filter(id => !four.includes(id)),
    rank = id => (C.willing(s).includes(id) ? 0 : C.joined(s).includes(id) ? 1 : C.beaten(s, id) ? 2 : 3);
  rest.sort((a, b) => rank(a) - rank(b));
  return panel(
    'card',
    'Your crew',
    '仲間',
    [
      h(
        'div',
        { class: 'cw' + (swap ? ' swapping' : '') },
        swap ? h('p', { class: 'cw-ask', text: `Who gives up the seat for ${first(swap)}?` }) : null,
        h(
          'div',
          { class: 'cw-front', role: 'group', 'aria-label': 'Four seats' },
          Array.from({ length: C.SEATS }, (_, i) => seatCard(kit, four[i], i)),
        ),
        four.length
          ? matchMedia('(hover: none)').matches
            ? h('p', { class: 'cw-key', text: 'The button over the arrows calls the one it shows. Hold it for the next.' })
            : h(
                'p',
                { class: 'cw-key' },
                h('kbd', { text: nameOf('crew') }),
                h('span', { text: ' on the road calls the one shown beside the map. Hold it for the next.' }),
              )
          : h('p', {
              class: 'cw-key',
              text: C.willing(s).length
                ? 'Those with a red light would ride with you. Pick one and ask.'
                : 'Win a highway battle, a rematch or somebody’s own race, and they may want to ride with you.',
            }),
        goal(kit),
        h(
          'div',
          { class: 'cw-back', role: 'group', 'aria-label': 'Behind them' },
          rest.map(id => behind(kit, id)),
        ),
        together(kit),
      ),
    ],
    swap
      ? button(
          'Leave it as it is',
          () => {
            swap = null;
            kit.render();
          },
          { 'data-k': 'done' },
        )
      : button('Done', () => back(), { 'data-k': 'done' }),
  );
}

/** One of them */
function page(kit, id) {
  const { h, panel, button, career, go, back } = kit,
    s = career.state,
    r = RIVALS[id],
    p = C.PEOPLE[id],
    L = LINES[id],
    m = C.moveOf(s, id),
    has = C.joined(s).includes(id),
    can = C.willing(s).includes(id),
    seated = C.seated(s, id),
    loy = C.loyalty(s, id),
    st = C.story(s, id),
    pct = career.payPct('road');
  const foot = [];
  if (can)
    foot.push(
      button(
        `Ask ${first(id)} along`,
        () => {
          C.join(s, id);
          kit.sound('unlock');
          kit.pop(C.seated(s, id) ? `${first(id)} takes a seat` : `${first(id)} waits at the garage`, 'good');
          touched(kit);
          kit.render();
        },
        { class: 'cm-primary', 'data-k': 'join', 'data-first': true },
      ),
    );
  else if (has && !seated)
    foot.push(
      button(
        'Give them a seat',
        () => {
          if (C.members(s).length < C.SEATS) {
            C.seat(s, id);
            kit.sound('ok');
            touched(kit);
            return kit.render();
          }
          swap = id;
          back();
        },
        { class: 'cm-primary', 'data-k': 'sit', 'data-first': st.kind === 'done' || !st.ready ? true : null },
      ),
    );
  else if (seated)
    foot.push(
      button(
        'Leave at the garage',
        () => {
          C.stand(s, id);
          kit.sound('ok');
          touched(kit);
          kit.render();
        },
        { 'data-k': 'stand' },
      ),
    );
  foot.push(
    button('Back to the four', () => back(), {
      'data-k': 'done',
      'data-first': (seated && !(st.ready && ['race', 'last'].includes(st.kind))) || null,
    }),
  );

  const pay = n => {
    const w = C.worth(id, n);
    return [w.cash ? yen(rules.pay(w.cash, pct)) : null, `${w.fans} fans`, 'one more lamp'].filter(Boolean).join(', ');
  };
  const chapter = () => {
    if (can) return [h('q', { text: L.join })];
    if (!has) {
      const n = { beat: !C.beaten(s, id), fans: C.known(s, id) ? 0 : C.FANS[p.tier] - s.fans };
      return [
        h('q', { text: r.before }),
        h('p', {
          class: 'cm-note',
          text: n.beat
            ? p.races
              ? `Win a race against ${first(id)} and the rest of Zero Hour.`
              : `Beat ${first(id)} first: a highway battle, a rematch or their own race.`
            : `${kit.num(n.fans)} more fans, or driver level ${C.LEVEL[p.tier]}, and ${first(id)} will think about it.`,
        }),
      ];
    }
    const out = [];
    if (st.kind === 'done') {
      out.push(h('q', { text: L.last.at(-1) }));
      out.push(button('Hear it all again', () => go('crew', { id, last: true }), { class: 'cw-do', 'data-k': 'again' }));
      if (loy < 5) out.push(h('p', { class: 'cm-note', text: `${Math.ceil(C.LAST - st.km)} km more together for the last lamp.` }));
      return out;
    }
    if (!st.ready) {
      const was = st.step === 2 ? L.did : L.won;
      return [
        h('q', { text: was }),
        h('p', { class: 'cm-note', text: `${first(id)} has more to say after ${Math.max(1, Math.ceil(st.left))} km together.` }),
        h('span', { class: 'cw-way', 'aria-hidden': 'true' }, h('i', { style: `width:${(1 - st.left / C.KM[st.step - 1]) * 100}%` })),
      ];
    }
    if (st.kind === 'ask') {
      const n = Math.min(st.n, st.of),
        fine = st.of < 20 && n % 1 ? n.toFixed(1) : Math.floor(n).toLocaleString('en');
      return [
        h('q', { text: L.ask }),
        h(
          'p',
          { class: 'cw-want' },
          h('b', { text: C.askText(id) }),
          st.of > 1 ? h('span', { text: `${fine} of ${st.of.toLocaleString('en')}` }) : null,
        ),
        st.of > 1 ? h('span', { class: 'cw-way', 'aria-hidden': 'true' }, h('i', { style: `width:${(n / st.of) * 100}%` })) : null,
        p.ask.k === 'go' && seated
          ? button(
              'Lead me there',
              () => {
                kit.rise.parts.crew.lead();
                kit.close();
              },
              { class: 'cw-do', 'data-k': 'lead' },
            )
          : null,
        h('p', {
          class: 'cm-note',
          text: seated ? `On the road, with ${first(id)} in a seat. ${pay(1)}.` : `Only counts while ${first(id)} has a seat.`,
        }),
      ];
    }
    if (st.kind === 'race') {
      const w = RIVALS[p.race.who];
      return [
        h('q', { text: L.race }),
        h('p', { class: 'cw-want' }, h('b', { text: `Beat ${w.name}` }), h('span', { text: CAR_STATS[w.car].name })),
        h('p', { class: 'cm-note', text: `${pay(2)}. The car you drive now, as it is.` }),
        button(`Race for ${first(id)}`, () => kit.start(raceFor(id)), { class: 'cm-primary cw-do', 'data-k': 'race', 'data-first': true }),
      ];
    }
    return [
      h('q', { text: `${first(id)} has parked beside you and turned the engine off.` }),
      button('Listen', () => go('crew', { id, last: true }), { class: 'cm-primary cw-do', 'data-k': 'last', 'data-first': true }),
    ];
  };
  const g = Object.entries(p.perks),
    share = loy ? C.gives(s, id) : C.gives(s, id, 1);
  return panel(
    'card',
    r.name,
    r.jp,
    [
      h(
        'div',
        { class: `cw-page cw-${p.move}` + (has || can || C.beaten(s, id) ? '' : ' unknown') },
        h(
          'div',
          { class: 'cw-pic' },
          portrait(id),
          h('span', { class: 'cw-jp', lang: 'ja', 'aria-hidden': 'true', text: r.crew }),
          has ? lamps(h, loy) : null,
        ),
        h(
          'div',
          { class: 'cw-about' },
          h(
            'div',
            { class: 'cw-move' },
            seal(h, p.move),
            h('div', {}, h('b', {}, m.name + ' ', h('small', { lang: 'ja', text: m.jp })), h('p', { text: m.what })),
          ),
          h(
            'ul',
            { class: 'cw-gives' },
            g.map(([k, v]) =>
              h(
                'li',
                {},
                h('span', { text: say(k, share[k]) }),
                h('small', { text: loy > 4 ? 'all they have' : `with five lamps ${Math.round(Math.abs(v) * 100)}%` }),
                h('i', { 'aria-hidden': 'true' }, h('u', { style: `width:${(share[k] / v) * 100}%` })),
              ),
            ),
          ),
        ),
        h(
          'div',
          { class: 'cw-story' },
          has
            ? h(
                'ol',
                { class: 'cw-steps', 'aria-label': `Step ${Math.min(3, st.step)} of 3` },
                ['A favour', 'A race', 'The rest'].map((t, i) =>
                  h('li', { class: i + 1 < st.step ? 'past' : i + 1 === st.step ? 'here' : '', text: t }),
                ),
              )
            : null,
          chapter(),
        ),
      ),
    ],
    foot,
  );
}

/** What they tell you in the end. The first time it is the last step of their story */
function told(kit, id) {
  const { h, panel, button, back, career } = kit,
    s = career.state,
    pay = C.finish(s, id, 3);
  if (pay) {
    s.fans += pay.fans;
    kit.sound('win');
    kit.pop(`${pay.fans} fans. ${first(id)} is with you all the way`, 'good');
    touched(kit);
  }
  return panel(
    'card',
    first(id),
    RIVALS[id].jp,
    [
      h(
        'div',
        { class: `cw-told cw-${C.PEOPLE[id].move}` },
        h('div', { class: 'cw-pic' }, portrait(id)),
        h(
          'div',
          {},
          LINES[id].last.map((t, i) => h('p', { style: `animation-delay:${0.3 + i * 1.5}s`, text: t })),
        ),
      ),
    ],
    button('Drive on', () => back(), { class: 'cm-primary', 'data-k': 'done', 'data-first': true }),
  );
}

export function raceFor(id) {
  const { race: q, tier } = C.PEOPLE[id];
  return race({
    part: 'crew',
    like: q.like,
    name: `For ${first(id)}`,
    jp: '仲間のために',
    rivals: [q.who],
    skill: 0.78 + 0.02 * tier,
    hand: 0.95,
    chapter: Math.min(4, tier),
    data: { id },
  });
}

/** Its part of the drive */
export function create(E, camp, rise) {
  const road = createRoad(E, camp, rise);
  return Object.defineProperty(road, 'done', {
    value(ev, won) {
      const { id } = ev.data,
        s = camp.career.state,
        pay = won ? C.finish(s, id, 2) : null;
      if (!won) return { title: `For ${first(id)}`, head: 'You lost', lines: [`${first(id)}: “${LINES[id].lost}”`] };
      const cash = pay ? rules.pay(pay.cash, camp.career.payPct('road')) : 0;
      if (pay) {
        s.cash += cash;
        s.fans += pay.fans;
      }
      return {
        title: `For ${first(id)}`,
        head: 'You won',
        sub: pay ? 'One more lamp' : 'Again',
        lines: [`${first(id)}: “${LINES[id].won}”`],
        facts: pay
          ? [
              ['Money', yen(cash)],
              ['Fans', '+' + pay.fans],
              ['Loyalty', `${C.loyalty(s, id)} of 5`],
            ]
          : [],
      };
    },
  });
}
