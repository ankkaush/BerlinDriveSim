import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, MathUtils, SRGBColorSpace, type Group } from 'three';
import { session } from '../../app/session';

const MAX_KMH = 220;
const SWEEP = 135; // degrees either side of straight up
const RADIUS = 0.068;

const angleFor = (kmh: number) => SWEEP - (Math.min(kmh, MAX_KMH) / MAX_KMH) * SWEEP * 2;

function drawDial(): CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  if (g) {
    g.translate(size / 2, size / 2);
    g.fillStyle = '#0b0d10';
    g.beginPath();
    g.arc(0, 0, size / 2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = g.strokeStyle = '#f2f2ee';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 40px system-ui, sans-serif';
    for (let kmh = 0; kmh <= MAX_KMH; kmh += 10) {
      const a = MathUtils.degToRad(angleFor(kmh));
      const [x, y] = [-Math.sin(a), -Math.cos(a)];
      const major = kmh % 20 === 0;
      g.lineWidth = major ? 7 : 4;
      g.beginPath();
      g.moveTo(x * 240, y * 240);
      g.lineTo(x * (major ? 212 : 224), y * (major ? 212 : 224));
      g.stroke();
      if (major) g.fillText(String(kmh), x * 176, y * 176);
    }
    g.font = '34px system-ui, sans-serif';
    g.fillText('km/h', 0, 90);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function Speedometer({ position }: { position: [number, number, number] }) {
  const dial = useMemo(() => drawDial(), []);
  useEffect(() => () => dial.dispose(), [dial]);
  const needle = useRef<Group>(null);

  useFrame(() => {
    if (needle.current) {
      needle.current.rotation.z = MathUtils.degToRad(angleFor(Math.abs(session.view.speed) * 3.6));
    }
  });

  return (
    <group position={position} rotation-x={-0.47}>
      <mesh>
        <circleGeometry args={[RADIUS, 48]} />
        <meshBasicMaterial map={dial} toneMapped={false} />
      </mesh>
      <group ref={needle} position-z={0.002}>
        <mesh position-y={RADIUS * 0.4}>
          <planeGeometry args={[0.004, RADIUS * 0.9]} />
          <meshBasicMaterial color="#ff4a2e" toneMapped={false} />
        </mesh>
      </group>
      <mesh position-z={0.003}>
        <circleGeometry args={[0.008, 16]} />
        <meshBasicMaterial color="#2a2d32" toneMapped={false} />
      </mesh>
    </group>
  );
}
