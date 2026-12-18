/** Who is on the road at the start. */
import { nodeRadius, stopLineAt } from '../../sim/world/roadNetwork';
import { CYCLE_OFFSET, type TrafficSetup, type Zebra } from '../../sim/traffic/traffic';
import { lanes, map } from './district';

const lane = (from: string, to: string) => lanes.find((l) => l.id === `${from}>${to}`)!;

export const zebras: Zebra[] = map.zebras.map((z) => ({
  lane: lane(z.a, z.b),
  distance: z.distance,
}));

const south = 85;
const north = -222;
const x = CYCLE_OFFSET;
/** Distance along a cycle route to the stop line at the lights. */
const lineBefore = (startZ: number, approach: string) => {
  const l = lanes.find((c) => c.id === approach)!;
  return Math.abs(l.from.z + l.dir.z * stopLineAt(l) - startZ);
};

export const trafficSetup: TrafficSetup = {
  lanes,
  zebras,
  cars: [
    { lane: 'A>B', s: 15 },
    { lane: 'B>C', s: 40 },
    { lane: 'C>F', s: 30 },
    { lane: 'F>E', s: 30 },
    { lane: 'E>D', s: 40 },
    { lane: 'D>A', s: 40 },
    { lane: 'E>B', s: 40 },
    { lane: 'B>A', s: 45 - nodeRadius(lane('B', 'A').from) },
    // The outer roads.
    { lane: 'WC>WA', s: 120 },
    { lane: 'WA>WC', s: 60 },
    { lane: 'XD>XE', s: 50 },
    { lane: 'NW>N', s: 30 },
  ],
  cycleRoutes: [
    { from: { x, z: south }, to: { x, z: north }, s: 45 },
    { from: { x, z: south }, to: { x, z: north }, s: 150 },
    { from: { x: -x, z: north }, to: { x: -x, z: south }, s: 60 },
  ],
  cycleStops: [lineBefore(south, 'S>A'), lineBefore(south, 'S>A'), lineBefore(north, 'B>A')],
};
