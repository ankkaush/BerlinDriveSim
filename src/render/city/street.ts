/** Pavements, tree pits, lindens, lamps, name plates and the solid street furniture. */
import { CylinderGeometry, Matrix4, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, BoxGeometry } from 'three';
import { BUILDING_LINE, DIMENSIONS, lanes, map, type District, type Furniture } from '../../content/maps/district';
import { ROAD_HALF_WIDTH, type Lane, type MapNode } from '../../sim/world/roadNetwork';
import { crownGeometry, trunkGeometry } from '../environment/foliage';
import { surfaces } from '../materials/surfaces';
import { textures } from '../materials/textures';
import { cell, flat, sliceArt } from './art';
import { frame, type Batch } from './batch';
import { EAST_WEST, NORTH_SOUTH, STREET_NAMES } from './places';

const CYCLE_EDGE = ROAD_HALF_WIDTH + DIMENSIONS.cycleWidth;
const SLABS = { from: 8.2, to: 10.3 };

/** A flat rectangle on the ground. */
function lay(batch: Batch, material: Parameters<Batch['add']>[0], x0: number, x1: number, z0: number, z1: number, y: number) {
  const geometry = new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2);
  batch.add(material, geometry.translate((x0 + x1) / 2, y, (z0 + z1) / 2));
}

/**
 * Berlin pavements are laid in zones: small setts beside the kerb and the houses, large
 * granite slabs where people walk between them.
 */
function pavements(batch: Batch) {
  const mosaic = surfaces.mosaic();
  const granite = surfaces.granite();
  const roadTowards = (node: MapNode, x: number, z: number) =>
    lanes.some((l) => l.from === node && l.dir.x === x && l.dir.z === z);
  const lane = (from: string, to: string): Lane => lanes.find((l) => l.id === `${from}>${to}`)!;

  for (const road of map.roads) {
    const l = lane(road.a, road.b);
    for (const side of [-1, 1]) {
      // Away from the road's centre, on this side.
      const out = { x: -l.dir.z * side || 0, z: l.dir.x * side || 0 };
      /** Where a band starts, measured from a node: short of the side road, or right past it. */
      const start = (node: MapNode, inner: number, outer: number) =>
        roadTowards(node, out.x, out.z) ? inner : node.type === 'bend' ? -outer : 0;
      const band = (material: typeof mosaic, near: number, far: number, inner: number, y: number) => {
        const from = start(l.from, inner, far);
        const to = l.length - start(l.to, inner, far);
        const at = (along: number, across: number) => ({
          x: l.from.x + l.dir.x * along + out.x * across,
          z: l.from.z + l.dir.z * along + out.z * across,
        });
        const p = at(from, near);
        const q = at(to, far);
        lay(batch, material, Math.min(p.x, q.x), Math.max(p.x, q.x), Math.min(p.z, q.z), Math.max(p.z, q.z), y);
      };
      band(mosaic, road.kind === 'main' ? CYCLE_EDGE : ROAD_HALF_WIDTH + 0.08, BUILDING_LINE, ROAD_HALF_WIDTH, -0.008);
      band(granite, SLABS.from, SLABS.to, SLABS.from, -0.002);
    }
  }
}

function trees(batch: Batch, district: District) {
  const bark = new MeshStandardMaterial({ color: '#6b5a48', map: textures.plaster(), roughness: 1 });
  const leaves = ['#6f9a3c', '#83a945', '#628c38'].map(
    (color) => new MeshStandardMaterial({ color, vertexColors: true, roughness: 1 }),
  );
  district.trees.forEach((t, i) => {
    const at = frame(t.x, t.z, i * 2.4);
    batch.add(bark, trunkGeometry().scale(1, 1.15, 1), at, true);
    // Lindens: an upright crown, raised so that lights and signs stay in view below it.
    const size = 1 + (i % 3) * 0.07;
    batch.add(leaves[i % 3]!, crownGeometry().scale(size * 0.95, size * 1.3, size * 0.95).translate(0, 4.9, 0), at, true);
    lay(batch, flat('#4a3a2a', 1), t.x - 0.72, t.x + 0.72, t.z - 0.72, t.z + 0.72, 0.008);
    for (const s of [-0.78, 0.78]) {
      batch.box(surfaces.kerb(), t.x + s, 0.04, t.z, 0.12, 0.08, 1.68);
      batch.box(surfaces.kerb(), t.x, 0.04, t.z + s, 1.44, 0.08, 0.12);
    }
  });
}

/** A green cast-iron post with a lantern. It stands where the lamp was. */
function lamps(batch: Batch, district: District) {
  const iron = flat('#26392f', 0.45, 0.5);
  const glow = flat('#efe9d4', 0.2);
  for (const lamp of district.lamps) {
    const at = frame(lamp.x, lamp.z, lamp.heading);
    batch.add(iron, new CylinderGeometry(0.13, 0.17, 0.7, 10).translate(0, 0.35, 0), at, true);
    batch.add(iron, new CylinderGeometry(0.055, 0.085, 3.8, 10).translate(0, 2.55, 0), at, true);
    batch.add(iron, new CylinderGeometry(0.16, 0.06, 0.16, 6).translate(0, 4.5, 0), at);
    batch.add(glow, new CylinderGeometry(0.24, 0.16, 0.42, 6).translate(0, 4.79, 0), at);
    batch.add(iron, new CylinderGeometry(0.03, 0.33, 0.24, 6).translate(0, 5.12, 0), at, true);
    batch.add(iron, new SphereGeometry(0.05, 8, 6).translate(0, 5.28, 0), at);
  }
}

