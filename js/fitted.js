// What bought parts change on the car itself: lips, skirts, brakes behind the wheels, a bottle in the back. Looks only: no physics, no hitbox.
/**
 * Called once for each car built (js/fleet.js). kit: {group, body, skin, S (its Shell), specs, wheels, coarse (a rival, seen from outside)}.
 * Returns setParts(parts): parts as in a save, {engine: 0 to 3, ...}. {} must leave the car exactly as it was built.
 */
export function fitted(id, kit) {
  return () => {};
}
