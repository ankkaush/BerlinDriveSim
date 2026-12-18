import { describe, expect, it } from 'vitest';
import { trafficSetup } from '../../content/maps/traffic';
import { buildDistrict, districtObstacles } from '../../content/maps/district';
import { overlaps } from '../world/collision';
import { Traffic } from './traffic';

const DT = 1 / 120;
/** A player parked far from every road user. */
const away = { x: -45, z: 40, heading: -Math.PI / 2, speed: 0 };
const awayBox = { ...away, halfWidth: 0.9, halfLength: 2.18 };

function run(traffic: Traffic, seconds: number, each?: (t: number) => void) {
  for (let i = 0; i < seconds / DT; i++) {
    traffic.step(DT, i * DT, away, awayBox);
    each?.(i * DT);
  }
}

describe('traffic', () => {
  it('is deterministic', () => {
    const a = new Traffic(trafficSetup);
    const b = new Traffic(trafficSetup);
    run(a, 30);
    run(b, 30);
    expect(a.agents.map((x) => a.pose(x))).toEqual(b.agents.map((x) => b.pose(x)));
  });

  it('queues behind a car standing just past a corner', () => {
    const traffic = new Traffic(trafficSetup);
    // Standing in the eastbound lane of the west street, shortly after its junction.
    const standing = { x: -60, z: 1.6, heading: -Math.PI / 2, speed: 0 };
    const box = { ...standing, halfWidth: 0.9, halfLength: 2.18 };
    const cars = traffic.agents.filter((a) => a.kind === 'car');
    const problems: string[] = [];
    for (let i = 0; i < 600 / DT; i++) {
      traffic.step(DT, i * DT, standing, box);
      if (i % 30 !== 0) continue;
      cars.forEach((a, n) => {
        for (const b of cars.slice(n + 1)) {
          if (overlaps(traffic.box(a), traffic.box(b))) problems.push(`${(i * DT).toFixed(0)}s ${a.id}/${b.id}`);
        }
      });
    }
    expect(problems.slice(0, 5)).toEqual([]);
  }, 60000);

  it('keeps moving for ten minutes without cars driving into each other or the scenery', () => {
    const traffic = new Traffic(trafficSetup);
    const walls = districtObstacles(buildDistrict());
    const cars = traffic.agents.filter((a) => a.kind === 'car');
    const stuck = new Map(cars.map((c) => [c.id, 0]));
    let worst = 0;
    const lanesDriven = new Map(cars.map((c) => [c.id, 0]));
    const last = new Map(cars.map((c) => [c.id, c.lane]));
    const problems: string[] = [];
    let step = 0;
    run(traffic, 600, (t) => {
      for (const c of cars) {
        const still = c.speed < 0.1 ? stuck.get(c.id)! + DT : 0;
        stuck.set(c.id, still);
        worst = Math.max(worst, still);
        if (last.get(c.id) !== c.lane) {
          last.set(c.id, c.lane);
          lanesDriven.set(c.id, lanesDriven.get(c.id)! + 1);
        }
      }
      if (step++ % 30 !== 0) return;
      cars.forEach((a, i) => {
        const box = traffic.box(a);
        for (const b of cars.slice(i + 1)) {
          if (overlaps(box, traffic.box(b))) problems.push(`${t.toFixed(0)}s cars ${a.id}/${b.id}`);
        }
        if (walls.some((w) => Math.hypot(w.x - box.x, w.z - box.z) < 30 && overlaps(box, w))) {
          problems.push(`${t.toFixed(0)}s car ${a.id} hit scenery on ${a.lane!.id}`);
        }
      });
    });
    expect(problems.slice(0, 5)).toEqual([]);
    expect(worst).toBeLessThan(60);
    for (const [id, count] of lanesDriven) expect(count, `car ${id}`).toBeGreaterThan(10);
    console.log('longest wait', worst.toFixed(1), 'lanes', [...lanesDriven.values()].join(' '));
  }, 60000);
});
