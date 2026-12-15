import * as T from 'three';
import { bowl, STRAIGHT, WEST } from './layout.ts';
import { MeshBatch, metal } from './mesh.ts';

export type LightMode='day'|'night';

export function buildLighting(shadows:boolean) {
  const group=new T.Group(), frames=new MeshBatch(), lenses=new MeshBatch();
  const ambient=new T.HemisphereLight(0xe5f2ff,0xa69883,1.87);
  const sun=new T.DirectionalLight(0xffeed4,2.25);
  sun.position.set(-73,118,-56);
  sun.castShadow=shadows;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-131,right:131,top:126,bottom:-126,near:1,far:325});
  sun.shadow.bias=-.00032;
  sun.shadow.normalBias=.13;
  sun.shadow.autoUpdate=false;
  sun.shadow.needsUpdate=true;
  const lamp=new T.MeshStandardMaterial({vertexColors:true,emissive:'#ddedff',emissiveIntensity:0,roughness:.49});
  const spots:T.SpotLight[]=[];
  for(const span of [0,WEST]){
    for(const ratio of [.17,.49,.81]){
      const s=span+STRAIGHT*ratio;
      const [x,,z]=bowl(s,4.2,0);
      const y=22.3, side=Math.sign(x), yaw=side===1?-Math.PI/2:Math.PI/2;
      for(const offset of [-2.5,2.5]){
        frames.beam(bowl(s+offset,14.7,15.25),[x,y,z+offset],.108,'#c6cfd0');
        frames.beam(bowl(s+offset,5,14.15),[x,y,z+offset],.084,'#b8c5c8');
        frames.beam(bowl(s+offset,14.7,15.25),[x,y,z-offset],.057,'#bbc5cb');
      }
      frames.box([x,y,z],[6.82,.57,.61],'#526875',yaw);
      for(let col=0;col<10;col++)lenses.box([x-side*.36,y-.02,z+(col-4.5)*.659],[.46,.33,.18],'#edf7fd',yaw);
      const spot=new T.SpotLight(0xcfe5ff,0,186,.79,.69,1.31);
      spot.position.set(x-side*.71,y-.27,z);
      spot.target.position.set(-side*7,.08,z*.84);
      spots.push(spot);
      group.add(spot,spot.target);
    }
  }
  group.add(frames.mesh(metal),lenses.mesh(lamp,false),ambient,sun,sun.target);
  function setMode(mode:LightMode) {
    const night=mode==='night';
    ambient.color.set(night?'#a1b9e1':'#e5f2ff');
    ambient.groundColor.set(night?'#4a6380':'#a69883');
    ambient.intensity=night?.91:1.87;
    sun.intensity=night?.22:2.25;
    sun.color.set(night?'#a0b9e4':'#ffeed4');
    lamp.emissiveIntensity=night?4.4:0;
    for(const spot of spots)spot.intensity=night?474:0;
  }
  setMode('day');
  return {group,setMode};
}
