import { useMemo } from 'react';
import { BUILDING_LINE, STREET, type Building } from '../../content/maps/street';
import { InstancedBoxes, type Box } from './InstancedBoxes';

const DEPTH = 10;

export function Buildings({ buildings }: { buildings: Building[] }) {
  const { windows, frames, plinths, cornices } = useMemo(() => {
    const windows: Box[] = [];
    const frames: Box[] = [];
    const plinths: Box[] = [];
    const cornices: Box[] = [];
    for (const b of buildings) {
      const face = b.side * BUILDING_LINE;
      const proud = (d: number) => face - b.side * d;
      plinths.push({ position: [proud(0.03), 1.6, b.z], size: [0.06, 3.2, b.length - 0.15] });
      cornices.push({ position: [proud(0.2), b.height, b.z], size: [0.5, 0.35, b.length] });
      const columns = Math.floor((b.length - 1.2) / 2.4);
      const first = b.z - ((columns - 1) * 2.4) / 2;
      for (let y = 1.7; y < b.height - 1; y += 3.2) {
        for (let c = 0; c < columns; c++) {
          const z = first + c * 2.4;
          frames.push({ position: [proud(0.08), y, z], size: [0.06, 1.85, 1.25] });
          windows.push({ position: [proud(0.12), y, z], size: [0.04, 1.65, 1.05] });
        }
      }
    }
    return { windows, frames, plinths, cornices };
  }, [buildings]);

  return (
    <group>
      {buildings.map((b) => (
        <mesh
          key={`${b.side}:${b.z}`}
          position={[b.side * (BUILDING_LINE + DEPTH / 2), b.height / 2, b.z]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[DEPTH, b.height, b.length - 0.04]} />
          <meshStandardMaterial color={b.color} roughness={0.95} />
        </mesh>
      ))}
      <InstancedBoxes boxes={plinths} color="#77716a" />
      <InstancedBoxes boxes={cornices} color="#e6e1d6" castShadow />
      <InstancedBoxes boxes={frames} color="#f0eee8" />
      <InstancedBoxes boxes={windows} color="#2b3a47" roughness={0.25} />
      {/* walls closing both ends of the street */}
      {[STREET.zEnd - 6, STREET.zStart + 6].map((z) => (
        <mesh key={z} position={[0, 8, z]}>
          <boxGeometry args={[BUILDING_LINE * 2 + DEPTH * 2, 16, 10]} />
          <meshStandardMaterial color="#c2b8a6" />
        </mesh>
      ))}
    </group>
  );
}
