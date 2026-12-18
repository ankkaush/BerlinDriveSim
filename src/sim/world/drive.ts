import type { VehicleParams } from '../vehicle/params';
import { stepVehicle, type ControlInput, type VehicleState } from '../vehicle/vehicle';
import { overlaps, type Obb } from './collision';

export interface DriveResult {
  state: VehicleState;
  /** Speed at impact in m/s, or null if nothing was touched. */
  impact: number | null;
}

/** One step with solid obstacles: a touching move is undone and the car stops. */
export function driveStep(
  state: VehicleState,
  input: ControlInput,
  p: VehicleParams,
  obstacles: readonly Obb[],
  dt: number,
): DriveResult {
  const next = stepVehicle(state, input, p, dt);
  const body: Obb = {
    x: next.x,
    z: next.z,
    halfWidth: p.width / 2,
    halfLength: p.length / 2,
    heading: next.heading,
  };
  const reach = p.length;
  const hit = obstacles.some(
    (o) =>
      Math.abs(o.z - next.z) < o.halfLength + o.halfWidth + reach &&
      Math.abs(o.x - next.x) < o.halfLength + o.halfWidth + reach &&
      overlaps(body, o),
  );
  if (!hit) return { state: next, impact: null };
  return {
    state: { ...next, x: state.x, z: state.z, heading: state.heading, speed: 0 },
    impact: Math.abs(next.speed),
  };
}
