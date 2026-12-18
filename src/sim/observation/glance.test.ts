import { describe, expect, it } from 'vitest';
import { FORWARD } from './gaze';
import { returnHead, startGlance, stepGlance, type Glance } from './glance';

const aim = { yaw: 120, pitch: -5 };

function play(glance: Glance, seconds: number) {
  let head = FORWARD;
  let current: Glance | null = glance;
  for (let t = 0; t < seconds && current; t += 0.01) {
    ({ head, glance: current } = stepGlance(head, current, aim, 0.01));
  }
  return { head, glance: current };
}

describe('glance', () => {
  it('turns the head over time, not instantly', () => {
    expect(play(startGlance('shoulderLeft'), 0.1).head.yaw).toBeLessThan(60);
    expect(play(startGlance('shoulderLeft'), 0.5).head).toEqual(aim);
  });

  it('stays while held', () => {
    expect(play(startGlance('shoulderLeft'), 3).glance).not.toBeNull();
  });

  it('completes a tap before letting go', () => {
    const tapped = { ...startGlance('shoulderLeft'), held: false };
    expect(play(tapped, 0.5).glance).not.toBeNull();
    expect(play(tapped, 2).glance).toBeNull();
  });

  it('returns to the road', () => {
    let head = aim;
    for (let i = 0; i < 200; i++) head = returnHead(head, 0.01);
    expect(head).toEqual(FORWARD);
  });
});
