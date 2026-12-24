// The last train's railway (js/train.js): a raised track beside the three ring roads, its stations, its portals at the road tunnels
// and the train itself, seven cars of one mesh. Shown only while a line is raced, built the first time, never in casual mode.
// PLAN is where the line runs: found by surveying the districts (tools/page/train.js PART=plan), and checked the whole way against
// every triangle of them (PART=check). After a change to a district, run check; if it fails, run plan and paste.
import { THREE, Mesher, Chunks, Atlas, nightMaterial, glowMaterial } from '../kit.js';
import { TUN } from '../road.js';

export const STATIONS = {
  hoshimi: { di: 0, s: 1400, name: 'Hoshimizaka', jp: '星見坂' },
  tsukikage: { di: 1, s: 900, name: 'Tsukikagebashi', jp: '月影橋' },
  asanagi: { di: 1, s: 1800, name: 'Asanagi', jp: '朝凪' },
  shioiri: { di: 2, s: 700, name: 'Shioiri', jp: '汐入' },
  todai: { di: 2, s: 1500, name: 'Todaimae', jp: '灯台前' },
};
/** Where the platforms are in each district */
export const STOPS = [0, 1, 2].map(di =>
  Object.values(STATIONS)
    .filter(q => q.di === di)
    .map(q => q.s),
);
export const PLATFORM = [56, 24, 4.9]; // metres before the station's line, past it, and from the middle of the track to its back
export const CARS = 7,
  LENGTH = 16,
  PITCH = 16.6;

