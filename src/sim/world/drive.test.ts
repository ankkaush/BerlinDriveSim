import { describe, expect, it } from 'vitest';
import { SIM_STEP_SECONDS as DT } from '../loop/fixedStep';
import { COMPACT_AUTOMATIC as P } from '../vehicle/params';
import { createVehicle, NO_INPUT, type ControlInput, type VehicleState } from '../vehicle/vehicle';
import { overlaps, type Obb } from './collision';
import { driveStep } from './drive';

const box = (over: Partial<Obb>): Obb => ({
  x: 0,
  z: 0,
  halfWidth: 1,
  halfLength: 1,
  heading: 0,
  ...over,
});

describe('overlaps', () => {
  it('detects contact and separation, including rotated boxes', () => {
    expect(overlaps(box({}), box({ x: 1.5 }))).toBe(true);
    expect(overlaps(box({}), box({ x: 2.5 }))).toBe(false);
    expect(overlaps(box({}), box({ x: 2.3, heading: Math.PI / 4 }))).toBe(true);
  });
});

describe('driveStep', () => {
  const wall = box({ z: -20, halfWidth: 10, halfLength: 0.5 });

  function run(state: VehicleState, input: ControlInput, seconds: number) {
    let s = state;
    let worst = 0;
    for (let i = 0; i < seconds / DT; i++) {
      const result = driveStep(s, input, P, [wall], DT);
      s = result.state;
      worst = Math.max(worst, result.impact ?? 0);
    }
    return { s, worst };
  }

  const start: VehicleState = {
    ...createVehicle({ x: 0, z: 0, heading: 0 }),
    gear: 'D',
    handbrake: false,
  };

  it('stops at a solid obstacle even at speed, and reports the impact', () => {
    const { s, worst } = run({ ...start, speed: 45 }, { ...NO_INPUT, throttle: 1 }, 3);
    const nose = s.z - P.length / 2;
    expect(nose).toBeGreaterThanOrEqual(-19.5);
    expect(worst).toBeGreaterThan(20);
  });

  it('can reverse away afterwards', () => {
    const crashed = run(start, { ...NO_INPUT, throttle: 0.5 }, 12).s;
    const back = run({ ...crashed, gear: 'R' }, { ...NO_INPUT, throttle: 0.3 }, 3).s;
    expect(back.z).toBeGreaterThan(crashed.z + 2);
  });
});
