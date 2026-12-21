# Arma js/geo-carranza.js: contorno real del municipio de Venustiano Carranza, Chiapas, y localidades reales
# (ambos de OpenStreetMap, vía Nominatim, 21-dic-2026, licencia ODbL) y SECCIONES DE DEMOSTRACIÓN: celdas de Voronoi
# alrededor de las localidades, recortadas al municipio. No son las secciones del INE.
# Uso: python -I herramientas/hacer-mapa.py   (desde la carpeta Demo Carranza)
import json, math
from shapely.geometry import Polygon, Point, MultiPoint, shape
from shapely.ops import voronoi_diagram

datos = json.load(open('herramientas/municipio-osm.json', encoding='utf-8'))
mun = shape([r for r in datos if r['osm_type'] == 'relation'][0]['geojson'])
CENTRO = (16.338388, -92.562235)

LOCALIDADES = [  # nombre, lat, lng, tipo (de OpenStreetMap)
    ('Venustiano Carranza', 16.338388, -92.562235, 'cabecera'),
    ('San Francisco Pujiltic', 16.2767438, -92.4500858, 'pueblo'),
    ('Soyatitán', 16.2929959, -92.4244454, 'pueblo'),
    ('Nuevo Soyatitán', 16.2790445, -92.4362343, 'ranchería'),
    ('Aguacatenango', 16.4737445, -92.4081088, 'pueblo'),
    ('Laja Tendida', 16.3365772, -92.6698143, 'pueblo'),
    ('Lázaro Cárdenas', 16.1603080, -92.3592081, 'pueblo'),
    ('Flores Magón', 16.3955533, -92.6965891, 'pueblo'),
    ('Nuevo Vicente Guerrero', 16.4848453, -92.8700388, 'pueblo'),
    ('San Francisco (El Calvito)', 16.3213985, -92.5627657, 'pueblo'),
    ('Benito Juárez', 16.1764709, -92.4008561, 'pueblo'),
    ('Belisario Domínguez', 16.4068174, -92.7628301, 'pueblo'),
]
dentro = [l for l in LOCALIDADES if mun.buffer(0.002).contains(Point(l[2], l[1]))]
fuera = [l[0] for l in LOCALIDADES if l not in dentro]
print('localidades dentro', len(dentro), 'fuera', fuera)

# Semillas: una por localidad + relleno rural (con el nombre real más cercano) + la cabecera, que luego se parte.
import os, time, urllib.request, urllib.parse
lat0, lng0 = CENTRO
semillas = [(lat0, lng0, 'cabecera', 'Venustiano Carranza')]
for l in dentro:
    if l[3] != 'cabecera':
        semillas.append((l[1], l[2], l[0], l[0]))
CACHE = 'herramientas/nombres-relleno.json'
cache = json.load(open(CACHE, encoding='utf-8')) if os.path.exists(CACHE) else {}
def nombre_cerca(la, ln):
    k = '%.3f,%.3f' % (la, ln)
    if k not in cache:
        url = 'https://nominatim.openstreetmap.org/reverse?' + urllib.parse.urlencode(
            {'lat': la, 'lon': ln, 'zoom': 14, 'format': 'jsonv2'})
        req = urllib.request.Request(url, headers={'User-Agent': 'mapa-demo/1.0'})
        d = json.load(urllib.request.urlopen(req, timeout=30))
        a = d.get('address', {})
        cache[k] = a.get('village') or a.get('hamlet') or a.get('neighbourhood') or a.get('suburb') or ''
        time.sleep(1.1)
    return cache[k]
