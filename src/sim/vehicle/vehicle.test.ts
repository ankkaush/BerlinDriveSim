import { describe, expect, it } from 'vitest';
import { SIM_STEP_SECONDS as DT } from '../loop/fixedStep';
import { COMPACT_AUTOMATIC as P } from './params';
import {
  createVehicle,
  NO_INPUT,
  shiftGear,
  steerLimit,
  stepVehicle,
  type ControlInput,
  type VehicleState,
} from './vehicle';

const start = createVehicle({ x: 0, z: 0, heading: 0 });
const rolling = (over: Partial<VehicleState> = {}): VehicleState => ({
  ...start,
  gear: 'D',
  handbrake: false,
  ...over,
});

function run(state: VehicleState, input: Partial<ControlInput>, seconds: number): VehicleState {
  let s = state;
  const controls = { ...NO_INPUT, ...input };
  for (let i = 0; i < Math.round(seconds / DT); i++) s = stepVehicle(s, controls, P, DT);
  return s;
}

function timeTo(state: VehicleState, input: Partial<ControlInput>, done: (s: VehicleState) => boolean) {
  let s = state;
  let t = 0;
  while (!done(s) && t < 120) {
    s = stepVehicle(s, { ...NO_INPUT, ...input }, P, DT);
    t += DT;
  }
  return { seconds: t, state: s };
}

describe('acceleration', () => {
  it('builds up gradually and reaches 100 km/h in a plausible time', () => {
    const early = run(rolling(), { throttle: 1 }, 0.1);
    expect(early.throttle).toBeLessThan(0.2);
    expect(early.speed).toBeLessThan(0.2);
    const { seconds } = timeTo(rolling(), { throttle: 1 }, (s) => s.speed >= 100 / 3.6);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(14);
  });

  it('never exceeds the top speed', () => {
    expect(run(rolling(), { throttle: 1 }, 120).speed).toBeLessThanOrEqual(P.maxForwardSpeed + 0.01);
  });

  it('creeps in D with no pedal, at walking pace', () => {
    const s = run(rolling(), {}, 15);
    expect(s.speed).toBeGreaterThan(0.8);
    expect(s.speed).toBeLessThan(P.creepSpeed);
  });
});

describe('braking and friction', () => {
  const at50 = rolling({ speed: 50 / 3.6 });

  it('brakes progressively', () => {
    const early = run(at50, { brake: 0.6 }, 0.1);
    const later = run(at50, { brake: 0.6 }, 1);
    expect(early.brake).toBeLessThan(later.brake);
    expect(later.brake).toBeCloseTo(0.6);
  });

  it('stops from 50 km/h within a plausible emergency distance', () => {
    const stop = timeTo(at50, { brake: 1 }, (s) => s.speed === 0).state;
    expect(-stop.z).toBeGreaterThan(10);
    expect(-stop.z).toBeLessThan(15);
  });

  it('takes longer with the normal pedal than in an emergency', () => {
    const normal = timeTo(at50, { brake: 0.6 }, (s) => s.speed === 0).state;
    const hard = timeTo(at50, { brake: 1 }, (s) => s.speed === 0).state;
    expect(-normal.z).toBeGreaterThan(-hard.z * 1.4);
  });

  it('never drives backwards from braking, and holds still', () => {
    const s = run(at50, { brake: 1 }, 10);
    expect(s.speed).toBe(0);
    expect(run(s, { brake: 0.6 }, 5).z).toBeCloseTo(s.z, 3);
  });

  it('coasts down from rolling resistance and drag in neutral', () => {
    const s = run(rolling({ gear: 'N', speed: 50 / 3.6 }), {}, 10);
    expect(s.speed).toBeLessThan(50 / 3.6 - 1);
    expect(s.speed).toBeGreaterThan(8);
    expect(run(s, {}, 120).speed).toBe(0);
  });

  it('slows more in D than in neutral', () => {
    expect(run(at50, {}, 5).speed).toBeLessThan(run(rolling({ ...at50, gear: 'N' }), {}, 5).speed);
  });
});

