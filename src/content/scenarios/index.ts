/** Missions are data: a start and the lanes to drive, in order. */
import { LANE_WIDTH, pointOn } from '../../sim/world/roadNetwork';
import { lanes } from '../maps/district';
import lightsAndStop from './lightsAndStop.json';
import rightBeforeLeft from './rightBeforeLeft.json';
import roundabout from './roundabout.json';

export type MissionId = 'lightsAndStop' | 'rightBeforeLeft' | 'roundabout';

export interface Scenario {
  id: MissionId;
  /** Metres along the first lane of the route. */
  start: { distance: number };
  route: string[];
}

export const SCENARIOS = [lightsAndStop, rightBeforeLeft, roundabout] as Scenario[];

export const scenario = (id: MissionId) => SCENARIOS.find((s) => s.id === id)!;

export function startPose({ route, start }: Scenario) {
  const lane = lanes.find((l) => l.id === route[0])!;
  return { ...pointOn(lane, start.distance, LANE_WIDTH / 2), heading: lane.heading };
}
