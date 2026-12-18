import { describe, expect, it } from 'vitest';
import { LAYOUTS, carObstacles } from '../manoeuvres/layouts';
import { buildDistrict, districtObstacles, lanes, START_POSE } from './district';

/** Guards visual work: what is solid and where the lanes are must not move by accident. */
describe('simulation data', () => {
  const round = (value: unknown) =>
    JSON.stringify(value, (_key, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v));

  it('keeps lanes, obstacles, signs and manoeuvre grounds where they are', () => {
    const d = buildDistrict();
    expect(round(lanes)).toMatchSnapshot('lanes');
    // Street furniture came later and is listed last; everything before it is unchanged.
    const obstacles = districtObstacles(d);
    expect(round(obstacles.slice(0, -d.furniture.length))).toMatchSnapshot('obstacles');
    expect(round(d.furniture)).toMatchSnapshot('furniture');
    expect(round([d.signs, d.signals, START_POSE])).toMatchSnapshot('signs, signals, start');
    for (const [id, layout] of Object.entries(LAYOUTS)) {
      expect(round([layout.start, carObstacles(layout)])).toMatchSnapshot(id);
    }
  });
});
