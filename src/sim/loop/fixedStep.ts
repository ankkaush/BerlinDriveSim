/** Turns variable frame times into a whole number of equal simulation steps. */
export interface FixedStepState {
  accumulator: number;
}

export interface FixedStepResult {
  steps: number;
  /** Fraction of a step left over, for render interpolation (0..1). */
  alpha: number;
  state: FixedStepState;
}

export const SIM_STEP_SECONDS = 1 / 120;

export function advanceFixedStep(
  state: FixedStepState,
  frameSeconds: number,
  stepSeconds: number = SIM_STEP_SECONDS,
  maxSteps = 12,
): FixedStepResult {
  if (!(stepSeconds > 0)) throw new RangeError('stepSeconds must be positive');
  const frame = Number.isFinite(frameSeconds) && frameSeconds > 0 ? frameSeconds : 0;
  let accumulator = state.accumulator + frame;
  // The small tolerance stops floating-point error from dropping a step.
  let steps = Math.floor(accumulator / stepSeconds + 1e-9);
  if (steps > maxSteps) {
    // After a stall (hidden tab) drop the backlog instead of fast-forwarding.
    steps = maxSteps;
    accumulator = steps * stepSeconds;
  }
  accumulator = Math.max(0, accumulator - steps * stepSeconds);
  return { steps, alpha: accumulator / stepSeconds, state: { accumulator } };
}
