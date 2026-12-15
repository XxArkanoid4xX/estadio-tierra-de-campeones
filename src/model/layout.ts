export type Point = [number, number, number];
export type Interval = [from: number, to: number];
export type SectorId = 'pacifico' | 'andes' | 'norte' | 'sur';

export const FIELD = { width: 68, length: 105 } as const;
export const TRACK = { half: 42.2, radius: 36.55, laneWidth: 1.22, lanes: 8 } as const;
export const CAPACITY = 13171;
export const FRONT_RADIUS = 48.05;
export const STRAIGHT = TRACK.half * 2;
export const TURN = Math.PI * FRONT_RADIUS;
export const WEST = STRAIGHT + TURN;
export const SOUTH = WEST + STRAIGHT;
export const LOOP = SOUTH + TURN;
export const ROW_SPAN = .73;
export const WEST_GAP = 4.8;
export const GROUND = -.9;

export interface Sector {
  id: SectorId;
  code: string;
  name: string;
  side: string;
  detail: string;
  span: Interval;
  blocks: number;
  first: number;
  rows: number;
  price: number;
}

// X positivo corresponde a Oriente. Z negativo corresponde a Norte.
export const SECTORS: Sector[] = [
  { id:'pacifico', code:'PA', name:'Tribuna Pacífico', side:'Poniente', detail:'Tribuna baja frente al edificio de cinco niveles y la fachada de avenida Salvador Allende.', span:[WEST+2.5,SOUTH-2.5], blocks:10, first:0, rows:10, price:14000 },
  { id:'andes', code:'AN', name:'Tribuna Andes', side:'Oriente', detail:'Gradería lateral continua bajo la membrana, frente a Pacífico.', span:[0,STRAIGHT], blocks:6, first:0, rows:20, price:10000 },
  { id:'norte', code:'GN', name:'Galería Norte', side:'Norte', detail:'Cabecera curva bajo la cubierta blanca. La pista separa la tribuna del arco.', span:[STRAIGHT,WEST-WEST_GAP], blocks:10, first:0, rows:20, price:6500 },
  { id:'sur', code:'GS', name:'Galería Sur', side:'Sur', detail:'Cabecera opuesta, con una perspectiva longitudinal sobre la cancha y la pista.', span:[SOUTH+WEST_GAP,LOOP], blocks:10, first:0, rows:20, price:6500 },
];
export const SECTOR_BY_ID = new Map(SECTORS.map(sector => [sector.id, sector]));

export function bowl(station: number, depth: number, height: number): Point {
  const s = (station + LOOP) % LOOP, radius = FRONT_RADIUS + depth;
  if (s < STRAIGHT) return [radius, height, TRACK.half - s];
  if (s < WEST) {
    const a = (s - STRAIGHT) / FRONT_RADIUS;
    return [Math.cos(a) * radius, height, -TRACK.half - Math.sin(a) * radius];
  }
  if (s < SOUTH) return [-radius, height, -TRACK.half + (s - WEST)];
  const a = Math.PI + (s - SOUTH) / FRONT_RADIUS;
  return [Math.cos(a) * radius, height, TRACK.half - Math.sin(a) * radius];
}

export function rowDepth(level: number) {
  return level * ROW_SPAN;
}
export function rowHeight(level: number) {
  return 1.32 + level * .39;
}

export function rowBlocks(sector: Sector): Interval[] {
  const size = (sector.span[1] - sector.span[0]) / sector.blocks;
  return Array.from({ length: sector.blocks }, (_, i) => [sector.span[0] + i * size + .92, sector.span[0] + (i + 1) * size - .92]);
}

export function zoneAt(station: number) {
  return SECTORS.find(sector => sector.first === 0 && station >= sector.span[0] && station <= sector.span[1]) ?? SECTORS[0];
}

export function outlineSamples(span: Interval, depth: number) {
  const samples = [{ s: span[0], length: 0 }];
  let distance = 0, last = bowl(span[0],depth,0);
  for(let i = 1; i <= 12; i++) {
    const s = span[0] + (span[1] - span[0]) * i / 12;
    const next = bowl(s,depth,0);
    distance += Math.hypot(next[0]-last[0],next[2]-last[2]);
    samples.push({ s, length: distance });
    last = next;
  }
  return { distance, samples };
}
