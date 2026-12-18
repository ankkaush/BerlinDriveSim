/**
 * Longitudinal forces plus a kinematic bicycle model. Tyres do not slip: cornering
 * is kept believable by limiting the steering angle with speed.
 */
import { INDICATORS_OFF, stepIndicator, type IndicatorState } from './indicators';
import type { VehicleParams } from './params';
import type { VehiclePose } from './pose';

export type Gear = 'P' | 'R' | 'N' | 'D';

/** Where the driver's feet and hands are aiming; the simulation ramps towards it. */
export interface ControlInput {
  /** 0..1 */
  throttle: number;
  /** 0..1; values above 0.9 count as emergency braking. */
  brake: number;
  /** -1 (right) .. 1 (left) */
  steer: number;
}

export interface VehicleState extends VehiclePose, IndicatorState {
  /** Signed, m/s. Positive is forwards. */
  speed: number;
  /** Steering wheel position, -1..1. */
  steering: number;
  /** Actual road-wheel angle after the speed limit, radians. */
  steerAngle: number;
  throttle: number;
  brake: number;
  gear: Gear;
  handbrake: boolean;
}

export const NO_INPUT: ControlInput = { throttle: 0, brake: 0, steer: 0 };

const GRAVITY = 9.81;
const AIR_DENSITY = 1.2;
const STANDSTILL = 0.3;
const PEDAL_PRESSED = 0.15;

export function createVehicle(pose: VehiclePose): VehicleState {
  return {
    ...pose,
    speed: 0,
    steering: 0,
    steerAngle: 0,
    throttle: 0,
    brake: 0,
    gear: 'P',
    handbrake: true,
    ...INDICATORS_OFF,
  };
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const finite = (v: number) => (Number.isFinite(v) ? v : 0);
const approach = (value: number, target: number, step: number) =>
  target > value ? Math.min(target, value + step) : Math.max(target, value - step);

export function steerLimit(speed: number, p: VehicleParams): number {
  const v2 = speed * speed;
  if (v2 < 1e-6) return p.maxSteerAngle;
  return Math.min(p.maxSteerAngle, Math.atan((p.maxLateralAcceleration * p.wheelbase) / v2));
}

function nextSteering(state: VehicleState, input: number, p: VehicleParams, dt: number): number {
  const speed = Math.abs(state.speed);
  if (input === 0) {
    return approach(state.steering, 0, p.steerReturnRate * Math.min(1, speed / 5) * dt);
  }
  const blend = Math.min(1, speed / 14);
  let rate = p.steerRateSlow + (p.steerRateFast - p.steerRateSlow) * blend;
  if (input * state.steering < 0) rate *= 2; // unwinding is quicker than winding on
  return approach(state.steering, input, rate * dt);
}

function nextSpeed(state: VehicleState, throttle: number, brake: number, p: VehicleParams, dt: number) {
  const speed = state.speed;
  const absolute = Math.abs(speed);
  const direction = state.gear === 'D' ? 1 : state.gear === 'R' ? -1 : 0;
  const limit = state.gear === 'R' ? p.maxReverseSpeed : p.maxForwardSpeed;

  let drive = 0;
  if (direction !== 0) {
    const powerLimit = p.maxPower / (p.mass * Math.max(absolute, 1));
    const fromPedal = throttle * Math.min(p.maxAcceleration, powerLimit);
    const creep = p.creepAcceleration * Math.max(0, 1 - absolute / p.creepSpeed);
    drive = absolute < limit ? direction * Math.max(fromPedal, creep) : 0;
  }

  let resist = p.rollingResistance * GRAVITY;
  resist += (0.5 * AIR_DENSITY * p.dragArea * speed * speed) / p.mass;
  resist += brake * p.brakeDeceleration;
  if (state.handbrake) resist += p.handbrakeDeceleration;
  if (state.gear === 'P') resist += p.brakeDeceleration;
  if (direction !== 0 && throttle < 0.05 && absolute > p.creepSpeed) resist += p.engineBraking;

  // Resistance only ever pulls towards zero, so braking can never reverse the car.
  const driven = speed + drive * dt;
  const next = Math.sign(driven) * Math.max(0, Math.abs(driven) - resist * dt);
  return clamp(next, -p.maxForwardSpeed, p.maxForwardSpeed);
}

export function stepVehicle(
  state: VehicleState,
  input: ControlInput,
  p: VehicleParams,
  dt: number,
): VehicleState {
  const wantThrottle = clamp(finite(input.throttle), 0, 1);
  const wantBrake = clamp(finite(input.brake), 0, 1);
  const wantSteer = clamp(finite(input.steer), -1, 1);

  const throttle = approach(
    state.throttle,
    wantThrottle,
    (wantThrottle > state.throttle ? p.throttleRise : p.throttleFall) * dt,
  );
  const brakeRise = wantBrake > 0.9 ? p.emergencyBrakeRise : p.brakeRise;
  const brake = approach(
    state.brake,
    wantBrake,
    (wantBrake > state.brake ? brakeRise : p.brakeFall) * dt,
  );
  const steering = nextSteering(state, wantSteer, p, dt);
  const speed = nextSpeed(state, throttle, brake, p, dt);
  const steerAngle = steering * steerLimit(speed, p);

  // Integrate at the rear axle, which follows the heading without side slip.
  const half = p.wheelbase / 2;
  const rearX = state.x + Math.sin(state.heading) * half - Math.sin(state.heading) * speed * dt;
  const rearZ = state.z + Math.cos(state.heading) * half - Math.cos(state.heading) * speed * dt;
  const heading = state.heading + ((speed * Math.tan(steerAngle)) / p.wheelbase) * dt;

  return {
    ...state,
    ...stepIndicator(state, steering, dt),
    x: rearX - Math.sin(heading) * half,
    z: rearZ - Math.cos(heading) * half,
    heading,
    speed,
    steering,
    steerAngle,
    throttle,
    brake,
  };
}

export type ShiftRefusal = 'needBrake' | 'stillMoving';

export function shiftGear(
  state: VehicleState,
  gear: Gear,
): { state: VehicleState; refused: ShiftRefusal | null } {
  const refuse = (refused: ShiftRefusal) => ({ state, refused });
  if (gear === state.gear) return { state, refused: null };
  if (state.gear === 'P' && state.brake < PEDAL_PRESSED) return refuse('needBrake');
  if (gear === 'P' && Math.abs(state.speed) > STANDSTILL) return refuse('stillMoving');
  if (gear === 'R' && state.speed > STANDSTILL) return refuse('stillMoving');
  if (gear === 'D' && state.speed < -STANDSTILL) return refuse('stillMoving');
  return { state: { ...state, gear }, refused: null };
}
