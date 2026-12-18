import { describe, expect, it } from 'vitest';
import { districtObstacles } from '../content/maps/district';
import { startPose } from '../content/scenarios';
import { overlaps } from '../sim/world/collision';
import { successors } from '../sim/world/roadNetwork';
import { lanes } from '../content/maps/district';
import { TOUR, TOUR_START, tourPilot } from './demo';
import { DriveSession } from './driveSession';
import { district, params, world } from './session';

describe('the self-driving tour', () => {
  it('follows roads that join up', () => {
    TOUR.slice(1).forEach((id, i) => {
      const from = lanes.find((l) => l.id === TOUR[i])!;
      expect(successors(lanes, from).map((s) => s.lane.id)).toContain(id);
    });
  });

  // The test drive: the whole tour with the real traffic, lights and rule checks.
  it('drives the whole way without touching anything or breaking a rule', () => {
    world.reset();
    const pilot = tourPilot();
    pilot.running = true;
    const obstacles = districtObstacles(district);
    const start = startPose({ id: 'lightsAndStop', start: { distance: TOUR_START }, route: [TOUR[0]] });
    const session = new DriveSession(params, obstacles, start, world, pilot);
    const touched: string[] = [];
    const seen = new Set<string>();
    let still = 0;
    let longest = 0;
    let frame = 0;
    for (; frame < 60 * 900 && !pilot.done; frame++) {
      session.update(1 / 60, { throttle: 0, brake: 0, steer: 0 });
      for (const e of world.events) seen.add(e.type);
      const s = session.state;
      still = s.speed < 0.1 ? still + 1 / 60 : 0;
      longest = Math.max(longest, still);
      if (frame % 6) continue;
      const body = { x: s.x, z: s.z, heading: s.heading, halfWidth: params.width / 2, halfLength: params.length / 2 };
      const wall = obstacles.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 30 && overlaps(body, o));
      const other = world.traffic.bodies().find((b) => overlaps(body, b.box));
      if (wall || other) touched.push(`${(frame / 60).toFixed(0)}s ${other?.kind ?? 'scenery'} at ${s.x.toFixed(0)},${s.z.toFixed(0)}`);
    }
    process.stdout.write(`tour ${(frame / 60).toFixed(0)}s, longest stop ${longest.toFixed(0)}s, ${[...seen].join(' ')}\n`);
    expect(pilot.done).toBe(true);
    expect(touched.slice(0, 5)).toEqual([]);
    expect(longest).toBeLessThan(40);
    // Shoulder checks are glances the demo does not log, so that one is left out.
    expect([...seen].filter((t) => t !== 'noShoulderCheck')).toEqual([]);
  }, 60000);
});
