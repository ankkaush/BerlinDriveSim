import { describe, expect, it } from 'vitest';
import { advanceFixedStep, SIM_STEP_SECONDS } from './fixedStep';

describe('advanceFixedStep', () => {
  it('runs the same number of steps at different frame rates', () => {
    const run = (fps: number) => {
      let state = { accumulator: 0 };
      let total = 0;
      for (let i = 0; i < fps; i++) {
        const result = advanceFixedStep(state, 1 / fps);
        state = result.state;
        total += result.steps;
      }
      return total;
    };
    expect(run(30)).toBe(120);
    expect(run(60)).toBe(120);
    expect(run(144)).toBe(120);
  });

  it('keeps the remainder for interpolation', () => {
    const result = advanceFixedStep({ accumulator: 0 }, SIM_STEP_SECONDS * 1.5);
    expect(result.steps).toBe(1);
    expect(result.alpha).toBeCloseTo(0.5);
  });

  it('caps the catch-up after a stall', () => {
    const result = advanceFixedStep({ accumulator: 0 }, 10);
    expect(result.steps).toBe(12);
    expect(result.state.accumulator).toBe(0);
  });

  it('ignores invalid frame times', () => {
    expect(advanceFixedStep({ accumulator: 0 }, Number.NaN).steps).toBe(0);
    expect(advanceFixedStep({ accumulator: 0 }, -1).steps).toBe(0);
  });
});
