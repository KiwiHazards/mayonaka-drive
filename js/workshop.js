// Night Owl Tuning from the inside: the room the garage screens are seen in, its lamps, its camera and the stand a part is shown on.
import { THREE, U, NL, V3 } from './kit.js';
import { piece } from './parts3d.js';
import { SHOPS } from './career.js';

export class Workshop {
  constructor(C) {
    this.C = C; // the Campaign; C.E is what main.js lends (see makeCampaign)
    this.on = false;
    this.what = 'car';
    this.level = 0;
  }
  /** Behind a fade or on the first frame of a garage screen: put the car in the room and show it. main.js has already left the road */
  enter() {
    const C = this.C;
    C.put(0, 448, -5.4, 0);
    this.on = false; // the real room sets this to true: then main.js uses aim, lamps and roads below
  }
  leave() {
    this.on = false;
  }
  /** What the screen is about: 'car', a part id (with the level to show), 'paint', 'wheels', 'wing', 'glow', 'gauges' or 'setup' */
  focus(what, level = 0) {
    this.what = what;
    this.level = level;
  }
  /** After the car camera has had its say: w, h are the stage in CSS pixels */
  aim(cam, dt, w, h) {}
  /** The dozen lamps nearest the camera */
  lamps() {}
  /** Floors that mirror */
  get roads() {
    return [];
  }
}
