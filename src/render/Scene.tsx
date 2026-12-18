import { Canvas } from '@react-three/fiber';
import { street } from '../app/session';
import { SimDriver } from '../app/SimDriver';
import { PARKING_X } from '../content/maps/street';
import { CameraRig } from './cameras/CameraRig';
import { Buildings } from './environment/Buildings';
import { Road } from './environment/Road';
import { StreetFurniture } from './environment/StreetFurniture';
import { Daylight } from './lighting/Daylight';
import { CarShell } from './vehicle/CarShell';
import { PlayerCar } from './vehicle/PlayerCar';

export function Scene() {
  return (
    <Canvas shadows="percentage" dpr={[1, 1.5]} camera={{ fov: 62, near: 0.05, far: 500 }}>
      <SimDriver />
      <Daylight />
      <Road />
      <Buildings buildings={street.buildings} />
      <StreetFurniture trees={street.trees} />
      {street.parkedCars.map((car) => (
        <group key={`${car.side}:${car.z}`} position={[car.side * PARKING_X, 0, car.z]}>
          <CarShell color={car.color} />
        </group>
      ))}
      <PlayerCar />
      <CameraRig />
    </Canvas>
  );
}
