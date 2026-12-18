import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import { usePracticeStore } from '../app/practice';
import { district } from '../app/session';
import { SimDriver } from '../app/SimDriver';
import { CameraRig } from './cameras/CameraRig';
import { Buildings } from './environment/Buildings';
import { ParkedCars } from './environment/ParkedCars';
import { PracticeGround } from './environment/PracticeGround';
import { Road } from './environment/Road';
import { Signs } from './environment/Signs';
import { StreetFurniture } from './environment/StreetFurniture';
import { TrafficLights } from './environment/TrafficLights';
import { Daylight } from './lighting/Daylight';
import { RoadUsers } from './traffic';
import { inSlice } from './slice/area';
import { BerlinSlice } from './slice/BerlinSlice';
import { PlayerCar } from './vehicle/PlayerCar';

// The prototype area is drawn by BerlinSlice; everything else keeps the plainer look.
const outer = (p: { x: number; z: number }) => !inSlice(p);
const outerBuildings = district.buildings.filter(outer);
const outerStreet = { ...district, trees: district.trees.filter(outer), lamps: district.lamps.filter(outer) };

export function Scene() {
  const practice = usePracticeStore((s) => s.active);
  return (
    <Canvas
      shadows="percentage"
      // Keeps the colours of signs and lights close to their own, without burning out highlights.
      gl={{ toneMapping: NeutralToneMapping }}
      dpr={[1, 1.5]} camera={{ fov: 62, near: 0.05, far: 500 }}>
      <SimDriver />
      <Daylight />
      {practice ? (
        <PracticeGround id={practice} />
      ) : (
        <>
          <Road district={district} />
          <Buildings buildings={outerBuildings} neighbours={district.buildings} />
          <ParkedCars cars={district.parkedCars} />
          <StreetFurniture district={outerStreet} />
          <BerlinSlice district={district} />
          <Signs signs={district.signs} />
          <TrafficLights signals={district.signals} />
          <RoadUsers />
        </>
      )}
      <PlayerCar />
      <CameraRig />
    </Canvas>
  );
}
