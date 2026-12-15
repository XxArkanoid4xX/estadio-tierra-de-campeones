import assert from 'node:assert/strict';
import test from 'node:test';
import { CAPACITY, LOOP, ROW_SPAN, SECTORS, TRACK, bowl, rowBlocks, rowDepth, rowHeight } from '../src/model/layout.ts';
import { INVENTORY, SEATS_BY_ID, findSeat } from '../src/data/seats.ts';
import { fromSeat, viewPose } from '../src/view/poses.ts';
import { INITIAL, select } from '../src/ui/selection.ts';

test('Capacidad y estados simulados, con cuatro sectores e identificadores únicos',()=>{
  assert.equal(SEATS_BY_ID.size,CAPACITY);
  assert.equal(SECTORS.length,4);
  assert.equal(TRACK.lanes,8);
  assert.deepEqual(new Set([...SEATS_BY_ID.values()].map(seat=>seat.status)),new Set(['available','occupied','unavailable']));
  for(const sector of SECTORS){
    const seats=INVENTORY.get(sector.id)!;
    assert.ok(seats.length>700);
    assert.equal(new Set(seats.map(seat=>seat.row)).size,sector.rows);
  }
});

test('Cada butaca queda en su peldaño, fuera de pasillos y separada de la siguiente',()=>{
  for(const sector of SECTORS){
    const blocks=rowBlocks(sector), seats=INVENTORY.get(sector.id)!;
    let previous=seats[0];
    for(const seat of seats){
      const [a,b]=blocks[seat.block];
      assert.ok(seat.station>a&&seat.station<b);
      assert.deepEqual(seat.position,bowl(seat.station,rowDepth(seat.row-1)+.63*ROW_SPAN,rowHeight(seat.row-1)));
      if(seat.row===previous.row&&seat.number!==previous.number){
        assert.equal(seat.number,previous.number+1);
        assert.ok(Math.hypot(seat.position[0]-previous.position[0],seat.position[2]-previous.position[2])>=.50);
      }
      previous=seat;
    }
  }
  assert.deepEqual(bowl(0,0,0),bowl(LOOP,0,0));
});

test('Búsqueda por código con espacios, mayúsculas y validación',()=>{
  assert.equal(findSeat(' pa 4 12 ')?.id,'PA-04-012');
  assert.equal(findSeat('pa-04-012'),SEATS_BY_ID.get('PA-04-012'));
  assert.equal(findSeat('PA-88-999'),undefined);
  assert.equal(findSeat('PA-04-012 inválido'),undefined);
});

test('La cámara se ubica a la altura del espectador y cambia con cada localidad',()=>{
  const a=INVENTORY.get('andes')![100], b=INVENTORY.get('pacifico')![150];
  const c=INVENTORY.get('andes')![125];
  assert.equal(fromSeat(a).position[1],a.position[1]+1.16);
  assert.notDeepEqual(fromSeat(a).position,fromSeat(b).position);
  assert.notDeepEqual(fromSeat(a).position,fromSeat(c).position);
  assert.deepEqual(viewPose('seat',1.2,'andes',a),fromSeat(a));
});

test('Cambiar punto de vista mantiene la butaca y solo una disponible se confirma',()=>{
  const seats=INVENTORY.get('sur')!;
  const occupied=seats.find(seat=>seat.status==='occupied')!;
  const available=seats.find(seat=>seat.status==='available')!;
  const taken=select(INITIAL,{type:'seat',seat:occupied});
  assert.equal(select(taken,{type:'summary'}).checkout,'none');
  const selected=select(INITIAL,{type:'seat',seat:available});
  const view=select(selected,{type:'view',view:'seat'});
  const general=select(view,{type:'view',view:'overview'});
  assert.equal(general.seat,available);
  const checkout=select(general,{type:'summary'});
  assert.equal(select(checkout,{type:'confirm'}).checkout,'confirmed');
});
