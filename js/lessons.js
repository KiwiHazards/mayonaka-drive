// Learning to drive: a short first drive with one thing to do at a time, and a How to play window. Styles: lessons.css.
import { isStandard, keysOf, label, nameOf, namesOf } from './keys.js';
const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids);
  return e;
};
const KEY = 'mayonaka.lessons',
  touch = !!globalThis.matchMedia?.('(hover: none)').matches; // Node tests load this file too
const pad = () => {
  try {
    return [...(navigator.getGamepads?.() || [])].some(p => p?.connected && p.mapping === 'standard');
  } catch {
    return false;
  }
};
/** The words for a control on what the player is holding: keyboard (their own keys, js/keys.js), touch or gamepad */
const pair = (a, b) =>
  [0, 1]
    .map(i => `${label(keysOf(a)[i])} and ${label(keysOf(b)[i]).replace(/^(Right|Left|Up|Down)$/, w => w.toLowerCase())}`)
    .join(', or ');
const NAMES = {
  gas: [() => namesOf('gas'), 'Gas', 'Right trigger'],
  steer: [() => (isStandard('left', 'right') ? 'Left and right, or A and D' : pair('left', 'right')), 'The arrows', 'Left stick'],
  brake: [() => namesOf('brake'), 'Brake', 'Left trigger'],
  hand: [() => nameOf('hand'), 'Drift', 'A'],
  nos: [() => nameOf('nos'), 'Nitro', 'B'],
  cam: [() => nameOf('cam'), 'Camera, in the panel at top right', () => nameOf('cam')],
  map: [() => nameOf('map'), 'Panel at top right, Menu, Map', () => nameOf('map')],
  go: [() => nameOf('go'), 'The sign on screen', () => nameOf('go')],
  flash: [() => nameOf('flash'), 'tap the sign on screen', 'Y'],
  lamps: [() => nameOf('lamps'), 'the Lights button', 'D-pad down'],
  tool: [() => nameOf('tool'), 'the Tool button', 'D-pad up'],
};
export const word = k => {
  const w = NAMES[k][touch ? 1 : pad() ? 2 : 0];
  return typeof w === 'function' ? w() : w;
};

/* Each lesson: what to press, what to do, and done(c, m), which looks at the car. c: {b: body, i: input, mode, cam, target}, m: this lesson's own notes.
   It returns how far along it is, 0 to 1. */
const held = (m, on, dt, sec) => (m.t = on ? (m.t || 0) + dt : Math.max(0, (m.t || 0) - dt)) / sec;
const LESSONS = [
  { title: 'Pull away', key: 'gas', text: 'Hold the gas until you reach 50 km/h.', done: c => c.b.u / 13.9 },
  {
    title: 'Change lanes',
    key: 'steer',
    text: 'Steer gently into the next lane and hold it. Keep left: the right side is oncoming traffic.',
    done(c, m) {
      m.from ??= c.b.lat;
      if (m.road !== c.road) ((m.road = c.road), (m.from = c.b.lat));
      return Math.abs(c.b.lat - m.from) / 2.6;
    },
  },
  {
    title: 'Stop and reverse',
    key: 'brake',
    text: 'Brake to a stop, then keep holding to back up. Steering works in reverse too.',
    done: (c, m, dt) => held(m, c.b.u < -1.5, dt, 0.8),
  },
  {
    title: 'Slide',
    key: 'hand',
    text: 'Get above 60 km/h, turn in and tap this. Keep the gas on and keep steering into the corner.',
    done: (c, m, dt) => held(m, Math.abs(c.b.beta) > 0.19 && c.b.u > 8, dt, 0.6),
  },
  {
    title: 'Burn nitro',
    key: 'nos',
    text: 'Hold it with the gas on. Near misses, slipstreams and slides fill the bottle again.',
    skip: c => !c.b.spec.nitro,
    done: (c, m, dt) => held(m, c.b.burning > 0, dt, 0.8),
  },
  {
    title: 'Try another view',
    key: 'cam',
    text: 'There are ten cameras. Pick the one you like to drive with.',
    done(c, m) {
      m.cam ??= c.cam;
      return c.cam !== m.cam ? 1 : 0;
    },
  },
  {
    title: 'Set a destination',
    key: 'map',
    text: 'Open the map, pick an event marked Open and choose Set destination. A line then leads you there.',
    done: c => (c.target ? 1 : 0),
  },
  {
    title: 'Start your first event',
    key: 'go',
    text: 'Follow the line to the light on the road. Slow down inside it and press this.',
    done: c => (c.racing ? 1 : 0),
  },
];

