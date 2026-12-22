import { fin, pad } from './kit.js';
export function weight(m, level) { fin(m, 'alloy'); pad(m, 0, 0.1, 0, 0.3, 0.2 + level * 0.05, 0.3); }
export function aero(m, level) { fin(m, 'alloy'); pad(m, 0, 0.1, 0, 0.3, 0.2 + level * 0.05, 0.3); }
