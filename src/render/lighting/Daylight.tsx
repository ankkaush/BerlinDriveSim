export const SKY_COLOR = '#b9d3e8';

export function Daylight() {
  return (
    <>
      <color attach="background" args={[SKY_COLOR]} />
      <fog attach="fog" args={[SKY_COLOR, 70, 290]} />
      <hemisphereLight args={['#dcecff', '#9a9184', 1.9]} />
      <directionalLight
        position={[18, 40, 14]}
        intensity={2.2}
        color="#fff2dc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  );
}
