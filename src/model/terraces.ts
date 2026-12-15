import * as T from 'three';
import { bowl, LOOP, ROW_SPAN, rowBlocks, rowDepth, rowHeight, SECTORS, type Interval, type Sector } from './layout.ts';
import { makeLineSegments, MeshBatch, metal } from './mesh.ts';
import type { Point } from './layout.ts';

export function band(batch: MeshBatch, arc: Interval, near: number, far: number, y1: number, y2: number, color: string, span = 2.9) {
  const count = Math.max(1, Math.ceil((arc[1] - arc[0]) / span));
  for (let i=0;i<count;i++) {
    const a=T.MathUtils.lerp(arc[0],arc[1],i/count), b=T.MathUtils.lerp(arc[0],arc[1],(i+1)/count);
    batch.quad(bowl(b,near,y1),bowl(a,near,y1),bowl(a,far,y2),bowl(b,far,y2),color);
  }
}

function rails(batch: MeshBatch, arc: Interval, depth: number, height: number, high: number) {
  const count = Math.ceil((arc[1]-arc[0])/3.2);
  for(let i=0;i<count;i++) {
    const a=T.MathUtils.lerp(arc[0],arc[1],i/count), b=T.MathUtils.lerp(arc[0],arc[1],(i+1)/count);
    batch.beam(bowl(a,depth,height),bowl(a,depth,height+high),.033,'#737477');
    batch.beam(bowl(a,depth,height+high),bowl(b,depth,height+high),.032,'#919695');
  }
}

function terraceSector(concrete: MeshBatch, details: MeshBatch, sector: Sector) {
  const treads=['#b8b9b6','#bbbcb8','#b5b9b8','#c1c2bd'];
  const aislePaint = '#c9aa68';
  const blocks = rowBlocks(sector);
  for(let local=0;local<sector.rows;local++) {
    const level=local+sector.first,d=rowDepth(level),y=rowHeight(level);
    const below=level ? rowHeight(level-1) : .31;
    band(concrete,sector.span,d,d+ROW_SPAN+.008,y,y,treads[level%4]);
    band(concrete,sector.span,d,d,below,y,'#9d9a90');
    for(const block of blocks) {
      band(concrete,[block[0]-.59,block[0]-.045],d+.035,d+.12,y+.019,y+.019,aislePaint,1);
      if(level%3===0 && level+2<sector.first+sector.rows) {
        const t=block[0]-.84;
        details.beam(bowl(t,d+.2,y),bowl(t,d+.2,y+.78),.021,'#6a7076');
        details.beam(bowl(t,d+.2,y+.78),bowl(t,d+ROW_SPAN*2.4,y+1.66),.022,'#a2a6a2');
      }
    }
  }
  if(sector.first===0) {
    const last=sector.first+sector.rows-1;
    rails(details,sector.span,rowDepth(last)+ROW_SPAN*.96,rowHeight(last),.98);
    band(concrete,sector.span,-.36,-.36,-.08,1.28,'#aeb2ad');
    band(concrete,sector.span,-.4,.04,1.28,1.28,'#c3c4bc');
  }
}

export function buildTerraces() {
  const concrete = new MeshBatch(), details = new MeshBatch();
  SECTORS.forEach(sector=>terraceSector(concrete,details,sector));
  const mesh: Point[][] = [];
  for(let t=0;t<LOOP;t+=.68) {
    const b=Math.min(t+.68,LOOP);
    mesh.push([bowl(t,-.44,1.26),bowl(t,-.44,2.20)]);
    for(const y of [1.43,1.62,1.81,2.00,2.14]) mesh.push([bowl(t,-.44,y),bowl(b,-.44,y)]);
  }
  rails(details,[0,LOOP],-.44,1.26,.94);
  const group = new T.Group();
  group.add(concrete.mesh(),details.mesh(metal,false),makeLineSegments(mesh,0x747b7b,.46));
  return group;
}

export function sectorSurfaces() {
  const hidden = new T.MeshBasicMaterial({ side:T.DoubleSide });
  const emphasis = new T.MeshBasicMaterial({ color:'#86c9ff', side:T.DoubleSide });
  return SECTORS.map(sector=>{
    const hit=new MeshBatch(), line=new MeshBatch();
    for(let row=0;row<sector.rows;row++) {
      const i=sector.first+row,d=rowDepth(i),y=rowHeight(i)+.045;
      band(hit,sector.span,d,d+ROW_SPAN,y,y,'#ffffff');
    }
    const first=sector.first,d=rowDepth(first),y=rowHeight(first)+.055;
    band(line,sector.span,d+.035,d+.26,y,y,'#ffffff');
    const proxy=hit.mesh(hidden,false), highlight=line.mesh(emphasis,false);
    proxy.visible=false;
    proxy.userData.sector=sector.id;
    highlight.visible=false;
    return { id:sector.id, proxy, highlight };
  });
}
