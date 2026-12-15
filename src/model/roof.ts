import * as T from 'three';
import { bowl, GROUND, LOOP, SOUTH, WEST, WEST_GAP, type Interval, type Point } from './layout.ts';
import { MeshBatch, metal } from './mesh.ts';

const steel='#abb6bc', seam='#d0d8dc';
const roofMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide});
const outerRoof=17.25;
const innerRoof=3.85;

function membrane(bay:Interval, fraction:number, cross:number, skirts:boolean):Point {
  const s=T.MathUtils.lerp(...bay,fraction);
  const depth=T.MathUtils.lerp(outerRoof,innerRoof,cross)+.12*Math.sin(fraction*Math.PI);
  const crown=Math.sin(fraction*Math.PI) * (1.65 - .85*Math.sin(cross*Math.PI));
  const top=T.MathUtils.lerp(skirts?13.6:16.0,skirtInner(skirts),cross);
  return bowl(s,depth,top+crown);
}

function skirtInner(external:boolean) {
  return external ? 14.1 : 15.4;
}

function sails(sheets:MeshBatch, frames:MeshBatch, concrete:MeshBatch, span:Interval, count:number, wrap:boolean) {
  const pitch=(span[1]-span[0])/count;
  for(let i=0;i<count;i++){
    const a=span[0]+i*pitch,b=a+pitch;
    const bay:Interval=[a+.105,b-.105];
    for(let u=0;u<6;u++) {
      for(let v=0;v<4;v++){
        const x=u/6,y=v/4,dx=(u+1)/6,dy=(v+1)/4;
        const tone=(i+v)%3===0?'#f2f2eb':'#e6ebed';
        sheets.quad(membrane(bay,x,y,wrap),membrane(bay,dx,y,wrap),membrane(bay,dx,dy,wrap),membrane(bay,x,dy,wrap),tone);
      }
      if(wrap){
        const x=u/6,dx=(u+1)/6;
        const low=(v:number)=>bowl(T.MathUtils.lerp(...bay,v),outerRoof+.18,8.7-.96*Math.sin(Math.PI*v));
        sheets.quad(low(x),low(dx),membrane(bay,dx,0,wrap),membrane(bay,x,0,wrap),i%5===0?'#f4f2e9':'#e1e7e9');
      }
    }
    const top=membrane(bay,0,0,wrap), front=membrane(bay,0,1,wrap), farFront=membrane(bay,1,1,wrap);
    frames.beam(top,front,.095,steel);
    frames.beam(front,farFront,.125,steel);
    frames.beam(bowl(a,outerRoof-.32,top[1]-1.35),bowl(a,innerRoof+.35,front[1]-.14),.112,steel);
    for(let j=0;j<5;j++){
      const d0=T.MathUtils.lerp(outerRoof-.32,innerRoof+.35,j/5);
      const d1=T.MathUtils.lerp(outerRoof-.32,innerRoof+.35,(j+1)/5);
      frames.beam(bowl(a,d0,T.MathUtils.lerp(top[1]-1.35,front[1]-.14,j/5)),
        bowl(a,d1,T.MathUtils.lerp(top[1],front[1],(j+1)/5)),.063,seam);
    }
    if(wrap){
      const point=bowl(a,outerRoof-.85,0);
      const next=bowl(a+.1,outerRoof-.85,0);
      const yaw=Math.atan2(next[0]-point[0],next[2]-point[2]);
      concrete.box([point[0],(GROUND+13.5)/2,point[2]],[.66,13.5-GROUND,.79],'#aeb4b2',yaw);
      frames.beam(bowl(a,outerRoof-.85,13.1),bowl(a+pitch*.48,outerRoof+.12,8.10),.058,steel);
    }
  }
}

export function buildRoof() {
  const group=new T.Group(), textile=new MeshBatch(), steelwork=new MeshBatch(), piers=new MeshBatch();
  sails(textile,steelwork,piers,[SOUTH+WEST_GAP,LOOP+WEST-WEST_GAP],42,true);
  sails(textile,steelwork,piers,[WEST+1.7,SOUTH-1.7],12,false);
  group.add(textile.mesh(roofMaterial),steelwork.mesh(metal),piers.mesh());
  return group;
}
