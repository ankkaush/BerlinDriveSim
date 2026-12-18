/**
 * A plain five-door hatchback, original and unbranded. Front towards -z, standing
 * on y = 0. It stays within the size the simulation uses for collisions.
 */
import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  type BufferGeometry,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const WHEEL_X = 0.79;
const WHEEL_Z = 1.38;
const WHEEL_R = 0.33;
const ARCH_R = 0.41;

/** Extrudes a side view (z along, y up) to a body of the given width with rounded edges. */
function profile(shape: Shape, width: number, round: number): BufferGeometry {
  const geometry = new ExtrudeGeometry(shape, {
    depth: width - round * 2,
    bevelThickness: round,
    bevelSize: round,
    bevelOffset: -round,
    bevelSegments: 2,
    curveSegments: 5,
  });
  return geometry.rotateY(-Math.PI / 2).translate(width / 2 - round, 0, 0);
}

function outline(points: [number, number][]): Shape {
  const shape = new Shape();
  points.forEach(([z, y], i) => (i === 0 ? shape.moveTo(z, y) : shape.lineTo(z, y)));
  return shape;
}

function lowerBody(): BufferGeometry {
  const s = new Shape();
  s.moveTo(2.08, 0.32);
  s.lineTo(WHEEL_Z + ARCH_R, 0.3);
  s.absarc(WHEEL_Z, 0.32, ARCH_R, 0, Math.PI, false);
  s.lineTo(-WHEEL_Z + ARCH_R, 0.3);
  s.absarc(-WHEEL_Z, 0.32, ARCH_R, 0, Math.PI, false);
  s.lineTo(-2.08, 0.3);
  s.quadraticCurveTo(-2.19, 0.4, -2.17, 0.56);
  s.quadraticCurveTo(-2.14, 0.74, -1.92, 0.79);
  s.quadraticCurveTo(-1.5, 0.89, -0.95, 0.96);
  s.lineTo(1.9, 1.01);
  s.quadraticCurveTo(2.14, 0.97, 2.16, 0.7);
  s.lineTo(2.16, 0.45);
  s.quadraticCurveTo(2.16, 0.34, 2.08, 0.32);
  return profile(s, 1.8, 0.1);
}

const boxes = (list: [number, number, number, number, number, number][]) =>
  mergeGeometries(list.map(([w, h, d, x, y, z]) => new BoxGeometry(w, h, d).translate(x, y, z)));

const wheels = (radius: number, width: number, x: number, segments: number) =>
  mergeGeometries(
    [-1, 1].flatMap((side) =>
      [-WHEEL_Z, WHEEL_Z].map((z) =>
        new CylinderGeometry(radius, radius, width, segments).rotateZ(Math.PI / 2).translate(side * x, WHEEL_R, z),
      ),
    ),
  );

/** Spokes on the outer face of each wheel. */
const spokes = () =>
  mergeGeometries(
    [-1, 1].flatMap((side) =>
      [-WHEEL_Z, WHEEL_Z].flatMap((z) =>
        [0, 1, 2, 3, 4].map((i) =>
          new BoxGeometry(0.012, 0.16, 0.04)
            .translate(0, 0.08, 0)
            .rotateX((i * Math.PI * 2) / 5)
            .translate(side * (WHEEL_X + 0.124), WHEEL_R, z),
        ),
      ),
    ),
  );

function plate(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 260;
  canvas.height = 56;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#f4f4f0';
    g.fillRect(0, 0, 260, 56);
    g.fillStyle = '#1b3f8f';
    g.fillRect(0, 0, 24, 56);
    g.fillStyle = '#15161a';
    g.font = 'bold 38px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('B · FS 2026', 142, 30);
  }
  return new CanvasTexture(canvas);
}

export interface CarPart {
  name: string;
  geometry: BufferGeometry;
  /** Missing for the parts that take the car's colour. */
  material?: Material;
  shadow: boolean;
}

let parts: CarPart[] | null = null;

export function carParts(): CarPart[] {
  if (parts) return parts;
  const glass = new MeshStandardMaterial({ color: '#27333e', roughness: 0.06, metalness: 0.6, envMapIntensity: 1.7 });
  const trim = new MeshStandardMaterial({ color: '#1c1e21', roughness: 0.75 });
  const tyre = new MeshStandardMaterial({ color: '#17171a', roughness: 0.92 });
  const rim = new MeshStandardMaterial({ color: '#b9bec4', roughness: 0.35, metalness: 0.85 });
  const headlamp = new MeshStandardMaterial({ color: '#e8eef4', roughness: 0.1, metalness: 0.5 });
  const taillamp = new MeshStandardMaterial({ color: '#8e1512', roughness: 0.2, emissive: '#3a0503' });
  const number = new MeshBasicMaterial({ map: typeof document === 'undefined' ? null : plate() });

  const paint = mergeGeometries([
    lowerBody(),
    // roof and the pillars between the windows
    profile(outline([[-0.42, 1.4], [-0.16, 1.49], [1.1, 1.5], [1.62, 1.41], [1.5, 1.38], [-0.3, 1.37]]), 1.5, 0.07),
    boxes([
      [1.6, 0.48, 0.09, 0, 1.18, 0.45],
    ]),
  ].map((g) => (g.index ? g.toNonIndexed() : g)));

  parts = [
    { name: 'paint', geometry: paint, shadow: true },
    {
      name: 'glass',
      geometry: profile(outline([[-1.0, 0.95], [-0.34, 1.42], [1.45, 1.43], [1.96, 0.99]]), 1.56, 0.06),
      material: glass,
      shadow: true,
    },
    {
      name: 'trim',
      geometry: boxes([
        // bumpers, sills and door mirrors
        [1.62, 0.2, 0.08, 0, 0.42, -2.14],
        [1.62, 0.2, 0.08, 0, 0.46, 2.14],
        [1.82, 0.12, 1.85, 0, 0.33, 0],
        [0.06, 0.1, 0.14, -0.9, 1.02, -0.78],
        [0.06, 0.1, 0.14, 0.9, 1.02, -0.78],
      ]),
      material: trim,
      shadow: false,
    },
    { name: 'tyres', geometry: wheels(WHEEL_R, 0.23, WHEEL_X, 16), material: tyre, shadow: true },
    { name: 'rims', geometry: mergeGeometries([wheels(0.09, 0.25, WHEEL_X, 8), spokes()]), material: rim, shadow: false },
    { name: 'hubs', geometry: wheels(0.215, 0.232, WHEEL_X, 14), material: trim, shadow: false },
    {
      name: 'headlamps',
      geometry: boxes([[0.38, 0.11, 0.06, -0.56, 0.68, -2.12], [0.38, 0.11, 0.06, 0.56, 0.68, -2.12]]),
      material: headlamp,
      shadow: false,
    },
    {
      name: 'taillamps',
      geometry: boxes([[0.3, 0.16, 0.05, -0.64, 0.82, 2.16], [0.3, 0.16, 0.05, 0.64, 0.82, 2.16]]),
      material: taillamp,
      shadow: false,
    },
    {
      name: 'plates',
      geometry: mergeGeometries([
        new PlaneGeometry(0.52, 0.11).rotateY(Math.PI).translate(0, 0.46, -2.19),
        new PlaneGeometry(0.52, 0.11).translate(0, 0.66, 2.19),
      ]),
      material: number,
      shadow: false,
    },
  ];
  return parts;
}

export const paintMaterial = (color: string) =>
  new MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.35, envMapIntensity: 1.3 });
