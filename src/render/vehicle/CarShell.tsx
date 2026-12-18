/** Simple original exterior, used for parked cars and the outside view. */
const WHEELS: [number, number][] = [
  [-0.82, -1.4],
  [0.82, -1.4],
  [-0.82, 1.4],
  [0.82, 1.4],
];

export function CarShell({ color }: { color: string }) {
  return (
    <group>
      <mesh position-y={0.66} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.62, 4.35]} />
        <meshStandardMaterial color={color} metalness={0.1} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.22, 0.35]} castShadow>
        <boxGeometry args={[1.62, 0.5, 2.1]} />
        <meshStandardMaterial color="#6d8494" metalness={0.2} roughness={0.15} />
      </mesh>
      <mesh position={[0, 1.5, 0.4]} castShadow>
        <boxGeometry args={[1.6, 0.07, 1.8]} />
        <meshStandardMaterial color={color} metalness={0.1} roughness={0.35} />
      </mesh>
      {WHEELS.map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, 0.33, z]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.33, 0.33, 0.24, 18]} />
          <meshStandardMaterial color="#151515" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
