/**
 * Game progress. XP and badges are a game, not an exam result: no official points
 * system exists. Safety earns points; speed and repetition do not.
 */
import { MANOEUVRES, type ManoeuvreId } from '../../content/manoeuvres/layouts';
import { SCENARIOS, type MissionId } from '../../content/scenarios';
import { EVENT_SEVERITY, type EventType } from '../driving/monitor';
import { SERIOUS } from '../scenario/engine';

export const BADGES = [
  'firstMission',
  'cleanDrive',
  'examClean',
  'observer',
  'fullStop',
  'allMissions',
  'firstManoeuvre',
  'allManoeuvres',
] as const;
export type BadgeId = (typeof BADGES)[number];

type Mode = 'learn' | 'exam';

export interface Progress {
  version: 1;
  /** Best XP reached, by `mission:<id>:<mode>` or `manoeuvre:<id>`. */
  best: Record<string, number>;
  badges: BadgeId[];
}

export const NEW_PROGRESS: Progress = { version: 1, best: {}, badges: [] };

export type Outcome =
  | { kind: 'mission'; id: MissionId; mode: Mode; events: readonly EventType[] }
  | { kind: 'manoeuvre'; id: ManoeuvreId; clean: boolean };

export interface Award {
  /** XP this attempt was worth. */
  worth: number;
  /** XP actually added: only the improvement on the best so far. */
  gained: number;
  badges: BadgeId[];
}

export const XP = {
  missionClean: 100,
  missionTipsOnly: 70,
  missionViolations: 40,
  missionSerious: 0,
  examFactor: 1.5,
  manoeuvreClean: 60,
  perLevel: 200,
} as const;

export function worth(outcome: Outcome): number {
  if (outcome.kind === 'manoeuvre') return outcome.clean ? XP.manoeuvreClean : 0;
  const { events, mode } = outcome;
  const base = events.some((e) => SERIOUS.includes(e))
    ? XP.missionSerious
    : events.some((e) => EVENT_SEVERITY[e] !== 'advice')
      ? XP.missionViolations
      : events.length > 0
        ? XP.missionTipsOnly
        : XP.missionClean;
  return mode === 'exam' ? base * XP.examFactor : base;
}

export const totalXp = (p: Progress) => Object.values(p.best).reduce((sum, v) => sum + v, 0);

export const level = (xp: number) => ({
  level: Math.floor(xp / XP.perLevel) + 1,
  into: xp % XP.perLevel,
});

export const bestFor = (p: Progress, key: string) => p.best[key] ?? 0;
export const missionKey = (id: MissionId, mode: Mode) => `mission:${id}:${mode}`;
export const manoeuvreKey = (id: ManoeuvreId) => `manoeuvre:${id}`;

function earned(outcome: Outcome, best: Record<string, number>): BadgeId[] {
  if (outcome.kind === 'manoeuvre') {
    if (!outcome.clean) return [];
    const all = MANOEUVRES.every((id) => (best[manoeuvreKey(id)] ?? 0) > 0);
    return all ? ['firstManoeuvre', 'allManoeuvres'] : ['firstManoeuvre'];
  }
  const { events, mode, id } = outcome;
  const safe = !events.some((e) => SERIOUS.includes(e));
  const badges: BadgeId[] = ['firstMission'];
  if (events.length === 0) badges.push('cleanDrive');
  if (events.length === 0 && mode === 'exam') badges.push('examClean');
  if (safe && !events.includes('noShoulderCheck')) badges.push('observer');
  if (id === 'lightsAndStop' && safe) badges.push('fullStop');
  // A mission is only worth XP without a serious error, so XP marks it as done safely.
  const done = (m: MissionId) => (['learn', 'exam'] as const).some((md) => (best[missionKey(m, md)] ?? 0) > 0);
  if (SCENARIOS.every((s) => done(s.id))) badges.push('allMissions');
  return badges;
}

export function award(progress: Progress, outcome: Outcome): { progress: Progress; award: Award } {
  const key =
    outcome.kind === 'mission' ? missionKey(outcome.id, outcome.mode) : manoeuvreKey(outcome.id);
  const value = worth(outcome);
  const before = bestFor(progress, key);
  const best = value > before ? { ...progress.best, [key]: value } : progress.best;
  const badges = earned(outcome, best).filter((b) => !progress.badges.includes(b));
  return {
    progress: { version: 1, best, badges: [...progress.badges, ...badges] },
    award: { worth: value, gained: Math.max(0, value - before), badges },
  };
}

/** Saved data is untrusted: anything unexpected starts afresh or is dropped. */
export function parseProgress(text: string | null): Progress {
  try {
    const data = JSON.parse(text ?? '') as Progress;
    if (data.version !== 1) return NEW_PROGRESS;
    const best = Object.fromEntries(
      Object.entries(data.best).filter(([, v]) => Number.isFinite(v) && v >= 0),
    );
    return { version: 1, best, badges: data.badges.filter((b) => BADGES.includes(b)) };
  } catch {
    return NEW_PROGRESS;
  }
}
