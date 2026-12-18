import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { ExtrudeGeometry, Quaternion, Shape, Vector3, type Group } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { params, session } from '../../app/session';
import { textures } from '../materials/textures';
import { DashLamps } from './DashLamps';
import { Mirrors } from './Mirrors';
import { Speedometer } from './Speedometer';

/**
 * Simple interior with a working speedometer, steering wheel, warning lamps and
 * mirrors. A detailed cockpit model can replace the shapes later.
 */
const TRIM = '#444a53';

function Strut({ from, to, width = 0.055 }: { from: Vector3; to: Vector3; width?: number }) {
  const direction = to.clone().sub(from);
  const rotation = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    direction.clone().normalize(),
  );
  return (
    <mesh position={from.clone().add(to).multiplyScalar(0.5)} quaternion={rotation}>
      <boxGeometry args={[width, direction.length(), width]} />
      <Trim color={TRIM} />
    </mesh>
  );
}

/** Grained soft-touch plastic. */
function Trim({ color }: { color: string }) {
  return <meshStandardMaterial color={color} map={textures.grain()} bumpMap={textures.grain()} bumpScale={0.6} roughness={0.8} />;
}

/** A trim part with softened edges. */
function Panel({
  position,
  size,
  color = TRIM,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
}) {
  const [width, height, depth] = size;
  const geometry = useMemo(() => {
    const radius = Math.min(0.025, Math.min(width, height, depth) * 0.4);
    return new RoundedBoxGeometry(width, height, depth, 2, radius);
  }, [width, height, depth]);
  return (
    <mesh position={position} geometry={geometry}>
      <Trim color={color} />
    </mesh>
  );
}

/** Painted and glossy, gently curved, falling away towards the front. */
function Bonnet({ paint }: { paint: string }) {
  const geometry = useMemo(() => {
    // Side view: z along, y up. No higher than the flat lid it replaces.
    const side = new Shape();
    side.moveTo(-2.14, 0.76);
    side.quadraticCurveTo(-1.6, 0.875, -0.82, 0.885);
    side.lineTo(-0.82, 0.8);
    side.lineTo(-2.14, 0.7);
    return new ExtrudeGeometry(side, {
      depth: 1.46,
      bevelThickness: 0.1,
      bevelSize: 0.03,
      bevelOffset: -0.03,
      bevelSegments: 4,
    })
      .rotateY(-Math.PI / 2)
      .translate(0.73, 0, 0);
  }, []);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color={paint} roughness={0.35} metalness={0.25} envMapIntensity={0.6} />
    </mesh>
  );
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export function CockpitShell({ paint }: { paint: string }) {
  const wheel = useRef<Group>(null);
  useFrame(() => {
    if (wheel.current) wheel.current.rotation.z = session.view.steerAngle * params.steeringRatio;
  });
  return (
    <group>
      <pointLight position={[-0.1, 1.45, 0.35]} intensity={0.7} distance={2.5} color="#fff4e6" />
      {/* bonnet and dashboard */}
      <Bonnet paint={paint} />
      {/* wiper arms at the foot of the windscreen */}
      {[-0.45, 0.25].map((x) => (
        <mesh key={x} position={[x, 0.955, -0.84]} rotation-z={Math.PI / 2 - 0.05}>
          <cylinderGeometry args={[0.007, 0.007, 0.55, 6]} />
          <meshStandardMaterial color="#111214" roughness={0.5} />
        </mesh>
      ))}
      <Panel position={[0, 0.86, -0.66]} size={[1.7, 0.2, 0.34]} />
      <Panel position={[-0.36, 0.975, -0.6]} size={[0.42, 0.05, 0.16]} color="#262a30" />
      {[-0.72, 0.08, 0.34, 0.72].map((x) => (
        <Panel key={x} position={[x, 0.91, -0.487]} size={[0.11, 0.04, 0.02]} color="#24272d" />
      ))}
      <Panel position={[0.21, 0.82, -0.47]} size={[0.3, 0.09, 0.03]} color="#0c1218" />
      <Speedometer position={[-0.36, 0.912, -0.46]} />
      <DashLamps position={[-0.36, 0.912, -0.46]} />
      <Mirrors />
      {/* rear body, seen in the side mirrors */}
      {[-1, 1].map((s) => (
        <Panel key={s} position={[s * 0.86, 0.66, 1.86]} size={[0.08, 0.6, 0.62]} color={paint} />
      ))}
      <Panel position={[0, 0.82, 1.98]} size={[1.7, 0.2, 0.4]} color={paint} />
      {/* steering wheel */}
      <group position={[-0.36, 0.86, -0.34]} rotation-x={-0.38}>
        <group ref={wheel}>
          <mesh>
            <torusGeometry args={[0.185, 0.022, 12, 48]} />
            <meshStandardMaterial color="#303338" map={textures.grain()} bumpMap={textures.grain()} bumpScale={1} roughness={0.55} />
          </mesh>
          {/* top marker shows the wheel position */}
          <Panel position={[0, 0.185, 0.018]} size={[0.018, 0.04, 0.012]} color="#d8b24a" />
          <Panel position={[0, 0, 0]} size={[0.35, 0.035, 0.02]} />
          <Panel position={[0, -0.09, 0]} size={[0.035, 0.18, 0.02]} />
          <Panel position={[0, 0, 0.005]} size={[0.09, 0.065, 0.03]} />
        </group>
      </group>
      {/* pillars, roof, doors, rear */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Strut from={v(s * 0.82, 0.95, -0.78)} to={v(s * 0.66, 1.54, -0.12)} />
          <Strut from={v(s * 0.82, 0.95, 0.92)} to={v(s * 0.68, 1.55, 0.92)} width={0.09} />
          <Strut from={v(s * 0.8, 0.95, 1.55)} to={v(s * 0.66, 1.54, 1.15)} width={0.12} />
          <Strut from={v(s * 0.66, 1.54, -0.12)} to={v(s * 0.66, 1.55, 1.15)} />
          <Panel position={[s * 0.86, 0.66, 0.37]} size={[0.08, 0.6, 2.35]} />
        </group>
      ))}
      <Panel position={[0, 1.58, 0.52]} size={[1.4, 0.05, 1.32]} color="#8d8f92" />
      <Panel position={[0, 0.9, 1.62]} size={[1.7, 0.08, 0.3]} />
      <Panel position={[0, 0.35, 0.4]} size={[1.7, 0.04, 2.5]} />
    </group>
  );
}
