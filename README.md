# Tierra de Campeones 3D

Explorador interactivo del Estadio Tierra de Campeones Ramón Estay Saavedra de Iquique. Permite recorrer la arquitectura del estadio reconstruido, elegir tribuna y butaca y simular la confirmación de una localidad. Es un proyecto independiente.

Producción · [Tierra de Campeones 3D](https://estadio-tierra-de-campeones.vercel.app/)

## Ejecutar

Requiere Node.js 24 y npm.

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

La prueba del navegador se ejecuta con `npx playwright install chromium` y `npm run test:browser`. El escenario usa `TIERRA_URL` o `http://127.0.0.1:4177/`. Inicia `npm run preview -- --port 4177` para probar localmente. `TIERRA_EVIDENCE` permite guardar capturas. El visor necesita WebGL 2. La compilación estática de Vite se sirve desde `dist` con la configuración de `vercel.json`.

## Modelo y código

- `src/model` comparte una misma parametrización geométrica para la planta, graderías, butacas y objetivos de cámara. Se modelan la cancha, la pista azul de ocho carriles, la tribuna baja de Pacífico delante de su edificio de cinco niveles, el graderío continuo de Andes y las galerías, la estructura metálica, la envolvente de paños blancos y la fachada poniente con aletas azules.
- `src/data` genera el inventario de demostración y las coordenadas de cada asiento a partir de filas y bloques, con estados deterministas.
- `src/view` separa cámara, navegación, iluminación y picking. Se carga de forma diferida. Las butacas usan instancias y una geometría simplificada en sectores inactivos. El visor dibuja bajo demanda, limita la densidad de píxeles y desactiva el mapa de sombras en el perfil móvil.
- `src/ui` sincroniza la tribuna y la localidad entre visor, selector, búsqueda y simulador de entradas. El simulador nunca procesa cobros ni emite entradas.

## Investigación y aproximaciones

El modelo sigue el recinto reabierto en 2020. El edificio de Pacífico, la continuidad de Andes, Norte y Sur, el césped natural, la pista y la envolvente modular se contrastaron con vistas exteriores, interiores, aéreas y documentación de obra. Las cuatro denominaciones son áreas amplias. Los portones, circulaciones, dimensiones parciales, detalles textiles, alturas y encuadres son aproximaciones visuales. Los seis soportes de iluminación se inspiran en las referencias fotográficas. La modalidad nocturna es ilustrativa y no representa un cálculo fotométrico.

La capacidad pública de referencia es 13.171 espectadores. Los identificadores, distribución de butacas por sector, precios y disponibilidad son simulados. La numeración no es válida para ubicar una entrada oficial ni para planificar accesos o evacuación.

- [Gobierno Regional de Tarapacá · Reapertura y nombre del estadio](https://www.goretarapaca.gov.cl/entregan-a-la-comunidad-deportiva-nuevo-estadio-tierra-de-campeones-ramon-estay-saavedra/)
- [Dirección de Arquitectura MOP · Capacidad, superficie y programa](https://arquitectura.mop.gob.cl/estadio-tierra-de-campeones-a-un-paso-de-su-inauguracion/)
- [Dirección de Planeamiento MOP · Vista aérea en el informe de cierre, p. 14](https://planeamiento.mop.gob.cl/uploads/sites/12/2025/08/Informe-de-Cierre-2021-PRIGRH-Tarapaca-1.pdf#page=14)
- [Consejo de Construcción Industrializada · Ficha técnica, fotografías de obra y cubierta](https://construccionindustrializada.cl/wp-content/uploads/2020/09/01_Reposicion-estadio-tierra-de-campeones_-Iquique.pdf)
- [MAS Ingeniería · Dirección y edificio de cinco niveles](https://www.mas.cl/Estadio-Tierra-de-Campeones)
- [StadiumDB · Planta, cubiertas y luminarias](https://stadiumdb.com/stadiums/chi/estadio_tierra_de_campeones)
- [Geobol28 · Vista interior contemporánea, referencia de modelado](https://commons.wikimedia.org/wiki/File:Estádio_Tierra_de_Campeones_arquibancada_pacífico.jpg)
- [ANFP · Club Deportivo Iquique](https://www.anfp.cl/clubes/deportes-iquique/)

La fotografía exterior publicada es obra de [PipeNacho1985, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Estadio_Tierra_de_Campeones.jpg). La copia se redimensionó y se convirtió a WebP bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Bloques y luz del partido

Tras elegir una tribuna, elige un bloque, la fila y una butaca. La búsqueda y la selección 3D también sitúan el selector en el bloque de la localidad encontrada. Los códigos de las localidades siguen siendo de demostración.

El simulador usa el horario civil de Chile y la orientación medida sobre la cancha principal, casi alineada con el norte geográfico. La exposición estimada comprueba el efecto de cubierta y graderío desde la altura de ojos. El modo nocturno usa dos focos con mapa de sombras y cuatro de relleno. Las luminarias y cotas carecen de calibración de obra. [Cancha principal en OpenStreetMap](https://www.openstreetmap.org/way/224697958).

El acceso junto a Salvador Allende incorpora aceras, cruces y volúmenes de fachada orientativos. [Ficha de arquitectura del MOP](https://arquitectura.mop.gob.cl/estadio-tierra-de-campeones-a-un-paso-de-su-inauguracion/).
