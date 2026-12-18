/**
 * Versioned examination requirements. Only enacted law can ever apply to an exam:
 * a proposal does not become current just because its planned date has passed.
 */
export const LEGAL_STATUSES = [
  'proposed',
  'approved-not-promulgated',
  'enacted-not-yet-in-force',
  'in-force',
  'superseded',
] as const;

export type LegalStatus = (typeof LEGAL_STATUSES)[number];

export interface ExamRuleVersion {
  id: string;
  legalStatus: LegalStatus;
  /** ISO dates (YYYY-MM-DD). Set only from promulgated law. */
  validFrom: string | null;
  validUntil: string | null;
  /** Announced date for something not yet law. Informational only. */
  plannedEffectiveDate: string | null;
  totalMinutes: number;
  drivingMinutes: number;
  /** null = not verified for this version. */
  basicManoeuvreCount: number | null;
  verifiedOn: string;
  sources: string[];
  notes: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function fail(message: string): never {
  throw new Error(`Invalid exam rules: ${message}`);
}

export function parseExamRules(input: unknown): ExamRuleVersion[] {
  const versions = (input as { versions?: unknown } | null)?.versions;
  if (!Array.isArray(versions) || versions.length === 0) fail('no versions');
  return versions.map((raw: ExamRuleVersion) => {
    const isDate = (v: unknown) => typeof v === 'string' && ISO_DATE.test(v);
    if (!raw.id) fail('missing id');
    if (!LEGAL_STATUSES.includes(raw.legalStatus)) fail(`${raw.id}: unknown legalStatus`);
    for (const key of ['validFrom', 'validUntil', 'plannedEffectiveDate'] as const) {
      if (raw[key] !== null && !isDate(raw[key])) fail(`${raw.id}: bad ${key}`);
    }
    if (!isDate(raw.verifiedOn)) fail(`${raw.id}: bad verifiedOn`);
    if (!(raw.drivingMinutes > 0 && raw.totalMinutes >= raw.drivingMinutes)) {
      fail(`${raw.id}: bad durations`);
    }
    if (!Array.isArray(raw.sources) || raw.sources.length === 0) fail(`${raw.id}: no source`);
    if (raw.legalStatus === 'enacted-not-yet-in-force' && raw.validFrom === null) {
      fail(`${raw.id}: enacted rules need validFrom`);
    }
    return raw;
  });
}

const ENACTED: readonly LegalStatus[] = ['in-force', 'enacted-not-yet-in-force', 'superseded'];

/** The enacted version that applies on `date`; the latest validFrom wins. */
export function examRulesOn(versions: readonly ExamRuleVersion[], date: string): ExamRuleVersion {
  const applicable = versions
    .filter((v) => ENACTED.includes(v.legalStatus))
    .filter((v) => (v.validFrom ?? '') <= date && (v.validUntil === null || date <= v.validUntil))
    .sort((a, b) => (b.validFrom ?? '').localeCompare(a.validFrom ?? ''));
  return applicable[0] ?? fail(`no enacted rules for ${date}`);
}

/** Announced changes whose planned date has arrived but which were never confirmed as law. */
export function pendingReviewOn(
  versions: readonly ExamRuleVersion[],
  date: string,
): ExamRuleVersion[] {
  return versions.filter(
    (v) =>
      !ENACTED.includes(v.legalStatus) &&
      v.plannedEffectiveDate !== null &&
      v.plannedEffectiveDate <= date,
  );
}
