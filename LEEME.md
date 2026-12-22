# Demo · Red Territorial (Venustiano Carranza, Chiapas)

Demostración para enseñar a un cliente. **Sin base de datos:** lo que se captura se guarda solo en el navegador
(localStorage, clave `rt-carranza-v2`); «Ajustes → Reiniciar demo» vuelve a los datos de ejemplo. Personas, grupos y
apoyos son inventados (semilla fija: siempre salen los mismos).

- **Abrir:** doble clic en `index.html` (Edge o Chrome). El fondo del mapa (calles y satélite de Esri) necesita internet;
  todo lo demás funciona sin él.
- **Cuentas:** `demo.admin` y `demo.capturista`, contraseña `demo` (o los botones de la entrada).
- **Mapa:** contorno del municipio y localidades de OpenStreetMap (Nominatim, 21-dic-2026, ODbL). Las 24 secciones son de
  DEMOSTRACIÓN (celdas alrededor de las localidades), no las del INE. Se regeneran con `python herramientas/hacer-mapa.py`
  (necesita `shapely`). Para usar las oficiales hay que conseguir la cartografía del INE.
- **Lista nominal y meta:** cada sección trae una lista nominal DE EJEMPLO (~25 mil en total) y su meta es un porcentaje
  de ella (60 % de fábrica; se cambia en Ajustes). Unas 5,000 personas inventadas dan ~33 % de avance.
- **Piezas:** `js/catalogos.js` (nombres, calles, ocupaciones), `js/datos.js` (datos inventados y guardado), `js/app.js`
  (entrada, rutas, ventanas), `js/menu.js` (menú y cuenta), `js/tablero.js` (parte de arriba de Inicio y mapitas SVG), `js/ficha-persona.js`
  (expediente de cada persona), `js/v-*.js` (una pantalla cada uno), `css/` (base, entrada, pantallas y tablero),
  `vendor/leaflet` 1.9.4 (huella SRI verificada). Letra Archivo de Google Fonts (sin internet usa la del sistema).
- **Menú** (`js/menu.js`, `css/menu.css`): una sola lista (`App.MENU`) con tres formas. Administrador: columna de lado
  con secciones, lista de grupos con flechita y botón para encogerla (se recuerda en `rt-menu`). Capturista: barra de
  arriba. Celular: barra de abajo para los dos. La forma la decide `<body data-menu>`; los altos de la barra son
  `--pegado` y `--cabeza`: úselos en vez de escribir píxeles.
- **Grupos** (`js/v-grupos.js` directorio, `js/grupo-detalle.js` página de un grupo, `js/grupo-ventanas.js` ventanas,
  `css/grupos.css`): cada grupo tiene enlace de la sección, responsable y suplente. «Nombre repetido» compara nombre
  completo dentro de la misma sección.
- **Apoyos** (`js/v-apoyos.js` y `js/apoyo-ventanas.js`, `css/apoyos.css`): son solicitudes de la gente, no reparto:
  `pendiente` (por revisar) → `turnado` (lo tiene una oficina) → `entregado`, o `rechazado` (no procedió, con motivo).
  `existencia` es el cupo de la oficina (`null` = sin tope). A propósito no se cruzan con la meta ni con la simpatía.
- **`js/red.js`** completa los datos de ejemplo de esas dos pantallas (cargos, camino de cada solicitud) y saca sus
  cuentas (`resumenGrupos`, `homonimos`, `entradas`).
- **Ubicar personas** (`js/ubicar.js`, `css/ubicar.css`): mapa de la ficha, alfiler, buscador del Mapa y enlace a Google
  Maps. Cada persona de ejemplo cae junto a una calle real (`js/calles-carranza.js`, lo arma `herramientas/hacer-calles.cjs`);
  «Mover punto» en la ficha la corrige. Para quitar un mapa use `App.quitarMapa`, no `mapa.remove()`.
- **Mismos números en todos lados:** `generar()` en `js/datos.js` usa una semilla por sección. No gaste números al azar
  «solo si» algo depende de la hora, ni revuelva una lista con `sort` al azar (cada navegador gasta distinta cantidad):
  cada aparato enseñaría cifras distintas.
- **Colores:** todo sale de `--acento` (color de campaña, en Ajustes; guinda de fábrica): `--tinta` es el fondo oscuro del
  tablero y la entrada, `--senal` el claro que resalta (sale de `--claro`) y `--chispa` lo nuevo o pendiente (`css/base.css`). No ponga colores
  fijos en las pantallas. Un color nuevo debe dar contraste de 4.5 o más con texto blanco.
- Si cambia cómo se inventan los datos, suba `VERSION` en `js/datos.js`: quien ya abrió la demo recibe los nuevos solo
  (se borra lo que haya capturado de prueba; se respetan nombre, meta y color elegido).
- Al cambiar un `.js` o `.css`, suba el `?v=` en `index.html` para que el navegador no use la copia vieja.

## Publicada

- En https://carranza.nodocerodigital.com (GitHub Pages, repositorio público `NapoelonBonaparty/demo-carranza`, rama
  `master`). La dirección anterior, https://napoelonbonaparty.github.io/demo-carranza/, manda sola a la nueva.
- El subdominio son dos piezas: el archivo `CNAME` de esta carpeta (no lo borre) y un registro CNAME `carranza` hacia
  `napoelonbonaparty.github.io` en los DNS del dominio. Si se quita la demo, quite también ese registro.
- Para actualizarla: suba el `?v=` en `index.html`, haga commit y `git push`; GitHub la vuelve a publicar en uno o dos minutos.
- Para quitarla: en GitHub, Settings → Pages → Unpublish site (o borre el repositorio).
