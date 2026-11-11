// Shared layout of the demolition yard (all positions in metres, y up).
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const SITE = {
  lotMin: new THREE.Vector2(-114, -136), lotMax: new THREE.Vector2(100, 24),
  gate: [8, 26],              // opening in the front fence (x range)
  streetZ: 30.5,              // kerb line of the street
  // three big demolition plots along the back of the yard (buildings are built at buildScale)
  plots: [V(-70, 0, -88), V(-6, 0, -88), V(60, 0, -90)],
  plotNames: ['A', 'B', 'C'],
  buildScale: 3,
  crusherPos: V(14, 0, -2), crusherRot: 0,
  mixerPos: V(25, 0, 13),
  pressPos: V(3.6, 0, 7.35),   // brick press west of the dust stockpile (its feeder belt reaches the pile)
  buildPlot: { x: 64.2, z: 52.2, w: 14.4, d: 10.2, top: 0.3 }, // foundation slab for building across the road
  lake: { cx: 33.5, cz: -4, rx: 5.6, rz: 8.2, water: -0.45, depth: 2.6 },
  playerSpawn: V(-2, 0.2, -30),
  machineYard: V(-26, 0, 6),
  terrainSize: 320, terrainSeg: 160,
  // accident sites outside the yard: a garden wall along x, the crash comes from +z (the street side)
  incidents: [
    { x: 93, z: 57, name: 'Maple Close (east)' },
    { x: -84, z: 57, name: 'Birch Lane (west)' },
    // (every site sits on the 0.3 m build grid, so blocks laid from above land exactly in the wall's gaps)
    { x: 134.1, z: 2.1, name: 'East Fields' },
    { x: -140.1, z: 6, name: 'West Fields' },
  ],
  carSpawn: V(21.5, 0, 19.5),
  washPos: V(-56, 0, 6), washYaw: Math.PI / 2, // wash bay by the front fence, west of the machine yard
};

// terrain height (0 everywhere except the lake bowl)
export function lakeDist(x, z) {
  const L = SITE.lake;
  return Math.hypot((x - L.cx) / L.rx, (z - L.cz) / L.rz);
}
export function terrainHeight(x, z) {
  const d = lakeDist(x, z);
  if (d >= 1.2) return 0;
  const t = THREE.MathUtils.smoothstep(d, 0.5, 1.2);
  return -SITE.lake.depth * (1 - t);
}
export function inWater(x, y, z) {
  return lakeDist(x, z) < 1.12 && y < SITE.lake.water && y > terrainHeight(x, z) - 0.3;
}
