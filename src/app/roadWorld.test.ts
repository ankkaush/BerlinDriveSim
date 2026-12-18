import { describe, expect, it } from 'vitest';
import { buildDistrict, districtObstacles, START_POSE } from '../content/maps/district';
import { EMPTY_LOG } from '../sim/observation/tracker';
import { COMPACT_AUTOMATIC as P } from '../sim/vehicle/params';
import { DriveSession } from './driveSession';
import { RoadWorld } from './roadWorld';

describe('road world', () => {
  it('lets the player drive from the start, collects events and resets', () => {
    const world = new RoadWorld(P, () => EMPTY_LOG);
    const session = new DriveSession(P, districtObstacles(buildDistrict()), START_POSE, world);
    const run = (seconds: number, throttle: number, brake: number) => {
      for (let i = 0; i < seconds * 60; i++) session.update(1 / 60, { throttle, brake, steer: 0 });
    };
    run(1, 0, 0.6);
    expect(session.shift('D')).toBeNull();
    session.toggleHandbrake();
    run(12, 1, 0);
    expect(world.events.map((e) => e.type)).toContain('speeding');
    session.reset();
    expect(world.events).toEqual([]);
    expect(session.state).toMatchObject(START_POSE);
  });
});
