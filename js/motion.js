import { ease } from './viewer.js';

// How each machine plays by itself. t is in seconds, and each loop returns a pose.
const ramp = (t, from, to, a, b) => a + (b - a) * ease(Math.min(1, Math.max(0, (t - from) / (to - from))));

export const LOOPS = {
  bird: { length: 4.5, at: (t) => ({ turn: -90 + (t / 4.5) * 360 }) },
  lockbox: {
    length: 11,
    at: (t) => ({
      slide: t < 6 ? ramp(t, 0.8, 2, 0, 14) : ramp(t, 9, 10.2, 14, 0),
      open: t < 5.5 ? ramp(t, 2.3, 4.4, 0, 100) : ramp(t, 6.4, 8.6, 100, 0),
    }),
  },
  well: {
    length: 9,
    at: (t) => ({
      tilt: t < 4.4 ? ramp(t, 0.8, 3, 20, -13.5) : ramp(t, 4.4, 6.4, -13.5, 20),
      full: t > 3 && t < 8.6,
    }),
  },
  ox: { length: 11, at: (t) => ({ x: t < 5.5 ? ramp(t, 0.6, 4.9, -75, 75) : ramp(t, 6.1, 10.4, 75, -75) }) },
};
