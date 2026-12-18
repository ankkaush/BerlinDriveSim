/** The simple car shape of CarShell, instanced because there are many parked cars. */
import { useMemo } from 'react';
import type { ParkedCar } from '../../content/maps/district';
import { Instanced, type Placement } from './Instanced';
import { InstancedBoxes, type Box } from './InstancedBoxes';

export function ParkedCars({ cars }: { cars: ParkedCar[] }) {
  const parts = useMemo(() => {
    const offset = (c: ParkedCar, x: number, y: number, z: number): [number, number, number] => [
      c.x + x * Math.cos(c.heading) + z * Math.sin(c.heading),
      y,
      c.z - x * Math.sin(c.heading) + z * Math.cos(c.heading),
    ];
    const box = (c: ParkedCar, y: number, z: number, size: Box['size']): Box => ({
      position: offset(c, 0, y, z),
      size,
      heading: c.heading,
    });
    const paint = new Map<string, Box[]>();
    for (const c of cars) {
      const list = paint.get(c.color) ?? [];
      list.push(box(c, 0.66, 0, [1.8, 0.62, 4.35]), box(c, 1.5, 0.4, [1.6, 0.07, 1.8]));
      paint.set(c.color, list);
    }
    const wheels: Placement[] = cars.flatMap((c) =>
      [-0.82, 0.82].flatMap((x) =>
        [-1.4, 1.4].map((z) => ({
          position: offset(c, x, 0.33, z),
          heading: c.heading,
          roll: Math.PI / 2,
        })),
      ),
    );
    return { paint: [...paint], glass: cars.map((c) => box(c, 1.22, 0.35, [1.62, 0.5, 2.1])), wheels };
  }, [cars]);

  return (
    <group>
      {parts.paint.map(([color, boxes]) => (
        <InstancedBoxes key={color} boxes={boxes} color={color} roughness={0.35} castShadow />
      ))}
      <InstancedBoxes boxes={parts.glass} color="#6d8494" roughness={0.15} castShadow />
      <Instanced items={parts.wheels}>
        <cylinderGeometry args={[0.33, 0.33, 0.24, 18]} />
        <meshStandardMaterial color="#151515" roughness={0.9} />
      </Instanced>
    </group>
  );
}
