import { Group } from 'three';
import { GROUND } from './layout.ts';
import { MeshBatch } from './mesh.ts';

export function salvadorAllendeFrontage() {
  const group = new Group(), sidewalk = new MeshBatch(), buildings = new MeshBatch();
  sidewalk.box([-117, GROUND - .23, 0], [36, .41, 213], '#b0aaa0');
  for (const position of [-47, 48]) {
    for (let i = -3; i <= 3; i++) {
      sidewalk.box([-96.1, GROUND + .047, position + i * .55], [10.5, .013, .27], '#dee0d8');
    }
    sidewalk.box([-109, GROUND + .05, position], [4.45, .17, 10.45], '#d4c5b0');
  }
  const facades = [
    { z: -88, length: 22, height: 7.4, color: '#cabaa5' },
    { z: -58, length: 25, height: 5.6, color: '#d1c3b5' },
    { z: -22, length: 32, height: 8.1, color: '#b8b7a8' },
    { z: 20, length: 31, height: 6.3, color: '#bbaf9f' },
    { z: 59, length: 27, height: 9.4, color: '#b8b8b1' },
    { z: 91, length: 21, height: 5.5, color: '#cab696' },
  ];
  for (const { z, length, height, color } of facades) {
    buildings.box([-123.5, GROUND + height / 2, z], [18, height, length], color);
    buildings.box([-123.5, GROUND + height, z], [18.3, .29, length + .30], '#8c887e');
    for (let shop = -2; shop <= 2; shop++) {
      buildings.box([-114.42, GROUND + 1.7, z + shop * length * .155], [.17, 1.95, 2.4], '#546367');
    }
  }
  group.name = 'Frente urbano de Salvador Allende';
  group.add(sidewalk.mesh(undefined, false), buildings.mesh());
  return group;
}
