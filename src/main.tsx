import { useReducer,useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowUpRight, CircleHelp, MapPin, Move, X, ZoomIn } from 'lucide-react';
import { Viewer } from './ui/Viewer.tsx';
import { SeatsPanel } from './ui/SeatsPanel.tsx';
import { INITIAL, select } from './ui/selection.ts';
import './style.css';
import './story.css';

const reopen='https://www.goretarapaca.gov.cl/entregan-a-la-comunidad-deportiva-nuevo-estadio-tierra-de-campeones-ramon-estay-saavedra/';
const engineering='https://construccionindustrializada.cl/wp-content/uploads/2020/09/01_Reposicion-estadio-tierra-de-campeones_-Iquique.pdf';

function StadiumStory() {
  return <section className="story" id="recinto" aria-labelledby="history-title">
    <div className="story-head">
      <div>
        <p className="section-kicker">Iquique, Región de Tarapacá</p>
        <h2 id="history-title">La casa de los<br/>Dragones Celestes.</h2>
      </div>
      <p>El Tierra de Campeones volvió a abrir sus puertas en febrero de 2020. El nuevo estadio lleva el nombre de Ramón Estay Saavedra y es la casa de Deportes Iquique.</p>
    </div>
    <div className="story-body">
      <figure className="archive">
        <img src="/salvador-allende.webp" width="1280" height="949" loading="lazy" alt="Fachada sobre avenida Salvador Allende, con módulos blancos de la cubierta y paneles verticales azules de Pacífico"/>
        <figcaption>Fachada desde avenida Salvador Allende, 2019. <a href="https://commons.wikimedia.org/wiki/File:Estadio_Tierra_de_Campeones.jpg">PipeNacho1985</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · imagen redimensionada</figcaption>
      </figure>
      <div className="story-text">
        <article><span>El estadio reconstruido</span><h3>Febrero de 2020</h3><p>El recinto se levantó en el mismo terreno del estadio anterior y reabrió con un partido de Deportes Iquique ante Everton.</p><a href={reopen}>Reapertura y antecedentes <ArrowUpRight size={14}/></a></article>
        <article><span>Arquitectura y atletismo</span><h3>Cubierta blanca, pista azul</h3><p>La membrana cubre las tribunas y también forma parte de la fachada. Pacífico reúne cinco niveles y el césped natural está rodeado por una pista de ocho carriles.</p><a href={engineering}>Ficha técnica de la reposición <ArrowUpRight size={14}/></a></article>
        <article><span>Deportes Iquique</span><h3>El club de la ciudad</h3><p>Fundado en 1978, el club viste de celeste y tiene al dragón como símbolo deportivo.</p><a href="https://www.anfp.cl/clubes/deportes-iquique/">Ficha del club en la ANFP <ArrowUpRight size={14}/></a></article>
      </div>
    </div>
  </section>;
}

function App() {
  const [state,dispatch]=useReducer(select,INITIAL);
  const help=useRef<HTMLDialogElement>(null);
  return <>
    <a className="skip" href="#explorador">Ir al modelo 3D</a>
    <header className="topbar"><div className="nav-shell">
      <a href="#" className="brand" aria-label="Tierra de Campeones 3D, inicio"><img src="/iquique.svg" width="36" height="36" alt=""/><strong><span className="brand-full">Tierra de Campeones</span><span className="brand-short">Tierra</span> <span className="brand-accent">3D</span></strong></a>
      <nav aria-label="Navegación principal"><a href="#explorador">Explorar</a><a href="#localidades">Localidades</a><a href="#recinto">El recinto</a></nav>
      <button className="help-trigger" aria-label="Ayuda de controles" onClick={()=>help.current?.showModal()}><CircleHelp size={18}/><span>Controles</span></button>
    </div></header>
    <main className="container">
      <section className="intro" aria-labelledby="title">
        <div><p className="location"><MapPin size={14}/> Iquique, Chile</p><h1 id="title">Tierra de Campeones<span>.</span></h1><p className="club">Estadio Ramón Estay Saavedra <span aria-hidden="true">·</span> Deportes Iquique</p></div>
        <a className="intro-action" href="#explorador">Explorar estadio <ArrowDown size={16}/></a>
      </section>
      <div className="workspace"><Viewer state={state} dispatch={dispatch}/><SeatsPanel state={state} dispatch={dispatch}/></div>
      <section className="stadium-facts" aria-label="Datos del recinto">
        <div><strong>13.171</strong><span>Espectadores de referencia</span></div>
        <div><strong>8 carriles</strong><span>Pista atlética</span></div>
        <div><strong>5 niveles</strong><span>Edificio Pacífico</span></div>
        <div><strong>Salvador Allende 2950</strong><span>Dirección del estadio</span></div>
      </section>
      <StadiumStory/>
    </main>
    <footer className="footer"><strong>Tierra de Campeones 3D</strong><span>Visualización independiente · Iquique, Chile</span></footer>
    <dialog ref={help} className="help-dialog" aria-labelledby="help-title">
      <div className="dialog-heading"><h2 id="help-title">Controles del explorador</h2><button aria-label="Cerrar ayuda" onClick={()=>help.current?.close()}><X size={19}/></button></div>
      <ul><li><Move size={17}/><span>Arrastra para girar. Usa las flechas con el modelo enfocado.</span></li>
        <li><ZoomIn size={17}/><span>Pellizca o usa la rueda para acercar. Arrastra con dos dedos o con el botón derecho para desplazar.</span></li></ul>
    </dialog>
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
