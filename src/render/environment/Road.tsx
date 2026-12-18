import { useMemo } from 'react';
import { BUILDING_LINE, ROAD_HALF_WIDTH, STREET } from '../../content/maps/street';
import { InstancedBoxes, type Box } from './InstancedBoxes';

const LENGTH = STREET.zStart - STREET.zEnd;
const MID_Z = (STREET.zStart + STREET.zEnd) / 2;
const SIDES = [-1, 1] as const;

export function Road() {
  const markings = useMemo<Box[]>(() => {
    const boxes: Box[] = [];
    const period = STREET.dashLength + STREET.dashGap;
    for (let z = STREET.zStart - STREET.dashLength / 2; z > STREET.zEnd; z -= period) {
      boxes.push({ position: [0, 0.006, z], size: [STREET.markingWidth, 0.01, STREET.dashLength] });
    }
    for (const side of SIDES) {
      boxes.push({
        position: [side * STREET.laneWidth, 0.006, MID_Z],
        size: [STREET.markingWidth, 0.01, LENGTH],
      });
    }
    return boxes;
  }, []);

  const cycleX = ROAD_HALF_WIDTH + STREET.cycleWidth / 2;
  const walkStart = ROAD_HALF_WIDTH + STREET.cycleWidth;
  const walkWidth = BUILDING_LINE - walkStart;

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, MID_Z]} receiveShadow>
        <planeGeometry args={[160, LENGTH + 80]} />
        <meshStandardMaterial color="#6f6f68" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, MID_Z]} receiveShadow>
        <planeGeometry args={[ROAD_HALF_WIDTH * 2, LENGTH]} />
        <meshStandardMaterial color="#3b3d40" roughness={0.95} />
      </mesh>
      {SIDES.map((side) => (
        <group key={side}>
          <mesh position={[side * cycleX, STREET.kerbHeight / 2, MID_Z]} receiveShadow>
            <boxGeometry args={[STREET.cycleWidth, STREET.kerbHeight, LENGTH]} />
            <meshStandardMaterial color="#8d4a40" roughness={1} />
          </mesh>
          <mesh
            position={[side * (walkStart + walkWidth / 2), STREET.kerbHeight / 2, MID_Z]}
            receiveShadow
          >
            <boxGeometry args={[walkWidth, STREET.kerbHeight, LENGTH]} />
            <meshStandardMaterial color="#a8a59d" roughness={1} />
          </mesh>
          <mesh position={[side * ROAD_HALF_WIDTH, STREET.kerbHeight / 2 + 0.005, MID_Z]}>
            <boxGeometry args={[0.16, STREET.kerbHeight + 0.01, LENGTH]} />
            <meshStandardMaterial color="#c6c3bb" />
          </mesh>
        </group>
      ))}
      <InstancedBoxes boxes={markings} color="#e8e8e2" roughness={0.7} />
    </group>
  );
}
