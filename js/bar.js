// Last Chorus: the bar where the story is told and its jobs are handed out. Three screens: the bar, a scene, the end of a job.
// Made by menu.js. What is said and in which order: story.js. The pictures: faces.js. Styles: story.css.
import { PEOPLE, jobById, played } from './story.js';
import * as again from './again.js';
import { TOOLS, SHELF } from './toolbox.js';
import { FACE_H, FACE_W, barRoom, crest, face } from './faces.js';
import { toolFacts, wantedBoard } from './wanted-ui.js';
import { pay as byRules } from './rules.js';

/** What Michiyo says when nobody else has anything to say */
const HELLO = {
  job: 'Same stool, same view. There is something you could do for us.',
  wait: 'Quiet night. Somebody will be asking for you before long.',
  done: 'There is always a stool for you here. And always something to carry.',
};
const KIND = {
  collect: 'Collection',
  carry: 'Delivery',
  tail: 'Tail',
  escort: 'Escort',
  stop: 'Chase',
  decoy: 'Decoy',
  duel: 'Duel',
};

export function createBar(kit) {
  const { h, icon, button, career, sound, act, yen, num, clock } = kit;
  let room = null,
    line = 0, // of the scene on screen
    scene = null,
    open = null, // the job unfolded in the list, or a tool
    dark = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const picture = who => {
    const c = face(who);
    c.className = 'st-face';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', PEOPLE[who].name);
    c.style.aspectRatio = `${FACE_W} / ${FACE_H}`;
    return c;
  };
  const name = who =>
    h(
      'div',
      { class: 'st-name' },
      h('b', { text: PEOPLE[who].name }),
      h('span', { lang: 'ja', text: PEOPLE[who].jp }),
      h('small', { text: PEOPLE[who].role }),
    );
  /** Everything here happens in front of the same picture of the room */
  const inside = (cls, ...kids) => {
    room ||= barRoom();
    room.className = 'st-room';
    room.setAttribute('aria-hidden', 'true');
    listen();
    return h('div', { class: 'st ' + cls + (dark ? ' still' : '') }, room, ...kids);
  };

  // ------------------------------------------------------------ the bar
  function screen() {
    const beat = career.beat(),
      done = played(career.story),
      now = beat.job && !beat.wait ? jobById(beat.job) : null,
      list = [...(now ? [now] : []), ...done.reverse()],
      sel = TOOLS[open] || open === 'board' ? null : list.find(j => j.id === open) || list[0];
    const rows = list.map(j => {
      const fresh = j === now,
        best = again.jobBest(career.state, j.id);
      return kit.row(
        j.id,
        j === sel,
        () => {
          open = j.id;
          kit.render();
        },
        j.name,
        `${KIND[j.kind]} · ${j.jp}`,
        fresh ? h('em', { class: 'st-new', text: 'New' }) : h('span', { class: 'st-done' }, icon('done'), h('small', { text: 'Done' })),
        () => [
          h('p', { text: j.goal + '.' }),
          h('p', { class: 'cm-note', text: j.note }),
          h(
            'dl',
            { class: 'cm-facts' },
            fact(
              fresh ? 'Pays' : 'Again pays',
              `${yen(byRules(j.reward.cash * (fresh ? 1 : 0.35) * again.worth(career.state, j), career.payPct(j)))} · ${num(j.reward.fans * (fresh ? 1 : 0.35) * again.worth(career.state, j))} fans`,
            ),
            best ? fact('Best time', clock(best)) : null,
          ),
          button(
            fresh ? 'Take the job' : 'Do it again',
            () => {
              sound('ok');
              open = null;
              kit.close();
              act('startEvent', j.id);
            },
            { class: 'cm-primary', 'data-k': 'take', 'data-first': true },
          ),
        ],
      );
    });
    const mood = beat.done ? 'done' : now ? 'job' : 'wait';
    return inside(
      'st-bar',
      kit.panel(
        'side',
        'Last Chorus',
        'ラストコーラス',
        [
          h(
            'div',
            { class: 'st-host' },
            picture('michiyo'),
            h('div', {}, h('p', { text: again.hello(career.state, mood) || HELLO[mood] }), h('cite', { text: PEOPLE.michiyo.name })),
          ),
          ...rows,
          // this month's ten best chases, and what your wanted level gives (js/wanted-ui.js)
          ...wantedBoard(kit, open === 'board', () => {
            open = 'board';
            kit.render();
          }),
          ...counter(),
          beat.wait ? h('p', { class: 'st-wait' }, crest(), h('span', { text: `The story goes on in chapter ${beat.wait}.` })) : null,
          beat.done
            ? h(
                'p',
                { class: 'st-wait' },
                crest(),
                h('span', { text: 'The paint Night rain is yours, on any car. Find it under Look in the garage.' }),
              )
            : null,
        ],
        kit.payBar() ||
          button(
            'Back to the road',
            () => {
              sound('back');
              kit.close();
              act('resume');
            },
            { 'data-k': 'road', 'data-first': list.length ? null : true },
          ),
        { back: false },
      ),
    );
  }
  const fact = (a, b) => h('div', {}, h('dt', { text: a }), h('dd', { text: b }));
  /** What she keeps under the counter for people with police behind them (toolbox.js) */
  function counter() {
    const mine = career.state.tools;
    return [
      h('h3', { class: 'st-under' }, 'Under the counter ', h('span', { lang: 'ja', text: 'カウンターの下' })),
      h('p', { class: 'cm-note', text: 'For nights with police behind you. Two fit in the car.' }),
      ...SHELF.map(id => {
        const t = TOOLS[id],
          own = mine?.own.includes(id),
          along = mine?.carry.includes(id);
        return kit.row(
          id,
          open === id,
          () => {
            open = id;
            kit.render();
          },
          t.name,
          own ? (along ? 'In the car' : 'Yours, left at the bar') : yen(t.price),
          own ? h('span', { class: 'st-done' }, icon(along ? 'done' : 'star')) : null,
          () => [
            h('p', { text: t.text }),
            h(
              'dl',
              { class: 'cm-facts' },
              fact('Ready again after', t.cool + ' seconds'),
              ...toolFacts(career.state, id).map(([a, b]) => fact(a, b)),
            ),
            button(
              own ? (along ? 'Leave it here' : 'Take it along') : 'Buy',
              () => {
                if (own) return kit.attempt(career.carryTool(id, !along), along ? 'Left at the bar' : 'In the car');
                kit.buy(t.name, t.price, () => kit.attempt(career.buyTool(id), `${t.name} is yours`), { key: 'take-' + id });
              },
              { class: own ? '' : 'cm-primary', 'data-k': 'take-' + id },
            ),
          ],
        );
      }),
    ];
  }

  // ------------------------------------------------------------ a scene: one line at a time
  function tell(id) {
    if (scene !== id) {
      scene = id;
      line = 0;
    }
    const S = again.scene(career.state, id),
      [who, text] = S.lines[line],
      last = line === S.lines.length - 1;
    const foot =
      last && S.choose
        ? h(
            'div',
            { class: 'st-choose' },
            S.choose.map((c, i) =>
              button([h('b', { text: c.label }), h('small', { text: c.note })], () => end(id, c.side), {
                'data-k': 'side-' + c.side,
                'data-first': i ? null : true,
              }),
            ),
            h('p', { class: 'cm-note', text: 'This decides the jobs to come and how it ends.' }),
          )
        : h(
            'div',
            { class: 'st-row' },
            h(
              'span',
              { class: 'st-dots', 'aria-hidden': 'true' },
              S.lines.map((_, i) => h('i', { class: i <= line ? 'on' : '' })),
            ),
            button('Skip', () => skip(), { 'data-k': 'skip' }),
            button(last ? 'Done' : 'Next', () => forward(), { class: 'cm-primary', 'data-k': 'next', 'data-first': true }),
          );
    kit.say(`${PEOPLE[who].name}: ${text}`);
    return inside(
      'st-scene',
      h(
        'section',
        { class: 'st-card', role: 'dialog', 'aria-label': S.title },
        h('h2', { class: 'st-title', text: S.title }),
        picture(who),
        h('div', { class: 'st-say' }, name(who), h('p', { text })),
        foot,
      ),
    );
  }
  function forward() {
    if (line < again.scene(career.state, scene).lines.length - 1) {
      line++;
      sound('move');
      kit.render();
    } else end(scene);
  }
  /** Jump to the end, or to the choice when there is one to make */
  function skip() {
    const S = again.scene(career.state, scene);
    if (S.choose) {
      if (line === S.lines.length - 1) return sound('deny');
      line = S.lines.length - 1;
      sound('back');
      return kit.render();
    }
    end(scene);
  }
  function end(id, side) {
    const r = career.sawScene(id, side);
    scene = null;
    open = null;
    if (r.ok) {
      act('changed');
      sound(career.beat().done ? 'win' : 'ok');
    }
    kit.pop1();
  }

  // ------------------------------------------------------------ the end of a job
  function ended({ job: j, result: r }) {
    const cash = h('span', { class: 'cm-count', text: yen(0) }),
      won = r.won,
      more = won && !career.beat().wait && !!career.beat().scene;
    kit.countUp(cash, r.cash || 0);
    const again = button(
      won ? 'Drive it again' : 'Try again',
      () => {
        sound('ok');
        kit.close();
        act('startEvent', j.id);
      },
      { 'data-k': 'retry', class: won ? '' : 'cm-primary', 'data-first': won ? null : true },
    );
    const road = button(
      'Keep driving',
      () => {
        sound('ok');
        kit.close();
        act('resume');
      },
      { 'data-k': 'next', class: won && !more ? 'cm-primary' : '', 'data-first': won && !more ? true : null },
    );
    const bar = button(
      'Back to the bar',
      () => {
        sound('ok');
        kit.close();
        act('shop', 'bar');
      },
      { 'data-k': 'bar', class: more ? 'cm-primary' : '', 'data-first': more ? true : null },
    );
    listen();
    return kit.panel(
      'card',
      won ? 'Job done' : 'Not this time',
      j.jp,
      [
        h(
          'div',
          { class: 'cm-result' },
          h('div', {}, h('strong', { text: j.name }), h('span', { text: won ? j.goal + '.' : r.why || j.goal + '.' })),
        ),
        won
          ? h(
              'div',
              { class: 'st-host' },
              picture(j.after[0]),
              h('div', {}, h('p', { text: j.after[1] }), h('cite', { text: PEOPLE[j.after[0]].name })),
            )
          : h('p', { class: 'cm-note', text: r.tip || j.note }),
        won
          ? h(
              'dl',
              { class: 'cm-facts' },
              fact('Time', clock(r.time)),
              h('div', { class: 'cm-money' }, h('dt', { text: 'Money' }), h('dd', {}, '+', cash)),
              fact('Fans', '+' + num(r.fans)),
            )
          : null,
      ],
      won ? (more ? [bar, road, again] : [road, bar, again]) : [again, bar, road],
      { back: false },
    );
  }

  // ------------------------------------------------------------ gamepad, while one of these screens is open
  let hearing = false,
    was = 255;
  function listen() {
    if (hearing) return;
    hearing = true;
    was = 255; // whatever is held on the way in does not count
    requestAnimationFrame(hear);
  }
  function hear() {
    if (!['bar', 'scene', 'jobend'].includes(kit.top())) return void (hearing = false);
    requestAnimationFrame(hear);
    let pad = null;
    try {
      pad = [...(navigator.getGamepads?.() || [])].find(p => p?.connected && p.mapping === 'standard');
    } catch {}
    if (!pad) return void (was = 0);
    const on = i => !!pad.buttons[i]?.pressed,
      y = pad.axes[1] || 0,
      x = pad.axes[0] || 0,
      now = [on(0), on(1), on(12) || y < -0.6, on(13) || y > 0.6, on(14) || x < -0.6, on(15) || x > 0.6].reduce(
        (n, v, i) => n | (v << i),
        0,
      ),
      hit = now & ~was;
    was = now;
    if (!hit) return;
    if (hit & 1) {
      if (kit.root.contains(document.activeElement)) document.activeElement.click();
    } else
      dispatchEvent(
        new KeyboardEvent('keydown', { key: ['', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'][Math.log2(hit & -hit)] }),
      );
  }

  return {
    screen,
    scene: tell,
    ended,
    skip,
    /** The scene that is waiting when you walk in, if any */
    get waiting() {
      const b = career.beat();
      return b.scene && !b.wait ? b.scene : null;
    },
  };
}