/** Per district: from, step (m), way [lat, train floor y, ...], columns [s] */
export const PLAN = [
  {
    from: 302,
    step: 4,
    way: [
      2.5, 12.2, 2.5, 11.9, 2.5, 11.5, 2.5, 11, 2.5, 10.6, 2.5, 10.3, 2.5, 10.1, 2.5, 10, 2.5, 10, 2.5, 10, 2.5, 10, 2.5, 10.1, 2.5, 10,
      2.5, 10.5, 2.5, 10, 2.5, 9.5, 2.5, 9, 2.5, 8.6, 2.5, 8.3, 2.5, 8.1, 2.5, 8, 2.5, 8, 2.5, 8, 2.5, 8, 2.5, 8.1, 2.5, 8.3, 2.5, 8.6, 2.5,
      9, 2.5, 9.5, 2.5, 10, 2.5, 10.5, 2.5, 10, 2.5, 9.5, 2.5, 9, 2.5, 8.6, 2.5, 8.3, 2.5, 8.1, 2.5, 8, 2.5, 8, 2.5, 8, 2.5, 8, 2.5, 8.1,
      2.5, 8.3, 2.5, 8.6, 2.4, 9, 2.5, 9.5, 2, 10, 2.5, 9.5, 2.4, 9, 2.5, 8.6, 2.5, 8.3, 2.5, 8.1, 2.5, 8, 2.5, 8, 2.5, 8, 2.5, 8, 2.5, 8.1,
      2.5, 8.3, 2.5, 8.6, 2.5, 9, 2.5, 9.5, 2.5, 10, 2.5, 10.5, 2.5, 10, 2.5, 9.5, 2.5, 9, 2.5, 8.6, 2.5, 8.3, 2.5, 8.1, 2.5, 8, 2.5, 8,
      2.5, 8, 2.5, 8, 2.5, 8, 2.5, 8.1, 2.5, 8.3, 2.5, 8.6, 2.5, 9, 2.5, 9.5, 2.5, 10, 2.5, 9.5, 2.8, 9, 2.9, 8.6, 3, 8.3, 3, 8.1, 3, 8, 3,
      8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8.1, 3, 8.3, 3, 8.6,
      3, 9, 3, 9.5, 3, 10, 3, 10.4, 3, 10.7, 3, 10.9, 3, 11, 3, 11, 3, 10.9, 3, 10.7, 3, 10.4, 3, 10, 3, 9.5, 3, 9, 3, 8.6, 3, 8.3, 3, 8.1,
      3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3,
      8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8,
      3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3,
      8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8,
      3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 7.9,
      3, 7.8, 3, 7.7, 3, 7.6, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3,
      7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.6,
      3, 7.6, 3, 7.6, 3, 7.6, 3, 7.6, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3,
      7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5,
      3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3, 7.5, 3,
      7.5, 3, 7.5, 3, 7.5, 3, 7.6, 3, 7.8, 2.9, 8, 3, 8.5, 2.5, 8.5, 3, 8, 2.9, 8.1, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8,
      3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3,
      8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8,
      3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8, 3, 8.1, 3, 8.3, 3, 8.6, 3, 9, 3, 9.5, 3, 10, 3, 10.5, 3, 11, 3,
      11.5, 3, 11.9, 3, 12.2,
    ],
    columns: [],
    frames: [
      662, 698, 742, 778, 866, 930, 966, 1002, 1042, 1078, 1114, 1162, 1206, 1254, 1322, 1430, 1478, 1522, 1558, 1594, 1642, 1682, 1718,
      1770, 1822, 1858, 1910,
    ],
  },
  {
    from: 302,
    step: 4,
    way: [
      -10.5, 12.2, -10.5, 11.9, -10.5, 11.5, -10.5, 11, -11.5, 10.5, -11.6, 10, -11.9, 9.5, -12, 9, -12, 8.5, -12, 8, -12, 7.5, -12, 7, -12,
      6.5, -12, 6, -12, 5.5, -12, 5.1, -12, 4.8, -12, 4.6, -12, 4.5, -12, 4.5, -12, 4.5, -12, 4.4, -12, 4.2, -12, 3.9, -12, 3.6, -12, 3.3,
      -12, 3.1, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12,
      3, -12, 3, -12, 3, -12.2, 3, -12.6, 3, -13.2, 2.9, -14, 2.7, -15, 2.5, -16, 2, -17, 2, -18, 2, -16.6, 2, -16, 2, -15, 2, -14, 2,
      -13.2, 2, -12.6, 2, -12.1, 2, -11.8, 2, -11.7, 2, -11.6, 2, -11.5, 2, -11.5, 2, -11.5, 2, -11.5, 2, -11.5, 2, -11.5, 2, -11.4, 2,
      -11.3, 2, -11.2, 2, -11.1, 2.1, -11, 2.3, -11, 2.6, -11, 3, -11, 3.5, -11, 3.9, -11, 4.2, -11, 4.4, -11, 4.5, -11, 4.5, -10.8, 4.6,
      -11, 4.5, -10, 5, -10, 5.5, -10.8, 4.8, -11.2, 4.5, -11.6, 4, -11.8, 3.6, -12, 3.3, -12, 3.1, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3,
      -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12,
      3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3,
      -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3.1, -12, 3.3, -12, 3.6, -12, 4, -12, 4.5, -12, 5, -12, 5.5, -12, 6, -12, 6.4,
      -12, 6.6, -12, 6.6, -12, 6.4, -12, 6, -12, 5.5, -12, 5, -12, 4.5, -12, 4, -12, 3.6, -11.8, 3.3, -11.6, 3.1, -11.4, 3, -11.2, 3, -11,
      3, -11, 3, -11, 3, -10.9, 3, -11, 3, -10.5, 3, -11.5, 3, -11.6, 3, -11.9, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3,
      -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12,
      3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3,
      -12, 3.0, -12, 2.91, -12, 2.83, -12, 2.74, -12, 2.66, -12, 2.57, -12, 2.49, -11.9, 2.4, -11.8, 2.4, -11.7, 2.4, -11.6, 2.4, -11.5,
      2.4, -11.4, 2.4, -11.4, 2.4, -11.4, 2.4, -11.4, 2.4, -11.4, 2.4, -11.91, 2.4, -12.94, 2.4, -13.97, 2.4, -15.0, 2.4, -15.0, 2.4, -15.0,
      2.4, -14.12, 2.4, -12.36, 2.4, -10.6, 2.4, -10.55, 2.4, -10.5, 2.4, -10.45, 2.68, -10.4, 3.25, -10.4, 3.81, -10.4, 4.37, -10.4, 4.94,
      -10.4, 5.5, -10.4, 6, -10.4, 6.5, -10.4, 7, -10.4, 7.5, -10.4, 8, -10.4, 8.5, -10.4, 9, -10.4, 9.5, -10.4, 10, -10.4, 10.5, -10.4, 11,
      -10.4, 10.5, -10.4, 10.6, -10.4, 10.5, -10.4, 10.5, -10.4, 10.5, -10.4, 10.5, -10.4, 10.5, -10.42, 10.5, -10.43, 10.5, -10.45, 10.5,
      -10.47, 10.5, -10.48, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5,
      -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.5, -10.5, 10.4, -10.5, 10.2,
      -10.5, 9.9, -10.5, 9.5, -10.5, 9.1, -10.5, 8.8, -10.5, 8.6, -10.5, 8.5, -10.5, 8.5, -10.5, 8.5, -10.5, 8.4, -10.5, 8.2, -10.5, 7.9,
      -10.5, 7.5, -10.5, 7, -10.5, 6.5, -10.5, 6.1, -10.5, 5.8, -10.5, 5.6, -10.5, 5.5, -10.5, 5.5, -10.5, 5.5, -10.5, 5.5, -10.3, 5.5,
      -10.5, 5.5, -9.5, 5.5, -10.5, 5.5, -10.8, 5.5, -11.3, 5.5, -11.6, 5.5, -11.8, 5.5, -12, 5.5, -12, 5.5, -12, 5.5, -12, 5.5, -12, 5.5,
      -12, 5.4, -12, 5.2, -12, 4.9, -12, 4.5, -12, 4, -12, 3.5, -12, 3, -12, 2.6, -12, 2.3, -12, 2.1, -12, 2, -12, 2, -12, 2, -12, 2, -12.2,
      2, -12.6, 2, -13.2, 2, -14, 2, -15, 2, -16, 2, -17, 2, -18, 2, -19, 2, -18, 2, -17, 2, -16, 2, -15, 2, -14, 2, -13.2, 2, -12.6, 2,
      -12.2, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12,
      2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2, -12, 2,
      -12, 2, -12, 2, -12, 2, -12, 2, -12, 2.1, -12, 2.3, -11.8, 2.5, -11.6, 2.7, -11.4, 2.9, -11.2, 3, -11, 3, -11, 3, -11.2, 3, -11.4, 3,
      -11.6, 3, -11.8, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3,
      -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12,
      3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -11.9, 3, -11.8, 3, -11.7, 3, -11.6, 3, -11.5, 3,
      -11.5, 3, -11.5, 3, -11.5, 3, -11.5, 3, -11.5, 3, -11.5, 3, -11.5, 3, -11.4, 3.1, -11.1, 3.2, -11, 3.5, -10, 3.5, -11, 3.5, -10.8,
      3.3, -11.2, 3.2, -11.4, 3.1, -11.6, 3, -11.8, 3, -11.64, 3, -11.48, 3, -11.32, 3, -11.16, 3, -11.0, 3, -11.0, 3, -11.0, 3, -11.0, 3,
      -11.0, 3, -11.0, 3, -11.1, 3, -11.2, 3, -11.3, 3, -11.4, 3, -11.5, 3, -11.5, 3, -11.5, 3, -11.5, 3, -11.5, 3, -11.5, 3, -11.5, 3,
      -11.5, 3,
    ],
    columns: [
      310, 334, 358, 382, 406, 430, 454, 478, 514, 538, 562, 586, 618, 642, 666, 690, 714, 738, 762, 786, 810, 834, 858, 882, 906, 930, 954,
      978, 1002, 1026, 1050, 1074, 1098, 1122, 1354, 1378, 1402, 1430, 1454, 1478, 1502, 1526, 1550, 1574, 1598, 1622, 1646, 1670, 1694,
      1718, 1742, 1766, 1790, 1814, 1838, 1862, 1886, 1910, 1934, 1958, 1982, 2006, 2030, 2054, 2078, 2102, 2126, 2150, 2174, 2198,
    ],
  },
  {
    from: 302,
    step: 4,
    way: [
      -12.5, 12.2, -12.5, 11.9, -12.5, 11.5, -12.5, 11, -12.5, 10.5, -12.5, 10, -12.5, 9.5, -12.5, 9, -12.5, 8.5, -12.5, 8, -12.5, 7.5,
      -12.5, 7, -12.5, 6.5, -12.5, 6, -12.5, 5.5, -12.5, 5, -12.5, 4.5, -12.5, 4.1, -12.5, 3.8, -12.5, 3.6, -12.5, 3.5, -12.5, 3.5, -12.5,
      3.5, -12.5, 3.5, -12.5, 3.5, -12.5, 3.5, -12.5, 3.5, -12.5, 3.5, -12.5, 3.5, -12.5, 3.5, -12.5, 3.5, -12.5, 3.5, -12.4, 3.5, -12.3,
      3.5, -12.2, 3.5, -12.1, 3.5, -12, 3.5, -12, 3.5, -12, 3.5, -12, 3.5, -12, 3.5, -12, 3.5, -12, 3.5, -12, 3.5, -12, 3.5, -12, 3.5, -12,
      3.5, -12, 3.5, -12, 3.5, -12, 3.6, -12, 3.8, -12, 4.1, -12, 4.4, -12, 4.7, -12, 4.9, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5,
      -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12,
      5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5,
      -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 5, -12, 4.9, -12, 4.8, -12, 4.7, -12, 4.5, -12, 4.3, -12, 4.1,
      -12, 3.8, -12, 3.5, -12, 3.3, -12, 3.1, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12, 3, -12.1, 3, -12.2, 3, -12.3, 3, -12.4,
      3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3, -12.5, 3,
      -12.5, 3, -12.6, 3, -12.9, 2.9, -13, 3, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14,
      2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5, -14, 2.5,
      -14, 2.5, -14, 2.5, -14.2, 2.5, -14.6, 2.5, -15.2, 2.5, -16, 2.5, -17, 2.5, -17, 2.5, -15.8, 2.5, -15, 2.5, -14.2, 2.5, -13.6, 2.5,
      -13.2, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5,
      -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13,
      2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5,
      -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13,
      2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5,
      -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13,
      2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5,
      -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13,
      2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5,
      -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13, 2.5, -13.2, 2.5, -13.6, 2.5, -14.2,
      2.5, -15, 2.5, -16, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -16, 2.5, -15.6, 2.5, -15.2, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15,
      2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5,
      -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15, 2.5, -15,
      2.5, -15, 2.5, -15.2, 2.5, -15.6, 2.5, -16, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.6, -17, 2.7, -17.1, 2.8, -17.2, 2.9,
      -17.3, 3, -17.4, 2.9, -17.5, 2.8, -17.5, 2.7, -17.5, 2.6, -17.5, 2.5, -17.5, 2.5, -17.4, 2.5, -17.3, 2.5, -17.2, 2.5, -17.1, 2.5, -17,
      2.6, -17, 2.6, -17, 2.6, -17, 2.6, -17, 2.6, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.6, -17, 2.7, -17.1, 2.8, -17.2, 2.9, -17.3, 3,
      -17.4, 2.9, -17.5, 2.8, -17.5, 2.7, -17.5, 2.6, -17.5, 2.5, -17.4, 2.5, -17.3, 2.5, -17.2, 2.5, -17.1, 2.5, -17, 2.5, -17, 2.5, -17,
      2.5, -17, 2.5, -17, 2.6, -17, 2.7, -17, 2.7, -17, 2.7, -17, 2.7, -17, 2.6, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5,
      -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17,
      2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.6, -17, 2.7, -17.1, 2.7, -17, 3, -17.5, 2.5, -17, 2.5, -17.1, 2.6, -17, 2.6, -17,
      2.6, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.5, -17, 2.6, -17, 2.7, -17, 2.7, -17, 2.7, -17, 2.7, -17, 2.6, -17, 2.5,
      -17, 2.5, -17, 2.6, -17, 2.6, -17, 2.6, -17, 2.6, -17, 2.6, -17, 2.5, -17, 2.5, -17, 2.6, -17, 2.7, -17, 2.8, -17, 2.9, -17, 3, -17,
      3, -17, 3, -17, 3, -17, 3, -17, 2.9, -17, 2.8, -17, 2.5, -17, 2.5, -16, 2.5, -15.6, 3.1, -15.2, 3.4, -15, 3.8, -15, 4.1, -15, 4.4,
      -15, 4.7, -15, 5.1, -15, 5.5, -15, 6, -15, 6.5, -15, 7, -15, 7.5, -15, 8, -15, 8.5, -15, 9, -15, 9.5, -15, 10, -15, 10.5, -15, 11,
      -15, 11.5, -15, 11.9, -15, 12.2,
    ],
    columns: [
      366, 390, 414, 438, 462, 486, 510, 834, 858, 882, 906, 930, 954, 978, 1002, 1026, 1050, 1074, 1098, 1122, 1146, 1170, 1194, 1218,
      1242, 1266, 1290, 1314, 1338, 1362, 1386, 1410, 1434, 1458, 1482, 1506, 1530, 1554, 1578, 1602, 1626, 1650, 1674, 1698, 1722, 1746,
      1770, 1794, 1818, 1842, 1866, 1890, 1914, 1938, 1962, 1986, 2010, 2034, 2058, 2082, 2106, 2130, 2154, 2178,
    ],
  },
];