/** Plates on the corner houses of every junction, one for each street. */
function namePlates(batch: Batch, district: District) {
  const art = sliceArt();
  const line = BUILDING_LINE - 0.28;
  const along = BUILDING_LINE + 1.4;
  const houseAt = (x: number, z: number) =>
    district.buildings.some((b) => Math.abs(x - b.x) < b.width / 2 && Math.abs(z - b.z) < b.depth / 2);
  /** On a wall facing (nx, nz), if there is a house there to carry it. */
  const plate = (street: string | undefined, x: number, z: number, nx: number, nz: number) => {
    if (!street || !houseAt(x - nx * 0.6, z - nz * 0.6)) return;
    const face = cell(1.9, 0.42, 0, STREET_NAMES.indexOf(street), 1, STREET_NAMES.length);
    const at = frame(x, z, Math.atan2(nx, nz)).premultiply(new Matrix4().makeTranslation(0, 3.6, 0));
    batch.add(art.names, face, at);
  };
  for (const node of map.nodes) {
    if (node.type === 'bend' || node.type === 'end') continue;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        plate(NORTH_SOUTH[node.x], node.x + sx * line, node.z + sz * along, -sx, 0);
        plate(EAST_WEST[node.z], node.x + sx * along, node.z + sz * line, 0, -sz);
      }
    }
  }
}

/** Local x is across the pavement, local z along the street. */
function furnish(batch: Batch, item: Furniture, index: number) {
  const at = frame(item.x, item.z, item.heading);
  const add = (material: Parameters<Batch['add']>[0], geometry: Parameters<Batch['add']>[1], shadow = true) =>
    batch.add(material, geometry, at, shadow);
  const iron = flat('#2b3a33', 0.5, 0.4);

  if (item.kind === 'column') {
    add(flat('#3a3d3c'), new CylinderGeometry(0.55, 0.55, 0.35, 20).translate(0, 0.18, 0));
    add(sliceArt().posters, new CylinderGeometry(0.5, 0.5, 2.5, 24, 1, true).translate(0, 1.6, 0));
    add(iron, new CylinderGeometry(0.62, 0.53, 0.24, 20).translate(0, 2.95, 0));
    add(iron, new SphereGeometry(0.52, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, 3.07, 0));
    add(iron, new SphereGeometry(0.09, 10, 8).translate(0, 3.42, 0));
    return;
  }
  if (item.kind === 'cabinet') {
    const grey = flat('#9a9d99', 0.55, 0.2);
    add(flat('#6c6f6c'), new BoxGeometry(0.42, 0.14, 1.24).translate(0, 0.07, 0));
    add(grey, new BoxGeometry(0.38, 1.05, 1.2).translate(0, 0.66, 0));
    add(grey, new BoxGeometry(0.44, 0.08, 1.3).translate(0, 1.22, 0));
    for (const x of [-0.195, 0.195]) add(flat('#565956'), new BoxGeometry(0.008, 0.98, 0.015).translate(x, 0.66, 0), false);
    return;
  }
  // Hoop stands, each with a bicycle leaning on it.
  const steel = flat('#80878c', 0.35, 0.8);
  for (const z of [-0.55, 0.55]) {
    add(steel, new TorusGeometry(0.34, 0.025, 8, 16, Math.PI).rotateY(Math.PI / 2).translate(0, 0.5, z));
    for (const s of [-0.34, 0.34]) add(steel, new CylinderGeometry(0.025, 0.025, 0.5, 8).translate(0, 0.25, z + s));
  }
  const paint = flat(['#9c3328', '#2c5d86', '#2f3134'][index % 3]!, 0.4, 0.4);
  const x = index % 2 ? 0.17 : -0.17;
  const rubber = flat('#17171a', 0.9);
  for (const z of [-0.52, 0.52]) add(rubber, new TorusGeometry(0.31, 0.028, 8, 20).rotateY(Math.PI / 2).translate(x, 0.34, z));
  const tube = (z0: number, y0: number, z1: number, y1: number) => {
    const length = Math.hypot(z1 - z0, y1 - y0);
    add(paint, new CylinderGeometry(0.018, 0.018, length, 6).rotateX(Math.atan2(z1 - z0, y1 - y0)).translate(x, (y0 + y1) / 2, (z0 + z1) / 2), false);
  };
  tube(-0.52, 0.34, -0.12, 0.34);
  tube(-0.12, 0.34, -0.2, 0.86);
  tube(-0.12, 0.34, 0.36, 0.8);
  tube(-0.2, 0.78, 0.36, 0.8);
  tube(-0.52, 0.34, -0.2, 0.78);
  tube(0.52, 0.34, 0.34, 0.98);
  add(rubber, new BoxGeometry(0.09, 0.05, 0.24).translate(x, 0.9, -0.21), false);
  add(rubber, new BoxGeometry(0.46, 0.04, 0.05).translate(x, 1, 0.33), false);
}

export function street(batch: Batch, district: District): void {
  pavements(batch);
  trees(batch, district);
  lamps(batch, district);
  namePlates(batch, district);
  district.furniture.forEach((item, i) => furnish(batch, item, i));
}
