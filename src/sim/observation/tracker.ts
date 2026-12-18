/**
 * Records which zones the driver checked. It only records: judging whether a check
 * was needed, in time or enough belongs to the scenario and exam rules.
 */
import type { Gear } from '../vehicle/vehicle';
import type { Indicator } from '../vehicle/indicators';
import type { GlanceTarget } from './glance';
import type { ObservationTarget } from './gaze';

/** 'glance' came from a check key or button, 'freeLook' from dragging the view. */
export type ObservationSource = 'glance' | 'freeLook';

/** What the car was doing when the check registered. */
export interface DrivingContext {
  speed: number;
  gear: Gear;
  indicator: Indicator;
}

export interface ObservationRecord extends DrivingContext {
  target: GlanceTarget;
  source: ObservationSource;
  /** Simulation time the gaze arrived, seconds. */
  startedAt: number;
  /** Time the gaze rested there, seconds. */
  duration: number;
}

/**
 * How long the gaze must rest before it counts, so sweeping past a mirror does not.
 * A simulator threshold, not an official examination value.
 */
export const DWELL_SECONDS = 0.3;
const MAX_RECORDS = 2000;

export interface ObservationLog {
  time: number;
  gazeOn: GlanceTarget | null;
  gazeSince: number;
  records: readonly ObservationRecord[];
}

export const EMPTY_LOG: ObservationLog = { time: 0, gazeOn: null, gazeSince: 0, records: [] };

export function trackGaze(
  log: ObservationLog,
  gaze: ObservationTarget | null,
  source: ObservationSource,
  context: DrivingContext,
  dt: number,
): ObservationLog {
  const time = log.time + dt;
  const target = gaze === 'road' ? null : gaze;
  if (target !== log.gazeOn) return { ...log, time, gazeOn: target, gazeSince: time };
  if (!target) return { ...log, time };

  const duration = time - log.gazeSince;
  if (duration < DWELL_SECONDS) return { ...log, time };

  const last = log.records.at(-1);
  const records =
    last?.startedAt === log.gazeSince
      ? [...log.records.slice(0, -1), { ...last, duration }]
      : [
          ...log.records,
          { target, source, startedAt: log.gazeSince, duration, ...context },
        ].slice(-MAX_RECORDS);
  return { ...log, time, records };
}

/** Seconds since this zone was last being checked, or null if it never was. */
export function secondsSinceCheck(log: ObservationLog, target: GlanceTarget): number | null {
  for (let i = log.records.length - 1; i >= 0; i--) {
    const r = log.records[i];
    if (r?.target === target) return Math.max(0, log.time - (r.startedAt + r.duration));
  }
  return null;
}
