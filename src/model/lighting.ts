import * as T from 'three';
import { artificialPower, type SolarReading } from './solar.ts';
import { bowl, STRAIGHT, WEST } from './layout.ts';
import { MeshBatch, metal } from './mesh.ts';

export type LightMode='day'|'night';

export function buildLighting(shadows:boolean) {
  const group=new T.Group(), frames=new MeshBatch(), lenses=new MeshBatch();
  const ambient=new T.HemisphereLight(0xe5f2ff,0xa69883,1.87);
  const sun=new T.DirectionalLight(0xffeed4,2.25);
  sun.position.set(-73,118,-56);
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(shadows ? 2048 : 1024);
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
      const spot=new T.SpotLight(0xe0ecff, 0, 186, .75, .89, 1.34);
      spot.position.set(x-side*.71,y-.27,z);
      spot.target.position.set(-side * (ratio === .49 ? 9 : 18), 0, z * .92);
      spot.castShadow = ratio === .49;
      if (spot.castShadow) {
        spot.shadow.mapSize.setScalar(shadows ? 1024 : 512);
        spot.shadow.camera.near = 2.5;
        spot.shadow.camera.far = 126;
        spot.shadow.normalBias = 0.095;
        spot.shadow.bias = -.00027;
        spot.shadow.intensity = .67;
      }
      spots.push(spot);
      group.add(spot,spot.target);
    }
  }
  group.add(frames.mesh(metal),lenses.mesh(lamp,false),ambient,sun,sun.target);
  function setMode(mode: LightMode, light?: SolarReading) {
    const power = light ? artificialPower(light.altitude) : mode === 'night' ? 1 : 0;
    const daylight = light ? T.MathUtils.smoothstep(light.altitude, -7, 14) : 1 - power;
    ambient.color.set('#a6bce0').lerp(new T.Color('#e5f2ff'), daylight);
    ambient.groundColor.set('#5d6d7c').lerp(new T.Color('#a69883'), daylight);
    ambient.intensity = T.MathUtils.lerp(1.1, 1.87, daylight);
    if (light) sun.position.set(...light.direction).multiplyScalar(176);
    else sun.position.set(-73, 118, -56);
    sun.visible = light ? light.altitude > 0 : mode === 'day';
    sun.intensity = light ? 2.78 * Math.pow(Math.max(0, light.direction[1]), .52) : 2.25;
    sun.color.set(light && light.altitude < 15 ? '#ffd4ae' : '#ffeed4');
    sun.shadow.needsUpdate = sun.visible;
    lamp.emissiveIntensity = 4.1 * power;
    for (const projector of spots) {
      projector.visible = power > .002;
      projector.intensity = (projector.castShadow ? 540 : 475) * power;
    }
  }
  setMode('day');
  return {group,setMode};
}
