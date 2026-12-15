import type { Seat } from '../data/seats.ts';
import type { SectorId } from '../model/layout.ts';
import type { LightMode } from '../model/lighting.ts';
import type { ViewMode } from '../view/poses.ts';

export interface Selection {
  view:ViewMode;
  light:LightMode;
  sector:SectorId|null;
  seat:Seat|null;
  revision:number;
  checkout:'none'|'summary'|'confirmed';
}
export const INITIAL:Selection={view:'overview',light:'day',sector:null,seat:null,revision:0,checkout:'none'};

export type Action =
  | {type:'sector';id:SectorId}
  | {type:'seat';seat:Seat}
  | {type:'view';view:ViewMode}
  | {type:'light';light:LightMode}
  | {type:'clear'}
  | {type:'summary'}
  | {type:'confirm'}
  | {type:'dismiss'};

export function select(state:Selection, action:Action):Selection {
  const revision=state.revision+1;
  switch(action.type){
    case 'sector': return state.sector===action.id ? {...state,view:'sector',revision} : {...state,sector:action.id,seat:null,view:'sector',revision,checkout:'none'};
    case 'seat': return {...state,sector:action.seat.sector,seat:action.seat,view:'location',revision,checkout:state.seat?.id===action.seat.id?state.checkout:'none'};
    case 'view':
      if((action.view==='seat'||action.view==='location')&&!state.seat || action.view==='sector'&&!state.sector)return state;
      return {...state,view:action.view,revision};
    case 'light':return {...state,light:action.light};
    case 'clear':return {...state,sector:null,seat:null,view:'overview',revision,checkout:'none'};
    case 'summary':return state.seat?.status==='available'?{...state,checkout:'summary'}:state;
    case 'confirm':return state.seat?.status==='available'&&state.checkout==='summary'?{...state,checkout:'confirmed'}:state;
    case 'dismiss':return {...state,checkout:'none'};
  }
}
