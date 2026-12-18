import { describe, expect, it } from 'vitest';
import { buildStreet, ROAD_HALF_WIDTH, START_POSE, STREET } from './street';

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
