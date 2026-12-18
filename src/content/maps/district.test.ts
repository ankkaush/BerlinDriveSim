import { describe, expect, it } from 'vitest';
import { pathFor, poseAt } from '../../sim/traffic/paths';
import { overlaps, type Obb } from '../../sim/world/collision';
import {
  LANE_WIDTH,
  locateLane,
  nodeRadius,
  pointOn,
  ROUNDABOUT,
  successors,
} from '../../sim/world/roadNetwork';
import { buildDistrict, districtObstacles, lanes, START_POSE, type SignCode } from './district';

const district = buildDistrict();
const obstacles = districtObstacles(district);
const car = (x: number, z: number, heading: number): Obb => ({
  x,
  z,
  halfWidth: 0.9,
  halfLength: 2.18,
  heading,
});
const hits = (body: Obb) => obstacles.some((o) => overlaps(body, o));
const lane = (id: string) => lanes.find((l) => l.id === id)!;
const signsOn = (id: string): SignCode[] => {
  const l = lane(id);
  return district.signs
    .filter((s) => {
      const dx = s.x - l.from.x;
      const dz = s.z - l.from.z;
      const along = dx * l.dir.x + dz * l.dir.z;
      const right = -dx * l.dir.z + dz * l.dir.x;
      return s.heading === l.heading && along > 0 && along < l.length && right > 0 && right < 7;
    })
    .flatMap((s) => s.codes);
};

describe('district', () => {
  it('is deterministic', () => {
    expect(buildDistrict()).toEqual(district);
  });

  it('keeps every lane free of obstacles from end to end', () => {
    for (const l of lanes) {
      const from = Math.max(nodeRadius(l.from), 3);
      const to = l.length - Math.max(nodeRadius(l.to), 3);
      for (let at = from; at <= to; at += 1) {
        const p = pointOn(l, at, LANE_WIDTH / 2);
        expect(hits(car(p.x, p.z, l.heading)), `${l.id} at ${at}`).toBe(false);
      }
    }
  });

  it('leaves straight crossings of junctions free', () => {
    for (const l of lanes) {
      if (l.to.type === 'roundabout' || l.to.type === 'end') continue;
      for (const next of successors(lanes, l).filter((s) => s.turn === 'straight')) {
        for (let at = l.length - 7; at <= l.length + 7; at += 1) {
          const p = pointOn(l, at, LANE_WIDTH / 2);
          expect(hits(car(p.x, p.z, l.heading)), `${l.id} into ${next.lane.id}`).toBe(false);
        }
      }
    }
  });

  it('can be driven round the roundabout close to the island, but not over it', () => {
    const { island, outer } = ROUNDABOUT;
    for (const r of district.roundabouts) {
      for (let a = 0; a < Math.PI * 2; a += 0.05) {
        // A car heading round the circle, `radius` from the centre.
        const at = (radius: number) =>
          car(r.x + Math.cos(a) * radius, r.z - Math.sin(a) * radius, a);
        expect(hits(at(island + 1.05)), `inner, angle ${a.toFixed(2)}`).toBe(false);
        expect(hits(at(outer - 1.5)), `outer, angle ${a.toFixed(2)}`).toBe(false);
        expect(hits(at(island + 0.6)), `on the island, angle ${a.toFixed(2)}`).toBe(true);
      }
    }
  });

  it('starts the player in a lane', () => {
    expect(locateLane(lanes, START_POSE)?.id).toBe('S>A');
  });

  it('leaves every corner free to drive round', () => {
    for (const l of lanes.filter((x) => x.to.type === 'bend')) {
      const next = successors(lanes, l)[0]!.lane;
      const path = pathFor(l, next);
      for (let s = path.entry - 3; s <= path.length; s += 0.5) {
        const p = poseAt(path, s);
        expect(hits(car(p.x, p.z, p.heading)), `${l.id} into ${next.id} at ${s.toFixed(1)}`).toBe(false);
      }
    }
  });

  it('has no dead ends', () => {
    for (const l of lanes) expect(successors(lanes, l).length, l.id).toBeGreaterThan(0);
    expect(lanes.some((l) => l.to.type === 'end')).toBe(false);
  });

  it('closes every gap, so the car cannot leave the map', () => {
    // Straight lines from each junction centre must end at something solid.
    for (const node of new Set(lanes.map((l) => l.to))) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 36) {
        let blocked = false;
        for (let r = 8; r < 500 && !blocked; r += 0.8) {
          const x = node.x + Math.cos(a) * r;
          const z = node.z + Math.sin(a) * r;
          blocked = obstacles.some((o) =>
            overlaps({ x, z, halfWidth: 0.5, halfLength: 0.5, heading: 0 }, o),
          );
        }
        expect(blocked, `${node.id} towards ${a.toFixed(2)}`).toBe(true);
      }
    }
  }, 30000); // many rays against a whole district
});

describe('junction rules', () => {
  it('matches the control on each approach to its signs', () => {
    expect(lane('S>A').control).toBe('signal');
    expect(signsOn('E>B')).toContain('206');
    expect(lane('E>B').control).toBe('stop');
    expect(signsOn('A>B')).toContain('306');
    expect(signsOn('B>C')).toEqual(expect.arrayContaining(['205', '215']));
    expect(lane('B>C').control).toBe('yield');
  });

  it('leaves right-before-left junctions unsigned', () => {
    for (const l of lanes.filter((x) => x.control === 'rightBeforeLeft')) {
      expect(signsOn(l.id).filter((c) => ['205', '206', '306'].includes(c))).toEqual([]);
    }
  });

  it('signs the way into and out of the 30 zone', () => {
    for (const [into, out] of [
      ['A>D', 'D>A'],
      ['B>E', 'E>B'],
      ['C>F', 'F>C'],
    ]) {
      expect(signsOn(into!)).toContain('274.1');
      expect(signsOn(out!)).toContain('274.2');
      expect(lane(into!).speedLimitKmh).toBe(30);
    }
  });

  it('knows which way each junction exit turns', () => {
    const turns = successors(lanes, lane('S>A')).map((s) => [s.lane.id, s.turn]);
    expect(turns.sort()).toEqual([
      ['A>B', 'straight'],
      ['A>D', 'right'],
      ['A>WA', 'left'],
    ]);
  });
});
