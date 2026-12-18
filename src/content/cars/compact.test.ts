import { describe, expect, it } from 'vitest';
import { classifyGaze, DEFAULT_GAZE_ZONES } from '../../sim/observation/gaze';
import { GLANCE_AIMS } from './compact';

describe('compact car geometry', () => {
  it('aims every glance inside its own gaze zone', () => {
    for (const [target, pose] of Object.entries(GLANCE_AIMS)) {
      expect(classifyGaze(pose, DEFAULT_GAZE_ZONES)).toBe(target);
    }
  });
});
