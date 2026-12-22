// Highway battles: flash your lights at a rival in free roam and race from where you are. Rules only: campaign.js moves the cars and draws them.

/** C is the Campaign. One battle at a time, on the loop only. */
export class Battles {
  constructor(C) {
    this.C = C;
    this.now = null; // the battle being lined up or driven
  }
  get on() {
    return !!this.now;
  }
  /** Start a battle against this rival from where the player is, in free roam on the loop. stake: yen for winning, or nothing for the usual amount. Returns true if it began. */
  challenge(rivalId, stake) {
    return false;
  }
}
