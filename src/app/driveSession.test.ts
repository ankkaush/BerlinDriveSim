import { describe, expect, it } from 'vitest';
import { START_POSE } from '../content/maps/district';
import { COMPACT_AUTOMATIC } from '../sim/vehicle/params';
import { DriveSession } from './driveSession';

const make = () => new DriveSession(COMPACT_AUTOMATIC, [], START_POSE);

function driveOff(session: DriveSession) {
  session.update(0.1, { throttle: 0, brake: 0.6, steer: 0 });
  session.update(0.1, { throttle: 0, brake: 0.6, steer: 0 });
  expect(session.shift('D')).toBeNull();
  session.toggleHandbrake();
}

describe('DriveSession', () => {
  it('behaves the same at 30 and 144 frames per second', () => {
    const at = (fps: number) => {
      const session = make();
      driveOff(session);
      for (let i = 0; i < fps * 3; i++) session.update(1 / fps, { throttle: 0.5, brake: 0, steer: 0.3 });
      return session.state;
    };
    const slow = at(30);
    const fast = at(144);
    // at most one 1/120 s step apart from floating-point remainders
    expect(Math.abs(slow.z - fast.z)).toBeLessThan(0.1);
    expect(slow.speed).toBeCloseTo(fast.speed, 1);
    expect(slow.heading).toBeCloseTo(fast.heading, 1);
  });

  it('resets to a parked car at the start', () => {
    const session = make();
    driveOff(session);
    session.update(0.1, { throttle: 1, brake: 0, steer: 1 });
    session.reset();
    expect(session.state).toMatchObject({ ...START_POSE, speed: 0, gear: 'P', handbrake: true });
    expect(session.view).toBe(session.state);
  });
});
