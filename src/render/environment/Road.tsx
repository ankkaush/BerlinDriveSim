import { useMemo } from 'react';
import { surfaces } from '../materials/surfaces';
import type { District, Rect } from '../../content/maps/district';
import { ROAD_HALF_WIDTH, ROUNDABOUT } from '../../sim/world/roadNetwork';
import { InstancedBoxes, type Box } from './InstancedBoxes';

const GUTTER_WIDTH = 0.32;
/** Half the angle each road takes out of the roundabout's outer edge. */
const OPENING = Math.asin(ROAD_HALF_WIDTH / ROUNDABOUT.outer);

/** Flat slabs; `top` keeps overlapping layers from flickering. */
const slabs = (rects: Rect[], top: number, height = 0.02): Box[] =>
  rects.map((r) => ({
    position: [r.x, top - height / 2, r.z],
    size: [r.width, height, r.depth],
  }));

/** A band of setts beside each kerb, on the road side of it. */
function gutters(kerbs: Rect[], asphalt: Rect[]): Rect[] {
  const onRoad = (x: number, z: number) =>
    asphalt.some((r) => Math.abs(x - r.x) <= r.width / 2 && Math.abs(z - r.z) <= r.depth / 2);
  return kerbs.flatMap((k) => {
    const alongX = k.width > k.depth;
    const offset = (GUTTER_WIDTH + (alongX ? k.depth : k.width)) / 2;
    for (const side of [-1, 1]) {
      const x = k.x + (alongX ? 0 : side * offset);
      const z = k.z + (alongX ? side * offset : 0);
      if (onRoad(x, z)) {
        return [{ x, z, width: alongX ? k.width : GUTTER_WIDTH, depth: alongX ? GUTTER_WIDTH : k.depth }];
      }
    }
    return [];
  });
}

function Roundabout({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.003} receiveShadow>
        <circleGeometry args={[ROUNDABOUT.outer, 64]} />
        <primitive object={surfaces.asphalt()} attach="material" />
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
          <primitive object={surfaces.kerb()} attach="material" />
        </mesh>
      ))}
      <mesh position-y={0.09} receiveShadow>
        <cylinderGeometry args={[ROUNDABOUT.island, ROUNDABOUT.island, 0.18, 48]} />
        <primitive object={surfaces.kerb()} attach="material" />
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
      gutter: slabs(gutters(district.surfaces.kerb, district.asphalt), 0.003),
    }),
    [district],
  );
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[60, -0.03, -110]} receiveShadow>
        <planeGeometry args={[420, 540]} />
        <primitive object={surfaces.pavement()} attach="material" />
      </mesh>
      <InstancedBoxes boxes={layers.asphalt} material={surfaces.asphalt()} />
      <InstancedBoxes boxes={layers.gutter} material={surfaces.gutter()} />
      <InstancedBoxes boxes={layers.cycle} material={surfaces.cycle()} />
      <InstancedBoxes boxes={layers.marking} material={surfaces.marking()} />
      <InstancedBoxes boxes={layers.kerb} material={surfaces.kerb()} />
      {district.roundabouts.map((r) => (
        <Roundabout key={`${r.x}:${r.z}`} x={r.x} z={r.z} />
      ))}
    </group>
  );
}
