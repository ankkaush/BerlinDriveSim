import { useMemo } from 'react';
import type { District, Rect } from '../../content/maps/district';
import { ROAD_HALF_WIDTH, ROUNDABOUT } from '../../sim/world/roadNetwork';
import { InstancedBoxes, type Box } from './InstancedBoxes';

const ASPHALT = '#3b3d40';
const KERB = '#c6c3bb';
/** Half the angle each road takes out of the roundabout's outer edge. */
const OPENING = Math.asin(ROAD_HALF_WIDTH / ROUNDABOUT.outer);

/** Flat slabs; `top` keeps overlapping layers from flickering. */
const slabs = (rects: Rect[], top: number, height = 0.02): Box[] =>
  rects.map((r) => ({
    position: [r.x, top - height / 2, r.z],
    size: [r.width, height, r.depth],
  }));

function Roundabout({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.003} receiveShadow>
        <circleGeometry args={[ROUNDABOUT.outer, 64]} />
        <meshStandardMaterial color={ASPHALT} roughness={0.95} />
      </mesh>
      {/* outer kerb between the four roads */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position-y={0.02}>
          <ringGeometry
            args={[
              ROUNDABOUT.outer - 0.08,
              ROUNDABOUT.outer + 0.08,
              16,
              1,
              (i * Math.PI) / 2 + OPENING,
              Math.PI / 2 - OPENING * 2,
            ]}
          />
          <meshStandardMaterial color={KERB} />
        </mesh>
      ))}
      <mesh position-y={0.09} receiveShadow>
        <cylinderGeometry args={[ROUNDABOUT.island, ROUNDABOUT.island, 0.18, 48]} />
        <meshStandardMaterial color={KERB} roughness={1} />
      </mesh>
      <mesh position-y={0.2} receiveShadow>
        <cylinderGeometry args={[ROUNDABOUT.island - 0.9, ROUNDABOUT.island - 0.9, 0.06, 48]} />
        <meshStandardMaterial color="#6d8b4a" roughness={1} />
      </mesh>
    </group>
  );
}

export function Road({ district }: { district: District }) {
  const layers = useMemo(
    () => ({
      asphalt: slabs(district.asphalt, 0),
      cycle: slabs(district.surfaces.cycle, 0.006),
      marking: slabs(district.surfaces.marking, 0.012),
      kerb: slabs(district.surfaces.kerb, 0.07, 0.09),
    }),
    [district],
  );
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[60, -0.03, -110]} receiveShadow>
        <planeGeometry args={[420, 540]} />
        <meshStandardMaterial color="#8f8c85" roughness={1} />
      </mesh>
      <InstancedBoxes boxes={layers.asphalt} color={ASPHALT} roughness={0.95} />
      <InstancedBoxes boxes={layers.cycle} color="#8d4a40" roughness={1} />
      <InstancedBoxes boxes={layers.marking} color="#e8e8e2" roughness={0.7} />
      <InstancedBoxes boxes={layers.kerb} color={KERB} />
      {district.roundabouts.map((r) => (
        <Roundabout key={`${r.x}:${r.z}`} x={r.x} z={r.z} />
      ))}
    </group>
  );
}
