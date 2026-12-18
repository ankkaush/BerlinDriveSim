import type { VehiclePose } from '../../sim/vehicle/pose';
import { useViewStore } from '../../app/viewStore';
import { CarShell } from './CarShell';
import { CockpitShell } from './CockpitShell';

const PAINT = '#3f6f9a';

export function PlayerCar({ pose }: { pose: VehiclePose }) {
  const inside = useViewStore((s) => s.cameraMode === 'cockpit');
  return (
    <group position={[pose.x, 0, pose.z]} rotation-y={pose.heading}>
      {inside ? <CockpitShell paint={PAINT} /> : <CarShell color={PAINT} />}
    </group>
  );
}