/** [lat, floor height] of the line at s of district di */
export function at(di, s) {
  const p = PLAN[di],
    n = p.way.length / 2 - 1,
    u = Math.max(0, Math.min(n, (s - p.from) / p.step)),
    i = Math.min(n - 1, Math.floor(u)),
    f = u - i,
    w = p.way;
  return [w[i * 2] + (w[i * 2 + 2] - w[i * 2]) * f, w[i * 2 + 1] + (w[i * 2 + 3] - w[i * 2 + 1]) * f];
}

// ---------------------------------------------------------------- paint
const WARM = '#ffd9a0',
  GREEN = '#2a8a58',
  SILVER = '#a6acbc';

function paint() {
  const atlas = new Atlas(1024, { bold: true });
  let seed = 41;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** A run of lit windows, w metres, with people in it */
  const windows = w =>
    atlas.draw(Math.round(w * 40), 48, (g, W, H) => {
      const box = (c, x, y, a, b) => {
        g.fillStyle = c;
        g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
      };
      box('#1a1822', 0, 0, W, H);
      const n = Math.max(1, Math.round(w / 1.25)),
        one = (W - 4) / n;
      for (let i = 0; i < n; i++) {
        const x = 2 + i * one + 2,
          a = one - 4;
        box('#ffe2ae', x, 3, a, H - 6);
        box('#fff6dc', x, 3, a, 8);
        box('#d8a878', x, H - 12, a, 9); // the seat backs across the aisle
        box('#8a5a58', x, H - 11, a, 2);
        box('#c8b090', x, 12, a, 1); // the rack
        for (let k = 3; k < a - 3; k += 9) {
          box('#8a7060', x + k, 12, 1, 6);
          box('#8a7060', x + k - 1, 18, 3, 3); // straps
        }
      }
      // late travellers: asleep, reading, standing at a strap
      for (let x = 8; x < W - 14; x += 14 + r() * 26) {
        const k = r(),
          coat = ['#3a3458', '#5a3440', '#2c4a50', '#4a4038', '#202a44'][(r() * 5) | 0],
          top = k < 0.3 ? 12 : 22 + (k > 0.75 ? 4 : 0),
          lean = k > 0.75 ? 3 : 0;
        box(coat, x - 2, top + 8, 13, H - 3 - top - 8);
        box('#c88a68', x + 1 + lean, top + 1, 7, 8);
        box('#1c141c', x + 1 + lean, top, 7, 3 + (k > 0.5 ? 2 : 0));
        if (k > 0.3 && k < 0.5) box('#e8e4d8', x + 6, top + 14, 6, 7); // a newspaper
      }
    });
  const board = (jp, en, w, h, ink = '#1c2038', ground = '#f4efe0') =>
    atlas.draw(w, h, g => {
      g.fillStyle = ground;
      g.fillRect(0, 0, w, h);
      g.fillStyle = GREEN;
      g.fillRect(0, h - 5, w, 5);
      const big = document.createElement('canvas');
      big.width = Atlas.measure(jp, 16) + 2;
      big.height = 18;
      const b = big.getContext('2d');
      Atlas.text(b, jp, 0, 0, ink, 16);
      Atlas.text(b, jp, 1, 0, ink, 16);
      const k = Math.min(2, (w - 6) / big.width);
      g.imageSmoothingEnabled = false;
      g.drawImage(big, Math.round((w - big.width * k) / 2), 2, big.width * k, big.height * k);
      Atlas.text(g, en, Math.round((w - Atlas.measure(en, 12)) / 2), h - 19, ink, 12);
    });
  return {
    atlas,
    long: windows(3.6),
    short: windows(2.15),
    door: windows(0.5),
    inside: atlas.draw(52, 80, g => {
      g.fillStyle = '#ffe6b8';
      g.fillRect(0, 0, 52, 80);
      g.fillStyle = '#c89870';
      g.fillRect(0, 62, 52, 18);
      g.fillStyle = '#8a8690';
      g.fillRect(25, 4, 3, 60); // the pole inside the door
    }),
    dest: board('終電', 'Last train', 80, 40, '#ffd070', '#14101c'),
    names: Object.fromEntries(Object.entries(STATIONS).map(([id, q]) => [id, board(q.jp, q.name, 112, 52)])),
  };
}

