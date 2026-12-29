// Whether this copy of the game can take a stored save without losing anything of it. Tested by tools/reads.mjs.
import { Career } from './career.js';
import { keeps } from './sync.js';

/** Nothing in it that this copy of the game would drop or cut down: else it comes from a newer one and is left alone */
export const reads = o => {
  const raw = JSON.parse(JSON.stringify(o));
  delete raw.name;
  delete raw.at;
  // a race left open is settled on loading, which changes cars and money of its own accord
  if (raw.slip) delete raw.slip.stake;
  if (raw.cup) (delete raw.cup.live, delete raw.cup.left);
  const got = new Career(JSON.parse(JSON.stringify(raw))).toJSON();
  delete raw.slip;
  return keeps(raw, got);
};
