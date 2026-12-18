import { describe, expect, it } from 'vitest';
import type { ObservationTarget } from './gaze';
import { EMPTY_LOG, secondsSinceCheck, trackGaze, type ObservationLog } from './tracker';

const context = { speed: 5, gear: 'D', indicator: 'left' } as const;
const look = (log: ObservationLog, gaze: ObservationTarget | null, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 100); i++) {
    log = trackGaze(log, gaze, 'glance', context, 0.01);
  }
  return log;
};

describe('observation tracker', () => {
  it('ignores a gaze that only sweeps past', () => {
    const log = look(look(EMPTY_LOG, 'mirrorLeft', 0.15), 'shoulderLeft', 0.1);
    expect(log.records).toHaveLength(0);
    expect(secondsSinceCheck(log, 'mirrorLeft')).toBeNull();
  });

  it('records one check with its context, however long it lasts', () => {
    const log = look(EMPTY_LOG, 'mirrorLeft', 1);
    expect(log.records).toHaveLength(1);
    expect(log.records[0]).toMatchObject({ target: 'mirrorLeft', source: 'glance', ...context });
    expect(log.records[0]?.duration).toBeCloseTo(0.99, 1);
  });

  it('records each new look separately and measures its age', () => {
    let log = look(EMPTY_LOG, 'mirrorInterior', 0.5);
    log = look(log, 'road', 2);
    expect(secondsSinceCheck(log, 'mirrorInterior')).toBeCloseTo(2, 1);
    log = look(log, 'mirrorInterior', 0.5);
    expect(log.records).toHaveLength(2);
  });

  it('never records the road ahead', () => {
    expect(look(EMPTY_LOG, 'road', 3).records).toHaveLength(0);
  });
});