// ---------------------------------------------------------------- the train
function trainMeshes(P, mat, glow) {
  const car = new Mesher(),
    L = LENGTH / 2,
    X = 1.35;
  /** A flat piece of the car's side, facing outward */
  const side = (sd, y0, y1, z0, z1, x = X) => {
    const a = [sd * x, y0, sd > 0 ? z1 : z0],
      b = [sd * x, y0, sd > 0 ? z0 : z1];
    return [a, b, [b[0], y1, b[2]], [a[0], y1, a[2]]];
  };
  const skin = (sd, y0, y1, z0, z1) => car.quad(...side(sd, y0, y1, z0, z1)),
    pane = (sd, rect, y0, y1, z0, z1, emit, x) => car.set('#ffffff', emit, 0, 1).quad(...side(sd, y0, y1, z0, z1, x), rect.uv);
  const DOORS = [-4.9, 0, 4.9],
    BAYS = [
      [-7.95, -5.55, P.short],
      [-4.25, -0.65, P.long],
      [0.65, 4.25, P.long],
      [5.55, 7.95, P.short],
    ];
  for (const sd of [-1, 1]) {
    for (const [z0, z1, win] of BAYS) {
      car.set(SILVER, 0.05, 0.75);
      skin(sd, 0.6, 1.3, z0, z1);
      car.set(GREEN, 0.55, 0.4);
      skin(sd, 1.3, 1.62, z0, z1);
      car.set('#e8d8b0', 0.35, 0.4);
      skin(sd, 1.62, 1.72, z0, z1);
      car.set(SILVER, 0.05, 0.75);
      skin(sd, 1.72, 1.85, z0, z1);
      skin(sd, 3.0, 3.45, z0, z1);
      car.set('#2a2834', 0.05, 0.5);
      skin(sd, 1.85, 3.0, z0, z0 + 0.12);
      skin(sd, 1.85, 3.0, z1 - 0.12, z1);
      pane(sd, win, 1.85, 3.0, z0 + 0.12, z1 - 0.12, 1.25);
    }
    for (const z of DOORS) {
      pane(sd, P.inside, 0.95, 3.05, z - 0.65, z + 0.65, 1.5, X - 0.06); // the doorway, lit, behind the leaves
      car.set(SILVER, 0.05, 0.75);
      skin(sd, 0.6, 0.95, z - 0.65, z + 0.65);
      skin(sd, 3.05, 3.45, z - 0.65, z + 0.65);
      car.set('#ffb860', 2.2).box(sd * (X + 0.02), 3.12, z, 0.04, 0.09, 0.5, '');
    }
  }
  car.set('#7a7e8c', 0.04, 0.3).box(0, 3.45, 0, 2.45, 0.16, LENGTH - 0.3, 'd');
  car.set('#5a5e6c', 0.04);
  for (const z of [-4.5, 3.5]) car.box(0, 3.61, z, 1.7, 0.14, 2.6, 'd');
  car.set('#15131c', 0.02).box(0, 0.45, 0, 2.5, 0.16, LENGTH - 0.2, 't');
  for (const z of [-5.4, 5.4]) {
    car.set('#1b1922', 0.02).box(0, 0.12, z, 1.9, 0.4, 2.7, 't');
    for (const x of [-0.8, 0.8]) for (const dz of [-0.85, 0.85]) car.set('#4a4854', 0.04, 0.5).box(x, 0, z + dz, 0.16, 0.5, 0.62, '');
  }
  car.set('#232030', 0.04).box(0, 0.55, 0, 1.5, 0.5, 7, 't');
  for (const x of [-1.15, 1.15]) car.set('#ffcf90', 1.6).box(x, 0.4, 0, 0.14, 0.06, LENGTH - 1.2, 't'); // lamps under the floor
  for (const e of [-1, 1]) {
    const z = e * (L - 0.02);
    car.set('#8a90a0', 0.07, 0.4).quad([-e * X, 0.6, z], [e * X, 0.6, z], [e * X, 3.45, z], [-e * X, 3.45, z]);
    car.set('#201e28', 0.02).box(0, 0.8, e * (L + 0.18), 1.3, 2.4, 0.4, '');
  }

  // one leaf of a sliding door, placed twice in each doorway
  const leaf = new Mesher();
  leaf.set(SILVER, 0.12, 0.75).box(0, 0.95, 0, 0.05, 0.75, 0.64, '').box(0, 2.82, 0, 0.05, 0.23, 0.64, '');
  for (const z of [-0.27, 0.27]) leaf.box(0, 1.7, z, 0.05, 1.12, 0.1, '');
  leaf.set('#ffffff', 1.5, 0, 1);
  for (const sd of [-1, 1]) leaf.quad(...side(sd, 1.7, 2.82, -0.22, 0.22, 0.012), P.door.uv);
  leaf.set(GREEN, 0.55, 0.4).box(0, 1.3, 0, 0.066, 0.32, 0.645, '');

  // the soft light round a car: it spills from the window band down the side and onto the deck
  const halo = new Mesher();
  for (const sd of [-1, 1]) {
    const x = sd * (X + 0.12);
    halo.set(WARM, 0.2).quad([x, 0.1, -L], [x, 0.1, L], [x, 1.85, L], [x, 1.85, -L]);
    halo.set(WARM, 0.16).quad([x, 4.0, L], [x, 4.0, -L], [x, 3.0, -L], [x, 3.0, L]);
    halo.set(WARM, 0.09, 0, 1).quad([sd * 1.7, -1.6, -L - 1], [sd * 1.7, -1.6, L + 1], [sd * 1.7, 5.6, L + 1], [sd * 1.7, 5.6, -L - 1]);
    halo.set(WARM, 0.28).quad([sd * 2.6, 0.02, -L], [sd * 2.6, 0.02, L], [sd * 1.45, 0.02, L], [sd * 1.45, 0.02, -L]);
  }

  // the two ends of the train: a face with the board, white lamps in front and red behind
  const end = tail => {
    const m = new Mesher(),
      g = new Mesher(),
      z = -L - 0.42;
    m.set('#1d2030', 0.05, 0.8).box(0, 0.6, z + 0.22, 2.72, 2.95, 0.36, '');
    m.set(GREEN, 0.5, 0.4).box(0, 1.3, z + 0.02, 2.74, 0.32, 0.06, '');
    m.set('#8fa8c8', 0.18, 0.9).box(0, 1.9, z + 0.02, 2.3, 0.9, 0.04, '');
    m.set('#ffffff', 1.6, 0, 1).push(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, z - 0.04));
    m.sign(P.dest, 0, 2.86, 0, 1.2).pop();
    for (const x of [-0.85, 0.85]) {
      m.set(tail ? '#ff2a1c' : '#fff4d4', 7).box(x, 0.95, z, 0.4, 0.2, 0.08, '');
      g.set(tail ? '#ff2a1c' : '#fff0c8', tail ? 0.5 : 0.7, 0, 1);
      g.quad([x - 1, 0.05, z - 0.1], [x + 1, 0.05, z - 0.1], [x + 1, 2.05, z - 0.1], [x - 1, 2.05, z - 0.1]);
    }
    if (!tail) g.set('#fff0c8', 0.22).quad([-2.2, 0.03, z - 13], [2.2, 0.03, z - 13], [1.2, 0.03, z], [-1.2, 0.03, z]);
    const o = new THREE.Group(),
      a = m.mesh(mat),
      b = g.mesh(glow);
    b.renderOrder = 10;
    o.add(a, b);
    o.matrixAutoUpdate = false;
    return o;
  };

  const many = (mesher, material, n) => {
    const o = new THREE.InstancedMesh(mesher.build(), material, n);
    o.frustumCulled = false;
    return o;
  };
  const cars = many(car, mat, CARS),
    halos = many(halo, glow, CARS),
    doors = many(leaf, mat, CARS * 12),
    nose = end(false),
    tail = end(true);
  halos.renderOrder = 10;
  return { cars, halos, doors, nose, tail, DOORS };
}

