import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium,devices } from 'playwright';
import { PerspectiveCamera,Vector3 } from 'three';
import { SECTORS } from '../src/model/layout.ts';
import { INVENTORY } from '../src/data/seats.ts';
import { viewPose } from '../src/view/poses.ts';

const target=process.env.TIERRA_URL||'http://127.0.0.1:4177/';
const directory=process.env.TIERRA_EVIDENCE;
if(directory) await mkdir(directory,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.TIERRA_CHROMIUM,
  args:['--use-angle='+(process.env.TIERRA_ANGLE||'swiftshader'),'--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],
});
const faults=[];

async function frame(page) {
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
}
async function shot(page,name) {
  if(directory) await page.screenshot({path:directory+'/'+name+'.png',fullPage:true});
}
async function open(context) {
  const page=await context.newPage();
  page.on('pageerror',error=>faults.push(error.message));
  page.on('console',message=>{if(message.type()==='error')faults.push(message.text());});
  page.on('response',response=>{if(response.status()>=400)faults.push(response.status()+' '+response.url());});
  const response=await page.goto(target,{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200);
  await page.locator('[data-render="ready"]').waitFor({timeout:60000});
  await page.evaluate(()=>document.fonts.ready);
  await frame(page);
  const canvas=page.locator('canvas');
  assert.ok(await canvas.evaluate(element=>element.width>100&&element.height>100));
  return {page,canvas,viewer:page.locator('#explorador')};
}
async function drag(page,box,button='left') {
  await page.mouse.move(box.x+box.width*.45,box.y+box.height*.47);
  await page.mouse.down({button});
  await page.mouse.move(box.x+box.width*.53,box.y+box.height*.52,{steps:6});
  await page.mouse.up({button});
  await frame(page);
}
async function choose(page,name) {
  await page.locator('.sector-item').filter({has:page.getByText(name,{exact:true})}).click();
  await page.getByRole('heading',{name,exact:true}).waitFor();
}

try {
  const desk=await browser.newContext({viewport:{width:1440,height:920},reducedMotion:'reduce'});
  const {page,canvas,viewer}=await open(desk);
  await page.getByRole('heading',{name:'Tierra de Campeones.'}).waitFor();
  const initial=await canvas.screenshot();
  await shot(page,'escritorio');
  const pos=await canvas.boundingBox();
  await drag(page,pos);
  const rotated=await canvas.screenshot();
  assert.notDeepEqual(rotated,initial,'giro orbital');
  await drag(page,pos,'right');
  const moved=await canvas.screenshot();
  assert.notDeepEqual(moved,rotated,'desplazamiento de cámara');
  await page.getByRole('button',{name:'Acercar',exact:true}).click();
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(),moved,'zoom');

  for(const [name,state] of [['Exterior','exterior'],['Interior','interior'],['Aérea','aerial']]) {
    await page.getByRole('button',{name,exact:true}).click();
    assert.equal(await viewer.getAttribute('data-mode'),state);
    await frame(page);
    await shot(page,state);
  }
  const aerialBox=await canvas.boundingBox();
  const aerialAspect=aerialBox.width/aerialBox.height;
  const aerialPose=viewPose('aerial',aerialAspect,null,null);
  const overhead=new PerspectiveCamera(43,aerialAspect,.8,1180);
  overhead.position.set(...aerialPose.position);
  overhead.lookAt(...aerialPose.target);
  overhead.updateMatrixWorld();
  const north=INVENTORY.get('norte').find(s=>s.row===3&&Math.abs(s.position[0])<1);
  assert.ok(north);
  const point=new Vector3(...north.position).project(overhead);
  await page.mouse.click(aerialBox.x+(point.x*.5+.5)*aerialBox.width,aerialBox.y+(.5-point.y*.5)*aerialBox.height);
  await page.getByRole('heading',{name:'Galería Norte',exact:true}).waitFor({timeout:10000});
  await page.getByRole('button',{name:'Todas las tribunas'}).click();
  await page.getByRole('button',{name:'Restablecer cámara'}).click();
  assert.equal(await viewer.getAttribute('data-mode'),'overview');

  await choose(page,'Tribuna Andes');
  await frame(page);
  const box=await canvas.boundingBox(), aspect=box.width/box.height;
  const seat=INVENTORY.get('andes').find(s=>s.row===7&&s.number>59&&s.status==='available');
  assert.ok(seat);
  const pose=viewPose('sector',aspect,'andes',null);
  const camera=new PerspectiveCamera(43,aspect,.8,1180);
  camera.position.set(...pose.position);
  camera.lookAt(...pose.target);
  camera.updateMatrixWorld();
  const p=new Vector3(...seat.position);
  p.y+=.57;
  p.x-=Math.sin(seat.yaw)*.16;
  p.z-=Math.cos(seat.yaw)*.16;
  p.project(camera);
  await page.mouse.click(box.x+(p.x*.5+.5)*box.width,box.y+(.5-p.y*.5)*box.height);
  await page.getByText(seat.id,{exact:true}).waitFor({timeout:10000});
  await page.getByRole('button',{name:'Ver desde mi butaca'}).click();
  assert.equal(await viewer.getAttribute('data-mode'),'seat');
  await frame(page);
  const andes=await canvas.screenshot();
  await shot(page,'vista-andes');
  await canvas.focus();
  await page.keyboard.press('ArrowLeft');
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(),andes,'rotación desde una posición fija');
  await page.getByRole('button',{name:'Volver a la butaca'}).click();
  await page.getByText(seat.id,{exact:true}).waitFor();
  await page.getByRole('button',{name:'Revisar entrada'}).click();
  await page.getByRole('heading',{name:'Resumen de entrada'}).waitFor();
  await page.getByText('Total simulado',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Confirmar simulación'}).click();
  await page.getByRole('status').filter({hasText:'Selección de demostración confirmada'}).waitFor();
  await shot(page,'confirmacion');
  await page.getByRole('button',{name:'Volver al selector'}).click();
  await page.getByText(seat.id,{exact:true}).waitFor();
  await page.getByRole('button',{name:'Buscar por código'}).click();
  await page.getByLabel('Código de localidad').fill('PA-88-999');
  await page.getByRole('button',{name:'Buscar localidad'}).click();
  await page.getByRole('alert').waitFor();
  await page.getByLabel('Código de localidad').fill('pa 4 12');
  await page.getByRole('button',{name:'Buscar localidad'}).click();
  await page.getByText('PA-04-012',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Ver desde mi butaca'}).click();
  await frame(page);
  const pacific=await canvas.screenshot();
  assert.notDeepEqual(pacific,andes,'perspectivas distintas');
  await shot(page,'vista-pacifico');
  await page.getByRole('button',{name:'Iluminación nocturna'}).click();
  assert.equal(await viewer.getAttribute('data-light'),'night');
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(),pacific,'cambio de iluminación');
  await page.getByRole('button',{name:'Restablecer cámara'}).click();
  await frame(page);
  await shot(page,'noche');
  const sunPanel = page.locator('.match-sun');
  await sunPanel.locator('summary').click();
  await sunPanel.getByRole('checkbox', { name: 'Simular fecha y hora' }).check();
  await sunPanel.getByLabel('Fecha del partido').fill('2026-12-21');
  await sunPanel.getByLabel('Hora del partido').fill('09:00');
  await sunPanel.locator('output').getByText(/PA-04-012.*(Sol|Sombra)/).waitFor();
  await frame(page);
  const morningSolar = await canvas.screenshot();
  await sunPanel.getByLabel('Hora del partido').fill('18:00');
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(), morningSolar, 'el sol cambia al elegir otro horario');
  await sunPanel.getByLabel('Hora del partido').fill('23:30');
  await sunPanel.locator('output').getByText(/Sol bajo el horizonte/).waitFor();
  await sunPanel.locator('summary').click();
  await page.getByRole('button',{name:'Todas las tribunas'}).click();
  for(const sector of SECTORS) {
    await choose(page,sector.name);
    assert.equal(await viewer.getAttribute('data-mode'),'sector');
    await page.getByRole('button',{name:'Todas las tribunas'}).click();
  }
  await choose(page,'Galería Norte');
  const blocked = page.getByLabel('Fila',{exact:true});
  const blockPicker = page.getByLabel('Bloque',{exact:true});
  assert.equal(await blocked.isDisabled(),true,'la fila requiere elegir bloque');
  const occupied = INVENTORY.get('norte').find(seat => seat.status === 'occupied' && seat.row === 1);
  await blockPicker.selectOption(String(occupied.block));
  await page.getByRole('button',{name:/, ocupado$/}).first().click();
  assert.equal(await page.getByRole('button',{name:'Revisar entrada'}).isEnabled(),false);
  const unavailable = INVENTORY.get('norte').find(seat => seat.status === 'unavailable' && seat.row === 1);
  await blockPicker.selectOption(String(unavailable.block));
  await page.getByRole('button',{name:/, no disponible$/}).first().click();
  assert.equal(await page.getByRole('button',{name:'Revisar entrada'}).isEnabled(),false);
  await page.locator('#recinto img').last().scrollIntoViewIfNeeded();
  for(const image of await page.locator('#recinto img').all()) {
    await image.evaluate(element=>element.decode());
    assert.ok(await image.evaluate(element=>element.naturalWidth>0));
  }
  await desk.close();
  console.log('Escritorio: cuatro vistas, órbita, panorámica, zoom, cuatro sectores, selección 3D de tribuna y butaca, dos perspectivas, búsqueda, luces y confirmación.');

  const tablet=await browser.newContext({...devices['iPad (gen 7)'],reducedMotion:'reduce'});
  const tab=await open(tablet);
  assert.ok(await tab.page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth));
  await tab.page.getByRole('button',{name:'Aérea',exact:true}).tap();
  assert.equal(await tab.viewer.getAttribute('data-mode'),'aerial');
  await tablet.close();
  console.log('Tablet: vista aérea táctil y diseño sin desbordamiento.');

  const mobile=await browser.newContext({...devices['iPhone 13'],reducedMotion:'reduce'});
  const phone=await open(mobile);
  assert.ok(await phone.page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth));
  await shot(phone.page,'telefono');
  const touch=await mobile.newCDPSession(phone.page), area=await phone.canvas.boundingBox();
  const x=Math.round(area.x+area.width*.46),y=Math.round(area.y+area.height*.49);
  const source=await phone.canvas.screenshot();
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=7;i++) await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*6,y:y+i}]});
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await frame(phone.page);
  const orbited=await phone.canvas.screenshot();
  assert.notDeepEqual(orbited,source,'giro táctil');
  function fingers(d){return [{x:x-d,y,id:1},{x:x+d,y,id:2}];}
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers(28)});
  for(let i=1;i<=6;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers(28+i*5)});
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await frame(phone.page);
  assert.notDeepEqual(await phone.canvas.screenshot(),orbited,'zoom táctil');
  await phone.page.locator('.sector-item').filter({hasText:'Galería Sur'}).tap();
  await phone.page.getByLabel('Bloque',{exact:true}).selectOption('1');
  await phone.page.getByLabel('Fila',{exact:true}).selectOption('4');
  await phone.page.getByRole('button',{name:/, disponible$/}).first().tap();
  await phone.page.getByRole('button',{name:'Ver desde mi butaca'}).tap();
  assert.equal(await phone.viewer.getAttribute('data-mode'),'seat');
  await mobile.close();
  console.log('Teléfono: órbita, zoom de dos dedos, sector, fila, butaca y perspectiva.');
  assert.deepEqual(faults,[],'sin errores de consola, página o HTTP');
} finally {await browser.close();}
