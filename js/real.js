// Real handling (実走), a house rule (js/rules.js): what the tyres, brakes and the car's weight do beyond js/drive.js. Off, nothing here
// is asked and the physics are bit for bit what they were. Pure numbers, no DOM and no scene: runs in Node too.
// `camp.real` holds one Real. js/campaign.js hangs it on the player's own body as `body.real` around the step, and null when the rule is off or the
// car is borrowed. Every number that changes the drive is in KEPT, for the tape of js/rewind.js.

/** The numbers of a Real that Rewind keeps */
export const KEPT = [];

export class Real {
  constructor() {
    this.abs = this.tc = true;
    this.reset();
  }
  /** A car that has stood: cold tyres, cold brakes */
  reset() {}
  /** What the driver has chosen: 'both', 'abs' or 'none' */
  aids(set) {
    this.abs = set !== 'none';
    this.tc = set === 'both';
  }
}
