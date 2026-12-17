import * as T from 'three';
import type { Seat } from '../data/seats.ts';
import { buildArchitecture } from '../model/architecture.ts';
import { buildChairs } from '../model/chairs.ts';
import { buildField } from '../model/field.ts';
import { SECTORS, type SectorId } from '../model/layout.ts';
import { buildLighting } from '../model/lighting.ts';
import { MeshBatch } from '../model/mesh.ts';
import { buildTerraces, sectorSurfaces } from '../model/terraces.ts';
import { buildTrack } from '../model/track.ts';
import type { Selection } from '../ui/selection.ts';
import { createCamera } from './camera.ts';
import { fromSeat, sectorCenter } from './poses.ts';
import { salvadorAllendeFrontage } from '../model/salvador-allende.ts';
import type { SolarReading } from '../model/solar.ts';
import { collectSolarBarriers, measureSun } from '../model/solar-exposure.ts';

export interface Callbacks {
  onSeat:(seat:Seat)=>void;
  onSector:(sector:SectorId)=>void;
  onContextLost:()=>void;
}

function distantTerrain() {
  const layers=new T.Group();
  const mats=[new T.MeshBasicMaterial({color:'#a99880',vertexColors:true,side:T.DoubleSide}),new T.MeshBasicMaterial({color:'#d0bc9f',vertexColors:true,side:T.DoubleSide})];
  for(let layer=0;layer<2;layer++) {
    const earth=new MeshBatch(),x=229+layer*104;
    for(let i=0;i<36;i++) {
      const z=-430+i*23;
      const peak=(n:number)=>28+layer*19+Math.sin(n*.29+layer)*16+Math.cos(n*.68+layer*1.4)*10 + .12*n;
      earth.quad([x,-10,z],[x,-10,z+23],[x+Math.sin(i*.5)*23,peak(i+1),z+23],[x+Math.sin((i-1)*.5)*23,peak(i),z],
        i%3===0?'#d6c7b3':'#ece1d4');
    }
    layers.add(earth.mesh(mats[layer],false));
  }
  return {layers,mats};
}