// ---------------------------------------------------------------- the line of one district
function lineMeshes(di, path, mat, glow) {
  const solid = new Chunks(160),
    light = new Chunks(240),
    from = TUN - 2,
    to = path.len - TUN + 2,
    V = new THREE.Vector3(),
    I = new THREE.Matrix4(),
    point = (s, dl, dy) => {
      const [l, y] = at(di, s);
      path.pos(s, l + dl, y + dy, V);
      return [V.x, V.y, V.z];
    };
  /** A strip from s to e between two points [lat offset, height] of the cross section; the order decides the side it is seen from */
  const strip = (m, s, e, a, b) => m.quad(point(s, ...a), point(e, ...a), point(e, ...b), point(s, ...b));
  for (let s = from, i = 0; s < to; s += 4, i++) {
    const e = Math.min(to, s + 4),
      m = solid.at(s).at(I),
      g = light.at(s).at(I),
      over = at(di, s)[0] > -8; // over the road the deck is open, so that the train is seen from below
    if (over) {
      m.set('#4a4458', 0.14);
      for (const x of [-0.8, 0.8]) strip(m, s, e, [x + 0.1, -0.2], [x - 0.1, -0.2]);
      m.set('#2f5c50', 0.3);
      strip(m, s, s + 0.4, [1.6, -0.2], [-1.6, -0.2]); // a tie
    } else {
      m.set('#3c3848', 0.03);
      strip(m, s, e, [-1.6, -0.03], [1.6, -0.03]); // the bed
      m.set('#35303e', 0.02);
      strip(m, s, e, [1.2, -0.52], [-1.2, -0.52]); // underneath
      strip(m, s, e, [-1.6, -0.3], [-1.2, -0.52]);
      strip(m, s, e, [1.2, -0.52], [1.6, -0.3]);
    }
    m.set('#c8ccd8', 0.16, 0.8);
    for (const x of [-0.8, 0.8]) strip(m, s, e, [x - 0.06, 0.02], [x + 0.06, 0.02]);
    for (const sd of [-1, 1]) {
      const x = sd * 1.6,
        face = (y0, y1) => (sd > 0 ? strip(m, s, e, [x, y0], [x, y1]) : strip(m, s, e, [x, y1], [x, y0]));
      m.set('#2f5c50', 0.14, 0.4);
      face(-0.3, 0.16);
      m.set('#d8c8a0', 0.45);
      face(0.16, 0.24);
    }
    // small lamps along the girder, on the road's side: they are what shows how fast you are going
    if (i % 3 === 0) {
      const q = point(s, 1.64, -0.1);
      m.set('#ffb860', 5).box(q[0], q[1], q[2], 0.16, 0.14, 0.16, '');
      g.set('#ff9a40', 0.3, 0, 1);
      strip(g, s, Math.min(to, s + 3), [1.7, -0.8], [1.7, 0.55]);
    }
    g.set('#70ffd0', 0.07);
    strip(g, s, e, [1.66, -1.2], [1.66, -0.3]);
  }
  for (const s of PLAN[di].columns) {
    const [l, y] = at(di, s),
      m = solid.at(s).at(path.frame(s, l));
    m.set('#565064', 0.04).box(0, -14, 0, 0.9, 14 + y - 0.8, 0.9, 't');
    m.set('#6a6478', 0.05).box(0, y - 0.8, 0, 2.6, 0.3, 1.2, '');
  }
  // frames across the road, from kerb to kerb, that carry it
  for (const s of PLAN[di].frames || []) {
    const [l, y] = at(di, s),
      m = solid.at(s).at(path.frame(s, 0));
    for (const x of [-8.05, 8.05]) m.set('#565064', 0.08).box(x, 0, 0, 0.34, y - 0.55, 0.34, '');
    m.set('#2f5c50', 0.2).box(0, y - 0.95, 0, 16.4, 0.36, 0.36, '');
    m.set('#ffb860', 4).box(l, y - 1.04, 0, 1.6, 0.08, 0.2, '');
  }
  // where the line goes into its own tunnel, beside the road's
  for (const [s, yaw] of [
    [TUN + 1, 0],
    [path.len - TUN - 1, Math.PI],
  ]) {
    const [l, y] = at(di, s),
      m = solid.at(s).at(path.frame(s, l, y, yaw));
    m.set('#514b5e', 0.05).box(-2.35, -0.9, 0, 0.7, 5.6, 1.2, '').box(2.35, -0.9, 0, 0.7, 5.6, 1.2, '').box(0, 4.1, 0, 5.4, 0.7, 1.2, '');
    m.set('#050408').quad([-2, -0.5, -0.5], [2, -0.5, -0.5], [2, 4.1, -0.5], [-2, 4.1, -0.5]);
    m.set('#ffb050', 3).box(0, 4.18, 0.62, 3.6, 0.1, 0.06, '');
  }
  const group = new THREE.Group();
  solid.addTo(group, mat);
  light.addTo(group, glow, 10);
  return group;
}