const GUIDE = [
  [
    'Driving',
    [
      ['Gas, brake, steer', () => `${word('gas')}. ${word('brake')}. ${word('steer')}.`],
      ['Corners', 'Brake in a straight line first, then turn, then gas. Too much of everything at once and the front slides wide.'],
      ['Reverse', 'Stop, then keep holding the brake. Press the gas to go forward again.'],
      ['Radio, camera and view', () => (touch ? 'The button at top right.' : `The button at top right, or ${nameOf('panel')}.`)],
      [
        'Radio stations',
        () =>
          touch
            ? 'The button at top right, then Radio.'
            : `${nameOf('stationNext')} and ${nameOf('stationPrev')} change station. Press ${nameOf('radio')} for the small radio, ${nameOf('radio')} again for the whole one.`,
      ],
      ...(touch
        ? []
        : [
            [
              'Change the song',
              () =>
                `${nameOf('songPrev')} goes back, ${nameOf('songNext')} skips, ${nameOf('play')} plays or pauses. They work in the middle of a race.`,
            ],
          ]),
      ['Favourites', 'Tap the heart on a song. The Favourites key plays only those.'],
      ['The band follows you', 'It builds as you go faster. Hold a long slide for a sax solo. There is a switch in Radio and Settings.'],
      ['On the beat', 'Near misses, new slides and manual gear changes on the beat count. Several in a row earn fans.'],
      [
        'Stuck',
        () => (touch ? 'Brake to back away from the wall, then steer out.' : `Press ${nameOf('recover')} to put the car back on the road.`),
      ],
      ...(touch ? [] : [['Your own keys', 'Settings, then Keys. Press Enter on a key, then the new one.']]),
      [
        'Your car takes damage 損傷',
        'Walls, traffic and police hurt what they hit. The engine loses power, a bent frame loses grip, a bad wheel pulls to its side.',
      ],
      [
        'More that can go',
        'A holed radiator runs hot: ease off the gas to cool it. A bad gearbox changes slowly, slips and loses top gear. Bad brakes get hot: brake earlier and shorter.',
      ],
      [
        'It gets worse',
        'Bent steering is loose and sits crooked, a bent wheel shakes at speed. A torn tyre goes flat and a hurt engine loses oil while you drive on, until it is repaired.',
      ],
      [
        'Suspension, driveline, tank, wiring',
        'Bad suspension bounces and loses grip. A bent shaft shakes and wastes power. A holed tank leaks and starves the engine in fast bends. Bad wiring cuts out for a moment.',
      ],
      [
        'Warning lamps 警告灯',
        'Small symbols over the speed show what is wrong. Amber is hurt, red is nearly gone, pulsing is happening now. Settings, Damage display lists them all.',
      ],
      [
        'Repair kit 応急キット',
        () =>
          (touch ? 'Touch Patch under the lamps' : `Press ${nameOf('kit')}`) +
          ': the worst working part is patched while you drive. Buy it under Car health in the garage. It is full again for every event and chase.',
      ],
      ['Fire 火災', 'A leaking tank beside a badly hurt engine can catch fire. Lift off the gas and it goes out sooner.'],
      [
        'A wreck',
        'A badly hurt car limps on. Only another heavy crash into a finished engine or frame ends it. Then the engine is dead and the car rolls to a stop: an event is over, with no place, and in free roam a truck takes the car to the nearest mechanic.',
      ],
      [
        'Repairs',
        'Every event starts with a sound car, but for the rounds of a cup. What happens in free roam stays on the car: pay the mechanic in any garage, for one part or for all.',
      ],
      [
        'Kintsugi 金継ぎ',
        'Finish an event, win a battle or lose the police in a damaged car, and it leaves scars 傷跡. The worse the car, the more. In the garage they fill the cracks of a bowl with gold: each seam helps every car you own take hits and keep going.',
      ],
      [
        'Repair bays 修理',
        'Green boards at the kerb. In a chase, drive through on that side below 40 km/h and the worst part is fixed for nothing. Each works once a chase.',
      ],
      ['Rather not', 'Under Settings, House rules: damage only shown, or none. Events pay less then.'],
      [
        'Fuel 燃料',
        'With the house rule on, the tank runs down in free roam. Pull in under a bright roof and stop: they fill it up. The map leads to the nearest one. Near the end a small reserve takes over, about two minutes of it, and the laptop flashes. After that the engine stops: roll to a halt and call for a can.',
      ],
      ['Slipstream', 'Sit close behind another car. You go faster and the nitro fills.'],
      [
        'Rewind',
        () =>
          touch
            ? 'After a crash, hold the button by the map to take back up to eight seconds. Let go to drive on.'
            : `Hold ${pad() ? 'X' : nameOf('rew')} to take back up to eight seconds. Let go to drive on.`,
      ],
      [
        'Rewind in events',
        () =>
          touch
            ? 'Three an event, free in free roam. The button shows for three seconds, only after a crash. A rewound run sets no record.'
            : 'Three an event, free in free roam. Not in duels, chases or drag races. A rewound run sets no record.',
      ],
      [
        'Watch it',
        'After a race, duel, time trial, jump or drag, watch it again as a film. Pause, change camera, slow it or take a photo.',
      ],
    ],
  ],
  [
    'Sliding',
    [
      ['Start a slide', () => `Turn in, tap ${word('hand')}, keep the gas on.`],
      ['Hold it', 'Gas on, and steer into the corner for more angle. Let go of the wheel and it settles.'],
      ['Change sides', 'Steer the other way and hold it: the car swings over into the next corner.'],
      ['Turn right round', () => `Hold ${word('hand')} and full steering at 50 to 90 km/h. Let go where you want to point, then gas.`],
      ['Too much', 'Ease off the gas and straighten the wheel. Do not brake hard.'],
      ['Make it easier', 'The mechanic in the garage reads your driving and suggests a setup.'],
      ['Slide boost', 'Off unless you switch it on under Settings. Hold a slide, then straighten up cleanly for a short push.'],
      ['Its colours', 'Mint, amber, pink smoke: one, two, three seconds. Not where times are compared, such as duels and time trials.'],
    ],
  ],
  [
    'Points and nitro',
    [
      ['Skill chain', 'Slides, near misses, overtakes and slipstreams build points. Keep them coming to raise the multiplier, up to 6.'],
      [
        'Spins and whips',
        'In free roam a tail whip, a 360, a donut or a J-turn counts too, if you drive out of it. Learn them on the Skill floor, in the menu.',
      ],
      ['Mix it up', 'On the open road each different move adds to it, up to 10: a gap between two cars, a weave, a slide round a corner.'],
      ['Bank it', 'Take a breath for three seconds and the points turn into money and fans.'],
      ['Lose it', 'A hard knock drops the chain. A light brush does not.'],
      [
        'Driving clean',
        'Where a task asks for it, only knocks count, and a knock takes you back a kilometre at most. Driver skills help: the tree Clean.',
      ],
      [
        'Dares',
        'On the open road a dare comes up now and then. Do it and it pays, more for several in a row. With the police after you it pays as many times over as the heat. Leave it and nothing happens.',
      ],
      ['Nitro', () => `${word('nos')}, with the gas on. It needs a nitro bottle: fit one at the garage if your car has none.`],
      ['Changing nights', 'Some nights bring heavy rain, fog, or a quiet 4 a.m. that pays extra. Events keep their own weather.'],
      ['Always clear', 'If you would rather, switch it off under Settings.'],
      [
        'Seasons 四季',
        'They change as you drive: blossom, summer rain and fireworks, gold ginkgo, snow. Settings can keep one, or follow your date.',
      ],
      [
        'Snow and leaves',
        'On snow, and on fallen leaves at the kerb, free roam and season events grip a little less. The garage sells snow tyres and takes them off again.',
      ],
    ],
  ],
  [
    'Events',
    [
      ['Pick your own way', 'Race across the centre with no set road. Drive through each light. Fewer corners can beat a shorter way.'],
      ['Race', 'Finish in the top three. The red diamonds on the map are the others.'],
      [
        'Takedowns',
        'In a race or highway battle, shove a rival into traffic or a wall and they spin out. Fans and a little nitro, and a bonus at three.',
      ],
      [
        'Hot pursuit',
        'A race the police join. They stop anybody: a slow rival beside them is out, and so are you. Finish in the top three.',
      ],
      ['Road blocks', 'The gap is called ahead of time. From chapter 4 the easy one has spikes in it. Your tools from the bar work here.'],
      ['Who cannot', 'Bosses, duels and tandem partners stay up. In Shake them and hot pursuit, police cars can be taken down too.'],
      ['Duel', 'You against one driver. First to the finish wins, and so does wrecking their car.'],
      ['Time trial', 'Beat the clock. There is a time for bronze, silver and gold.'],
      ['Drift', 'Long, wide, fast slides score most.'],
      [
        'Last train',
        'Be at each station before its doors shut. The train leaves when you do, and the line at the top counts down to the next.',
      ],
      ['Early is better', 'Seconds to spare at every station add up to the medal. The doors wait one second for a car that is close.'],
      ['Tandem', 'Follow close at the same angle, about one car length behind. A touch costs points. Then you lead and they follow.'],
      [
        'Gutters',
        'The hairpins of Tsukimi Pass have a drain inside. Inside wheels in, no slide, and it holds you. Unwind before the iron bars.',
      ],
      ['Hoshimi Parking', 'A spiral up to a roof, from Showa-dori in Akihabara. The longer one slide lasts, the more it is worth.'],
      ['Crowds', 'On some drift nights people stand behind the rail. A clean slide close to them wins fans.'],
      ['Streets closed', 'No traffic, and fences across the side roads. Downtown there is one way round: follow the map.'],
      [
        'Drag race',
        () =>
          `Hold the needle in the green until the start. Then change gear in the green: ${matchMedia('(hover: none)').matches ? 'the Shift button' : `${nameOf('hand')} or ${nameOf('up')}, A on a gamepad`}.`,
      ],
      ['Bridge jump', 'The middle of the bridge is raised. Speed is everything: use the nitro on the way up.'],
      ['Tofu run', 'Brake early and ease through bends. Long hard turns, big slides and hits spill the water.'],
      ['Shake them', 'The police are behind you from the start. Get out of sight before the time runs out.'],
      [
        'Night patrol',
        'You drive the police car. Hit their cars until they are wrecked, or box them in until they give up. Two tools go in the boot. The police garage has faster cars and upgrades.',
      ],
      [
        'Jobs from the bar',
        'Envelopes, escorts and other favours. The line at the top says what to do, and nobody minds if you try again.',
      ],
      ['Black sedans', 'They stop you by boxing you in. Keep moving, turn sharply, and use corners and traffic to lose them.'],
      ['Next events', 'Medals and fans unlock more.'],
      ['Ghost', 'On time trials your best run drives beside you. The number by the clock is the gap: plus means you are behind.'],
      ['Ghost switch', 'Turn it off or on from the event card.'],
    ],
  ],
  [
    'Rivals',
    [
      ['Find one', 'Rivals drive the loop at night. Look for the red diamond on the minimap and catch up.'],
      ['Highway battle', () => `Get close behind and flash your lights: ${word('flash')}. Line up at 80 km/h, then go.`],
      ['Win it', 'Be 200 m ahead, or in front after 5 km. Stopping, turning round or entering a shop gives up.'],
      ['Next time', 'Beat someone and they come back a little faster. Losing costs nothing.'],
      [
        'No name',
        'From chapter 3 someone writes. They count which side you pass, when you brake, where the nitro goes, what you do when followed.',
      ],
      ['Six pages', 'Six duels against what they counted. Do the thing they are not waiting for.'],
      ['Car meet', 'Stop at Shiokaze Parking on Tokyo Bay. See their cars, challenge one, or show yours once a night: every 10 km.'],
      [
        'Night cups',
        'Cups in the menu: the same five rivals over several rounds, points for places. Enter with one car and keep it to the end.',
      ],
      ['Between rounds', 'Drive about, change parts or stop for the night: the cup waits. Leaving a round gives no points for it.'],
      [
        'Damage in a cup',
        'It stays on the car for the next round. The mechanics on the Cups screen repair one part, or everything, for money.',
      ],
      ['Gamepad menus', 'Start enters a place you have stopped at. D-pad moves, A chooses, B goes back.'],
      ['Pink slips', 'From chapter 2 a rival at a car meet may race you for keeps. You pick the car you put up, and confirm twice.'],
      ['Leaving one', 'Quitting or closing after the first 10 seconds loses it. A page crash never does.'],
      ['Winning it back', 'Whoever takes your car gives you one chance to win it back.'],
    ],
  ],
  [
    'Police',
    [
      [
        'What starts it',
        'Real speeding, the wrong side, a crash or hidden parts where an officer can see it. Slow down before that and nothing happens.',
      ],
      ['Where they are', 'Speed checks 取締 stand dark at the kerb. Others cruise. On the expressways some drive a plain dark car.'],
      [
        'At heat four and five',
        'A tracker shows them where you are for a few seconds: a jammer kills it. An engine lock needs you dead ahead: leave its line.',
      ],
      ['Get away', 'Break their line of sight and keep it broken until the bar is full. Tunnels, forks, corners and traffic all help.'],
      [
        'Heat',
        'On the left edge, with one to five lamps. The longer it lasts and the more you hit, the more cars come. At four, a helicopter too.',
      ],
      [
        'Lights out',
        () =>
          `In a blackout, switch your lamps off with ${word('lamps')}. They must come much closer to see you, but brake lamps give you away.`,
      ],
      ['Tools', () => `Sold at the bar: jammer, pulse and decoy. ${word('tool')} uses one while police chase you. Hold it to change.`],
      ['Pulled over', 'Stand still beside a police car for three seconds and you pay a small fine. You never lose a car or a part.'],
      ['Their radio', 'Green lines at the right are the police talking about you. A road block is called with its distance.'],
      ['Put one out', 'In a chase, steer into a police car until it hits a wall or traffic. It stays there. Heat rises.'],
      [
        'Look behind',
        () => `Hold ${word('rear')}. On a phone, hold the Heat box. After a chase a report shows what it cost the city 被害額.`,
      ],
      ['Bounty', 'Get away and the chase is worth a bounty 懸賞金: more for a long one, high heat, units put out and road blocks passed.'],
      [
        'Wanted level',
        'Bounty adds up to ten levels. Each gives something: better tools, a sticker, a paint. The board is at Last Chorus.',
      ],
      ['Rather not', 'Switch the police off under Settings in the menu.'],
    ],
  ],
  [
    'Zones',
    [
      ['Two posts', 'In free roam, drive between a pair of light posts and you are in a zone. Blue judges speed, pink judges slides.'],
      [
        'Three stars',
        'Go out through the far pair. Each star pays once. Turn back, leave the road or draw the police and it does not count.',
      ],
    ],
  ],
  [
    'Cars and money',
    [
      ['Garage', 'Night Owl Tuning in Roppongi: parts, setup, paint and glow.'],
      ['Second-hand lot', 'At the dealer, under the seven: a tiny truck from the start, a fast estate and a wedge from later chapters.'],
      ['Cars with an event', 'Each car from the lot has one event of its own on the map. Come in that car to enter.'],
      ['Gauges', 'Also at the garage. Buy a cluster once and fit it to any of your cars.'],
      ['GPS', 'At the garage too: a blue line on the road to follow, or the racing line, yellow to ease off and red to brake.'],
      [
        'Car health 車両診断',
        'In the garage or at the mechanic: a drawing of the car with every part on it. Health is what is left of it. Shields say how much less damage it takes than an ordinary car.',
      ],
      [
        'Tougher parts',
        'Under Car health in the garage: a roll cage, run-flat tyres, a strong radiator, and tougher suspension, shafts, tank, wiring and brake lines. They take less damage and weigh a little. Your class stays the same.',
      ],
      [
        'On-board gear 車載装備',
        'Also under Car health, for when something is already broken: a repair kit, brake ducts, reserve tanks, a backup computer, a tyre inflator, chassis control and a fuel cut-off.',
      ],
      ['Quick upgrade', 'On top of Tune: the best part to buy next, the cheapest way to the next class, or all your money at once.'],
      [
        'Quick downgrade',
        'Also on top of Tune: the strongest setup for each class from parts you own. The card of an event for a lower class has it too.',
      ],
      ['Try before you pay', 'Paint, wheels, gauges and parts show at once. Nothing is paid for until you confirm.'],
      ['Paint shop', 'Under Look in the garage: two-tone, stripes, a number and up to six stickers. It costs nothing.'],
      ['Share a design', 'Every design has a short code. Copy yours under Code, or type in somebody else’s.'],
      [
        'Hire Gen',
        'Pay him for a night and he learns how you drive for 20 minutes at the wheel. Then he offers a setup and the best parts you own.',
      ],
      ['Older parts', 'What you buy stays with the car. Go back to any older part, or to factory, for nothing: handy for a class limit.'],
      ['New cars', 'Harbour Motors by Tokyo Bay.'],
      ['Test drive', 'At the dealer: ninety seconds in a car before you pay. Nothing counts and a crash costs nothing.'],
      ['Dyno', 'Under your car in the garage: its power curve and its times, against how it was last time.'],
      ['Selling', 'The garage buys back any car but the one you are in, for about six tenths of what it is worth.'],
      ['The bar', 'Last Chorus on Sotobori-dori opens with chapter 2. Its owner has jobs, and a story to go with them.'],
      ['Best first parts', 'Tyres and brakes make every event easier. Engine and turbo help on the expressway.'],
      ['Saving', 'It happens by itself, when you see the small card. Look under Save account for a backup.'],
      [
        'Jump into traffic',
        () =>
          `In free roam, hold ${nameOf('jump')} or the Jump button. Take any car in the traffic for a minute. Your own waits at the kerb.`,
      ],
      [
        'Driving school',
        'Yoake Driving School in Roppongi has fifteen short tests in its own cars. A knocked cone costs a second, a wall ends it.',
      ],
      [
        'Going again',
        () => (touch ? 'In a test, tap Again. It starts over at once.' : `In a test, ${nameOf('recover')} starts it over at once.`),
      ],
      ['Night taxi', () => `From chapter 2 people wave at the kerb. Stop beside them and press ${nameOf('go')}, or tap the sign.`],
      ['Passengers', 'The line at the top says what they like. Please them for a tip. Eight of them come back.'],
      ...(touch ? [] : [['Long lists', 'Page Up and Page Down jump through events and places, Home and End go to the ends.']]),
      ['Barn finds', 'A rumour puts a circle on your map. Look for a lamp by a shutter, and stop beside it.'],
      ['By ear', 'Some nights an engine can be heard downtown, and nothing shows it. Go where it gets louder. Lift off to listen.'],
      ['Show sounds', 'Under Settings: a soft glow at the edge of the screen on the side that engine is on.'],
      ['Lucky cats', 'Thirty small cats 招き猫 wait about the city. In free roam, pull up slowly beside one and it is yours.'],
      ['The paw', 'A paw at the edge of the minimap means a cat is near. The full map marks those you have found.'],
      ['Restoring', 'Pay for each step in the garage. The finished car is one you cannot buy.'],
      ['Its story', 'Each car writes down its nights: in the garage and the car book. People at car meets have heard about them.'],
      ['Wear', 'Chips, scratches and odd panels are looks only. Repair them in the garage, or leave them.'],
      ['Stamp book', 'Sixty ink stamps for things done, under the pause menu. A finished page pays once.'],
      ['Turning pages', 'Move past the edge of a page, press Page Up or Page Down, or swipe across the paper.'],
    ],
  ],
];

