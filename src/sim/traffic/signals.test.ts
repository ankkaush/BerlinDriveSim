import { describe, expect, it } from 'vitest';
import { CYCLE_SECONDS, signalColor, type SignalColor } from './signals';

const NEXT: Record<SignalColor, SignalColor> = {
  red: 'redYellow',
  redYellow: 'green',
  green: 'yellow',
  yellow: 'red',
};

describe('traffic lights', () => {
  it('never lets both directions move at once', () => {
    for (let t = 0; t < CYCLE_SECONDS * 2; t += 0.1) {
      const colors = [signalColor('northSouth', t), signalColor('eastWest', t)];
      expect(colors).toContain('red');
    }
  });

  it('changes only in the StVO §37 order', () => {
    for (const group of ['northSouth', 'eastWest'] as const) {
      let previous = signalColor(group, 0);
      for (let t = 0; t < CYCLE_SECONDS * 2; t += 0.1) {
        const now = signalColor(group, t);
        if (now !== previous) expect(now).toBe(NEXT[previous]);
        previous = now;
      }
    }
  });
});
