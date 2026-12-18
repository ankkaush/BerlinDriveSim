import { describe, expect, it } from 'vitest';
import { mustYield, type Movement } from './rightOfWay';
import type { LaneControl, Turn } from '../world/roadNetwork';

// A junction at the origin; every path passes through the middle.
const DIRS = { north: { x: 0, z: -1 }, south: { x: 0, z: 1 }, east: { x: 1, z: 0 }, west: { x: -1, z: 0 } };
const go = (dir: keyof typeof DIRS, control: LaneControl, turn: Turn = 'straight'): Movement => ({
  dir: DIRS[dir],
  control,
  turn,
  path: [{ x: 0, z: 0 }],
});

describe('right of way', () => {
  it('gives way to the right when unsigned', () => {
    // Heading north, a car heading west has come from my right.
    expect(mustYield(go('north', 'rightBeforeLeft'), go('west', 'rightBeforeLeft'))).toBe(true);
    expect(mustYield(go('north', 'rightBeforeLeft'), go('east', 'rightBeforeLeft'))).toBe(false);
  });

  it('puts signs before right-before-left', () => {
    expect(mustYield(go('north', 'stop'), go('east', 'priority'))).toBe(true);
    expect(mustYield(go('north', 'yield'), go('east', 'priority'))).toBe(true);
    expect(mustYield(go('north', 'priority'), go('west', 'stop'))).toBe(false);
  });

  it('makes left turners wait for oncoming traffic, also on green', () => {
    for (const control of ['signal', 'priority', 'rightBeforeLeft'] as const) {
      expect(mustYield(go('north', control, 'left'), go('south', control))).toBe(true);
      expect(mustYield(go('north', control), go('south', control, 'left'))).toBe(false);
    }
  });

  it('ignores paths that never meet', () => {
    const elsewhere = { ...go('west', 'rightBeforeLeft'), path: [{ x: 9, z: 9 }] };
    expect(mustYield(go('north', 'rightBeforeLeft'), elsewhere)).toBe(false);
  });
});
