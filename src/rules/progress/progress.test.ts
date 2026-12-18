import { describe, expect, it } from 'vitest';
import { MANOEUVRES } from '../../content/manoeuvres/layouts';
import { award, level, NEW_PROGRESS, parseProgress, totalXp, worth, type Outcome } from './progress';

const mission = (events: Extract<Outcome, { kind: 'mission' }>['events'], mode: 'learn' | 'exam' = 'learn') =>
  ({ kind: 'mission', id: 'lightsAndStop', mode, events }) as const;

describe('progress', () => {
  it('rewards safety', () => {
    expect(worth(mission([]))).toBe(100);
    expect(worth(mission(['noShoulderCheck']))).toBe(70);
    expect(worth(mission(['speeding']))).toBe(40);
    expect(worth(mission(['redLight', 'noShoulderCheck']))).toBe(0);
    expect(worth(mission([], 'exam'))).toBe(150);
  });

  it('adds only improvements, so repeating cannot farm XP', () => {
    const first = award(NEW_PROGRESS, mission(['speeding']));
    expect(first.award).toMatchObject({ gained: 40, worth: 40 });
    const better = award(first.progress, mission([]));
    expect(better.award.gained).toBe(60);
    const again = award(better.progress, mission([]));
    expect(again.award).toMatchObject({ gained: 0, badges: [] });
    expect(totalXp(again.progress)).toBe(100);
  });

  it('gives badges once', () => {
    const { progress, award: a } = award(NEW_PROGRESS, mission([]));
    expect(a.badges).toEqual(['firstMission', 'cleanDrive', 'observer', 'fullStop']);
    expect(award(progress, mission([], 'exam')).award.badges).toEqual(['examClean']);
    expect(award(NEW_PROGRESS, mission(['stopSign'])).award.badges).toEqual(['firstMission']);
  });

  it('counts the manoeuvres', () => {
    let progress = NEW_PROGRESS;
    for (const id of MANOEUVRES) progress = award(progress, { kind: 'manoeuvre', id, clean: true }).progress;
    expect(progress.badges).toEqual(['firstManoeuvre', 'allManoeuvres']);
    expect(award(NEW_PROGRESS, { kind: 'manoeuvre', id: 'bayPark', clean: false }).award).toMatchObject({ gained: 0, badges: [] });
    expect(level(totalXp(progress))).toEqual({ level: 2, into: 100 });
  });

  it('survives damaged saved data', () => {
    for (const bad of [null, '', 'x', '{}', '{"version":2}', '{"version":1}']) {
      expect(parseProgress(bad)).toEqual(NEW_PROGRESS);
    }
    const odd = '{"version":1,"best":{"a":5,"b":"9","c":-1},"badges":["observer","nope"]}';
    expect(parseProgress(odd)).toEqual({ version: 1, best: { a: 5 }, badges: ['observer'] });
  });
});
