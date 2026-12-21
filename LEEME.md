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
- **Piezas:** `js/datos.js` (datos inventados y guardado), `js/app.js` (entrada, menú, rutas, ventanas), `js/v-*.js`
  (una pantalla cada uno), `css/` (base, entrada y pantallas), `vendor/leaflet` 1.9.4 (huella SRI verificada).
- Al cambiar un `.js` o `.css`, suba el `?v=` en `index.html` para que el navegador no use la copia vieja.

## Publicada

- En GitHub Pages: https://napoelonbonaparty.github.io/demo-carranza/ (repositorio público `NapoelonBonaparty/demo-carranza`, rama `master`).
- Para actualizarla: suba el `?v=` en `index.html`, haga commit y `git push`; GitHub la vuelve a publicar en uno o dos minutos.
- Para quitarla: en GitHub, Settings → Pages → Unpublish site (o borre el repositorio).
