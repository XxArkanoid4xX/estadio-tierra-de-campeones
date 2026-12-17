import { useEffect,useMemo,useRef,useState,type Dispatch } from 'react';
import { Box, Compass, Expand, Layers3, Minus, Moon, Plus, RotateCcw, Sun, View } from 'lucide-react';
import { SECTORS,SECTOR_BY_ID } from '../model/layout.ts';
import type { mountStadium } from '../view/engine.ts';
import type { ViewMode } from '../view/poses.ts';
import type { Action,Selection } from './selection.ts';
import { currentMatchTime, readSun, type MatchTime, type SolarReading } from '../model/solar.ts';
import { SolarControls } from './SolarControls.tsx';

const TITLES:Record<ViewMode,string>={
  overview:'Estadio completo',aerial:'Vista aérea',exterior:'Acceso y fachada',interior:'Vista a nivel de cancha',sector:'Vista de tribuna',location:'Localidad en el modelo',seat:'Vista desde tu butaca',
};
const PRESETS=[['overview','General'],['aerial','Aérea'],['exterior','Exterior'],['interior','Interior']] as const;

export function Viewer({state,dispatch}:{state:Selection;dispatch:Dispatch<Action>}) {
  const host=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const active=useRef(state),engine=useRef<ReturnType<typeof mountStadium>|null>(null);
  const [status,setStatus]=useState<'loading'|'ready'|'unavailable'>('loading');
  const [attempt,setAttempt]=useState(0),[labels,setLabels]=useState(false);
  const [clock, setClock] = useState<MatchTime | null>(null);
  const sun = useMemo(() => clock ? readSun(clock) : null, [clock]);
  const [sample, setSample] = useState<{ sun: SolarReading; seat: string; exposure?: string }>();
  useEffect(() => {
    if (status !== 'ready') return;
    const request = requestAnimationFrame(() => {
      const exposure = engine.current?.setSolar(sun ?? undefined, state.seat);
      if (sun && state.seat) setSample({ sun, seat: state.seat.id, exposure });
    });
    return () => cancelAnimationFrame(request);
  }, [status, state.seat, sun]);
  const labelsAvailable=state.view==='overview'||state.view==='aerial';

  useEffect(()=>{active.current=state;engine.current?.update(state);},[state]);
  useEffect(()=>{
    let live=true;
    const target=canvas.current!;
    import('../view/engine.ts').then(({mountStadium})=>{
      if(!live)return;
      engine.current=mountStadium(target,{
        onSeat:seat=>dispatch({type:'seat',seat}),onSector:id=>dispatch({type:'sector',id}),
        onContextLost:()=>setStatus('unavailable'),
      },active.current);
      setStatus('ready');
    }).catch(error=>{
      if(!live)return;
      console.warn('No se pudo iniciar el modelo 3D.',error);
      setStatus('unavailable');
    });
    return ()=>{live=false;engine.current?.dispose();engine.current=null;};
  },[attempt,dispatch]);
  useEffect(()=> {engine.current?.invalidate();},[labels,labelsAvailable]);
  function go(view:ViewMode){dispatch({type:'view',view});}

  return <section ref={host} className="viewer" id="explorador" data-light={sun ? (sun.altitude < -4 ? 'night' : 'day') : state.light} data-mode={state.view} aria-label="Explorador 3D">
    <div className="stage" data-render={status}>
      <canvas ref={canvas} tabIndex={status==='ready'?0:-1} aria-label="Estadio Tierra de Campeones en 3D. Arrastra para girar. Usa la rueda o pellizca para acercar." />
      <div className="markers" data-marker-layer hidden={!labels||!labelsAvailable}>
        {SECTORS.map(sector=><button key={sector.id} data-sector-marker={sector.id} onClick={()=>dispatch({type:'sector',id:sector.id})}>{sector.name}</button>)}
      </div>
      {status!=='ready'&&<div className="stage-notice" role="status"><img className="load-poster" src="/salvador-allende.webp" alt=""/><Box size={25}/>
        {status==='loading'?<p>Cargando el estadio…</p>:<><p>El visor 3D no pudo iniciarse. El selector de butacas sigue disponible.</p><button onClick={()=>{setStatus('loading');setAttempt(attempt+1);}}>Reintentar</button></>}
      </div>}
    </div>
    <div className="viewer-top">
      <span className="view-chip"><Compass size={15}/>{TITLES[state.view]}</span>
      <div className="scene-switch" aria-label="Iluminación">
        <button aria-label="Iluminación diurna" title="Día" aria-pressed={!clock && state.light==='day'} onClick={() => { setClock(null); dispatch({type:'light',light:'day'}); }}><Sun size={17}/></button>
        <button aria-label="Iluminación nocturna" title="Noche" aria-pressed={!clock && state.light==='night'} onClick={() => { setClock(null); dispatch({type:'light',light:'night'}); }}><Moon size={16}/></button>
      </div>
    </div>
    <SolarControls clock={clock} reading={sun} change={setClock} current={currentMatchTime} seatCode={state.seat?.id}
      exposure={sample?.sun === sun && sample?.seat === state.seat?.id ? sample?.exposure : undefined} />
    {state.view==='seat'&&state.seat&&<div className="seat-chip"><View size={15}/>{SECTOR_BY_ID.get(state.seat.sector)?.name} · Fila {state.seat.row} · Asiento {state.seat.number}</div>}
    <div className="viewer-tools" aria-label="Cámara">
      <button aria-label="Acercar" title="Acercar" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(.83)}><Plus size={19}/></button>
      <button aria-label="Alejar" title="Alejar" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1.20)}><Minus size={19}/></button>
      <button aria-label="Restablecer cámara" title="Restablecer cámara" onClick={()=>go('overview')}><RotateCcw size={16}/></button>
      <button aria-label="Etiquetas de tribunas" title="Etiquetas de tribunas" disabled={!labelsAvailable} aria-pressed={labels&&labelsAvailable} onClick={()=>setLabels(!labels)}><Layers3 size={16}/></button>
      <button aria-label="Pantalla completa" title="Pantalla completa" hidden={!document.fullscreenEnabled} onClick={()=>{
        if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
        else void host.current?.requestFullscreen().catch(()=>{});
      }}><Expand size={16}/></button>
    </div>
    <div className="viewer-footer">
      <div className="presets" aria-label="Vistas del estadio">
        {state.view==='seat'
          ? <button onClick={()=>go('location')}>Volver a la butaca</button>
          : PRESETS.map(([mode,title])=><button key={mode} aria-pressed={state.view===mode} onClick={()=>go(mode)}>{title}</button>)}
      </div>
      {state.view==='seat' ? <span>Arrastra para mirar alrededor</span>:<span>Arrastra para girar · Pellizca o usa la rueda</span>}
    </div>
  </section>;
}
