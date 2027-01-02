// Fuel on the screen (js/fuel-world.js knows the rest): the small gauge beside the speed, and the pump's own display with what the
// attendant says while the car is being filled up. Both are only there with the house rule on. h: the element maker of js/menu.js
const { round, ceil } = Math;
const NS = 'http://www.w3.org/2000/svg';
/** The pump, on a square of eight: also the pin of the maps */
export const PUMP = 'M1 0h4v1h1v1h1v4h1V3H7V2h1v5H6V4H5v3h1v1H0V7h1zM2 1v2h2V1z';
const CELLS = 10;

export function createFuelGauge({ h }) {
  const svg = document.createElementNS(NS, 'svg'),
    path = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', '0 0 8 8');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', PUMP);
  svg.append(path);
  const cells = Array.from({ length: CELLS }, () => h('i', {})),
    word = h('small', {}),
    el = h('div', { class: 'hud-fuel', hidden: true, role: 'img' }, svg, h('span', { class: 'fu-bar' }, ...cells), word);
  // the pump's display
  const jp = h('b', { lang: 'ja' }),
    en = h('span', {}),
    brand = h('span', { lang: 'ja', class: 'fu-brand' }),
    kind = h('span', { class: 'fu-kind' }),
    yen = h('b', {}),
    litres = h('b', {}),
    says = h('p', { class: 'fu-says' }, jp, en),
    meter = h(
      'div',
      { class: 'fu-meter' },
      h('header', {}, brand, kind),
      h('div', { class: 'fu-row' }, h('small', { text: '¥' }), yen),
      h('div', { class: 'fu-row' }, h('small', { text: 'L' }), litres),
    ),
    pump = h('div', { class: 'hud-pump', hidden: true }, says, meter),
    seen = {},
    set = (key, v, write) => seen[key] !== v && write((seen[key] = v));
  return {
    el,
    pump,
    /** x: what Fuel.hud gives, or null */
    update(x) {
      set('on', !!x, on => (el.hidden = !on));
      const up = !!x && !!(x.fill || x.line || x.wait);
      set('up', up, on => (pump.hidden = !on));
      if (!x) return;
      const n = x.empty ? 0 : ceil(x.level * CELLS - 0.05);
      set('n', n, () => cells.forEach((c, i) => c.classList.toggle('on', i < n)));
      set('state', x.empty ? 'empty' : x.reserve ? 'reserve' : x.low ? 'low' : 'ok', v => (el.dataset.state = v));
      set('word', x.empty ? 'Empty' : x.reserve ? 'Reserve' : x.low ? 'Low' : '', v => (word.textContent = v));
      set('tell', round(x.level * 20) * 5, v => el.setAttribute('aria-label', `Fuel ${v} %`));
      if (!up) return;
      set('jp', x.line?.jp || '', v => (jp.textContent = v));
      set('en', x.line?.en || x.wait || '', v => (en.textContent = v));
      set('says', !!(x.line || x.wait), v => (says.hidden = !v));
      set('meter', !!x.fill, v => (meter.hidden = !v));
      if (!x.fill) return;
      set('brand', x.fill.brand, v => (brand.textContent = v));
      set('colour', x.fill.colour, v => meter.style.setProperty('--chain', v));
      set('kind', x.fill.kind[1], v => (kind.textContent = v));
      set('yen', round(x.fill.yen), v => (yen.textContent = v.toLocaleString('en-US')));
      set('litres', x.fill.litres.toFixed(1), v => (litres.textContent = v));
    },
  };
}
