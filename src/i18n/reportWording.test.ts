import { describe, expect, it } from 'vitest';
import { NOT_ASSESSED_AREAS } from '../rules/exam/report';
import de from './locales/de.json';
import en from './locales/en.json';

const strings = (node: object): string[] =>
  Object.values(node).flatMap((v) => (typeof v === 'string' ? [v] : strings(v as object)));

describe('report wording', () => {
  it('words the outcomes as agreed, in both languages', () => {
    expect([en.exam.critical, en.exam.noneDetected]).toEqual([
      'Mock exam ended — critical error',
      'No configured errors detected',
    ]);
    expect([de.exam.critical, de.exam.noneDetected]).toEqual([
      'Probeprüfung beendet – kritischer Fehler',
      'Keine konfigurierten Fehler erkannt',
    ]);
  });

  it('names every area that is not assessed, in both languages', () => {
    for (const locale of [en, de]) {
      expect(Object.keys(locale.exam.area).sort()).toEqual([...NOT_ASSESSED_AREAS].sort());
    }
  });

  it('never declares a pass or a fail anywhere in the interface', () => {
    for (const text of strings(en)) {
      expect(text).not.toMatch(/\b(passed|failed|you pass|you fail)\b|no errors (were )?found/i);
    }
    for (const text of strings(de)) expect(text).not.toMatch(/bestanden|durchgefallen/i);
  });
});
