import { describe, expect, it } from 'vitest';
import { zebras } from '../../content/maps/traffic';
import { lanes } from '../../content/maps/district';
import { EMPTY_LOG, trackGaze, type ObservationLog } from '../../sim/observation/tracker';
import { makePath, pathFor, poseAt } from '../../sim/traffic/paths';
import { signalColor } from '../../sim/traffic/signals';
import type { Agent, Traffic } from '../../sim/traffic/traffic';
import type { Indicator } from '../../sim/vehicle/indicators';
import { DrivingMonitor, type EventType } from './monitor';

const DT = 0.05;
const lane = (id: string) => lanes.find((l) => l.id === id)!;
type Traffic_ = Pick<Traffic, 'agents' | 'pedestrians' | 'pose'>;
const empty: Traffic_ = { agents: [], pedestrians: [], pose: (a) => poseAt(a.path, a.s) };

interface Drive {
  speed?: number;
  indicator?: Indicator;
  /** Simulation time when setting off. */
  at?: number;
  traffic?: Traffic_;
  observations?: ObservationLog;
  /** Stand still for a second this far along. */
  pauseAt?: number;
}

/** Moves a player along the points and collects what was reported. */
function drive(points: { x: number; z: number }[], options: Drive = {}): EventType[] {
  const { speed = 6, indicator = 'off', at = 2, traffic = empty, observations = EMPTY_LOG } = options;
  let { pauseAt } = options;
  const monitor = new DrivingMonitor(lanes, zebras);
  const path = makePath(points);
  const events: EventType[] = [];
  let time = at;
  const step = (s: number, v: number) => {
    time += DT;
    const player = { ...poseAt(path, s), speed: v, indicator };
    events.push(...monitor.update({ dt: DT, time, player, traffic, observations }).map((e) => e.type));
  };
  for (let s = 0; s < path.length; s += speed * DT) {
    if (pauseAt !== undefined && s >= pauseAt) {
      for (let i = 0; i < 20; i++) step(s, 0);
      pauseAt = undefined;
    }
    step(s, speed);
  }
  return events;
}

/** A route through one junction, starting `before` metres short of it. */
function through(from: string, to: string, before = 25) {
  const path = pathFor(lane(from), lane(to));
  const start = poseAt(path, path.entry - before);
  const last = path.points.at(-1)!;
  const onward = lane(to).dir;
  return [
    { x: start.x, z: start.z },
    ...path.points.slice(1),
    { x: last.x + onward.x * 15, z: last.z + onward.z * 15 },
  ];
}

/** A car partway to a junction, as the monitor sees it. */
function car(from: string, to: string, short: number, speed: number): Agent {
  const path = pathFor(lane(from), lane(to));
  return {
    id: 1, kind: 'car', lane: lane(from), next: lane(to), path, s: path.entry - 2.2 - short,
    speed, waited: 0, cleared: false, stopped: false, visible: true, color: '',
  };
}

const timeWhen = (color: string) => {
  let t = 0;
  while (signalColor('northSouth', t) !== color) t += 0.5;
  return t;
};

describe('driving rules', () => {
  it('reports driving through a red light, but not a green one', () => {
    const route = through('S>A', 'A>B');
    expect(drive(route, { at: timeWhen('red') })).toContain('redLight');
    expect(drive(route, { at: timeWhen('green') })).not.toContain('redLight');
  });

  it('wants a full stop at the STOP sign', () => {
    const route = through('E>B', 'B>C');
    expect(drive(route, { indicator: 'right' })).toContain('stopSign');
    // Front bumper just behind the line, 25 m run-up minus the bumper and the line.
    expect(drive(route, { indicator: 'right', pauseAt: 25 - 0.4 - 2.175 - 1 })).not.toContain('stopSign');
  });

  it('reports speeding over the limit of the road', () => {
    const zone = [{ x: 20, z: 1.6 }, { x: 80, z: 1.6 }];
    expect(drive(zone, { speed: 40 / 3.6 })).toContain('speeding');
    expect(drive(zone, { speed: 31 / 3.6 })).toEqual([]);
    expect(drive(zone, { speed: 34 / 3.6 })).toEqual(['speeding']);
    expect(drive(zone, { speed: 40 / 3.6 })).toContain('speedingSerious');
    const main = [{ x: 1.6, z: -20 }, { x: 1.6, z: -55 }];
    expect(drive(main, { speed: 49 / 3.6 })).toEqual([]);
  });

  it('wants a signal and a shoulder check when turning', () => {
    const route = through('S>A', 'A>D');
    const green = timeWhen('green');
    expect(drive(route, { at: green })).toEqual(['noIndicator', 'noShoulderCheck']);
    let log = EMPTY_LOG;
    for (let i = 0; i < 60; i++) {
      log = trackGaze(log, 'shoulderRight', 'glance', { speed: 0, gear: 'D', indicator: 'right' }, 0.01);
    }
    expect(drive(route, { at: green, indicator: 'right', observations: log })).toEqual([]);
  });

  it('applies right before left where nothing is signed', () => {
    const eastbound = car('B>E', 'E>D', 3, 5);
    const traffic = { ...empty, agents: [eastbound] };
    // Southbound (F to E), traffic from the west comes from the right.
    expect(drive(through('F>E', 'E>D'), { traffic, speed: 8 })).toContain('rightOfWay');
    // Northbound (D to E), the same car comes from the left and must wait instead.
    expect(drive(through('D>E', 'E>F'), { traffic, speed: 8 })).not.toContain('rightOfWay');
  });

  it('reports not waiting for a pedestrian on the zebra', () => {
    const zebra = zebras[0]!;
    const pedestrians = [{ zebra, state: 'crossing' as const, offset: 0, side: 1 as const, timer: 0 }];
    const route = [{ x: 1.6, z: -40 }, { x: 1.6, z: -80 }];
    expect(drive(route, { traffic: { ...empty, pedestrians } })).toEqual(['zebra']);
    expect(drive(route)).toEqual([]);
  });

  it('reports turning across a cyclist going straight on', () => {
    const bike: Agent = {
      ...car('S>A', 'A>B', 0, 4.5),
      kind: 'bike',
      path: makePath([{ x: 6.7, z: 30 }, { x: 6.7, z: -30 }]),
      s: 22,
    };
    const events = drive(through('S>A', 'A>D', 12), {
      at: timeWhen('green'),
      indicator: 'right',
      traffic: { ...empty, agents: [bike] },
    });
    expect(events).toContain('cyclist');
  });

  it('reports indicating on the way into the roundabout', () => {
    expect(drive(through('B>C', 'C>N'), { indicator: 'right' })).toContain('indicatedOnEntry');
    expect(drive(through('B>C', 'C>N'))).toEqual([]);
  });

  it('counts pushing against one thing as one collision', () => {
    const monitor = new DrivingMonitor(lanes, zebras);
    expect(monitor.collision('car', 1)).toHaveLength(1);
    expect(monitor.collision('car', 2)).toHaveLength(0);
    expect(monitor.collision('pedestrian', 10)[0]?.type).toBe('collisionPedestrian');
  });
});
