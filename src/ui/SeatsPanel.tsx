import { useState,type Dispatch,type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, LocateFixed, Search, Ticket, View } from 'lucide-react';
import { findSeat, INVENTORY, type Availability,type Seat } from '../data/seats.ts';
import { FIELD,SECTORS,SECTOR_BY_ID,type Sector } from '../model/layout.ts';
import type { Action,Selection } from './selection.ts';

const decimal=new Intl.NumberFormat('es-CL');
const clp=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'});
const LABELS:Record<Availability,string>={available:'Disponible',occupied:'Ocupado',unavailable:'No disponible'};

function SearchSeat({choose}:{choose:(seat:Seat)=>void}) {
  const [open,setOpen]=useState(false),[error,setError]=useState(false);
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const seat=findSeat(String(new FormData(event.currentTarget).get('code')??''));
    if(!seat){setError(true);return;}
    setError(false);setOpen(false);choose(seat);
  }
  return <div className="seat-search">
    <button className="link-button" aria-expanded={open} onClick={()=>{setOpen(!open);setError(false);}}><Search size={16}/> Buscar por código</button>
    {open&&<form onSubmit={submit}>
      <label htmlFor="code">Código de localidad</label>
      <div><input id="code" name="code" placeholder="Ej. PA-04-012" required autoFocus/><button aria-label="Buscar localidad"><ArrowRight size={17}/></button></div>
      {error&&<p role="alert">No encontramos ese código de demostración.</p>}
    </form>}
  </div>;
}

function RowSelect({sector,selected,choose}:{sector:Sector;selected:Seat|null;choose:(seat:Seat)=>void}) {
  const [row, setRow] = useState(selected?.row ?? 1);
  const [block, setBlock] = useState<number | null>(selected?.block ?? null);
  const inventory = INVENTORY.get(sector.id)!;
  const blocks = [...new Set(inventory.map(seat => seat.block))];
  const blockSeats = inventory.filter(seat => seat.block === block);
  const rows = [...new Set(blockSeats.map(seat => seat.row))];
  const seats = blockSeats.filter(seat => seat.row === row);
  return <>
    <div className="row-select"><label htmlFor="seat-block">Bloque</label>
      <select id="seat-block" value={block ?? ''} onChange={event => {
        if (!event.target.value) { setBlock(null); return; }
        const next = Number(event.target.value);
        setBlock(next);
        setRow(inventory.find(seat => seat.block === next)?.row ?? 1);
      }}>
        <option value="">Elige un bloque</option>
        {blocks.map(id => <option key={id} value={id}>Bloque {id + 1}</option>)}
      </select>
    </div>
    <div className="row-select"><label htmlFor="row">Fila</label>
      <select id="row" value={block === null ? '' : row} disabled={block === null} onChange={event=>setRow(Number(event.target.value))}>
        {block === null && <option value="">Elige un bloque primero</option>}
        {rows.map(number => <option key={number} value={number}>Fila {number}</option>)}
      </select>
    </div>
    <div className="seat-grid" aria-label={'Butacas del bloque '+(block === null ? '' : block + 1)+' en la fila '+row}>
      {seats.map(seat=><button type="button" key={seat.id} data-status={seat.status} aria-pressed={selected?.id===seat.id}
        aria-label={'Asiento '+seat.number+', '+LABELS[seat.status].toLowerCase()} title={seat.id} onClick={()=>choose(seat)}>{seat.number}</button>)}
    </div>
    <div className="legend"><span><i/>Disponible</span><span><i/>Seleccionado</span><span><i/>Ocupado</span><span><i/>No disponible</span></div>
  </>;
}

function TicketCard({seat,state,dispatch}:{seat:Seat;state:Selection;dispatch:Dispatch<Action>}) {
  const meters=Math.round(Math.hypot(Math.max(0,Math.abs(seat.position[0])-FIELD.width/2),Math.max(0,Math.abs(seat.position[2])-FIELD.length/2)));
  return <div className="ticket-card">
    <div className="ticket-heading"><Ticket size={17}/><strong>{seat.id}</strong><span>{LABELS[seat.status]}</span></div>
    <dl><div><dt>Bloque</dt><dd>{seat.block + 1}</dd></div><div><dt>Fila</dt><dd>{seat.row}</dd></div><div><dt>Butaca</dt><dd>{seat.number}</dd></div><div><dt>Precio simulado</dt><dd>{clp.format(seat.price)}</dd></div></dl>
    <p><LocateFixed size={13}/> Aprox. {meters} m al borde de la cancha</p>
    <button className="perspective-button" onClick={()=>{
      dispatch({type:'view',view:state.view==='seat'?'location':'seat'});
      if(window.matchMedia('(max-width: 815px)').matches)document.getElementById('explorador')?.scrollIntoView({block:'start'});
    }}><View size={17}/>{state.view==='seat'?'Ver ubicación':'Ver desde mi butaca'}</button>
    <button className="buy" disabled={seat.status!=='available'} onClick={()=>dispatch({type:'summary'})}>Revisar entrada <ArrowRight size={16}/></button>
  </div>;
}

