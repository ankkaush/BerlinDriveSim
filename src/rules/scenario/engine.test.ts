import { describe, expect, it } from 'vitest';
import { lanes } from '../../content/maps/district';
import { trafficSetup, zebras } from '../../content/maps/traffic';
import { SCENARIOS, scenario, startPose } from '../../content/scenarios';
import { Traffic } from '../../sim/traffic/traffic';
import { overlaps } from '../../sim/world/collision';
import { pointOn, successors, type Lane } from '../../sim/world/roadNetwork';
import { MissionRun, planRoute, type Instruction } from './engine';

const lane = (id: string) => lanes.find((l) => l.id === id)!;
const on = (l: Lane, along: number, speed = 5) => ({
  ...pointOn(l, along, 1.6),
  heading: l.heading,
  speed,
});

/** Drives the middle of each lane in turn and collects what was said. */
function follow(route: string[], run = new MissionRun(lanes, zebras, route)) {
  const said: (Instruction | null)[] = [];
  route.forEach((id, i) => {
    run.update(i, on(lane(id), lane(id).length / 2), []);
    said.push(run.instruction);
  });
  return { run, said };
}

describe('missions', () => {
  it.each(SCENARIOS)('$id has a drivable route and a free start', ({ id, route }) => {
    route.slice(1).forEach((next, i) => {
      expect(successors(lanes, lane(route[i]!)).map((s) => s.lane.id)).toContain(next);
    });
    const start = { ...startPose(scenario(id)), halfWidth: 1.2, halfLength: 3 };
    for (const body of new Traffic(trafficSetup).bodies()) expect(overlaps(start, body.box)).toBe(false);
  });

  it('gives the turns, then asks to stop, then debriefs without detours', () => {
    const { route } = scenario('lightsAndStop');
    const { run, said } = follow(route);
    expect(said.slice(0, 5).map((s) => s?.say)).toEqual(['right', 'left', 'left', 'left', 'straight']);
    expect(run.instruction).toEqual({ say: 'stopRight' });
    run.update(99, on(lane('A>S'), 50, 0), [{ id: 1, type: 'redLight', time: 5 }]);
    expect(run.debrief).toMatchObject({ detours: 0, serious: true, events: [{ type: 'redLight', count: 1 }] });
  });

  it('counts roundabout exits', () => {
    expect(follow(scenario('roundabout').route).said[0]).toEqual({ say: 'roundabout', exit: 1 });
    expect(follow(scenario('rightBeforeLeft').route).said[3]).toEqual({ say: 'roundabout', exit: 3 });
  });

  it('plans again after a wrong turn', () => {
    const run = new MissionRun(lanes, zebras, scenario('lightsAndStop').route);
    run.update(0, on(lane('S>A'), 40), []);
    run.update(1, on(lane('A>B'), 30), []); // straight on instead of right
    // Shortest way back is round the roundabout, so: straight on for now.
    expect(run.instruction).toEqual({ say: 'straight' });
    expect(planRoute(lanes, lane('A>B'), 'A>D').map((l) => l.id)).toEqual(['A>B', 'B>C', 'C>B', 'B>A', 'A>D']);
    run.update(2, on(lane('B>C'), 40), []);
    run.update(3, on(lane('C>B'), 40), []);
    run.update(4, on(lane('B>A'), 40), []);
    expect(run.instruction).toEqual({ say: 'left' }); // back on to the mission's next road
  });

  it('just says to follow the road into a bend', () => {
    const run = new MissionRun(lanes, zebras, scenario('lightsAndStop').route);
    run.update(0, on(lane('WA>SW'), 40), []);
    expect(run.instruction).toEqual({ say: 'followRoad' });
    expect(run.coach).not.toContain('turn');
  });
});
