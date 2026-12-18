/** The self-driving tour for filming: open the app with `?demo` at the end of the address. */
import { districtObstacles, lanes } from '../content/maps/district';
import { startPose } from '../content/scenarios';
import { Autopilot } from './autopilot';
import { district, params, session, world } from './session';

/** Lights, zebra, roundabout, 30 zone, STOP sign, the west street and back. */
export const TOUR = [
  'S>A', 'A>B', 'B>C', 'C>F', 'F>E', 'E>B', 'B>A', 'A>WA', 'WA>WC', 'WC>C', 'C>B', 'B>A', 'A>D',
] as const;
export const TOUR_START = 30;

export const isDemo = () => new URLSearchParams(window.location.search).has('demo');

export function tourPilot() {
  const route = TOUR.map((id) => lanes.find((l) => l.id === id)!);
  return new Autopilot(params, world.traffic, route, TOUR_START);
}

let pilot: Autopilot | null = null;
export const demoPilot = () => pilot;

/** Puts the car at the start of the tour, standing until `startTour`. */
export function prepareTour() {
  pilot = tourPilot();
  const start = startPose({ id: 'lightsAndStop', start: { distance: TOUR_START }, route: [TOUR[0]] });
  session.load(districtObstacles(district), start, world, pilot);
}

/** Starts from zero, so that every showing is the same drive as the tested one. */
export function startTour() {
  prepareTour();
  pilot!.running = true;
}
