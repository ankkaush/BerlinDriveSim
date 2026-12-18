import { describe, expect, it } from 'vitest';
import { controlsFromKeys } from './keyboard';

const keys = (...codes: string[]) => controlsFromKeys(new Set(codes));

describe('controlsFromKeys', () => {
  it('maps W, S, A, D', () => {
    expect(keys('KeyW')).toEqual({ throttle: 0.55, brake: 0, steer: 0 });
    expect(keys('KeyS')).toEqual({ throttle: 0, brake: 0.6, steer: 0 });
    expect(keys('KeyA').steer).toBe(1);
    expect(keys('KeyD').steer).toBe(-1);
    expect(keys('KeyA', 'KeyD').steer).toBe(0);
  });

  it('presses fully with Shift', () => {
    expect(keys('KeyW', 'ShiftLeft').throttle).toBe(1);
    expect(keys('KeyS', 'ShiftRight').brake).toBe(1);
  });
});
