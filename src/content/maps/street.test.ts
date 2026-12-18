import { describe, expect, it } from 'vitest';
import { overlaps } from '../../sim/world/collision';
import { buildStreet, ROAD_HALF_WIDTH, START_POSE, STREET, streetObstacles } from './street';

describe('street layout', () => {
  it('is deterministic', () => {
    expect(buildStreet()).toEqual(buildStreet());
  });

  it('never overlaps parked cars or puts a tree inside one', () => {
    const { parkedCars, trees } = buildStreet();
    for (const side of [-1, 1]) {
      const spots = [...parkedCars, ...trees]
        .filter((s) => s.side === side)
        .map((s) => s.z)
        .sort((a, b) => a - b);
      for (let i = 1; i < spots.length; i++) {
        expect(spots[i]! - spots[i - 1]!).toBeGreaterThan(4.5);
      }
    }
  });

  it('starts the player inside the right-hand lane', () => {
    expect(START_POSE.x).toBeGreaterThan(0);
    expect(START_POSE.x).toBeLessThan(STREET.laneWidth);
    expect(STREET.laneWidth).toBeLessThan(ROAD_HALF_WIDTH);
  });
});

describe('street obstacles', () => {
  it('leave the start position and the whole driving lanes free', () => {
    const obstacles = streetObstacles(buildStreet());
    for (let z = STREET.zStart - 3; z > STREET.zEnd + 3; z -= 1) {
      for (const x of [-START_POSE.x, START_POSE.x]) {
        const car = { x, z, halfWidth: 0.9, halfLength: 2.18, heading: 0 };
        expect(obstacles.some((o) => overlaps(car, o))).toBe(false);
      }
    }
  });
});