BUENOS = {'Paraiso del Grijalva': 'Paraíso del Grijalva'}
def rumbo8(la, ln):
    a = math.degrees(math.atan2(la - lat0, ln - lng0)) % 360
    return 'Rancherías ' + ['Oriente', 'Nororiente', 'Norte', 'Norponiente', 'Poniente', 'Surponiente', 'Sur', 'Suroriente'][int(((a + 22.5) % 360) // 45)]
minx, miny, maxx, maxy = mun.bounds
paso, y, n = 0.04, miny, 0
while y < maxy:
    x = minx
    while x < maxx:
        p = Point(x, y)
        if mun.contains(p) and min(math.hypot(x - s[1], y - s[0]) for s in semillas) > 0.085:
            n += 1
            cerca = BUENOS.get(nombre_cerca(y, x))  # solo nombres de lugar revisados a mano, no de ranchos con nombre de persona
            semillas.append((y, x, cerca or rumbo8(y, x), None))
        x += paso
    y += paso
json.dump(cache, open(CACHE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

def anillos_de(g, tol):
    g = g.simplify(tol, preserve_topology=True)
    polis = [g] if g.geom_type == 'Polygon' else [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon' and q.area > 1e-6]
    return [[[round(c[1], 5), round(c[0], 5)] for c in list(q.exterior.coords)[:-1]] for q in polis], g.area

celdas = voronoi_diagram(MultiPoint([(s[1], s[0]) for s in semillas]), envelope=mun.envelope.buffer(0.2))
secciones = []
def agregar(la, ln, nombre, localidad, g, tol):
    an, area = anillos_de(g, tol)
    secciones.append({'lat': round(la, 5), 'lng': round(ln, 5), 'nombre': nombre, 'localidad': localidad,
                      'anillos': an, 'km2': round(area * 110.6 * 106.8, 1)})
for s in semillas:
    celda = [c for c in celdas.geoms if c.contains(Point(s[1], s[0]))][0].intersection(mun)
    if s[2] != 'cabecera':
        agregar(s[0], s[1], s[2], s[3], celda, 0.0012)
        continue
    # La cabecera: zona urbana (radio ~2.2 km) partida en 6, y su periferia aparte.
    circulo = Point(lng0, lat0).buffer(0.02, 64)
    urbana, periferia = celda.intersection(circulo), celda.difference(circulo)
    urb = [(lat0, lng0, 'Centro')]
    for i, nom in enumerate(['Norte', 'Oriente', 'Sur', 'Poniente', 'Nororiente']):
        ang = math.radians(90 - i * 72)
        urb.append((lat0 + 0.011 * math.sin(ang), lng0 + 0.012 * math.cos(ang), nom))
    cu = voronoi_diagram(MultiPoint([(u[1], u[0]) for u in urb]), envelope=circulo.envelope.buffer(0.05))
    for u in urb:
        c = [c for c in cu.geoms if c.contains(Point(u[1], u[0]))][0].intersection(urbana)
        agregar(u[0], u[1], 'Cabecera ' + u[2], 'Venustiano Carranza', c, 0.0002)
    pc = periferia.representative_point()
    agregar(pc.y, pc.x, 'Periferia de la cabecera', 'Venustiano Carranza', periferia, 0.0008)
# Número: urbanas primero, luego por distancia a la cabecera.
secciones.sort(key=lambda s: (s['localidad'] != 'Venustiano Carranza', s['nombre'] == 'Periferia de la cabecera', math.hypot(s['lat'] - lat0, s['lng'] - lng0)))
vistos = {}
for s in secciones:
    vistos[s['nombre']] = vistos.get(s['nombre'], 0) + 1
    if vistos[s['nombre']] > 1:
        s['nombre'] += ' ' + 'I' * vistos[s['nombre']]
for i, s in enumerate(secciones):
    s['id'] = '%02d' % (i + 1)
    if not s['localidad']:
        s['localidad'] = 'Rancherías'
contorno = [[round(c[1], 5), round(c[0], 5)] for c in list(mun.simplify(0.0008).exterior.coords)[:-1]]
salida = {
    'fuente': 'Contorno del municipio y localidades: © colaboradores de OpenStreetMap (ODbL). Secciones: de demostración, no son las del INE.',
    'centro': [lat0, lng0], 'municipio': contorno,
    'localidades': [{'nombre': l[0], 'lat': l[1], 'lng': l[2], 'tipo': l[3]} for l in dentro],
    'secciones': secciones,
}
with open('js/geo-carranza.js', 'w', encoding='utf-8') as f:
    f.write('// Generado por herramientas/hacer-mapa.py. ' + salida['fuente'] + '\n')
    f.write('window.GEO_CARRANZA = ' + json.dumps(salida, ensure_ascii=False, separators=(',', ':')) + ';\n')
for s in secciones:
    print(s['id'], s['nombre'], s['km2'], 'km2', [len(a) for a in s['anillos']])
