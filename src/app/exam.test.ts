import { afterEach, describe, expect, it, vi } from 'vitest';
import { LAYOUTS } from '../content/manoeuvres/layouts';
import { beginExam, leaveExam } from './exam';
import { useExamStore } from './examStore';
import { session } from './session';

const run = (seconds: number, throttle: number, brake: number, steer = 0) => {
  for (let i = 0; i < seconds * 60; i++) session.update(1 / 60, { throttle, brake, steer });
};
const setOff = () => {
  run(1, 0, 0.6);
  session.shift('D');
  session.toggleHandbrake();
};

describe('mock exam flow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    leaveExam();
  });

  it('stops the moment something is touched in a manoeuvre', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99); // parallel parking comes first
    beginExam(0);
    setOff();
    run(1.5, 0.3, 0);
    run(2, 0, 0.6);
    expect(useExamStore.getState()).toMatchObject({ phase: 'manoeuvre' });
    expect(useExamStore.getState().manoeuvres[0]).toBe('parallelPark');

    setOff();
    // Put the car just behind a parked car and creep into it.
    const parked = LAYOUTS.parallelPark.cars[1]!;
    const behind = { ...session.state, x: parked.x, z: parked.z + 5, heading: 0 };
    Object.assign(session as unknown as Record<string, unknown>, {
      current: behind,
      previous: behind,
      view: behind,
    });
    for (let i = 0; i < 40 && useExamStore.getState().phase === 'manoeuvre'; i++) run(0.25, 0.3, 0);
    const { phase, report } = useExamStore.getState();
    expect(phase).toBe('report');
    expect(report?.outcome).toBe('critical');
    expect(report?.critical).toEqual([
      { kind: 'check', manoeuvre: 'parallelPark', check: 'contact', simulator: false },
    ]);
    expect(report?.recorded).toEqual([]);
    expect(report?.notReached).toHaveLength(2);
  });
});
