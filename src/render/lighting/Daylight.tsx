import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { DirectionalLight } from 'three';
import { session } from '../../app/session';

export const SKY_COLOR = '#b9d3e8';

export function Daylight() {
  const sun = useRef<DirectionalLight>(null);
  // The shadow area is small, so the sun travels along with the car.
  useFrame(() => {
    const light = sun.current;
    if (!light) return;
    const { x, z } = session.view;
    light.position.set(x + 18, 40, z + 14);
    light.target.position.set(x, 0, z);
    light.target.updateMatrixWorld();
  });
  return (
    <>
      <color attach="background" args={[SKY_COLOR]} />
      <fog attach="fog" args={[SKY_COLOR, 70, 290]} />
      <hemisphereLight args={['#dcecff', '#9a9184', 1.9]} />
      <directionalLight
        ref={sun}
        position={[18, 40, 14]}
        intensity={2.2}
        color="#fff2dc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  );
}
