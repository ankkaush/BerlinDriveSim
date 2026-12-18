/** Flashing lamps on the outside of the player's car. */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { session } from '../../app/session';
import { indicatorLit } from '../../sim/vehicle/indicators';

function Side({ x }: { x: number }) {
  return (
    <>
      {[-2.17, 2.17].map((z) => (
        <mesh key={z} position={[x, 0.78, z]}>
          <boxGeometry args={[0.3, 0.14, 0.05]} />
          <meshBasicMaterial color="#ffa51f" toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

export function IndicatorLamps() {
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  useFrame(() => {
    const state = session.state;
    const lit = indicatorLit(state);
    if (left.current) left.current.visible = lit && state.indicator === 'left';
    if (right.current) right.current.visible = lit && state.indicator === 'right';
  });
  return (
    <>
      <group ref={left} visible={false}>
        <Side x={-0.72} />
      </group>
      <group ref={right} visible={false}>
        <Side x={0.72} />
      </group>
    </>
  );
}
