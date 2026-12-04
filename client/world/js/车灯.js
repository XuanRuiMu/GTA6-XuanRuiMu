import * as THREE from 'three/webgpu';

const HEADLIGHTS = {
  color: 0xfff8ec,
  intensity: 700,
  busIntensity: 900,
  distance: 36,
  angle: 0.14,
  penumbra: 0.85,
  decay: 2,
  pitch: 0.145,
  toeOut: 0.005,
  noseOffset: 0.08
};

function createVehicleHeadlight() {
  return new THREE.SpotLight(HEADLIGHTS.color, 0, HEADLIGHTS.distance, HEADLIGHTS.angle, HEADLIGHTS.penumbra, HEADLIGHTS.decay);
}

function createHeadlightPool(group, size) {
  const pool = [];
  for (let i = 0; i < size; i++) {
    const spot = createVehicleHeadlight();
    spot.position.set(0, -1000, 0);
    spot.target.position.set(0, -1001, 0);
    group.add(spot, spot.target);
    pool.push(spot);
  }
  return pool;
}

function parkHeadlights(pool, from) {
  for (let i = from; i < pool.length; i++) {
    pool[i].intensity = 0;
    pool[i].position.set(0, -1000, 0);
  }
}

function headlightBeamScale(glow) {
  return Math.max(0.0, Math.min(1.28, (glow - 0.60) * 1.45));
}

function headlightDistance(distance, ahead) {
  return distance + Math.max(0, 5.0 - ahead) * 3.2;
}

function placeVehicleHeadlight(spot, spec, side, matrix = null) {
  const x = side * spec.headlight[0];
  const y = spec.headlight[1];
  const z = spec.zFront + HEADLIGHTS.noseOffset;
  const aim = 10;
  spot.position.set(x, y, z);
  spot.target.position.set(x + side * aim * HEADLIGHTS.toeOut, y - aim * Math.tan(HEADLIGHTS.pitch), z + aim);
  if (matrix) {
    spot.position.applyMatrix4(matrix);
    spot.target.position.applyMatrix4(matrix);
  }
}

export {
  HEADLIGHTS,
  createVehicleHeadlight,
  placeVehicleHeadlight,
  createHeadlightPool,
  parkHeadlights,
  headlightBeamScale,
  headlightDistance
};
