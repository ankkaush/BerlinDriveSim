/** What the on-screen controls are doing right now. Merged with the keyboard each frame. */
import type { ControlInput } from '../sim/vehicle/vehicle';

export interface VirtualInput {
  throttle: number;
  brake: number;
  /** Target wheel position while the on-screen wheel is held, otherwise null. */
  steer: number | null;
}

export const virtualInput: VirtualInput = { throttle: 0, brake: 0, steer: null };

export function releaseVirtualInput() {
  virtualInput.throttle = 0;
  virtualInput.brake = 0;
  virtualInput.steer = null;
}

export function mergeControls(keys: ControlInput, screen: VirtualInput): ControlInput {
  let steer = keys.steer;
  // Exactly zero means "let go", which lets the wheel self-centre. A held wheel is never that.
  if (screen.steer !== null) steer = screen.steer === 0 ? 1e-6 : screen.steer;
  return {
    throttle: Math.max(keys.throttle, screen.throttle),
    brake: Math.max(keys.brake, screen.brake),
    steer,
  };
}

/** Pressing lower on a pedal presses it further, from light to fully. */
export function pedalDepth(fraction: number): number {
  return 0.25 + 0.75 * Math.min(1, Math.max(0, fraction));
}
