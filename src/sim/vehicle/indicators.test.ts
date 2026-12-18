import { describe, expect, it } from 'vitest';
import { indicatorLit, INDICATORS_OFF, stepIndicator, toggleIndicator } from './indicators';

const run = (state: typeof INDICATORS_OFF, steering: number[]) =>
  steering.reduce((s, value) => stepIndicator(s, value, 0.1), state);

describe('indicators', () => {
  it('toggles, and switches straight to the other side', () => {
    const left = toggleIndicator(INDICATORS_OFF, 'left');
    expect(left.indicator).toBe('left');
    expect(toggleIndicator(left, 'left').indicator).toBe('off');
    expect(toggleIndicator(left, 'right').indicator).toBe('right');
  });

  it('flashes, starting lit', () => {
    let state = toggleIndicator(INDICATORS_OFF, 'right');
    const seen = new Set<boolean>();
    expect(indicatorLit(state)).toBe(true);
    for (let i = 0; i < 100; i++) {
      state = stepIndicator(state, 0, 0.01);
      seen.add(indicatorLit(state));
    }
    expect(seen).toEqual(new Set([true, false]));
    expect(indicatorLit(INDICATORS_OFF)).toBe(false);
  });

  it('cancels after turning the signalled way and straightening', () => {
    const on = toggleIndicator(INDICATORS_OFF, 'left');
    expect(run(on, [0.6, 0.3]).indicator).toBe('left');
    expect(run(on, [0.6, 0.3, 0]).indicator).toBe('off');
  });

  it('stays on through small corrections and turns the other way', () => {
    const on = toggleIndicator(INDICATORS_OFF, 'left');
    expect(run(on, [0.15, 0, -0.6, 0]).indicator).toBe('left');
  });
});
