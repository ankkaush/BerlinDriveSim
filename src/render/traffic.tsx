/** Other cars, cyclists and pedestrians, in the same simple shapes as the parked cars. */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { world } from '../app/session';
import { CarShell } from './vehicle/CarShell';

const SKIN = '#d9a882';

function Bike({ color }: { color: string }) {
  return (
    <group>
      {[-0.55, 0.55].map((z) => (
        <mesh key={z} position={[0, 0.34, z]} rotation-y={Math.PI / 2}>
          <torusGeometry args={[0.3, 0.035, 8, 24]} />
          <meshStandardMaterial color="#141414" />
        </mesh>
      ))}
      <mesh position={[0, 0.58, 0]} castShadow>
        <boxGeometry args={[0.06, 0.08, 1]} />
        <meshStandardMaterial color="#c8c8c4" />
      </mesh>
      <mesh position={[0, 1.18, 0.05]} rotation-x={-0.35} castShadow>
        <capsuleGeometry args={[0.2, 0.55, 4, 10]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 1.66, -0.15]} castShadow>
        <sphereGeometry args={[0.14, 12, 10]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>
    </group>
  );
}

function Person() {
  return (
    <group>
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.4, 0]} castShadow>
          <boxGeometry args={[0.14, 0.8, 0.16]} />
          <meshStandardMaterial color="#2c3440" />
        </mesh>
      ))}
      <mesh position-y={1.12} castShadow>
        <capsuleGeometry args={[0.2, 0.42, 4, 10]} />
        <meshStandardMaterial color="#e0662f" />
      </mesh>
      <mesh position-y={1.66} castShadow>
        <sphereGeometry args={[0.15, 12, 10]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>
    </group>
  );
}

export function RoadUsers() {
  const agents = useRef<(Group | null)[]>([]);
  const people = useRef<(Group | null)[]>([]);
  const { traffic } = world;

  // Before the mirrors are drawn.
  useFrame(() => {
    traffic.agents.forEach((agent, i) => {
      const group = agents.current[i];
      if (!group) return;
      const { x, z, heading } = traffic.pose(agent);
      group.position.set(x, 0, z);
      group.rotation.y = heading;
      group.visible = agent.visible;
    });
    traffic.pedestrians.forEach((person, i) => {
      const group = people.current[i];
      if (!group) return;
      const { x, z } = traffic.pedestrianPosition(person);
      group.position.set(x, 0, z);
      group.visible = person.state !== 'away';
    });
  }, -0.8);

  return (
    <group>
      {traffic.agents.map((agent, i) => (
        <group
          key={agent.id}
          ref={(g) => {
            agents.current[i] = g;
          }}
        >
          {agent.kind === 'car' ? <CarShell color={agent.color} /> : <Bike color={agent.color} />}
        </group>
      ))}
      {traffic.pedestrians.map((person, i) => (
        <group
          key={person.zebra.distance}
          visible={false}
          ref={(g) => {
            people.current[i] = g;
          }}
        >
          <Person />
        </group>
      ))}
    </group>
  );
}