describe('handbrake and park', () => {
  it('holds against creep', () => {
    expect(run(rolling({ handbrake: true }), {}, 5).speed).toBe(0);
  });

  it('slows a moving car', () => {
    const braked = run(rolling({ speed: 10, handbrake: true }), {}, 2);
    expect(braked.speed).toBeLessThan(run(rolling({ speed: 10 }), {}, 2).speed - 4);
  });

  it('does not move in P even with throttle', () => {
    expect(run({ ...start, handbrake: false }, { throttle: 1 }, 5).speed).toBe(0);
  });
});

describe('reverse', () => {
  const reversing = rolling({ gear: 'R' });

  it('drives backwards and is speed limited', () => {
    const s = run(reversing, { throttle: 1 }, 20);
    expect(s.z).toBeGreaterThan(20);
    expect(s.speed).toBeLessThan(0);
    expect(Math.abs(s.speed)).toBeLessThanOrEqual(P.maxReverseSpeed + 0.05);
  });

  it('turns the nose the opposite way to driving forwards', () => {
    expect(run(rolling(), { steer: 1, throttle: 0.3 }, 3).heading).toBeGreaterThan(0);
    expect(run(reversing, { steer: 1, throttle: 0.3 }, 3).heading).toBeLessThan(0);
  });
});

describe('steering', () => {
  it('cannot rotate a standing car, but the wheel can be turned and stays', () => {
    const turned = run(rolling({ handbrake: true }), { steer: 1 }, 2);
    expect(turned.heading).toBe(0);
    expect(turned.steering).toBe(1);
    expect(run(turned, {}, 2).steering).toBe(1);
  });

  it('winds on gradually and self-centres when rolling', () => {
    expect(run(rolling(), { steer: 1 }, 0.1).steering).toBeLessThan(0.15);
    const turned = rolling({ speed: 8, steering: 0.8 });
    expect(run(turned, { throttle: 0.3 }, 1).steering).toBe(0);
  });

  it('allows less angle at speed and limits lateral acceleration', () => {
    expect(steerLimit(14, P)).toBeLessThan(steerLimit(4, P) / 4);
    for (const kmh of [30, 50, 100, 150]) {
      const v = kmh / 3.6;
      const lateral = (v * v * Math.tan(steerLimit(v, P))) / P.wheelbase;
      expect(lateral).toBeLessThanOrEqual(P.maxLateralAcceleration + 1e-9);
    }
  });

  it('has a car-like turning circle at walking pace', () => {
    // radius at the rear axle = wheelbase / tan(angle)
    const radius = P.wheelbase / Math.tan(steerLimit(1, P));
    expect(radius).toBeGreaterThan(3.5);
    expect(radius).toBeLessThan(5);
  });

  it('is mirror-symmetric left and right', () => {
    const left = run(rolling(), { steer: 1, throttle: 0.4 }, 3);
    const right = run(rolling(), { steer: -1, throttle: 0.4 }, 3);
    expect(left.x).toBeCloseTo(-right.x);
    expect(left.heading).toBeCloseTo(-right.heading);
  });
});

describe('gear selection and state', () => {
  it('starts parked with the handbrake on', () => {
    expect(start).toMatchObject({ gear: 'P', handbrake: true, speed: 0 });
  });

  it('needs the brake to leave P', () => {
    expect(shiftGear(start, 'D').refused).toBe('needBrake');
    expect(shiftGear({ ...start, brake: 0.5 }, 'D').state.gear).toBe('D');
  });

  it('refuses to change direction or park while moving', () => {
    expect(shiftGear(rolling({ speed: 5 }), 'R').refused).toBe('stillMoving');
    expect(shiftGear(rolling({ speed: 5 }), 'P').refused).toBe('stillMoving');
    expect(shiftGear(rolling({ gear: 'R', speed: -3 }), 'D').refused).toBe('stillMoving');
    expect(shiftGear(rolling({ speed: 5 }), 'N').refused).toBeNull();
  });

  it('survives invalid input', () => {
    const s = stepVehicle(rolling(), { throttle: NaN, brake: -4, steer: Infinity }, P, DT);
    expect(Number.isFinite(s.x + s.z + s.speed + s.heading + s.steering)).toBe(true);
  });
});
