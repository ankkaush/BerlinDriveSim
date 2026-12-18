import { describe, expect, it } from 'vitest';
import { EVENT_SEVERITY, type EventType } from '../driving/monitor';
import type { Check } from '../manoeuvres/attempt';
import { SERIOUS } from '../scenario/engine';
import { classify, CRITICAL_BASIS } from './report';

const event = (type: EventType) => ({ type, count: 1 });
const check = (id: Check['id'], basis: Check['basis'] = 'official'): Check => ({ id, ok: false, basis });
const parking = (...checks: Check[]) => [{ id: 'parallelPark' as const, checks }];

describe('mock exam report', () => {
  it('separates critical, recorded and unreliable findings', () => {
    const report = classify(
      [event('redLight'), event('noIndicator'), event('noShoulderCheck')],
      parking(check('kerbDistance'), check('observation', 'simulator')),
    );
    expect(report.outcome).toBe('critical');
    expect(report.critical.map((f) => f.kind === 'event' && f.type)).toEqual(['redLight']);
    expect(report.recorded).toHaveLength(2);
    expect(report.unreliable).toHaveLength(2);
  });

  it('does not let unreliable observation change the outcome', () => {
    const report = classify([event('noShoulderCheck')], parking(check('observation', 'simulator')));
    expect(report.outcome).toBe('noneDetected');
  });

  it('records without stopping: ordinary speeding, indicator, zebra, cyclist, manoeuvre errors', () => {
    for (const type of ['speeding', 'noIndicator', 'indicatedOnEntry', 'zebra', 'cyclist'] as const) {
      expect(classify([event(type)], []).outcome).toBe('recorded');
    }
    expect(classify([], parking(check('corrections'))).outcome).toBe('recorded');
  });

  it('treats contact in a manoeuvre as critical and lists what was not reached', () => {
    const report = classify([], [...parking(check('contact')), { id: 'hardBrake', checks: null }]);
    expect(report.outcome).toBe('critical');
    expect(report.notReached).toEqual(['hardBrake']);
  });

  it('gives a stated basis for every condition that stops the exam, and no others', () => {
    expect(Object.keys(CRITICAL_BASIS).sort()).toEqual([...SERIOUS].sort());
    expect(CRITICAL_BASIS.speedingSerious).toBe('orientation');
    for (const type of SERIOUS) expect(EVENT_SEVERITY[type]).toBeDefined();
  });
});
