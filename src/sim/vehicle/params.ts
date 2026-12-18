/**
 * Tunable parameters for a generic compact automatic hatchback. These are
 * engineering assumptions chosen to feel plausible, not data for a real model.
 * Units: metres, seconds, kilograms, watts, radians.
 */
export interface VehicleParams {
  mass: number;
  wheelbase: number;
  length: number;
  width: number;

  /** Traction-limited acceleration at low speed. */
  maxAcceleration: number;
  /** Power at the wheels; limits acceleration at higher speed. */
  maxPower: number;
  maxForwardSpeed: number;
  maxReverseSpeed: number;
  /** Speed an automatic creeps at with no pedal pressed. */
  creepSpeed: number;
  creepAcceleration: number;
  engineBraking: number;

  rollingResistance: number;
  dragArea: number;
  brakeDeceleration: number;
  handbrakeDeceleration: number;

  /** Pedal travel per second (0..1), so inputs never jump. */
  throttleRise: number;
  throttleFall: number;
  brakeRise: number;
  emergencyBrakeRise: number;
  brakeFall: number;

  /** Largest road-wheel angle. */
  maxSteerAngle: number;
  /** Steering is limited so cornering never exceeds this lateral acceleration. */
  maxLateralAcceleration: number;
  /** Share of full steering travel per second, when slow and when fast. */
  steerRateSlow: number;
  steerRateFast: number;
  /** Self-centring rate once rolling; the wheel stays put at a standstill. */
  steerReturnRate: number;
  steeringRatio: number;
}

export const COMPACT_AUTOMATIC: Readonly<VehicleParams> = {
  mass: 1400,
  wheelbase: 2.65,
  length: 4.35,
  width: 1.8,

  maxAcceleration: 3.5,
  maxPower: 80_000,
  maxForwardSpeed: 180 / 3.6,
  maxReverseSpeed: 20 / 3.6,
  creepSpeed: 6.5 / 3.6,
  creepAcceleration: 0.7,
  engineBraking: 0.5,

  rollingResistance: 0.012,
  dragArea: 0.65,
  brakeDeceleration: 9,
  handbrakeDeceleration: 3.5,

  throttleRise: 1.4,
  throttleFall: 4,
  brakeRise: 1.3,
  emergencyBrakeRise: 6,
  brakeFall: 5,

  maxSteerAngle: (35 * Math.PI) / 180,
  maxLateralAcceleration: 4,
  steerRateSlow: 0.9,
  steerRateFast: 0.7,
  steerReturnRate: 1.6,
  steeringRatio: 15.5,
};
