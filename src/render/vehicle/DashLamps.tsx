/** Warning lamps beside the speedometer: indicators and handbrake. */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { MeshBasicMaterial } from 'three';
import { session } from '../../app/session';
import { indicatorLit } from '../../sim/vehicle/indicators';

const OFF = '#1c2420';

export function DashLamps({ position }: { position: [number, number, number] }) {
  const left = useRef<MeshBasicMaterial>(null);
  const right = useRef<MeshBasicMaterial>(null);
  const brake = useRef<MeshBasicMaterial>(null);
  useFrame(() => {
    const state = session.state;
    const lit = indicatorLit(state);
    left.current?.color.set(lit && state.indicator === 'left' ? '#3cff7a' : OFF);
    right.current?.color.set(lit && state.indicator === 'right' ? '#3cff7a' : OFF);
    brake.current?.color.set(state.handbrake ? '#ff3b30' : OFF);
  });
  return (
    <group position={position} rotation-x={-0.47}>
      <mesh position={[-0.098, 0.022, 0]} rotation-z={Math.PI}>
        <circleGeometry args={[0.018, 3]} />
        <meshBasicMaterial ref={left} color={OFF} toneMapped={false} />
      </mesh>
      <mesh position={[0.098, 0.022, 0]}>
        <circleGeometry args={[0.018, 3]} />
        <meshBasicMaterial ref={right} color={OFF} toneMapped={false} />
      </mesh>
      <mesh position={[0.098, -0.028, 0]}>
        <circleGeometry args={[0.01, 20]} />
        <meshBasicMaterial ref={brake} color={OFF} toneMapped={false} />
      </mesh>
    </group>
  );
}
