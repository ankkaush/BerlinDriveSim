/** A soft dark patch under things, standing in for the light they block from the sky. */
import { CanvasTexture, MeshBasicMaterial, PlaneGeometry } from 'three';

function blob(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    g.filter = 'blur(12px)';
    g.fillStyle = '#000';
    g.beginPath();
    g.roundRect(24, 24, 80, 80, 26);
    g.fill();
  }
  return new CanvasTexture(canvas);
}

let material: MeshBasicMaterial | null = null;
export const contactMaterial = () =>
  (material ??= new MeshBasicMaterial({
    map: blob(),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  }));

/** One square metre lying flat; scale x and z to size. */
export const contactGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
