# Demo · Red Territorial (Venustiano Carranza, Chiapas)

Demostración para enseñar a un cliente. **Sin base de datos:** lo que se captura se guarda solo en el navegador
(localStorage, clave `rt-carranza-v1`); «Ajustes → Reiniciar demo» vuelve a los datos de ejemplo. Personas, grupos y
apoyos son inventados (semilla fija: siempre salen los mismos).

- **Abrir:** doble clic en `index.html` (Edge o Chrome). El fondo del mapa (calles y satélite de Esri) necesita internet;
  todo lo demás funciona sin él.
- **Cuentas:** `demo.admin` y `demo.capturista`, contraseña `demo` (o los botones de la entrada).
- **Mapa:** contorno del municipio y localidades de OpenStreetMap (Nominatim, 21-dic-2026, ODbL). Las 24 secciones son de
  DEMOSTRACIÓN (celdas alrededor de las localidades), no las del INE. Se regeneran con `python herramientas/hacer-mapa.py`
  (necesita `shapely`). Para usar las oficiales hay que conseguir la cartografía del INE.
- **Lista nominal y meta:** cada sección trae una lista nominal DE EJEMPLO (~25 mil en total) y su meta es un porcentaje
  de ella (60 % de fábrica; se cambia en Ajustes). Unas 4,400 personas inventadas dan ~29 % de avance.
- **Piezas:** `js/catalogos.js` (nombres, calles, ocupaciones), `js/datos.js` (datos inventados y guardado), `js/app.js`
  (entrada, menú, rutas, ventanas), `js/tablero.js` (parte de arriba de Inicio y mapitas SVG), `js/ficha-persona.js`
  (expediente de cada persona), `js/v-*.js` (una pantalla cada uno), `css/` (base, entrada, pantallas y tablero),
  `vendor/leaflet` 1.9.4 (huella SRI verificada). Letra Archivo de Google Fonts (sin internet usa la del sistema).
- **Ubicar personas** (`js/ubicar.js`, `css/ubicar.css`): mapa de la ficha, alfiler, buscador del Mapa y enlace a Google
  Maps. Cada persona de ejemplo cae junto a una calle real (`js/calles-carranza.js`, lo arma `herramientas/hacer-calles.cjs`);
  «Mover punto» en la ficha la corrige. Para quitar un mapa use `App.quitarMapa`, no `mapa.remove()`.
- **Mismos números en todos lados:** `generar()` en `js/datos.js` usa una semilla por sección. No gaste números al azar
  «solo si» algo depende de la hora, o cada aparato enseñará cifras distintas.
- **Colores:** todo sale de `--acento` (color de campaña, en Ajustes; petróleo de fábrica): `--tinta` es el fondo oscuro del
  menú y el tablero, `--senal` el claro que resalta y `--chispa` lo nuevo o pendiente (`css/base.css`). No ponga colores
  fijos en las pantallas. Un color nuevo debe dar contraste de 4.5 o más con texto blanco.
- Los datos se guardan con la clave `rt-carranza-v2`: si cambia cómo se inventan, suba esa versión en `datos.js`.
- Al cambiar un `.js` o `.css`, suba el `?v=` en `index.html` para que el navegador no use la copia vieja.

## Publicada

- En GitHub Pages: https://napoelonbonaparty.github.io/demo-carranza/ (repositorio público `NapoelonBonaparty/demo-carranza`, rama `master`).
- Para actualizarla: suba el `?v=` en `index.html`, haga commit y `git push`; GitHub la vuelve a publicar en uno o dos minutos.
- Para quitarla: en GitHub, Settings → Pages → Unpublish site (o borre el repositorio).
