// Arma js/calles-carranza.js: tramos de calles reales por sección, para que cada persona de ejemplo caiga junto a una calle
// y no en la presa o en el monte. Fuente: © colaboradores de OpenStreetMap (ODbL), Overpass, 21-dic-2026.
// Uso (desde la carpeta Demo Carranza): node herramientas/hacer-calles.cjs calles.json
// calles.json se baja de https://overpass-api.de/api/interpreter con esta consulta:
//   [out:json][timeout:50];(way["highway"~"^(residential|living_street|unclassified|tertiary|track|service)$"](16.20,-92.89,16.50,-92.37););out geom qt;
const fs = require('fs'), path = require('path');
global.window = {};
require(path.resolve('js/geo-carranza.js'));
const G = window.GEO_CARRANZA, TOPE = 200, MINIMO = 1500;  // tramos por sección; metros de calle para no recurrir a caminos
const datos = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

const dentro = (a, o, r) => { let d = false; for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const [yi, xi] = r[i], [yj, xj] = r[k];
  if (((yi > a) !== (yj > a)) && (o < (xj - xi) * (a - yi) / (yj - yi) + xi)) d = !d; } return d; };
const seccionDe = (p) => G.secciones.find((s) => s.anillos.some((r) => dentro(p.lat, p.lon, r)));
const largo = (a, b) => Math.hypot((b.lat - a.lat) * 111195, (b.lon - a.lon) * 111195 * Math.cos(16.34 * Math.PI / 180));
let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

const por = {}; G.secciones.forEach((s) => { por[s.id] = { calle: [], camino: [] }; });
datos.elements.forEach((w) => {
  const clase = /residential|living_street/.test(w.tags.highway) ? 'calle' : w.tags.highway === 'unclassified' ? 'camino' : null;
  if (!clase) return;
  for (let i = 1; i < w.geometry.length; i++) {
    const a = w.geometry[i - 1], b = w.geometry[i], s = seccionDe(a), m = largo(a, b);
    if (s && s === seccionDe(b) && m >= 12) por[s.id][clase].push([a, b, m]);
  }
});
const sale = {}; let tramos = 0;
G.secciones.forEach((s) => {
  const { calle, camino } = por[s.id], metros = calle.reduce((t, x) => t + x[2], 0);
  let l = metros >= MINIMO ? calle : calle.concat(camino);
  if (l.length > TOPE) l = l.map((x) => [azar(), x]).sort((x, y) => x[0] - y[0]).slice(0, TOPE).map((x) => x[1]);
  if (!l.length) throw new Error('Sección sin calles: ' + s.id);
  tramos += l.length;
  // [lat, lng, dlat, dlng] en cienmilésimas de grado (≈ 1 metro)
  sale[s.id] = l.map(([a, b]) => { const q = [a.lat, a.lon, b.lat, b.lon].map((v) => Math.round(v * 1e5)); return [q[0], q[1], q[2] - q[0], q[3] - q[1]]; });
  console.log(s.id, s.nombre, l.length, 'tramos', Math.round(metros), 'm de calle', metros >= MINIMO ? '' : '(con caminos)');
});
fs.writeFileSync('js/calles-carranza.js', '// Generado por herramientas/hacer-calles.cjs. Calles: © colaboradores de OpenStreetMap (ODbL), 21-dic-2026.\nwindow.CALLES_CARRANZA = ' + JSON.stringify(sale) + ';\n');
console.log(tramos, 'tramos,', fs.statSync('js/calles-carranza.js').size, 'bytes');
