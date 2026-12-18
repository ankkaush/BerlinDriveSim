import { buildDistrict, districtObstacles, START_POSE } from '../content/maps/district';
import { COMPACT_AUTOMATIC } from '../sim/vehicle/params';
import { DriveSession } from './driveSession';
import { ObservationSession } from './observationSession';
import { RoadWorld } from './roadWorld';

export const district = buildDistrict();
export const params = COMPACT_AUTOMATIC;
export const observation = new ObservationSession();
export const world = new RoadWorld(params, () => observation.log);
export const session = new DriveSession(params, districtObstacles(district), START_POSE, world);
