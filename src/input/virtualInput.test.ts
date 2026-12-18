import { describe, expect, it } from 'vitest';
import { mergeControls, pedalDepth } from './virtualInput';

const keys = { throttle: 0.55, brake: 0, steer: 1 };

describe('on-screen input', () => {
  it('leaves the keyboard alone when nothing on screen is pressed', () => {
    expect(mergeControls(keys, { throttle: 0, brake: 0, steer: null })).toEqual(keys);
  });

  it('takes the deeper pedal and lets the held wheel steer', () => {
    expect(mergeControls(keys, { throttle: 1, brake: 0.4, steer: -0.5 })).toEqual({
      throttle: 1,
      brake: 0.4,
      steer: -0.5,
    });
  });

  it('keeps a wheel held at centre from counting as released', () => {
    expect(mergeControls(keys, { throttle: 0, brake: 0, steer: 0 }).steer).not.toBe(0);
  });

  it('maps pedal position to depth', () => {
    expect(pedalDepth(-1)).toBe(0.25);
    expect(pedalDepth(2)).toBe(1);
  });
});