/** kit: {stage, menu, camp(), state() for the lessons, sfx(name), startCampaign(), busy(), replay()} */
export function createLessons(kit) {
  let at = -1, // the lesson running, or -1
    notes = {},
    pause = 0,
    asked = false; // whether this drive has been offered the lessons
  const read = () => {
      try {
        return localStorage[KEY];
      } catch {}
    },
    write = v => {
      try {
        localStorage[KEY] = v;
      } catch {}
    };
  const title = mk('b'),
    count = mk('small'),
    key = mk('kbd'),
    text = mk('p'),
    fill = mk('i'),
    off = (label, f) =>
      mk('button', {
        type: 'button',
        textContent: label,
        onclick: e => {
          e.currentTarget.blur(); // the keys go back to the car
          f();
        },
      }),
    card = mk(
      'div',
      { id: 'lesson', role: 'status', hidden: true },
      mk('div', { className: 'top' }, title, count),
      key,
      text,
      mk('div', { className: 'gauge' }, fill),
      mk(
        'div',
        { className: 'row' },
        off('Skip this', () => next()),
        off('End lessons', () => end()),
      ),
    );
  kit.stage.append(card);
  function draw() {
    const q = LESSONS[at];
    if (!q) return;
    title.textContent = q.title;
    count.textContent = `${at + 1} of ${LESSONS.length}`;
    key.textContent = word(q.key);
    text.textContent = q.text;
    fill.style.width = '0';
    card.classList.remove('good');
  }
  function next() {
    at++;
    notes = {};
    pause = 0;
    const c = kit.state();
    while (LESSONS[at]?.skip?.(c)) at++;
    if (at >= LESSONS.length) return end();
    write(String(at));
    draw();
  }
  function end() {
    at = -1;
    card.hidden = true;
    write('done');
  }
  const api = {
    get running() {
      return at;
    },
    /** Whether there is anything left to teach */
    get due() {
      return read() !== 'done';
    },
    /** First campaign drive, or carrying on where the player stopped. True when there is something to teach. */
    offer() {
      asked = true;
      const v = read();
      if (v === 'done') return false;
      at = Math.max(-1, Math.min(LESSONS.length - 1, parseInt(v ?? '0', 10) || 0) - 1);
      next();
      return at >= 0;
    },
    restart() {
      write('0');
      if (kit.driving()) api.offer();
    },
    stop() {
      asked = false;
      at = -1;
      card.hidden = true;
    },
    /** Every frame of the campaign */
    update(dt) {
      if (at < 0 && asked) return;
      const c = kit.state();
      if (at < 0 && (!c.roam || !api.offer())) return;
      const q = LESSONS[at],
        on = c.roam || (q.key === 'go' && c.racing);
      card.hidden = !on;
      if (!on) return;
      if (pause > 0) {
        if ((pause -= dt) <= 0) next();
        return;
      }
      const k = Math.max(0, Math.min(1, q.done(c, notes, dt) || 0));
      fill.style.width = Math.round(k * 100) + '%';
      if (k >= 1) {
        pause = 1.1;
        card.classList.add('good');
        text.textContent = at === LESSONS.length - 1 ? 'That is everything. Have a good night.' : 'Nice.';
        kit.sfx('skill');
      }
    },
  };

  // ---------------------------------------------------------------- how to play
  const list = mk('dl'),
    tabs = mk('div', { className: 'row tabs', role: 'group', ariaLabel: 'Subjects' }),
    win = mk(
      'dialog',
      { id: 'howto', className: 'window', ariaLabel: 'How to play' },
      mk('h2', {}, 'How to play', mk('small', { lang: 'ja', textContent: '教習' })),
      tabs,
      list,
      mk(
        'div',
        { className: 'row end' },
        mk('button', {
          type: 'button',
          className: 'main',
          id: 'learn',
          textContent: 'Start the lessons',
          onclick: () => {
            win.close();
            write('0');
            kit.driving() ? (kit.resume(), api.offer()) : kit.startCampaign();
          },
        }),
        mk('button', {
          type: 'button',
          id: 'moves',
          textContent: 'Skill moves',
          onclick: () => {
            win.close();
            kit.floor();
          },
        }),
        mk('button', {
          type: 'button',
          id: 'again',
          textContent: 'Watch the start-up',
          onclick: () => {
            win.close();
            kit.replay();
          },
        }),
        mk('button', { type: 'button', textContent: 'Close', onclick: () => win.close() }),
      ),
    );
  document.body.append(win);
  addEventListener('keys-changed', () => {
    if (at >= 0 && LESSONS[at]) key.textContent = word(LESSONS[at].key);
  });
  function page(i) {
    [...tabs.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    list.replaceChildren(
      ...GUIDE[i][1].map(([a, b]) =>
        mk('div', {}, mk('dt', { textContent: a }), mk('dd', { textContent: typeof b === 'function' ? b() : b })),
      ),
    );
  }
  tabs.append(...GUIDE.map(([t], i) => mk('button', { type: 'button', textContent: t, onclick: () => page(i) })));
  // keys pressed in the window never reach the car or the menus
  for (const n of ['keydown', 'keyup'])
    addEventListener(
      n,
      e => {
        if (win.open) e.stopImmediatePropagation();
      },
      true,
    );
  api.open = () => {
    page(0);
    win.querySelector('#again').hidden = kit.busy();
    win.querySelector('#moves').hidden = !kit.driving(); // the skill floor is in the campaign
    win.showModal();
  };
  return api;
}
