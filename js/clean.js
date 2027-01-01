// What counts as a knock, one rule for all that wants to be driven clean: clean kilometres, tonight's list, the fan club, dares, favours of
// the crew, invitations and, on the open road, the skill chain. Softer than KNOCK is a brush and never counts. Pure (Node too).
// The skills of the tree "Clean" (js/skills.js) move the line: `brush`, `slip` and `spare` of js/perks.js.
export const KNOCK = 3.5, // m/s at which a wall or a car is met, about 12 km/h. From here on it also sounds like a hit (js/campaign.js `crash`)
  AGAIN = 0.8, // seconds in which one knock counts once: a hard one meets the wall in several steps
  BACK = 1, // km a knock takes off a clean drive
  LOSE = 0.3; // the share of a clean dare it takes

export class Knocks {
  left = 0; // until the next one counts. On Rewind's tape
  step(dt) {
    if (this.left > 0) this.left = Math.max(0, this.left - dt);
  }
  /** v: m/s, more: js/perks.js `brush`. True when this is a new knock */
  hit(v, more = 0) {
    if (v < KNOCK * (1 + more) || this.left > 0) return false;
    this.left = AGAIN;
    return true;
  }
}
/** km (or metres) left of a clean drive after a knock that takes `most`. slip: js/perks.js, 0 to -1 */
export const after = (n, slip = 0, most = BACK) => Math.max(0, +((n || 0) - most * (1 + slip)).toFixed(3));
