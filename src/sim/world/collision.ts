/** Flat oriented boxes on the ground plane. */
export interface Obb {
  x: number;
  z: number;
  halfWidth: number;
  halfLength: number;
  /** Same convention as VehiclePose. */
  heading: number;
}

function corners({ x, z, halfWidth, halfLength, heading }: Obb): [number, number][] {
  const s = Math.sin(heading);
  const c = Math.cos(heading);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => {
    const lx = (a as number) * halfWidth;
    const lz = (b as number) * halfLength;
    return [x + lx * c + lz * s, z - lx * s + lz * c];
  });
}

/** Separating-axis test. */
export function overlaps(a: Obb, b: Obb): boolean {
  const pa = corners(a);
  const pb = corners(b);
  for (const h of [a.heading, b.heading]) {
    for (const [ax, az] of [
      [Math.cos(h), -Math.sin(h)],
      [Math.sin(h), Math.cos(h)],
    ] as const) {
      const project = (points: [number, number][]) => points.map(([x, z]) => x * ax + z * az);
      const qa = project(pa);
      const qb = project(pb);
      if (Math.max(...qa) < Math.min(...qb) || Math.max(...qb) < Math.min(...qa)) return false;
    }
  }
  return true;
}
