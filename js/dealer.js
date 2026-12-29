// The dealer's list in groups: new cars, the second-hand lot, imports. One row of group names that scrolls sideways, and under
// it the cars of the group that is open, which scroll with the panel. A group with no car in it is not shown. Which car is
// in which group, and from which chapter, is in its record (js/cars, read through js/carlist.js). The row of one car is
// still made in js/menu.js: `line(id)` here.
import { GROUPS, groupOf, inGroup } from './carlist.js';

/** The groups that hold a car, in order */
export const shown = () => GROUPS.filter(g => inGroup(g.id).length);
/** The car a group opens on: the first that is not yours yet */
export const firstOf = (group, owns) => inGroup(group).find(id => !owns(id)) || inGroup(group)[0];

/** h: the menu's element maker. open: the car being looked at. owns(id). pick(id): look at another. line(id): its row */
export function grouped({ h, open, owns, pick, line }) {
  const now = groupOf(open).id,
    groups = shown();
  const tabs = h(
    'nav',
    { class: 'cm-groups', 'aria-label': 'Kinds of car' },
    groups.map(g => {
      const ids = inGroup(g.id);
      return h(
        'button',
        {
          type: 'button',
          class: 'cm-group',
          'data-k': 'group-' + g.id,
          'aria-pressed': String(g.id === now),
          onclick: () => g.id !== now && pick(firstOf(g.id, owns)),
        },
        h('b', {}, g.name, ' ', h('small', { lang: 'ja', text: g.jp })),
        h('small', { text: `${ids.filter(owns).length} of ${ids.length} yours` }),
      );
    }),
  );
  // coming up from the cars by keys or gamepad, the focus lands on the group that is open, whichever button lay nearest
  tabs.addEventListener('focusin', e => {
    const on = tabs.querySelector('[aria-pressed="true"]');
    if (on && e.target !== on && e.relatedTarget && !tabs.contains(e.relatedTarget)) on.focus({ preventScroll: true });
  });
  // on a narrow screen the row is wider than the panel: once it is on the page, the open group is brought into view
  queueMicrotask(() => {
    const on = tabs.querySelector('[aria-pressed="true"]');
    if (on) tabs.scrollLeft = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;
  });
  return [groups.length > 1 ? tabs : null, ...inGroup(now).map(line)];
}
