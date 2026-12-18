/** The same car as CarShell, instanced because there are many parked ones. */
import { useMemo } from 'react';
import type { ParkedCar } from '../../content/maps/district';
import { carParts, paintMaterial } from '../vehicle/carModel';
import { contactGeometry, contactMaterial } from './contactShadows';
import { Instanced, type Placement } from './Instanced';

export function ParkedCars({ cars }: { cars: ParkedCar[] }) {
  const layout = useMemo(() => {
    const place = (list: ParkedCar[]): Placement[] =>
      list.map((c) => ({ position: [c.x, 0, c.z], heading: c.heading }));
    const colors = [...new Set(cars.map((c) => c.color))];
    return {
      all: place(cars),
      painted: colors.map((color) => ({
        color,
        material: paintMaterial(color),
        items: place(cars.filter((c) => c.color === color)),
      })),
      shadows: cars.map((c): Placement => ({ position: [c.x, 0.016, c.z], heading: c.heading, scale: [2.5, 1, 5.1] })),
    };
  }, [cars]);

  return (
    <group>
      {carParts().map((part) =>
        part.material ? (
          <Instanced key={part.name} items={layout.all} castShadow={part.shadow}>
            <primitive object={part.geometry} attach="geometry" dispose={null} />
            <primitive object={part.material} attach="material" dispose={null} />
          </Instanced>
        ) : (
          layout.painted.map(({ color, material, items }) => (
            <Instanced key={color} items={items} castShadow>
              <primitive object={part.geometry} attach="geometry" dispose={null} />
              <primitive object={material} attach="material" />
            </Instanced>
          ))
        ),
      )}
      <Instanced items={layout.shadows}>
        <primitive object={contactGeometry} attach="geometry" dispose={null} />
        <primitive object={contactMaterial()} attach="material" dispose={null} />
      </Instanced>
    </group>
  );
}
