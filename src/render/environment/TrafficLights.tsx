import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { MeshBasicMaterial } from 'three';
import { session } from '../../app/session';
import type { SignalHead } from '../../content/maps/district';
import { signalColor, type SignalColor } from '../../sim/traffic/signals';

const LAMPS = [
  { on: '#ff2b1c', off: '#3a1512', lit: ['red', 'redYellow'] },
  { on: '#ffbe1a', off: '#3a2e10', lit: ['yellow', 'redYellow'] },
  { on: '#22e27a', off: '#0f2e1f', lit: ['green'] },
] satisfies { on: string; off: string; lit: SignalColor[] }[];

function Head({ head }: { head: SignalHead }) {
  const materials = useRef<(MeshBasicMaterial | null)[]>([]);
  useFrame(() => {
    const color = signalColor(head.group, session.time);
    LAMPS.forEach((lamp, i) => {
      materials.current[i]?.color.set((lamp.lit as SignalColor[]).includes(color) ? lamp.on : lamp.off);
    });
  });
  return (
    <group position={[head.x, 0, head.z]} rotation-y={head.heading}>
      <mesh position-y={1.5} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 3, 8]} />
        <meshStandardMaterial color="#3d4247" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position-y={3.35} castShadow>
        <boxGeometry args={[0.36, 0.98, 0.24]} />
        <meshStandardMaterial color="#15171a" roughness={0.7} />
      </mesh>
      {/* a hood over each lamp */}
      {LAMPS.map((lamp, i) => (
        <mesh key={`hood-${lamp.on}`} position={[0, 3.775 - i * 0.3, 0.17]}>
          <boxGeometry args={[0.28, 0.03, 0.12]} />
          <meshStandardMaterial color="#101113" roughness={0.8} />
        </mesh>
      ))}
      {LAMPS.map((lamp, i) => (
        <mesh key={lamp.on} position={[0, 3.65 - i * 0.3, 0.125]}>
          <circleGeometry args={[0.11, 24]} />
          <meshBasicMaterial
            ref={(m) => {
              materials.current[i] = m;
            }}
            color={lamp.off}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export function TrafficLights({ signals }: { signals: SignalHead[] }) {
  return (
    <group>
      {signals.map((head) => (
        <Head key={`${head.x}:${head.z}:${head.heading}`} head={head} />
      ))}
    </group>
  );
}
