import { describe, expect, it } from 'vitest';
import { FORWARD, type HeadPose } from '../sim/observation/gaze';
import { ObservationSession } from './observationSession';

const context = { speed: 0, gear: 'D', indicator: 'off' } as const;

function run(session: ObservationSession, head: HeadPose, seconds: number, dragging = false) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    head = session.update(head, dragging, true, context, 1 / 60);
  }
  return head;
}

describe('observation session', () => {
  it('records a tapped shoulder check and returns to the road', () => {
    const session = new ObservationSession();
    session.look('shoulderLeft');
    session.release('shoulderLeft');
    const head = run(session, FORWARD, 2);
    expect(head).toEqual(FORWARD);
    expect(session.log.records.map((r) => [r.target, r.source])).toEqual([
      ['shoulderLeft', 'glance'],
    ]);
  });

  it('marks a mirror found by dragging the view as free look', () => {
    const session = new ObservationSession();
    run(session, { yaw: -60, pitch: -8 }, 0.6, true);
    expect(session.log.records[0]).toMatchObject({ target: 'mirrorRight', source: 'freeLook' });
  });
});
