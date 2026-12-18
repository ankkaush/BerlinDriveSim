import { LAMPS, LAMP_X, PARKING_X, type TreeSpot } from '../../content/maps/street';

export function StreetFurniture({ trees }: { trees: TreeSpot[] }) {
  return (
    <group>
      {trees.map((t) => (
        <group key={`${t.side}:${t.z}`} position={[t.side * PARKING_X, 0, t.z]}>
          <mesh position-y={1.4} castShadow>
            <cylinderGeometry args={[0.13, 0.18, 2.8, 8]} />
            <meshStandardMaterial color="#5b4634" />
          </mesh>
          <mesh position-y={3.9} castShadow>
            <icosahedronGeometry args={[1.25, 1]} />
            <meshStandardMaterial color="#4f7a3a" flatShading />
          </mesh>
        </group>
      ))}
      {LAMPS.map(({ side, z }) => {
        return (
          <group key={z} position={[side * LAMP_X, 0, z]}>
            <mesh position-y={2.75} castShadow>
              <cylinderGeometry args={[0.07, 0.1, 5.5, 8]} />
              <meshStandardMaterial color="#3d4247" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[-side * 0.35, 5.5, 0]}>
              <boxGeometry args={[0.8, 0.14, 0.3]} />
              <meshStandardMaterial color="#3d4247" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
