import { buildStreet, START_POSE, streetObstacles } from '../content/maps/street';
import { COMPACT_AUTOMATIC } from '../sim/vehicle/params';
import { DriveSession } from './driveSession';
import { ObservationSession } from './observationSession';

export const street = buildStreet();
export const params = COMPACT_AUTOMATIC;
export const session = new DriveSession(params, streetObstacles(street), START_POSE);
export const observation = new ObservationSession();
