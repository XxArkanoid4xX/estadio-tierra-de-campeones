import { bowl, CAPACITY, outlineSamples, rowBlocks, rowDepth, rowHeight, ROW_SPAN, SECTORS, type Point, type SectorId } from '../model/layout.ts';

export type Availability = 'available' | 'occupied' | 'unavailable';
export interface Seat {
  id: string;
  sector: SectorId;
  row: number;
  number: number;
  block: number;
  station: number;
  position: Point;
  yaw: number;
  price: number;
  status: Availability;
}

const bands = SECTORS.flatMap(sector => Array.from({ length: sector.rows }, (_, row) => rowBlocks(sector).map((span, block) => {
  const level = sector.first + row;
  const depth = rowDepth(level) + ROW_SPAN * .63;
  const sample = outlineSamples(span, depth);
  return { sector, row, level, block, depth, ...sample, limit: Math.floor(sample.distance / .515) };
})).flat());
const physicalSlots = bands.reduce((total, band) => total + band.limit, 0);
const intended = Math.min(physicalSlots, CAPACITY);

export const INVENTORY = new Map<SectorId, Seat[]>(SECTORS.map(sector => [sector.id, []]));
let cursor = 0, lastRow = -1, lastSector: SectorId | null = null, number = 0;
for (const band of bands) {
  const { sector, row, level, block, depth, samples, limit, distance } = band;
  const count = Math.floor((cursor + limit) * intended / physicalSlots) - Math.floor(cursor * intended / physicalSlots);
  cursor += limit;
  if (lastRow !== row || lastSector !== sector.id) number = 0;
  lastRow = row;
  lastSector = sector.id;
  let segment = 1;
  for (let i = 0; i < count; i++) {
    const along = (i + .5) * distance / count;
    while (samples[segment].length < along) segment++;
    const a = samples[segment - 1], b = samples[segment];
    const station = a.s + (b.s-a.s) * (along-a.length) / (b.length-a.length);
    const position = bowl(station,depth,rowHeight(level));
    const inner = bowl(station,depth-2,rowHeight(level));
    number++;
    const seed = Math.imul(number + row * 181 + sector.code.charCodeAt(0) * 5303, 0x7feb352d);
    const hash = Math.imul(seed ^ (seed >>> 15), 0x846ca68b);
    const state = ((hash ^ (hash >>> 16)) >>> 0) % 100;
    INVENTORY.get(sector.id)!.push({
      id: [sector.code,String(row+1).padStart(2,'0'),String(number).padStart(3,'0')].join('-'),
      sector: sector.id, row:row+1, number, block, station, position, yaw:Math.atan2(inner[0]-position[0],inner[2]-position[2]),
      price:sector.price, status:state < 7 ? 'unavailable' : state < 24 ? 'occupied' : 'available',
    });
  }
}
export const SEATS_BY_ID = new Map([...INVENTORY.values()].flat().map(seat => [seat.id, seat]));
export function findSeat(input: string) {
  const parts = input.trim().toUpperCase().match(/^([A-Z]{2})[\s-]+(\d{1,2})[\s-]+(\d{1,3})$/);
  return parts ? SEATS_BY_ID.get([parts[1],parts[2].padStart(2,'0'),parts[3].padStart(3,'0')].join('-')) : undefined;
}
