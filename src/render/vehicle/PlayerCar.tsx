import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { session } from '../../app/session';
import { useViewStore } from '../../app/viewStore';
import { CarShell } from './CarShell';
import { CockpitShell } from './CockpitShell';
import { IndicatorLamps } from './IndicatorLamps';

const PAINT = '#3f6f9a';

export function PlayerCar() {
  const inside = useViewStore((s) => s.cameraMode === 'cockpit');
  const car = useRef<Group>(null);
  useFrame(() => {
    const { x, z, heading } = session.view;
    car.current?.position.set(x, 0, z);
    car.current?.rotation.set(0, heading, 0);
  }, -0.8);
  return (
    <group ref={car}>
      {inside ? (
        <CockpitShell paint={PAINT} />
      ) : (
        <>
          <CarShell color={PAINT} />
          <IndicatorLamps />
        </>
      )}
    </group>
  );
}
