import { describe, expect, it } from 'vitest';
import { LAYOUTS } from '../../content/manoeuvres/layouts';
import { EMPTY_LOG, trackGaze, type ObservationLog } from '../../sim/observation/tracker';
import type { ObservationTarget } from '../../sim/observation/gaze';
import { createVehicle, type VehicleState } from '../../sim/vehicle/vehicle';
import { Attempt, type CheckId } from './attempt';

const car = (x: number, z: number, heading = 0, speed = 0): VehicleState => ({
  ...createVehicle({ x, z, heading }),
  speed,
});
const context = { speed: 0, gear: 'R', indicator: 'off' } as const;
const look = (log: ObservationLog, target: ObservationTarget) => {
  let next = log;
  for (let i = 0; i < 5; i++) next = trackGaze(next, target, 'glance', context, 0.1);
  return next;
};
const failed = (attempt: Attempt, state: VehicleState): CheckId[] =>
  attempt
    .finish(state)
    .filter((c) => !c.ok)
    .map((c) => c.id);

/** Parallel park: one reverse move ending at the given place. */
function park(end: VehicleState, observe = true, forwardMoves = 0) {
  const attempt = new Attempt('parallelPark');
  let log = observe ? look(EMPTY_LOG, 'shoulderRight') : EMPTY_LOG;
  attempt.step(0.1, car(1.9, 2, 0, -1), log);
  if (observe) log = look(log, 'shoulderLeft');
  attempt.step(0.1, car(1.9, 2, 0, -1), log);
  for (let i = 0; i < forwardMoves; i++) {
    attempt.step(0.1, car(3, 1, 0, 1), log);
    attempt.step(0.1, car(3, 1, 0, -1), log);
  }
  attempt.step(0.1, end, log);
  return attempt;
}

describe('manoeuvre attempts', () => {
  const parked = car(4.3, 0);

  it('accepts a parallel park within 30 cm, observed', () => {
    expect(failed(park(parked), parked)).toEqual([]);
  });

  it('finds more than 30 cm, a touched kerb, no observation and a third correction', () => {
    const far = car(4, 0);
    expect(failed(park(far), far)).toEqual(['kerbDistance']);
    const onKerb = car(4.6, 0);
    expect(failed(park(onKerb), onKerb)).toEqual(['kerb']);
    expect(failed(park(parked, false), parked)).toEqual(['observation']);
    expect(failed(park(parked, true, 2), parked)).toEqual([]);
    expect(failed(park(parked, true, 3), parked)).toEqual(['corrections']);
  });

  it('judges the end position of a turn and of a bay park', () => {
    const turn = new Attempt('turnAround');
    expect(failed(turn, car(-1.6, 10, Math.PI))).toEqual(['observation']);
    expect(failed(turn, car(1.6, 10, Math.PI))).toContain('keepRight');
    const bay = new Attempt('bayPark');
    expect(failed(bay, car(5.75, 0, -Math.PI / 2))).toEqual(['observation']);
    expect(failed(bay, car(5.75, 0.5, -Math.PI / 2))).toContain('inBay');
  });

  it('requires the reverse corner to end in reverse, inside the side road', () => {
    const attempt = new Attempt('reverseCorner');
    attempt.step(0.1, car(1.9, -11, 0, -1), EMPTY_LOG);
    const end = car(12, -1.9, Math.PI / 2);
    expect(failed(attempt, end)).toEqual(['observation']);
    attempt.step(0.1, car(12, -1.9, Math.PI / 2, 1), EMPTY_LOG);
    expect(failed(attempt, end)).toContain('reverseFinish');
  });

  it('judges maximum braking by speed, abruptness and deceleration', () => {
    const run = (kmh: number, fullAfter: number, seconds: number) => {
      const attempt = new Attempt('hardBrake');
      const speed = kmh / 3.6;
      const at = (z: number, v: number, brake: number) => ({ ...car(1.6, z, 0, v), brake });
      attempt.step(0.1, at(-1, speed, 0), EMPTY_LOG);
      attempt.step(0.1, at(-2, speed, 0.2), EMPTY_LOG);
      attempt.step(fullAfter, at(-3, speed / 2, 1), EMPTY_LOG);
      attempt.step(seconds - fullAfter, at(-4, 0, 1), EMPTY_LOG);
      expect(attempt.complete).toBe(true);
      return failed(attempt, at(-4, 0, 1));
    };
    expect(run(36, 0.2, 1.2)).toEqual([]);
    expect(run(25, 0.2, 0.9)).toEqual(['startSpeed']);
    expect(run(36, 1, 2.5)).toEqual(['abrupt', 'deceleration']);
  });

  it('starts every layout on the road with observation not yet done', () => {
    for (const id of Object.keys(LAYOUTS) as (keyof typeof LAYOUTS)[]) {
      const attempt = new Attempt(id);
      attempt.step(0.1, createVehicle(LAYOUTS[id].start), EMPTY_LOG);
      expect(attempt.finish(createVehicle(LAYOUTS[id].start)).find((c) => c.id === 'kerb')?.ok ?? true).toBe(true);
    }
  });
});
