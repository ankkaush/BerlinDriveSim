import { describe, expect, it } from 'vitest';
import { DriveSession } from '../../app/driveSession';
import { COMPACT_AUTOMATIC } from '../../sim/vehicle/params';
import { overlaps, type Obb } from '../../sim/world/collision';
import { ROAD_HALF_WIDTH } from '../../sim/world/roadNetwork';
import { BUILDING_LINE, buildDistrict, DIMENSIONS, districtObstacles, lanes } from './district';

const district = buildDistrict();
const all = districtObstacles(district);
const added = all.slice(-district.furniture.length);
const others = all.slice(0, -district.furniture.length);

const CYCLE_EDGE = ROAD_HALF_WIDTH + DIMENSIONS.cycleWidth;
/** Width to leave free in front of the houses for people on foot. */
const WALKWAY = 2.5;

/** The road an object stands beside: how far from its centre line, and from its ends. */
const place = (o: Obb) => {
  const beside = lanes
    .map((l) => {
      const dx = o.x - l.from.x;
      const dz = o.z - l.from.z;
      return { l, along: dx * l.dir.x + dz * l.dir.z, right: -dx * l.dir.z + dz * l.dir.x };
    })
    .filter((p) => p.along >= 0 && p.along <= p.l.length)
    .sort((a, b) => Math.abs(a.right) - Math.abs(b.right))[0]!;
  const sign = Math.sign(beside.right);
  return {
    across: Math.abs(beside.right),
    fromEnd: Math.min(beside.along, beside.l.length - beside.along),
    /** Unit vector from the road's centre towards the object. */
    out: { x: -beside.l.dir.z * sign, z: beside.l.dir.x * sign },
  };
};

describe('street furniture', () => {
  it('lines every longer road of the district', () => {
    for (const l of lanes.filter((x) => x.length >= 75)) {
      const near = added.filter((o) => {
        const along = (o.x - l.from.x) * l.dir.x + (o.z - l.from.z) * l.dir.z;
        const right = -(o.x - l.from.x) * l.dir.z + (o.z - l.from.z) * l.dir.x;
        return along > 0 && along < l.length && Math.abs(right) < BUILDING_LINE;
      });
      expect(near.length, l.id).toBeGreaterThan(0);
    }
  });

  it('stands between the cycle track and the walkway', () => {
    for (const [i, o] of added.entries()) {
      const { across } = place(o);
      const name = JSON.stringify(district.furniture[i]);
      expect(across - o.halfWidth, name).toBeGreaterThanOrEqual(CYCLE_EDGE - 1e-9);
      expect(across + o.halfWidth, name).toBeLessThanOrEqual(BUILDING_LINE - WALKWAY);
    }
  });

  it('keeps clear of junctions, so that nobody is hidden on the way in', () => {
    for (const o of added) expect(place(o).fromEnd - o.halfLength).toBeGreaterThan(12);
  });

  it('does not crowd lamps, signs, signals, trees, buildings or each other', () => {
    for (const [i, o] of added.entries()) {
      const roomy = { ...o, halfLength: o.halfLength + 1 };
      const hit = [...others, ...added.filter((a) => a !== o)].find((other) => overlaps(roomy, other));
      expect(hit, JSON.stringify(district.furniture[i])).toBeUndefined();
    }
  });

  it('stops a car that drives into it', () => {
    for (const [i, o] of added.entries()) {
      // Start on the road side of the object, facing it, and hold the accelerator.
      const { out } = place(o);
      const start = { x: o.x - out.x * 4, z: o.z - out.z * 4, heading: Math.atan2(-out.x, -out.z) };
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
      const beyond = (session.state.x - o.x) * out.x + (session.state.z - o.z) * out.z;
      expect(beyond, name).toBeLessThan(0);
    }
  });
});
