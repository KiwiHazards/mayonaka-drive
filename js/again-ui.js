// STUB: Another night in the game and its screen. Styles: again.css.
/** Its card on the screen "Your rise" (js/rise-ui.js). line: one short line about where you stand, alert: something waits there */
export const card = { id: 'again', name: 'Another night', jp: '二周目', line: () => 'Not open yet', alert: () => false, share: () => null };
/** Its own screen. kit: see js/rise-ui.js */
export const screen = kit => kit.panel('card', 'Another night', '二周目', [kit.h('p', { class: 'cm-note', text: 'Not open yet.' })]);
/** Its part of the drive: any of begin, leave, moved, step(dt), touch(v), feat(name, pts, once), hear(kind, data), keep(r), done(ev, won, res) */
export const create = () => ({});
