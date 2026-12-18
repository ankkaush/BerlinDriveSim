import { describe, expect, it } from 'vitest';
import { clampHeadPose, classifyGaze, DEFAULT_GAZE_ZONES, FORWARD } from './gaze';

const look = (yaw: number, pitch = 0) => classifyGaze({ yaw, pitch }, DEFAULT_GAZE_ZONES);

describe('gaze', () => {
  it('distinguishes road, mirrors and shoulder checks', () => {
    expect(classifyGaze(FORWARD, DEFAULT_GAZE_ZONES)).toBe('road');
    expect(look(-30, 8)).toBe('mirrorInterior');
    expect(look(50, -10)).toBe('mirrorLeft');
    expect(look(-60, -10)).toBe('mirrorRight');
    expect(look(120)).toBe('shoulderLeft');
    expect(look(-120)).toBe('shoulderRight');
    expect(look(85)).toBeNull();
  });

  it('limits head movement', () => {
    expect(clampHeadPose({ yaw: 400, pitch: -90 })).toEqual({ yaw: 150, pitch: -35 });
  });
});