export function mountStadium(canvas:HTMLCanvasElement, callbacks:Callbacks, initial:Selection) {
  const viewport=canvas.parentElement!;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  const small=window.matchMedia('(pointer: coarse)').matches||viewport.clientWidth<650;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.06;
  renderer.setClearColor(0x000000,0);
  const scene=new T.Scene();
  const chairs=buildChairs(), mood=buildLighting(!small), scenery=distantTerrain(), sectors=sectorSurfaces();
  const architecture = buildArchitecture(), terraces = buildTerraces();
  const neighborhood = salvadorAllendeFrontage();
  scene.add(architecture, terraces, buildTrack(), buildField(), chairs.group, mood.group, scenery.layers, neighborhood);
  scene.updateMatrixWorld(true);
  const solarBarriers = collectSolarBarriers([architecture, terraces, neighborhood]);
  let solarReading: SolarReading | undefined;
  scene.add(...sectors.flatMap(sector=>[sector.proxy,sector.highlight]));
  const proxies=sectors.map(sector=>sector.proxy);
  const pin=new T.Mesh(new T.TorusGeometry(.31,.031,7,30),new T.MeshBasicMaterial({color:'#ffcc77',depthTest:false}));
  pin.rotation.x=-Math.PI/2;
  pin.renderOrder=4;
  pin.visible=false;
  scene.add(pin);

  let state=initial, pending=0, disposed=false, width=0, height=0;
  const controls=createCamera(canvas,invalidate);
  const ray=new T.Raycaster(), ndc=new T.Vector2(), projected=new T.Vector3();
  const markerLayer=viewport.querySelector<HTMLElement>('[data-marker-layer]');
  const markers=SECTORS.map(sector=>({
    point:sectorCenter(sector.id),
    element:markerLayer?.querySelector<HTMLElement>('[data-sector-marker="'+sector.id+'"]'),
  }));

  function invalidate(){ if(!pending&&!disposed)pending=requestAnimationFrame(draw); }
  function draw(time:number) {
    pending=0;
    const moving=controls.update(time);
    if(width&&height) {
      renderer.render(scene,controls.camera);
      if(markerLayer && !markerLayer.hidden) {
        for(const {point,element} of markers) {
          if(!element)continue;
          projected.set(point[0],point[1]+1.83,point[2]).project(controls.camera);
          const showing=projected.z<1&&Math.abs(projected.x)<.92&&Math.abs(projected.y)<.91;
          element.style.visibility=showing?'visible':'hidden';
          if(showing)element.style.transform='translate3d('+(projected.x*.5+.5)*width+'px, '+(-projected.y*.5+.5)*height+'px,0) translate(-50%,-50%)';
        }
      }
    }
    if(moving)invalidate();
  }
  const resize=new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||w===width&&h===height)return;
    const changed=!width||Math.abs(w/h-width/height)>.27;
    width=w;height=h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,small?1.35:1.65));
    renderer.setSize(w,h,false);
    controls.camera.aspect=w/h;
    controls.camera.updateProjectionMatrix();
    if(changed&&state.view!=='seat')controls.go(state.view,state.sector,state.seat,true);
    invalidate();
  });
  resize.observe(canvas);

  function update(next:Selection) {
    if(next.light!==state.light){
      mood.setMode(next.light, solarReading);
      renderer.shadowMap.needsUpdate = true;
      scenery.mats[0].color.set(next.light==='day'?'#a99880':'#334055');
      scenery.mats[1].color.set(next.light==='day'?'#d0bc9f':'#425168');
    }
    if(next.revision!==state.revision)controls.go(next.view,next.sector,next.seat);
    if(next.sector!==state.sector||next.seat!==state.seat||next.view!==state.view)chairs.choose(next.sector,next.seat,next.view==='seat');
    for(const sector of sectors)sector.highlight.visible=next.sector===sector.id&&next.view!=='seat';
    scenery.layers.visible=next.view==='seat'||next.view==='interior';
    pin.visible=Boolean(next.seat&&next.view!=='seat');
    if(next.seat)pin.position.set(next.seat.position[0],next.seat.position[1]+.88,next.seat.position[2]);
    state=next;
    invalidate();
  }
  let start:{x:number;y:number;id:number}|null=null;
  function pointerDown(event:PointerEvent) {
    start=event.isPrimary&&event.button===0?{x:event.clientX,y:event.clientY,id:event.pointerId}:null;
  }
  function pointerUp(event:PointerEvent) {
    const down=start;
    start=null;
    if(!down||down.id!==event.pointerId||Math.hypot(event.clientX-down.x,event.clientY-down.y)>6||state.view==='seat'||controls.moving)return;
    const b=canvas.getBoundingClientRect();
    ndc.set(2*(event.clientX-b.left)/b.width-1,1-2*(event.clientY-b.top)/b.height);
    ray.setFromCamera(ndc,controls.camera);
    const seat=state.sector ? chairs.pick(ray,state.sector):undefined;
    const sector=ray.intersectObjects(proxies,false)[0]?.object.userData.sector as SectorId | undefined;
    if(seat&&(!sector||sector===seat.sector))callbacks.onSeat(seat);
    else if(sector&&sector!==state.sector)callbacks.onSector(sector);
  }
  function cancel() {start=null;}
  function lost(event:Event){event.preventDefault();callbacks.onContextLost();}
  canvas.addEventListener('pointerdown',pointerDown);
  canvas.addEventListener('pointerup',pointerUp);
  canvas.addEventListener('pointercancel',cancel);
  canvas.addEventListener('webglcontextlost',lost);
  mood.setMode(initial.light);
  chairs.choose(initial.sector,initial.seat,initial.view==='seat');
  update(initial);

  return {
    setSolar(reading?: SolarReading, seat?: Seat | null) {
      if (reading !== solarReading) {
        solarReading = reading;
        mood.setMode(state.light, reading);
        renderer.shadowMap.needsUpdate = true;
        const night = reading ? reading.altitude < -4 : state.light === 'night';
        scenery.mats[0].color.set(night ? '#334055' : '#a99880');
        scenery.mats[1].color.set(night ? '#425168' : '#d0bc9f');
        invalidate();
      }
      return reading && seat ? measureSun(fromSeat(seat).position, reading, solarBarriers) : undefined;
    },
    update,invalidate,zoom:controls.zoom,
    dispose() {
      disposed=true;cancelAnimationFrame(pending);resize.disconnect();controls.dispose();
      canvas.removeEventListener('pointerdown',pointerDown);
      canvas.removeEventListener('pointerup',pointerUp);
      canvas.removeEventListener('pointercancel',cancel);
      canvas.removeEventListener('webglcontextlost',lost);
      const resources=new Set<T.Material|T.BufferGeometry|T.Texture>();
      scene.traverse(object=>{
        if (object instanceof T.DirectionalLight || object instanceof T.SpotLight) object.shadow.dispose();
        if(!(object instanceof T.Mesh||object instanceof T.LineSegments))return;
        if(object instanceof T.InstancedMesh)object.dispose();
        resources.add(object.geometry);
        for(const mat of Array.isArray(object.material)?object.material:[object.material]){
          resources.add(mat);
          if(mat.map)resources.add(mat.map);
        }
      });
      resources.forEach(resource=>resource.dispose());
      renderer.dispose();
    },
  };
}
