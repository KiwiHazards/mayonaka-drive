// The name of a place of the big map, in large letters at the left edge for two seconds: the first time you drive into it on a
// free drive, once a place until the game is started again. It only shows; nothing waits for it. Style: placecard.css
import { PLACES, isFar } from './places.js';
import { time } from './nightly.js';

const LAST = 2.6; // seconds, the fades included
export function createPlaceCard(camp) {
  const seen = new Set();
  let box = null,
    left = 0;
  const build = () => {
    const host = document.getElementById('menus');
    if (!host) return null;
    box = document.createElement('div');
    box.id = 'placecard';
    box.hidden = true;
    box.setAttribute('aria-live', 'polite');
    host.append(box);
    return box;
  };
  const quiet = () => ((left = 0), box && (box.hidden = true));
  return {
    seen,
    step(dt) {
      const { S } = camp.E;
      if (left > 0) {
        left -= dt;
        if (left <= 0 || camp.mode !== 'roam' || !isFar(S.di)) quiet();
        return;
      }
      if (!isFar(S.di) || seen.has(S.di) || camp.mode !== 'roam' || camp.ev || camp.jump.on || S.tun > 0.15 || camp.body.speed < 4) return;
      const p = PLACES[S.di];
      if (!p.name || !(box || build())) return;
      seen.add(S.di);
      box.replaceChildren(
        Object.assign(document.createElement('b'), { lang: 'ja', textContent: p.jp }),
        Object.assign(document.createElement('span'), { textContent: p.road.tonight?.(time.now()) || p.name }),
      );
      box.hidden = false;
      left = LAST;
    },
  };
}
