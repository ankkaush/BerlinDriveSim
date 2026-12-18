import { useMemo } from 'react';
import { LAYOUTS, onRoad, type Layout, type ManoeuvreId } from '../../content/manoeuvres/layouts';
import type { Rect } from '../../content/maps/district';
import { surfaces } from '../materials/surfaces';
import { InstancedBoxes, type Box } from './InstancedBoxes';
import { ParkedCars } from './ParkedCars';

const slabs = (rects: Rect[], top: number): Box[] =>
  rects.map((r) => ({ position: [r.x, top - 0.01, r.z], size: [r.width, 0.02, r.depth] }));

/** Posts around the yard, so that movement is visible in the mirrors. */
const POSTS: Box[] = Array.from({ length: 30 }, (_, i) => [-12, 16].map((x) => [x, 90 - i * 6] as const))
  .flat()
  .map(([x, z]) => ({ position: [x, 1.1, z], size: [0.3, 2.2, 0.3] }));

const KERB_WIDTH = 0.18;
const KERB_PIECE = 0.5;

/** Kerb stones just outside every straight edge of the road. Corners have their own arcs. */
function kerbStones(layout: Layout): Box[] {
  const inCorner = (x: number, z: number) =>
    layout.corners.some(
      (c) => Math.abs(x - c.area.x) < c.area.width / 2 && Math.abs(z - c.area.z) < c.area.depth / 2,
    );
  return layout.road.flatMap((r) =>
    [
      { alongX: false, side: -1 },
      { alongX: false, side: 1 },
      { alongX: true, side: -1 },
      { alongX: true, side: 1 },
    ].flatMap(({ alongX, side }) => {
      const length = alongX ? r.width : r.depth;
      const edge = alongX ? r.z + (side * r.depth) / 2 : r.x + (side * r.width) / 2;
      const count = Math.round(length / KERB_PIECE);
      return Array.from({ length: count }).flatMap((_, i): Box[] => {
        const along = (alongX ? r.x : r.z) - length / 2 + ((i + 0.5) * length) / count;
        const out = edge + side * (KERB_WIDTH / 2);
        const [x, z] = alongX ? [along, out] : [out, along];
        if (onRoad(layout, x, z) || inCorner(x, z)) return [];
        const size = length / count;
        return [{ position: [x, 0.025, z], size: alongX ? [size, 0.09, KERB_WIDTH] : [KERB_WIDTH, 0.09, size] }];
      });
    }),
  );
}

export function PracticeGround({ id }: { id: ManoeuvreId }) {
  const layout = LAYOUTS[id];
  const layers = useMemo(
    () => ({ road: slabs(layout.road, 0), markings: slabs(layout.markings, 0.012), kerbs: kerbStones(layout) }),
    [layout],
  );
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[300, 400]} />
        <primitive object={surfaces.pavement()} attach="material" />
      </mesh>
      {/* Keyed, because an instanced mesh cannot change its number of boxes. */}
      <InstancedBoxes key={`road-${id}`} boxes={layers.road} material={surfaces.asphalt()} />
      <InstancedBoxes key={`mark-${id}`} boxes={layers.markings} material={surfaces.marking()} />
      <InstancedBoxes key={`kerb-${id}`} boxes={layers.kerbs} material={surfaces.kerb()} />
      {layout.corners.map((c) => {
        // A pavement quarter disc laid over the square corner, leaving the arc as the kerb.
        const east = c.x > c.area.x;
        const south = c.z > c.area.z;
        const start = east ? (south ? Math.PI / 2 : Math.PI) : south ? 0 : -Math.PI / 2;
        return (
          <group key={`${c.x}:${c.z}`} position={[c.x, 0, c.z]} rotation-x={-Math.PI / 2}>
            <mesh position-z={0.004} receiveShadow>
              <circleGeometry args={[c.radius, 24, start, Math.PI / 2]} />
              <primitive object={surfaces.pavement()} attach="material" />
            </mesh>
            <mesh position-z={0.03}>
              <ringGeometry args={[c.radius - 0.1, c.radius + 0.1, 24, 1, start, Math.PI / 2]} />
              <primitive object={surfaces.kerb()} attach="material" />
            </mesh>
          </group>
        );
      })}
      <InstancedBoxes boxes={POSTS} color="#d96b2b" castShadow />
      <ParkedCars key={`cars-${id}`} cars={layout.cars} />
    </group>
  );
}
