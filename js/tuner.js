// The mechanic's bench: fine setup screen and the slide gauge.
export function createTuner({ h, panel }) {
  return { screen: () => panel('side', 'Setup', '調整', h('p', { class: 'cm-note', text: 'Coming soon.' })) };
}
export function createSlideGauge({ h }) {
  return { el: h('div', { class: 'hud-slide', hidden: true }), update() {} };
}
