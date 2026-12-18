import { describe, expect, it } from 'vitest';
import { lanes } from '../../content/maps/district';
import { zebras } from '../../content/maps/traffic';
import { pointOn, successors } from '../../sim/world/roadNetwork';
import { examManoeuvres, ExamDrive, examRoute, verdict } from './mockExam';

const lane = (id: string) => lanes.find((l) => l.id === id)!;
const seeded = () => {
  let s = 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const on = (id: string, along: number, speed: number) => ({
  ...pointOn(lane(id), along, 1.6),
  heading: lane(id).heading,
  speed,
});

describe('mock exam', () => {
  it('makes a connected route without dead ends that visits every through road', () => {
    const route = examRoute(lanes, 'S>A', seeded(), 200);
    route.slice(1).forEach((id, i) => {
      expect(successors(lanes, lane(route[i]!)).map((s) => s.lane.id)).toContain(id);
      expect(lane(id).to.type).not.toBe('end');
    });
    const through = lanes.filter((l) => l.to.type !== 'end' && l.from.type !== 'end');
    for (const l of through) expect(route).toContain(l.id);
  });

  it('picks one reversing task and two others', () => {
    const random = seeded();
    for (let i = 0; i < 30; i++) {
      const [first, ...rest] = examManoeuvres(random);
      expect(['reverseCorner', 'parallelPark']).toContain(first);
      expect(rest).toHaveLength(2);
      expect(new Set(rest).size).toBe(2);
      for (const id of rest) expect(['turnAround', 'bayPark', 'hardBrake']).toContain(id);
    }
  });

  const drive = () => new ExamDrive(lanes, zebras, ['S>A', 'A>B', 'B>C'], 60);

  it('asks to stop when the time is up and ends once the car has stopped', () => {
    const exam = drive();
    exam.update(0, on('S>A', 30, 0), []);
    exam.update(61, on('S>A', 40, 0), []);
    expect(exam.run.instruction).toEqual({ say: 'stopRight' });
    exam.update(62, on('S>A', 40, 0), []); // was already standing: must move off first
    expect(exam.over).toBeNull();
    exam.update(63, on('S>A', 45, 3), []);
    exam.update(65, on('S>A', 50, 0), []);
    expect(exam.over).toBe('finished');
  });

  it('ends at once on a serious error, keeping what was noted', () => {
    const exam = drive();
    exam.update(0, on('S>A', 30, 5), [{ id: 1, type: 'noIndicator', time: 0 }]);
    exam.update(1, on('S>A', 40, 5), [{ id: 2, type: 'redLight', time: 1 }]);
    expect(exam.over).toBe('terminated');
    expect(exam.events.map((e) => e.type)).toEqual(['noIndicator', 'redLight']);
  });

  it('never reports a pass, and fails damage and serious errors', () => {
    const ok = { id: 'bayPark', checks: [{ id: 'contact', ok: true, basis: 'official' }] } as const;
    const list = (m: object) => [m as Parameters<typeof verdict>[1][number]];
    expect(verdict([], list(ok))).toBe('clean');
    expect(verdict([{ type: 'noIndicator', count: 1 }], list(ok))).toBe('errors');
    expect(verdict([{ type: 'stopSign', count: 1 }], list(ok))).toBe('failed');
    expect(verdict([], list({ id: 'bayPark', checks: null }))).toBe('errors');
    expect(verdict([], list({ id: 'bayPark', checks: [{ id: 'contact', ok: false }] }))).toBe('failed');
  });
});
