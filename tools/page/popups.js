// PORT=8123 node tools/page.mjs OUT page/popups.js [CARS='["tsubame"]'] [UPS='[0,0.5,1]']
// Pop-up headlamps of the Tsubame and Kagero: shut, half open and open, from the front, the side, behind, close up,
// the driver's seat and the chase camera, then the rival build of each.
const out = [],
  lat = -2.1,
  VIEWS = {
    front: { free: [lat - 1.3, 1.35, 4.6, lat, 0.62, 1.2], fov: 36 },
    side: { free: [lat - 3.4, 1.15, 1.7, lat, 0.7, 1.55], fov: 34 },
    close: { free: [lat - 1.5, 1.5, 2.9, lat - 0.45, 0.72, 1.65], fov: 34 },
    behind: { free: [lat - 1.35, 1.95, -0.5, lat, 0.62, 1.75], fov: 40 },
    seat: { cam: 'cockpit' },
    chase: { cam: 'chase' },
  };
for (const id of CARS)
  for (const up of UPS)
    for (const [view, v] of Object.entries(VIEWS)) {
      const h = D.useCar(id);
      h.popUp?.(up);
      const r = D.shot({ car: id, d: 1, s: 900, lat, traffic: [], kmh: 40, t: 5, ...v });
      await save(`${id}-${String(up).replace('.', '')}-${view}`, r.url);
      out.push(`${id} ${up} ${view}: calls ${r.calls} tris ${r.tris}`);
      h.popUp?.(null);
    }
// the rival build (open, lights on), standing where the car was
for (const id of CARS) {
  const hero = D.useCar(id),
    rival = C.E.buildCar(id, { detail: 'rival' });
  D.scene.add(rival.group);
  for (const view of ['front', 'side', 'close', 'behind', 'chase']) {
    const o = { d: 1, s: 900, lat, traffic: [], kmh: 40, t: 5, ...VIEWS[view] };
    hero.group.visible = true;
    D.shot(o);
    rival.group.position.copy(hero.group.position);
    rival.group.quaternion.copy(hero.group.quaternion);
    rival.update({ dt: 0.016, t: 5, speed: 11 });
    hero.group.visible = false;
    await save(`${id}-rival-${view}`, D.shot(o).url);
  }
  hero.group.visible = true;
  D.scene.remove(rival.group);
}
return out.join('\n');
