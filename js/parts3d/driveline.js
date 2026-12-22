import { fin, pad } from './kit.js';
export function gearbox(m, level) { fin(m, 'alloy'); pad(m, 0, 0.1, 0, 0.3, 0.2 + level * 0.05, 0.3); }
export function tyres(m, level) { fin(m, 'alloy'); pad(m, 0, 0.1, 0, 0.3, 0.2 + level * 0.05, 0.3); }