function Summary({seat,sector,confirmed,dispatch}:{seat:Seat;sector:Sector;confirmed:boolean;dispatch:Dispatch<Action>}) {
  return <div className="summary">
    <button className="link-button" onClick={()=>dispatch({type:'dismiss'})}><ArrowLeft size={15}/>Volver al selector</button>
    {confirmed&&<div className="confirmation" role="status"><Check size={18}/>Selección de demostración confirmada</div>}
    <div className="summary-ticket"><Ticket size={23}/><strong>{sector.name}</strong><span>{seat.id} · Fila {seat.row} · Butaca {seat.number}</span></div>
    <dl><div><dt>1 localidad</dt><dd>{clp.format(seat.price)}</dd></div><div><dt>Total simulado</dt><dd>{clp.format(seat.price)}</dd></div></dl>
    <p>Demostración de una entrada. La confirmación no genera un documento de acceso.</p>
    {!confirmed&&<button className="buy" onClick={()=>dispatch({type:'confirm'})}>Confirmar simulación <Check size={17}/></button>}
  </div>;
}

export function SeatsPanel({state,dispatch}:{state:Selection;dispatch:Dispatch<Action>}) {
  const sector=state.sector?SECTOR_BY_ID.get(state.sector):undefined;
  const checkout=Boolean(state.seat&&sector&&state.checkout!=='none');
  const choose=(seat:Seat)=>dispatch({type:'seat',seat});
  const available=sector?INVENTORY.get(sector.id)!.filter(seat=>seat.status==='available').length:0;
  return <aside className="seats-panel" id="localidades" aria-labelledby="panel-title">
    <div className="panel-head">
      {sector&&!checkout&&<button className="link-button" onClick={()=>dispatch({type:'clear'})}><ArrowLeft size={15}/>Todas las tribunas</button>}
      {!sector&&<p className="panel-topic"><Ticket size={15}/> Simulador de entradas</p>}
      <h2 id="panel-title">{checkout?'Resumen de entrada':sector?.name??'Elige una tribuna'}</h2>
      <p>{checkout?'Revisa la localidad y el total de la simulación.':sector?.detail??'Selecciona una tribuna en el estadio o en la lista.'}</p>
      {!checkout&&sector&&<p className="sector-stats">{decimal.format(available)} disponibles · {decimal.format(INVENTORY.get(sector.id)!.length)} localidades · {clp.format(sector.price)}</p>}
    </div>
    <div className="panel-body">
      {checkout&&state.seat&&sector
        ? <Summary sector={sector} seat={state.seat} confirmed={state.checkout==='confirmed'} dispatch={dispatch}/>
        : sector ? <>
          {state.seat&&<TicketCard seat={state.seat} state={state} dispatch={dispatch}/>}
          <RowSelect key={sector.id+':'+(state.seat?.row??1)+':'+(state.seat?.block??'nuevo')} sector={sector} selected={state.seat} choose={choose}/>
        </> : <div className="sector-list">{SECTORS.map((item,i)=>
          <button key={item.id} className="sector-item" onClick={()=>dispatch({type:'sector',id:item.id})}>
            <span className={'sector-code c'+i} aria-hidden="true">{item.code}</span>
            <span><strong>{item.name}</strong><small>{item.side}</small></span><ChevronRight size={16} className="sector-chevron"/>
          </button>)}
          <div className="sector-map" role="img" aria-label="Orientación del estadio: Norte arriba, Sur abajo, Pacífico al poniente y Andes al oriente">
            <span className="sector-map-north">N ↑</span><span className="sector-map-west">PA</span>
            <span className="sector-map-east">AN</span><span className="sector-map-south">GS</span>
            <span className="sector-map-field" aria-hidden="true"><i/></span>
          </div>
        </div>}
    </div>
    <div className="panel-foot">
      {!checkout&&<SearchSeat choose={choose}/>}
      <p>Numeración, precios y disponibilidad simulados.</p>
    </div>
  </aside>;
}
