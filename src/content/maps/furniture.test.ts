import { describe, expect, it } from 'vitest';
import { DriveSession } from '../../app/driveSession';
import { COMPACT_AUTOMATIC } from '../../sim/vehicle/params';
import { overlaps, type Obb } from '../../sim/world/collision';
import { ROAD_HALF_WIDTH } from '../../sim/world/roadNetwork';
import { BUILDING_LINE, buildDistrict, DIMENSIONS, districtObstacles } from './district';

const district = buildDistrict();
const all = districtObstacles(district);
const added = all.slice(-district.furniture.length);
const others = all.slice(0, -district.furniture.length);

const CYCLE_EDGE = ROAD_HALF_WIDTH + DIMENSIONS.cycleWidth;
/** Width to leave free in front of the houses for people on foot. */
const WALKWAY = 2.5;

/** Distance of a box from the centre line of the arm it stands on, and along that arm. */
const place = (o: Obb) => {
  const alongX = Math.abs(o.x) > Math.abs(o.z);
  return { across: Math.abs(alongX ? o.z : o.x), along: Math.abs(alongX ? o.x : o.z) };
};

describe('street furniture', () => {
  it('stands between the cycle track and the walkway', () => {
    for (const [i, o] of added.entries()) {
      const { across } = place(o);
      const name = JSON.stringify(district.furniture[i]);
      expect(across - o.halfWidth, name).toBeGreaterThanOrEqual(CYCLE_EDGE - 1e-9);
      expect(across + o.halfWidth, name).toBeLessThanOrEqual(BUILDING_LINE - WALKWAY);
    }
  });

  it('keeps clear of the junction, so that nobody is hidden on the way in', () => {
    for (const o of added) expect(place(o).along - o.halfLength).toBeGreaterThan(12);
  });

  it('does not crowd lamps, signs, signals, trees or buildings', () => {
    for (const [i, o] of added.entries()) {
      const roomy = { ...o, halfLength: o.halfLength + 1 };
      const hit = others.find((other) => overlaps(roomy, other));
      expect(hit, JSON.stringify(district.furniture[i])).toBeUndefined();
    }
  });

  it('stops a car that drives into it', () => {
    for (const [i, o] of added.entries()) {
      // Start on the road beside the object, facing it, and hold the accelerator.
      const alongX = Math.abs(o.x) > Math.abs(o.z);
      const towards = Math.sign(alongX ? o.z : o.x);
      const start = alongX
        ? { x: o.x, z: o.z - towards * 4, heading: towards > 0 ? Math.PI : 0 }
        : { x: o.x - towards * 4, z: o.z, heading: towards > 0 ? -Math.PI / 2 : Math.PI / 2 };
      // Only this object is solid, so that nothing else can stop the car first.
      const session = new DriveSession(COMPACT_AUTOMATIC, [o], start);
      const press = { throttle: 0, brake: 1, steer: 0 };
      session.update(0.1, press);
      session.shift('D');
      session.toggleHandbrake();
      let hit = false;
      for (let frame = 0; frame < 300; frame++) {
        hit = session.update(1 / 60, { throttle: 0.6, brake: 0, steer: 0 }) || hit;
      }
      const name = JSON.stringify(district.furniture[i]);
      expect(hit, name).toBe(true);
      const reached = alongX ? session.state.z : session.state.x;
      expect(reached * towards, name).toBeLessThan(Math.abs(alongX ? o.z : o.x));
    }
  });
});
