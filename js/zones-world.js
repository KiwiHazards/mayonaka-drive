// Speed and drift zones as the campaign has them: the gates on the road, the line under the speed, the result, and the rows
// in Records. Rules, stars and pay: zones.js. Styles: zones.css.
import { THREE, Atlas, Mesher, MODES, nightMaterial, glowMaterial } from './kit.js';
import { ROAD } from './net.js';
import { ZONES, BY_ID, createJudge, gates, roadOf, starsOf, total, unit } from './zones.js';

export const COLOUR = { speed: '#4fd8ff', drift: '#ff5fae' };
const HEIGHT = 5.5, // of the beam; lower under the floors of the garage
  LOW = 4.3,
  SHOW = 3, // seconds the result stays
  WIDE = 8.15; // the elevated roads at their widest

export const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

/** How far the road reaches at a gate, on the left and the right of its centre */
function edges(road, s) {
  const R = ROAD[road];
  if (R.half) return [R.half(s, -1), R.half(s, 1)];
  return [WIDE, WIDE];
}

function sign(atlas, z, end) {
  const c = COLOUR[z.kind],
    head = end ? '区間終点' : z.kind === 'speed' ? '速度区間' : 'ドリフト区間';
  return atlas.sign(head, {
    fg: z.kind === 'speed' ? '#d9f7ff' : '#ffe0f0',
    bg: z.kind === 'speed' ? '#0a1a2c' : '#2c0a20',
    frame: c,
    size: 16,
    pad: 6,
    sub: end ? 'Finish' : z.name,
    subSize: 12,
  });
}

/** One gate into the two builders: m the posts, tubes and boards, halo the soft light round them */
function gate(m, halo, atlas, g) {
  const { z, road, s, d, end } = g,
    R = ROAD[road],
    low = road === 'garage',
    H = low ? LOW : HEIGHT,
    out = low ? 0.08 : 0.4,
    [hl, hr] = edges(road, s),
    // as the driver sees it: -x is his left, +z looks back at him
    xl = -((d > 0 ? hl : hr) + out),
    xr = (d > 0 ? hr : hl) + out,
    colour = COLOUR[z.kind],
    frame = R.path.frame(s, 0, 0, d > 0 ? 0 : Math.PI),
    w = xr - xl,
    mid = (xl + xr) / 2;
  m.at(frame);
  halo.at(frame);
  for (const x of [xl, xr]) {
    m.set('#4b4756', 0, 0.2).box(x, 0, 0, 0.42, 0.32, 0.42);
    m.set('#23202e', 0, 0.55).box(x, 0.32, 0, 0.17, H - 0.32 + 0.06, 0.17);
    // the tube up the face of the post, broken once near the foot, and a small cap of light on top
    m.set(colour, 3.2).box(x, 1.25, 0.12, 0.07, H - 2.1, 0.05, '');
    m.set(colour, 3.2).box(x, 0.55, 0.12, 0.07, 0.45, 0.05, '');
    m.set(colour, 2.6).box(x, H + 0.06, 0, 0.24, 0.12, 0.24, '');
    halo.set(colour, 0.5, 0, 1).quad([x - 0.8, 0.2, 0.19], [x + 0.8, 0.2, 0.19], [x + 0.8, H, 0.19], [x - 0.8, H, 0.19]);
  }
  // two slim rails with struts between
  m.set('#2a2636', 0, 0.55);
  m.box(mid, H - 0.1, 0, w, 0.1, 0.1, '');
  m.box(mid, H - 0.55, 0, w, 0.08, 0.1, '');
  const n = Math.max(4, Math.round(w / 1.4));
  for (let i = 1; i < n; i++) m.box(xl + (w * i) / n, H - 0.47, -0.02, 0.05, 0.37, 0.05, '');
  // the band of light: bright over his own lanes, a thin line over the others
  const own = -xl - 0.55;
  m.set(colour, end ? 2.4 : 3.3).box(xl + 0.3 + own / 2, H - 0.7, 0.02, own, 0.1, 0.07, '');
  m.set(colour, 0.9).box((xr - 0.3) / 2, H - 0.66, 0.02, xr - 0.3, 0.04, 0.05, '');
  halo.set(colour, end ? 0.3 : 0.5, 0, 1).quad([xl, H - 1.35, 0.09], [0.25, H - 1.35, 0.09], [0.25, H - 0.05, 0.09], [xl, H - 0.05, 0.09]);
  // the lane marks under the band: three small chevrons over each lane, on the way in only
  if (!end && !low)
    for (const x of [xl * 0.72, xl * 0.28])
      for (let i = -1; i <= 1; i++)
        for (const k of [-1, 1]) {
          m.move(x + i * 0.42 + k * 0.08, H - 0.93, 0.02, 0, 0, k * 0.7);
          m.set(colour, 2.2).box(0, -0.11, 0, 0.05, 0.22, 0.04, '');
          m.pop();
        }
  // the board over his lanes: its front face is the picture itself, nothing laid over anything
  const rect = sign(atlas, z, end),
    bw = Math.min(3.9, -xl - 0.9),
    bh = (bw * rect.h) / rect.w,
    bx = xl / 2,
    y = H - 0.42;
  m.set('#1d1a28', 0, 0.4).box(bx, y, 0.14, bw + 0.14, bh + 0.14, 0.12, 'b');
  m.set('#2c0a20', 0, 0.2).quad(
    [bx - bw / 2 - 0.07, y, 0.2],
    [bx - bw / 2, y, 0.2],
    [bx - bw / 2, y + bh + 0.14, 0.2],
    [bx - bw / 2 - 0.07, y + bh + 0.14, 0.2],
  );
  m.quad([bx + bw / 2, y, 0.2], [bx + bw / 2 + 0.07, y, 0.2], [bx + bw / 2 + 0.07, y + bh + 0.14, 0.2], [bx + bw / 2, y + bh + 0.14, 0.2]);
  m.quad([bx - bw / 2, y, 0.2], [bx + bw / 2, y, 0.2], [bx + bw / 2, y + 0.07, 0.2], [bx - bw / 2, y + 0.07, 0.2]);
  m.quad(
    [bx - bw / 2, y + bh + 0.07, 0.2],
    [bx + bw / 2, y + bh + 0.07, 0.2],
    [bx + bw / 2, y + bh + 0.14, 0.2],
    [bx - bw / 2, y + bh + 0.14, 0.2],
  );
  m.set('#ffffff', 0.95, 0, MODES.tex).sign(rect, bx, y + 0.07, 0.2, bw, bh);
}

