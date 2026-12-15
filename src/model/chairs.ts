import * as T from 'three';
import { INVENTORY, type Availability, type Seat } from '../data/seats.ts';
import { SECTORS, type SectorId } from './layout.ts';
import { mergedBoxes } from './mesh.ts';
import { hasAndesLettering } from './seat-pattern.ts';

export const CHAIR_COLORS: Record<Availability, string> = {
  available:'#77c6f0',occupied:'#4f6383',unavailable:'#686963',
};

export function buildChairs() {
  const group=new T.Group(), transform=new T.Object3D();
  const back=new T.BoxGeometry(.438,.39,.088).translate(0,.57,-.152);
  const detailed=mergedBoxes([
    {size:[.441,.086,.392],position:[0,.429,.012]},
    {size:[.428,.382,.083],position:[0,.597,-.160],pitch:-.12},
    {size:[.22,.416,.115],position:[0,.215,-.066]},
  ]);
  const material=new T.MeshStandardMaterial({roughness:.75});
  const physical = ['#157fc1','#258fc9','#2093d6','#49aad4','#267eb0'].map(c=>new T.Color(c));
  const statusColors=new Map(Object.entries(CHAIR_COLORS).map(([key,value])=>[key,new T.Color(value)]));
  const picked=new T.Color('#ffcc77'), letter=new T.Color('#dce9ef');
  const natural=new T.Color();
  const sectors=SECTORS.map(sector=>{
    const seats=INVENTORY.get(sector.id)!;
    const distant=new T.InstancedMesh(back,material,seats.length);
    const close=new T.InstancedMesh(detailed,material,seats.length);
    for(const [i,seat] of seats.entries()) {
      transform.position.set(...seat.position);transform.rotation.y=seat.yaw;transform.updateMatrix();
      distant.setMatrixAt(i,transform.matrix);close.setMatrixAt(i,transform.matrix);
      const shade=(Math.imul(seat.number+seat.row*199+seat.block*1237,0x7feb352d)>>>19)%physical.length;
      distant.setColorAt(i,hasAndesLettering(seat)?letter:physical[shade]);close.setColorAt(i,statusColors.get(seat.status)!);
    }
    distant.receiveShadow=true;
    close.receiveShadow=true;
    close.visible=false;
    distant.computeBoundingSphere();
    close.computeBoundingSphere();
    group.add(distant,close);
    return {id:sector.id,seats,distant,close};
  });
  let prev:SectorId|null=null,prevIndex=-1,prevEye=false;
  function choose(sector:SectorId|null,seat:Seat|null,eye:boolean) {
    for(const entry of sectors) {
      const active=entry.id===sector,{seats,distant,close}=entry;
      distant.visible=!active;close.visible=active;
      if(!active)continue;
      const i=seat ? seats.indexOf(seat) : -1;
      if(prev!==sector||prevEye!==eye) seats.forEach((seat,index)=>{
        if(eye) {distant.getColorAt(index,natural);close.setColorAt(index,natural);}
        else close.setColorAt(index,statusColors.get(seat.status)!);
      });
      else if(prevIndex>=0&&!eye) close.setColorAt(prevIndex,statusColors.get(seats[prevIndex].status)!);
      if(i>=0&&!eye)close.setColorAt(i,picked);
      if(close.instanceColor)close.instanceColor.needsUpdate=true;
      prevIndex=i;
    }
    if(!sector)prevIndex=-1;
    prev=sector;prevEye=eye;
  }
  function pick(ray:T.Raycaster,selected:SectorId) {
    const entry=sectors.find(entry=>entry.id===selected);
    if(!entry)return undefined;
    const hit=ray.intersectObject(entry.close,false)[0];
    return hit?.instanceId===undefined ? undefined : entry.seats[hit.instanceId];
  }
  return {group,choose,pick};
}
