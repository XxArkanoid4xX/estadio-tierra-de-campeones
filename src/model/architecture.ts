import * as T from 'three';
import { bowl, GROUND, LOOP, rowDepth, rowHeight, SOUTH, WEST, WEST_GAP, type Point } from './layout.ts';
import { MeshBatch, metal } from './mesh.ts';
import { buildRoof } from './roof.ts';
import { band } from './terraces.ts';

function pacifico(concrete:MeshBatch,details:MeshBatch,windows:MeshBatch) {
  const x=-61.7;
  const floorColors=['#b9bbb7','#a8b1b0','#c0c4c2','#bec3c2','#d2d3cd'];
  const glass=['#183b4c','#224c60','#25495b','#335b6d'];
  for(let level=0;level<5;level++){
    const y=GROUND+level*3.08;
    concrete.box([x,y+.14,0],[12.5,.28,75.8],floorColors[level]);
    concrete.box([x-5.99,y+2.86,0],[.51,.37,75.8],floorColors[level]);
    concrete.box([x+5.95,y+2.80,0],[.55,.55,75.8],'#bdc4c2');
    for(let bay=0;bay<=22;bay++) {
      const z=(bay-11)*3.26;
      concrete.box([x-5.77,y+1.54,z],[.47,3.08,.42],'#b1b7b4');
      if(bay===22)continue;
      windows.box([x-5.48,y+1.55,z+1.63],[.05,2.47,3.20],glass[(bay+level)%4]);
      if(level>=2) {
        const tilt=level===4?.16:0;
        windows.box([x+5.65-tilt,y+1.54,z+1.63],[.08,2.37,3.11],glass[(bay+2)%4]);
        details.box([x+5.76,y+1.54,z],[.12,2.59,.096],'#c0c6c4');
      }
    }
  }
  for(let fin=0;fin<164;fin++){
    const z=(fin-81.5)*.441;
    const tone=['#126da3','#227dbb','#184b7a','#63a1c7','#c6d9de','#0c3d65','#1078bd'];
    details.box([-68.33,9.26,z],[.36,10.19,.14+(fin%5)*.018],tone[(fin*13+Math.floor(fin/5))%tone.length]);
  }
  for(const side of [-1,1]) {
    const z=side*42.25;
    concrete.box([-60,2.95,z],[15.4,7.6,8.5],'#a7aaa7');
    for(let i=0;i<4;i++) windows.box([-67.73,4.94,z+(i-1.5)*1.7],[.10,2.56,1.40],'#3b5360');
    for(let i=0;i<13;i++){
      const step=(-.85+i*.21);
      const x=-77.8+i*.45;
      concrete.box([x,(step+GROUND)/2,side*48.2],[.50,step-GROUND+.08,5.60],'#b1b6b2');
    }
  }
  concrete.box([-50.13,1.42,0],[4.5,.28,4.7],'#c4c6bf');
  concrete.box([-52.6,2.54,-2.24],[6.2,2.49,.26],'#aab2b0');
  concrete.box([-52.6,2.54,2.24],[6.2,2.49,.26],'#aab2b0');
  concrete.box([-52.6,3.78,0],[6.2,.28,4.74],'#b2b9b6');
  windows.box([-55.4,2.42,0],[.11,2.28,4.12],'#223742');
}

function mainConcourse(concrete:MeshBatch,details:MeshBatch) {
  const arc:[number,number]=[SOUTH+WEST_GAP,LOOP+WEST-WEST_GAP];
  const last=19;
  band(concrete,arc,rowDepth(last)+.7,16.64,rowHeight(last),rowHeight(last),'#b9bdb9');
  band(concrete,arc,1.05,16.55,.62,7.57,'#a6ada9');
  band(concrete,arc,16.51,16.51,7.50,7.79,'#bfc5c1');
  band(concrete,arc,14.1,17.75,.49,.49,'#b2b7b2');
  band(concrete,arc,10.40,17.75,-.76,-.76,'#babeb6');
  band(concrete,arc,11.95,11.95,-.76,4.69,'#626e72');
  for(let s=arc[0]+3;s<arc[1]-2;s+=7.2){
    details.beam(bowl(s,10.1,5.0),bowl(s,17.1,7.52),.24,'#969f9c');
    details.beam(bowl(s,16.35,7.56),bowl(s,16.35,8.53),.053,'#7f969e');
    details.beam(bowl(s,16.35,8.53),bowl(s+7.2,16.35,8.53),.054,'#7f969e');
  }
  for(let i=0;i<=87;i++){
    const z=-109+i*2.52;
    if(Math.abs(z-49)<4||Math.abs(z+49)<4) continue;
    const x=-78.5;
    details.beam([x,GROUND,z],[x,1.17,z],.044,'#788786');
    for(const y of [.22,.91])details.beam([x,y,z],[x,y,z+2.52],.021,'#909b99');
    for(let j=1;j<7;j++)details.beam([x,GROUND,z+j*.36],[x,1.12,z+j*.36],.013,'#a6aeaa');
  }
}

function site(concrete:MeshBatch,details:MeshBatch) {
  concrete.box([0,GROUND-.28,0],[198,.54,238],'#b8ae9e');
  concrete.box([-83,GROUND+.03,0],[10.1,.12,232],'#c7c8be');
  concrete.box([-96,GROUND-.04,0],[14.0,.15,239],'#646d6d');
  concrete.box([-105,GROUND+.01,0],[3.9,.15,237],'#a5a7a2');
  concrete.box([-88.12,GROUND+.09,0],[.28,.17,231],'#b1a264');
  for(let z=-110;z<117;z+=7.4)concrete.box([-96,GROUND+.05,z],[.09,.016,3.2],'#d9dfd8');
  for(let i=0;i<7;i++) {
    const z=-96+i*32;
    details.beam([-87,GROUND,z],[-87,5.2,z],.071,'#5c6b72');
    details.beam([-87,5.2,z],[-85.72,5.40,z],.054,'#5c6b72');
    details.box([-85.62,5.37,z],[.6,.125,.29],'#a8b1b3');
  }
  for(const [x,z] of [[-81,-57],[-81,55],[-84,-89],[-84,88],[80,-57],[82,68],[84,31],[16,111],[-28,111]]){
    details.beam([x,GROUND,z],[x,2.62,z],.18,'#756a52');
    for(let step=0;step<7;step++){
      const a=step*2*Math.PI/7;
      details.beam([x,2.61,z],[x+1.45*Math.cos(a),2.75+Math.sin(step)*.41,z+1.45*Math.sin(a)],.10,'#677d57');
    }
  }
  concrete.box([70,GROUND+.12,0],[5.5,.25,172],'#9b9e96');
  concrete.box([0,GROUND+.04,110],[160,.10,5.1],'#cbc3b2');
}

function sign() {
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=104;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#eef6fa';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 45px system-ui';ctx.fillText('TIERRA DE CAMPEONES',384,49,754);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(22.7,3.08),new T.MeshStandardMaterial({
    map:texture,transparent:true,depthWrite:false,roughness:.9,
  }));
  const position:Point=[-68.55,7.53,-7.45];
  mesh.position.set(...position);
  mesh.rotation.y=-Math.PI/2;
  return mesh;
}

export function buildArchitecture() {
  const stadium=new T.Group(),concrete=new MeshBatch(),details=new MeshBatch(),windows=new MeshBatch();
  site(concrete,details);
  mainConcourse(concrete,details);
  pacifico(concrete,details,windows);
  const glass=new T.MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.36});
  stadium.add(concrete.mesh(),details.mesh(metal),windows.mesh(glass),buildRoof(),sign());
  return stadium;
}
