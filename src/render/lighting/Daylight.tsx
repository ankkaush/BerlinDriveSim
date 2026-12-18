import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import {
  CircleGeometry,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  type DirectionalLight,
} from 'three';
import { session } from '../../app/session';
import { HORIZON, Sky, skyGeometry, skyMaterial, SUN_DIRECTION } from './Sky';

const SUN_DISTANCE = 60;

/** Light from the whole sky and the street, so that shade is lit and glass reflects something. */
function useSkyEnvironment() {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, scene } = get();
    const world = new Scene();
    const sky = new Mesh(skyGeometry, skyMaterial);
    sky.frustumCulled = false;
    const ground = new Mesh(new CircleGeometry(50, 16), new MeshBasicMaterial({ color: '#a39b8d' }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    world.add(sky, ground);
    const generator = new PMREMGenerator(gl);
    const target = generator.fromScene(world, 0.02);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.95;
    generator.dispose();
    ground.geometry.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [get]);
}

export function Daylight() {
  const sun = useRef<DirectionalLight>(null);
  useSkyEnvironment();
  // The shadow area is small, so the sun travels along with the car.
  useFrame(() => {
    const light = sun.current;
    if (!light) return;
    const { x, z } = session.view;
    light.position.copy(SUN_DIRECTION).multiplyScalar(SUN_DISTANCE);
    light.position.x += x;
    light.position.z += z;
    light.target.position.set(x, 0, z);
    light.target.updateMatrixWorld();
  });
  return (
    <>
      <Sky />
      <fog attach="fog" args={[HORIZON, 60, 330]} />
      <hemisphereLight args={['#f6f1e8', '#b4a48a', 1.5]} />
      <directionalLight
        ref={sun}
        intensity={2.9}
        color="#ffedd0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-camera-far={140}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
        shadow-radius={2}
      />
    </>
  );
}
