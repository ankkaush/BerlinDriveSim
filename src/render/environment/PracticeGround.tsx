import { useMemo } from 'react';
import { LAYOUTS, type ManoeuvreId } from '../../content/manoeuvres/layouts';
import type { Rect } from '../../content/maps/district';
import { InstancedBoxes, type Box } from './InstancedBoxes';
import { ParkedCars } from './ParkedCars';

const PAVEMENT = '#a9a59c';
const slabs = (rects: Rect[], top: number): Box[] =>
  rects.map((r) => ({ position: [r.x, top - 0.01, r.z], size: [r.width, 0.02, r.depth] }));

/** Posts around the yard, so that movement is visible in the mirrors. */
const POSTS: Box[] = Array.from({ length: 30 }, (_, i) => [-12, 16].map((x) => [x, 90 - i * 6] as const))
  .flat()
  .map(([x, z]) => ({ position: [x, 1.1, z], size: [0.3, 2.2, 0.3] }));

export function PracticeGround({ id }: { id: ManoeuvreId }) {
  const layout = LAYOUTS[id];
  const layers = useMemo(
    () => ({ road: slabs(layout.road, 0), markings: slabs(layout.markings, 0.012) }),
    [layout],
  );
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[300, 400]} />
        <meshStandardMaterial color={PAVEMENT} roughness={1} />
      </mesh>
      {/* Keyed, because an instanced mesh cannot change its number of boxes. */}
      <InstancedBoxes key={`road-${id}`} boxes={layers.road} color="#3b3d40" roughness={0.95} />
      <InstancedBoxes key={`mark-${id}`} boxes={layers.markings} color="#e8e8e2" roughness={0.7} />
      {layout.corners.map((c) => {
        // A pavement quarter disc laid over the square corner, leaving the arc as the kerb.
        const east = c.x > c.area.x;
        const south = c.z > c.area.z;
        const start = east ? (south ? Math.PI / 2 : Math.PI) : south ? 0 : -Math.PI / 2;
        return (
          <group key={`${c.x}:${c.z}`} position={[c.x, 0, c.z]} rotation-x={-Math.PI / 2}>
            <mesh position-z={0.004} receiveShadow>
              <circleGeometry args={[c.radius, 24, start, Math.PI / 2]} />
              <meshStandardMaterial color={PAVEMENT} roughness={1} />
            </mesh>
            <mesh position-z={0.03}>
              <ringGeometry args={[c.radius - 0.1, c.radius + 0.1, 24, 1, start, Math.PI / 2]} />
              <meshStandardMaterial color="#e3e0d8" />
            </mesh>
          </group>
        );
      })}
      <InstancedBoxes boxes={POSTS} color="#d96b2b" castShadow />
      <ParkedCars key={`cars-${id}`} cars={layout.cars} />
    </group>
  );
}
