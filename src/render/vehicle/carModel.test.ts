import { Box3, type BufferAttribute } from 'three';
import { describe, expect, it } from 'vitest';
import { SIZES } from '../../sim/traffic/traffic';
import { carParts } from './carModel';

describe('car model', () => {
  it('is complete and stays within the size the simulation collides with', () => {
    const all = new Box3();
    for (const { name, geometry } of carParts()) {
      expect(geometry, name).toBeTruthy();
      all.union(new Box3().setFromBufferAttribute(geometry.getAttribute('position') as BufferAttribute));
    }
    // A few centimetres of door mirror and number plate are allowed.
    expect(Math.max(-all.min.x, all.max.x)).toBeLessThanOrEqual(SIZES.car.halfWidth + 0.04);
    expect(Math.max(-all.min.z, all.max.z)).toBeLessThanOrEqual(SIZES.car.halfLength + 0.02);
    expect(all.min.y).toBeGreaterThanOrEqual(-0.001);
    expect(all.max.y).toBeLessThan(1.65);
  });
});