/** A person on the platform, facing local +z */
function figure(m, x, y, z, coat, wave = false) {
  m.set('#1c1824', 0.05)
    .box(x - 0.11, y, z, 0.15, 0.82, 0.18, 'd')
    .box(x + 0.11, y, z, 0.15, 0.82, 0.18, 'd');
  m.set(coat, 0.4).box(x, y + 0.82, z, 0.5, 0.68, 0.3, '');
  m.set('#e0a882', 0.45).box(x, y + 1.52, z, 0.26, 0.28, 0.24, '');
  m.set('#1a121a', 0.05).box(x, y + 1.74, z - 0.02, 0.3, 0.12, 0.3, '');
  m.set(coat, 0.4).box(x - 0.32, y + 0.8, z, 0.12, 0.66, 0.16, '');
  if (wave) m.bar([x + 0.28, y + 1.4, z], [x + 0.55, y + 2.0, z], 0.12);
  else m.box(x + 0.32, y + 0.8, z, 0.12, 0.66, 0.16, '');
}

/** One station, and the lights across the road that mark where you must be. Returns {group, gate, friend} */
function station(id, path, P, mat, glow) {
  const q = STATIONS[id],
    { di, s } = q,
    solid = new Mesher(),
    light = new Mesher(),
    [before, after] = PLATFORM,
    I = new THREE.Matrix4(),
    V = new THREE.Vector3(),
    point = (u, dl, dy) => {
      const [l, y] = at(di, u);
      path.pos(u, l + dl, y + dy, V);
      return [V.x, V.y, V.z];
    },
    strip = (m, a, b, pa, pb) => m.quad(point(a, ...pa), point(b, ...pa), point(b, ...pb), point(a, ...pb));
  for (let u = s - before; u < s + after; u += 4) {
    const e = Math.min(s + after, u + 4);
    solid.set('#8a8494', 0.14);
    strip(solid, u, e, [-4.8, 1.0], [-1.75, 1.0]);
    solid.set('#f0c020', 0.7);
    strip(solid, u, e, [-2.05, 1.02], [-1.75, 1.02]);
    solid.set('#554e62', 0.06);
    strip(solid, u, e, [-1.75, -0.4], [-1.75, 1.0]); // toward the road
    strip(solid, u, e, [-4.8, 1.0], [-4.8, -0.4]);
    if (u >= s - before + 6 && u < s + after - 6) {
      solid.set('#3d6a5c', 0.14, 0.4);
      strip(solid, u, e, [-4.9, 4.22], [-1.8, 4.0]); // the roof, from above
      solid.set('#d8d0c0', 0.35);
      strip(solid, u, e, [-1.8, 3.96], [-4.9, 4.18]); // and from below
      solid.set('#e8d8b0', 0.8);
      strip(solid, u, e, [-1.8, 3.96], [-1.8, 4.14]);
      solid.set('#fff0cc', 5);
      strip(solid, u + 0.5, u + 3.2, [-2.9, 3.94], [-3.2, 3.94]);
      light.set(WARM, 0.1);
      strip(light, u, e, [-3.0, 1.05], [-3.0, 3.9]);
      light.set(WARM, 0.22);
      strip(light, u, e, [-1.8, 1.04], [-3.6, 1.04]);
    }
  }
  // posts, the rail at the back, name boards under the roof facing the road, and people waiting.
  // local +z of these frames looks at the road
  const flat = (u, dl, yaw) => {
    const [l, y] = at(di, u);
    return path.frame(u, l + dl, y, yaw);
  };
  for (let u = s - before + 8, i = 0; u < s + after - 6; u += 11, i++) {
    solid.at(flat(u, -4.5, -Math.PI / 2));
    solid.set('#c8c0b0', 0.16, 0.3).box(0, 1, 0, 0.16, 3.1, 0.16, '');
    solid.set('#d8d4c8', 0.16).box(0, 1.9, -0.3, 10.8, 0.07, 0.07, '').box(0, 1.45, -0.3, 10.8, 0.05, 0.05, '');
    if (i % 2 === 0) solid.set('#ffffff', 1.15, 0, 1).sign(P.names[id], 4.4, 2.35, 0.12, 2.7);
    if (i % 3 === 1) {
      solid.set('#2c3c70', 0.2).box(3, 1, 0.2, 1.0, 1.7, 0.6, '');
      solid.set('#d8f0ff', 2.2).box(3, 1.55, 0.52, 0.82, 0.95, 0.03, '');
    }
    if (i % 2 === 1) figure(solid, -2 + ((i * 7) % 5), 1, 1.3, ['#c85a48', '#4a78a0', '#d8b060'][i % 3]);
  }
  // the board at the end of the platform, which you drive towards
  solid.at(flat(s - before + 0.5, -3.3, 0));
  solid.set('#3a3648', 0.08).box(-1.5, 1, 0, 0.14, 1.4, 0.14, '').box(1.5, 1, 0, 0.14, 1.4, 0.14, '');
  solid.set('#ffffff', 1.3, 0, 1).sign(P.names[id], 0, 2.3, 0.1, 3.4);
  solid.at(I);

  // across the road at the station's line: two lamp posts beyond the kerbs, the station's name hung between them, and light on the
  // asphalt. This is what you drive for
  const gate = new THREE.Group(),
    arch = new Mesher(),
    band = new Mesher();
  arch.at(path.frame(s, 0, 0));
  for (const x of [-7.95, 7.95]) {
    arch.set('#3a3648', 0.1).box(x, 0, 0, 0.22, 6.3, 0.22, '');
    arch.set('#ffc860', 4).box(x, 0.8, 0.13, 0.12, 4.8, 0.05, '').box(x, 6.3, 0, 0.5, 0.4, 0.5, '');
  }
  arch.set('#2f5c50', 0.3).box(0, 6.0, 0, 16.1, 0.22, 0.22, '');
  for (const x of [-3.8, 3.8]) arch.set('#ffffff', 1.3, 0, 1).sign(P.names[id], x, 4.55, 0.14, 3.0);
  band.at(path.frame(s, 0, 0));
  band.set('#ffc860', 0.9).quad([-7.6, 0.04, 4.5], [7.6, 0.04, 4.5], [7.6, 0.04, 0], [-7.6, 0.04, 0]);
  band.set('#fff0c0', 1.4).quad([-7.6, 0.05, -0.6], [7.6, 0.05, -0.6], [7.6, 0.05, 0], [-7.6, 0.05, 0]);
  for (const x of [-7.95, 7.95])
    band.set('#ffc860', 0.35).quad([x - 0.8, 7.4, 0.2], [x + 0.8, 7.4, 0.2], [x + 0.8, 0, 0.2], [x - 0.8, 0, 0.2]);
  const bars = band.mesh(glow);
  bars.renderOrder = 10;
  gate.add(arch.mesh(mat), bars);

  const group = new THREE.Group(),
    a = solid.mesh(mat),
    b = light.mesh(glow);
  b.renderOrder = 10;
  group.add(a, b);
  // the one who waits at the end of the line
  const w = new Mesher();
  w.at(flat(s + 21, -2.3, -Math.PI / 2)); // past where the train stops, so that the car sees them
  figure(w, 0, 1, 0, '#e8545c', true);
  w.set('#3a2a30', 0.1).box(-0.55, 1, 0.1, 0.3, 0.5, 0.22, '');
  const friend = w.mesh(mat);
  group.add(friend);
  return { group, gate, friend };
}