/** E: what the campaign has from main.js; camp: the Campaign */
export function createZones(E, camp) {
  const judge = createJudge(),
    built = {}, // di: the gates of that district, made the first time it is shown
    car = { road: '', s: 0, lat: 0, psi: 0, u: 0, v: 0, half: 8, push: false };
  let atlas = null,
    mats = null,
    ui = null,
    shown = '',
    left = 0, // seconds the result stays
    on = null; // the district whose gates stand

  function build(di) {
    const m = new Mesher(),
      halo = new Mesher();
    atlas ||= new Atlas(512, { bold: true });
    mats ||= [nightMaterial({ map: atlas.tex }), glowMaterial()];
    for (const z of ZONES) for (const g of gates(z)) if (ROAD[g.road].di === di) gate(m, halo, atlas, g);
    if (m.empty) return (built[di] = null);
    const group = new THREE.Group();
    group.add(m.mesh(mats[0]), halo.mesh(mats[1]));
    group.children[1].renderOrder = 2;
    E.scene.add(group);
    return (built[di] = group);
  }
  function stand(di) {
    if (on === di) return;
    if (built[on]) built[on].visible = false;
    on = di;
    if (di === null) return;
    const g = di in built ? built[di] : build(di);
    if (g) g.visible = true;
  }

  // ---------------------------------------------------------------- the line under the speed
  function line(z, value, tail = '', done = false) {
    const key = z ? `${z.id} ${value} ${tail} ${done}` : '';
    if (key === shown) return;
    shown = key;
    if (!ui) {
      const host = document.querySelector('.cm-hud');
      if (!z || !host) return void (shown = '');
      ui = document.createElement('div');
      ui.className = 'zone-line';
      ui.setAttribute('role', 'status');
      ui.innerHTML = '<small lang="ja"></small><b></b><span></span><i></i>';
      host.append(ui);
    }
    ui.hidden = !z;
    if (!z) return;
    ui.dataset.kind = z.kind;
    ui.classList.toggle('done', done);
    const [jp, name, num, stars] = ui.children;
    jp.textContent = z.jp;
    name.textContent = z.name;
    num.textContent = value.toLocaleString('en') + unit(z);
    stars.textContent = tail;
  }
  function hide() {
    left = 0;
    line(null);
  }

  function result(out) {
    const { z, value } = out;
    const c = camp.career;
    if (out.boosted) {
      line(z, value, 'Slide boost: not kept', true);
      left = SHOW;
      return;
    }
    const r = c.zone(z.id, value);
    if (!r) return;
    line(z, value, starText(starsOf(z, value)) + (r.record ? '' : `  best ${r.best.toLocaleString('en')}`), true);
    left = SHOW;
    E.P.sfx?.(r.record ? 'trap' : 'skill', 0.5);
    if (r.cash) E.pop(`${z.name}: +¥${r.cash.toLocaleString('en')}`, 'cash');
    if (r.bonus) E.pop(`${total(c.state.zones)} zone stars: +¥${r.bonus.toLocaleString('en')}`, 'cash');
    if (r.record) camp.save();
  }

  return {
    judge,
    /** The meshes of the district now shown, for the tests */
    get group() {
      return built[on] || null;
    },
    slid(p) {
      judge.slid(p);
    },
    step(dt) {
      const { S } = E,
        roam = camp.mode === 'roam' && !camp.jump.on;
      stand(roam ? S.di : null);
      const b = camp.body,
        allowed = roam && camp.idle && !camp.ramps.on;
      car.road = camp.road;
      car.s = b.s;
      car.lat = b.lat;
      car.psi = b.psi;
      car.u = b.u;
      car.v = b.speed;
      car.half = camp.half();
      car.push = camp.slideboost.left > 0;
      const out = judge.step(dt, car, allowed);
      if (!allowed) return hide();
      if (out?.type === 'end') return result(out);
      if (out?.type === 'drop') return hide();
      if (judge.run) {
        left = 0;
        line(judge.run.z, judge.value);
      } else if (left > 0 && (left -= dt) <= 0) hide();
    },
    /** Time stands still: a menu over the game ends the try all the same */
    still() {
      if (E.busy()) this.cancel();
    },
    /** A try that may not go on: the car has been moved, a rewind, a jump */
    cancel() {
      judge.drop();
      hide();
    },
    /** The world under the car has been changed */
    arrive() {
      if (camp.mode === 'roam') stand(E.S.di);
    },
    leave() {
      this.cancel();
      stand(null);
    },
    /** "Drive there" on the map: in front of the start gate, facing the way the zone is driven */
    travel(z) {
      const road = roadOf(z),
        R = ROAD[road],
        d = gates(z)[0].d,
        s = Math.max(R.from + 6, Math.min(R.to - 6, z.s0 - d * 90));
      camp.put(z.di, s, -2.1 * d, 0, road);
      if (d < 0) {
        camp.body.place(camp.body.s, camp.body.lat, 0, Math.PI);
        camp.sync(0);
      }
    },
  };
}

// ---------------------------------------------------------------- Records
/** The rows in Records, once a zone has been driven. h and stars are the menu's own */
export function zoneRecords(career, h, stars) {
  const saved = career.state.zones;
  if (!saved) return [];
  return [
    h('h3', { text: `Zones · ${total(saved)} of ${ZONES.length * 3} stars` }),
    h(
      'ul',
      { class: 'cm-list' },
      ZONES.map(z => {
        const best = saved[z.id] || 0,
          n = starsOf(z, best);
        return h(
          'li',
          {},
          h(
            'span',
            {},
            z.name,
            h('small', {
              text: `${z.kind === 'speed' ? 'Speed' : 'Drift'} zone · next star ${z.stars[n] ? z.stars[n].toLocaleString('en') + unit(z) : 'earned'}`,
            }),
          ),
          stars(n),
          h('b', { text: best ? best.toLocaleString('en') + unit(z) : 'Not yet' }),
        );
      }),
    ),
  ];
}
export { BY_ID, ZONES };
