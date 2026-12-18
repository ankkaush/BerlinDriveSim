import { buildDistrict, districtObstacles, START_POSE } from '../content/maps/district';
import { COMPACT_AUTOMATIC } from '../sim/vehicle/params';
import { DriveSession } from './driveSession';
import { ObservationSession } from './observationSession';

export const district = buildDistrict();
export const params = COMPACT_AUTOMATIC;
export const session = new DriveSession(params, districtObstacles(district), START_POSE);
export const observation = new ObservationSession();
