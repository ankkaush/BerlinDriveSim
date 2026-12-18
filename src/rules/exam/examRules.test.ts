import { describe, expect, it } from 'vitest';
import classB from '../../content/exam/classB.json';
import { examRulesOn, parseExamRules, pendingReviewOn, type ExamRuleVersion } from './examRules';

const versions = parseExamRules(classB);

describe('class B exam rules', () => {
  it('uses the current law today', () => {
    expect(examRulesOn(versions, '2026-12-18')).toMatchObject({
      totalMinutes: 55,
      drivingMinutes: 30,
      basicManoeuvreCount: 3,
    });
  });

  it('never applies an unpromulgated reform, even after its planned date', () => {
    expect(examRulesOn(versions, '2028-01-01').totalMinutes).toBe(55);
    expect(pendingReviewOn(versions, '2028-01-01').map((v) => v.id)).toEqual(['br-drs-365-26']);
    expect(pendingReviewOn(versions, '2026-12-18')).toEqual([]);
  });

  it('switches to enacted rules on their effective date', () => {
    const enacted = versions.map<ExamRuleVersion>((v) =>
      v.id === 'br-drs-365-26'
        ? { ...v, legalStatus: 'enacted-not-yet-in-force', validFrom: '2027-07-01' }
        : v,
    );
    expect(examRulesOn(enacted, '2027-06-30').totalMinutes).toBe(55);
    expect(examRulesOn(enacted, '2027-07-01').totalMinutes).toBe(40);
  });

  it('rejects malformed configuration', () => {
    expect(() => parseExamRules({ versions: [] })).toThrow();
    expect(() =>
      parseExamRules({ versions: [{ ...versions[0], legalStatus: 'maybe' }] }),
    ).toThrow(/legalStatus/);
  });
});