// ---------------------------------------------------------------- put together
export function createRailway(camp) {
  const P = paint(),
    mat = nightMaterial({ map: P.atlas.tex, own: true }),
    glow = glowMaterial({ own: true }),
    root = new THREE.Group(),
    train = trainMeshes(P, mat, glow),
    lines = [null, null, null],
    stations = {};
  root.add(train.cars, train.halos, train.doors, train.nose, train.tail);
  root.visible = false;
  camp.E.scene.add(root);
  const M = new THREE.Matrix4(),
    D = new THREE.Matrix4(),
    Z = new THREE.Matrix4().makeScale(0, 0, 0),
    TURN = new THREE.Matrix4().makeRotationY(Math.PI),
    F = new THREE.Vector3(),
    B = new THREE.Vector3(),
    R = new THREE.Vector3(),
    U = new THREE.Vector3(),
    Y = new THREE.Vector3(0, 1, 0);
  let line = null;
  /** The car whose middle is at s: its matrix into M */
  const pose = (di, path, s) => {
    let [l, y] = at(di, s + 5.4);
    path.pos(s + 5.4, l, y, F);
    [l, y] = at(di, s - 5.4);
    path.pos(s - 5.4, l, y, B);
    F.sub(B).normalize();
    R.crossVectors(F, Y).normalize();
    U.crossVectors(R, F);
    M.makeBasis(R, U, F.negate());
    [l, y] = at(di, s);
    path.pos(s, l, y, F);
    return M.setPosition(F);
  };
  return {
    show(run) {
      line = run;
    },
    hide() {
      line = null;
      root.visible = false;
    },
    /** nose: metres from the start line. open: the doors, 0 to 1. next: the station to make for */
    draw(campaign, nose, open, next) {
      if (!line) return;
      const { S } = campaign.E,
        di = S.di;
      root.visible = di < 3;
      if (!root.visible) return;
      const path = campaign.paths[di];
      if (!lines[di]) root.add((lines[di] = lineMeshes(di, path, mat, glow)));
      lines.forEach((o, i) => o && (o.visible = i === di));
      const stops = line.line.stops;
      for (const id of stops)
        if (STATIONS[id].di === di && !stations[id]) {
          const q = (stations[id] = station(id, path, P, mat, glow));
          root.add(q.group, q.gate);
        }
      for (const id in stations) {
        const q = stations[id],
          here = STATIONS[id].di === di && stops.includes(id);
        q.group.visible = here;
        q.gate.visible = here && stops[next] === id && campaign.mode !== 'done';
        q.friend.visible = stops[stops.length - 1] === id;
      }
      // the train, on the loop: each car by its distance from the player, shown while it is out of the tunnels
      const base = campaign.g0 + nose - campaign.off[di] + 150,
        loop = campaign.loop,
        s0 = base - Math.round((base - S.s) / loop) * loop;
      for (let i = 0; i < CARS; i++) {
        const s = s0 - LENGTH / 2 - i * PITCH,
          on = s > TUN + 1 && s < path.len - TUN - 1;
        if (on) pose(di, path, s);
        train.cars.setMatrixAt(i, on ? M : Z);
        train.halos.setMatrixAt(i, on ? M : Z);
        let k = i * 12;
        for (const sd of [-1, 1])
          for (const z of train.DOORS)
            for (const e of [-1, 1]) {
              D.makeTranslation(sd * 1.385, 0, z + e * (0.325 + open * 0.56));
              train.doors.setMatrixAt(k++, on ? D.premultiply(M) : Z);
            }
        if (i === 0) {
          train.nose.visible = on;
          if (on) train.nose.matrix.copy(M);
          train.nose.matrixWorldNeedsUpdate = true;
        }
        if (i === CARS - 1) {
          train.tail.visible = on;
          if (on) train.tail.matrix.copy(M).multiply(TURN);
          train.tail.matrixWorldNeedsUpdate = true;
        }
      }
      for (const o of [train.cars, train.halos, train.doors]) o.instanceMatrix.needsUpdate = true;
    },
  };
}
