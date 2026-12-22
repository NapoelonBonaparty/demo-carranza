// Datos de la demo: se inventan una vez (siempre los mismos, con semilla fija) y se guardan en este navegador.
// No hay base de datos: todo vive en localStorage y «Reiniciar demo» lo vuelve a armar.
(function () {
  var G = window.GEO_CARRANZA, C = window.CATALOGOS;
  var CLAVE = 'rt-carranza-v2', VERSION = 3;
  var DIA = 86400000, SEMILLA = 2027;

  var USUARIOS = [
    { id: 'admin', nombre: 'Demo Administrador', rol: 'admin', usuario: 'demo.admin' },
    { id: 'capturista', nombre: 'Demo Capturista', rol: 'capturista', usuario: 'demo.capturista' },
    { id: 'u3', nombre: 'Rosa Gómez', rol: 'capturista' },
    { id: 'u4', nombre: 'Miguel Ángel Díaz', rol: 'capturista' },
    { id: 'u5', nombre: 'Lucía Morales', rol: 'capturista' }
  ];
  var TIPOS_APOYO = [
    { id: 'despensa', nombre: 'Despensa', unidad: 'pieza', existencia: 1600, max: 1,
      dep: 'DIF municipal', req: 'INE y comprobante de domicilio' },
    { id: 'lamina', nombre: 'Lámina galvanizada', unidad: 'pieza', existencia: 2600, max: 10,
      dep: 'Obras Públicas', req: 'INE, comprobante de domicilio y foto del techo' },
    { id: 'cemento', nombre: 'Bulto de cemento', unidad: 'bulto', existencia: 1500, max: 6,
      dep: 'Obras Públicas', req: 'INE, comprobante de domicilio y foto de la obra' },
    { id: 'tinaco', nombre: 'Tinaco 1,100 L', unidad: 'pieza', existencia: 140, max: 1,
      dep: 'Agua potable', req: 'INE y último recibo de agua' },
    { id: 'escolar', nombre: 'Paquete escolar', unidad: 'paquete', existencia: 900, max: 3,
      dep: 'Educación municipal', req: 'INE del tutor y constancia de estudios' },
    { id: 'fertilizante', nombre: 'Fertilizante', unidad: 'bulto', existencia: 1300, max: 4,
      dep: 'Fomento Agropecuario', req: 'INE y constancia de productor' },
    { id: 'medicamento', nombre: 'Medicamento', unidad: 'receta', existencia: 300, max: 1,
      dep: 'Centro de salud', req: 'INE y receta con menos de 30 días' },
    { id: 'silla', nombre: 'Silla de ruedas', unidad: 'pieza', existencia: 24, max: 1,
      dep: 'DIF municipal', req: 'INE y dictamen médico' }
  ];

  function azar(semilla) {
    return function () {
      semilla = semilla + 0x6D2B79F5 | 0;
      var t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function dentroAnillo(lat, lng, anillo) {
    var dentro = false;
    for (var i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
      var yi = anillo[i][0], xi = anillo[i][1], yj = anillo[j][0], xj = anillo[j][1];
      if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) dentro = !dentro;
    }
    return dentro;
  }
  function dentroSeccion(lat, lng, s) {
    return s.anillos.some(function (a) { return dentroAnillo(lat, lng, a); });
  }
  function caja(s) {
    var b = [90, 180, -90, -180];
    s.anillos.forEach(function (a) { a.forEach(function (p) {
      b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]);
    }); });
    return b;
  }
  // Lugar de ejemplo junto a una calle real de la sección. Siempre el mismo para la misma persona.
  function junto(p) {
    var h = 7; for (var i = 0; i < p.id.length; i++) h = Math.imul(h, 31) + p.id.charCodeAt(i) | 0;
    var r = azar(h), tramos = window.CALLES_CARRANZA[p.seccion], total = 0;
    var peso = tramos.map(function (t) { return total += Math.sqrt(t[2] * t[2] + t[3] * t[3]); });
    var x = r() * total, t = tramos[peso.findIndex(function (v) { return v >= x; })] || tramos[0];
    var a = 0.08 + r() * 0.84, n = Math.sqrt(t[2] * t[2] + t[3] * t[3]) || 1, lado = (r() < 0.5 ? -1 : 1) * (9 + r() * 8);  // de 9 a 17 m del centro de la calle
    var lat = (t[0] + t[2] * a + t[3] / n * lado) / 1e5, lng = (t[1] + t[3] * a - t[2] / n * lado) / 1e5;
    if (!dentroSeccion(lat, lng, D.seccion[p.seccion])) { lat = t[0] / 1e5; lng = t[1] / 1e5; }
    p.lat = +lat.toFixed(5); p.lng = +lng.toFixed(5);
  }
  function corto(s) {
    return s.nombre.replace('Cabecera ', 'Carranza ').replace('Periferia de la cabecera', 'Periferia Carranza')
      .replace('San Francisco (El Calvito)', 'El Calvito').replace('San Francisco Pujiltic', 'Pujiltic');
  }
  // Lista nominal de ejemplo según el tipo de sección (las oficiales del INE se cargan en el sistema final).
  function baseLista(s) {
    if (/^Cabecera/.test(s.nombre)) return 1650;
    if (/Pujiltic/.test(s.nombre)) return 1900;
    if (/Periferia/.test(s.nombre)) return 1100;
    if (/^Rancherías/.test(s.nombre)) return 520;
    if (/Paraíso/.test(s.nombre)) return 700;
    return 1150;
  }

  function generar() {
    // Los números deben salir iguales en cualquier aparato y a cualquier hora: cada sección tiene su propia semilla y
    // ninguna cuenta gasta un número al azar «solo si» algo depende del reloj.
    var r = azar(SEMILLA);
    var hoy = Date.now();
    var elegir = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    var normal = function () { return Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r()); };
    var id = 0, nuevoId = function (p) { return p + (++id).toString(36); };
    var db = { version: VERSION, creado: new Date(hoy).toISOString(), personas: [], grupos: [], apoyos: [], movs: [], ln: {},
      tipos: JSON.parse(JSON.stringify(TIPOS_APOYO)),
      ajustes: { marca: 'Red Territorial', color: 'guinda', metaPct: 60, imagen: 3 } };

    function punto(s, centros) {
      var b = caja(s);
      for (var k = 0; k < 40; k++) {
        var lat, lng;
        if (centros) {
          var c = elegir(centros), sd = /^Cabecera/.test(s.nombre) ? 0.004 : 0.005;
          lat = c[0] + normal() * sd; lng = c[1] + normal() * sd;
        } else { lat = b[0] + r() * (b[2] - b[0]); lng = b[1] + r() * (b[3] - b[1]); }
        if (dentroSeccion(lat, lng, s)) return [+lat.toFixed(5), +lng.toFixed(5)];
      }
      return [s.lat, s.lng];
    }
    function capturista() {
      var x = r();
      return x < 0.28 ? 'capturista' : x < 0.52 ? 'u3' : x < 0.74 ? 'u4' : x < 0.9 ? 'u5' : 'admin';
    }
    function antesDeHoy(t) { var z = r(); return t < hoy - 1800000 ? t : hoy - Math.floor((0.5 + z * 40) * 3600000); }
    function fechaAlta() {  // en horario de trabajo: de 8 de la mañana a 7 de la noche
      var dias = Math.floor(Math.pow(r(), 1.1) * 120), parte = r(), abre = new Date(hoy);
      if (abre.getHours() < 9) abre = new Date(hoy - DIA);  // muy temprano, lo último es de ayer
      abre.setHours(8, 0, 0, 0);
      var largo = dias ? 11 * 3600000 : Math.min(11 * 3600000, hoy - abre.getTime() - 60000);
      return Math.floor((abre.getTime() - dias * DIA + parte * largo) / 60000) * 60000;
    }

    // Cada sección: su lista nominal y cuánto lleva contra la meta (del 10 % al 55 % del 60 %).
    G.secciones.forEach(function (s) {
      r = azar(SEMILLA + 101 * s.id);
      var ln = Math.round(baseLista(s) * (0.85 + r() * 0.3));
      db.ln[s.id] = ln;
      var n = Math.round(ln * 0.6 * (0.1 + Math.pow(r(), 1.2) * 0.45));
      var rural = /^Rancherías|Periferia|Paraíso/.test(s.nombre);
      var centros = /^Cabecera/.test(s.nombre) ? null : rural ? [punto(s), punto(s), punto(s)] : [[s.lat, s.lng]];
      var gente = [];
      for (var i = 0; i < n; i++) {
        var mujer = r() < 0.56, p = punto(s, centros), x = r();
        gente.push({
          id: nuevoId('p'), nombre: elegir(mujer ? C.NOMBRES_M : C.NOMBRES_H), ap1: elegir(C.APELLIDOS), ap2: elegir(C.APELLIDOS),
          sexo: mujer ? 'M' : 'H', edad: 18 + Math.floor(Math.pow(r(), 1.3) * 62), seccion: s.id,
          tel: r() < 0.7 ? '96' + String(Math.floor(r() * 1e8)).padStart(8, '0') : '', ine: r() < 0.64,
          dom: rural && r() < 0.4 ? 'Domicilio conocido' : elegir(C.CALLES) + ' ' + (1 + Math.floor(r() * 240)),
          ocu: elegir(mujer ? C.OCUPACIONES_M : C.OCUPACIONES_H), aviso: r() < 0.93,
          rol: x < 0.03 ? 'lider' : x < 0.14 ? 'promotor' : 'simpatizante',
          grupo: null, lat: p[0], lng: p[1], alta: fechaAlta(), por: capturista()
        });
      }
      // Quién invitó a quién: un promotor o líder de la sección que se registró antes.
      gente.sort(function (a, b) { return a.alta - b.alta; });
      var promotores = [];
      gente.forEach(function (p) {
        var invitada = r() < 0.6, x = r();
        if (promotores.length && invitada) p.invito = promotores[Math.floor(x * promotores.length)].id;
        if (p.rol !== 'simpatizante') promotores.push(p);
        var total = Math.min(8, 1 + Math.floor((hoy - p.alta) / DIA / 10));
        p.reu = [Math.round(total * (0.3 + r() * 0.7)), total];
        db.personas.push(p);
      });

      // Grupos de la sección, con sus integrantes.
      var ng = Math.max(1, Math.round(n * 0.66 / 28));
      // Baraja de pasos fijos. Con sort(al azar) cada navegador gasta distinta cantidad de números y las cifras cambian.
      var tipos = C.TIPOS_GRUPO.slice(), suyos = [], cuenta = {};
      for (var b = tipos.length - 1; b > 0; b--) { var c = Math.floor(r() * (b + 1)), paso = tipos[b]; tipos[b] = tipos[c]; tipos[c] = paso; }
      for (var g = 0; g < ng; g++) {
        var gr = { id: nuevoId('g'), nombre: tipos[g % tipos.length] + ' ' + corto(s) + (g >= tipos.length ? ' 2' : ''),
          seccion: s.id, meta: elegir([25, 30, 35, 40]), responsable: null, creado: hoy, por: capturista() };
        db.grupos.push(gr); suyos.push(gr); cuenta[gr.id] = 0;
      }
      gente.forEach(function (p) {
        if (r() >= 0.68) return;
        // «Mujeres», «Jóvenes» y «Adultos mayores» solo llevan gente que corresponde; como hay menos de ellos, se les prefiere.
        var libres = [];
        suyos.forEach(function (x) {
          if (cuenta[x.id] >= x.meta * 1.05 || !cabe(x, p)) return;
          for (var v = /^(Mujeres|Artesanas)/.test(x.nombre) ? 2 : /^(Jóvenes|Adultos)/.test(x.nombre) ? 5 : 1; v > 0; v--) libres.push(x);
        });
        if (!libres.length) return;
        var gr = elegir(libres); p.grupo = gr.id; cuenta[gr.id]++;
      });
    });
    var porGrupo = {};
    db.personas.forEach(function (p) { if (p.grupo) (porGrupo[p.grupo] = porGrupo[p.grupo] || []).push(p); });
    db.grupos.forEach(function (g) {
      var miembros = (porGrupo[g.id] || []).sort(function (a, b) { return a.alta - b.alta; });
      g.creado = miembros.length ? miembros[0].alta - DIA : hoy - 40 * DIA;
      g.responsable = miembros.length ? miembros[0].id : null;
      g.por = miembros.length ? miembros[0].por : g.por;
      db.movs.push({ id: nuevoId('m'), tipo: 'grupo', fecha: g.creado, por: g.por, grupo: g.id, seccion: g.seccion });
    });

    // Movimientos: altas, cambios de grupo y bajas.
    var gruposSec = {};
    db.grupos.forEach(function (g) { (gruposSec[g.seccion] = gruposSec[g.seccion] || []).push(g); });
    db.personas.forEach(function (p) {
      if (!p.grupo) {
        db.movs.push({ id: nuevoId('m'), tipo: 'registro', fecha: p.alta, por: p.por, persona: p.id, seccion: p.seccion });
        return;
      }
      var x = r(), otros = gruposSec[p.seccion].filter(function (g) { return g.id !== p.grupo && cabe(g, p); });
      if (x < 0.07 && otros.length) {
        var antes = elegir(otros), cuando = antesDeHoy(p.alta + Math.floor(r() * 20 * DIA));
        db.movs.push({ id: nuevoId('m'), tipo: 'alta', fecha: p.alta, por: p.por, persona: p.id, grupo: antes.id, seccion: p.seccion });
        db.movs.push({ id: nuevoId('m'), tipo: 'cambio', fecha: cuando, por: capturista(), persona: p.id, de: antes.id, grupo: p.grupo, seccion: p.seccion,
          nota: elegir(['Se cambió de domicilio', 'Prefiere al grupo de su colonia', 'Lo pidió su responsable', 'Mismo grupo que su familia']) });
      } else {
        db.movs.push({ id: nuevoId('m'), tipo: 'alta', fecha: p.alta, por: p.por, persona: p.id, grupo: p.grupo, seccion: p.seccion });
        if (x > 0.975 && p.id !== D.responsableDe(db, p)) {
          db.movs.push({ id: nuevoId('m'), tipo: 'baja', fecha: antesDeHoy(p.alta + Math.floor(r() * 25 * DIA)), por: capturista(),
            persona: p.id, grupo: p.grupo, seccion: p.seccion, nota: elegir(['Se fue a vivir fuera', 'Ya no quiso participar', 'Duplicado en otro grupo']) });
          p.grupo = null;
        }
      }
    });

    // Apoyos entregados, pendientes y rechazados.
    var pesosTipo = { despensa: 30, lamina: 18, cemento: 14, tinaco: 6, escolar: 12, fertilizante: 14, medicamento: 7, silla: 1 };
    var bolsa = []; Object.keys(pesosTipo).forEach(function (k) { for (var i = 0; i < pesosTipo[k]; i++) bolsa.push(k); });
    var conGrupo = db.personas.filter(function (p) { return p.grupo; });
    for (var a = 0; a < 560; a++) {
      var k = elegir(bolsa), t = db.tipos.filter(function (x) { return x.id === k; })[0];
      var p = r() < 0.8 ? elegir(conGrupo) : elegir(db.personas);
      var cant = 1 + Math.floor(r() * t.max);
      var estado = a < 520 ? 'entregado' : a < 544 ? 'pendiente' : 'rechazado';
      var fecha = estado === 'pendiente' ? hoy - Math.floor(r() * 6 * DIA) : Math.max(p.alta + DIA, hoy - Math.floor(r() * 55 * DIA));
      fecha = antesDeHoy(fecha);
      if (estado === 'entregado' && t.existencia < cant) continue;
      if (estado === 'entregado') t.existencia -= cant;
      var quien = capturista();
      if (estado === 'pendiente' && quien === 'admin') quien = 'capturista';  // los pedidos los hacen capturistas
      var ap = { id: nuevoId('a'), persona: p.id, tipo: t.id, cantidad: cant, estado: estado, fecha: fecha, por: quien,
        folio: 'VC-' + String(1000 + a), nota: '' };
      db.apoyos.push(ap);
      db.movs.push({ id: nuevoId('m'), tipo: estado === 'entregado' ? 'apoyo' : estado === 'pendiente' ? 'solicitud' : 'rechazo',
        fecha: fecha, por: estado === 'pendiente' ? ap.por : 'admin', persona: p.id, apoyo: ap.id, seccion: p.seccion });
    }
    db.sig = id + 1;
    D.completar(db, azar(SEMILLA + 7));  // cargos de cada grupo y camino de las solicitudes (js/red.js)
    return db;
  }

  // ¿Esta persona corresponde al grupo, por su nombre? Solo para armar el ejemplo.
  function cabe(g, p) {
    return /^(Mujeres|Artesanas)/.test(g.nombre) ? p.sexo === 'M' : /^Jóvenes/.test(g.nombre) ? p.edad < 30 : /^Adultos/.test(g.nombre) ? p.edad >= 60 : true;
  }

  // ---------- Almacén ----------
  var D = window.Datos = {
    USUARIOS: USUARIOS, DIA: DIA, dentroSeccion: dentroSeccion, junto: junto, corto: corto,
    db: null,
    cargar: function () {
      try { localStorage.removeItem('rt-carranza-v1'); D.db = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) { D.db = null; }
      if (!D.db || D.db.version !== VERSION) {  // datos de otra versión: se arman de nuevo y se respetan los ajustes
        var antes = D.db && D.db.ajustes; D.db = generar();
        // Imagen 3 (22-dic-2026): quien traía un color de fábrica (índigo o petróleo) pasa al guinda; otro color se respeta.
        if (antes && !/^(indigo|petroleo)$/.test(antes.color)) D.db.ajustes.color = antes.color;
        if (antes) { D.db.ajustes.marca = antes.marca; D.db.ajustes.metaPct = antes.metaPct || 60; }
        D.guardar();
      }
      var aj = D.db.ajustes;
      D.indexar();
      // Lugares 2 (21-dic-2026): las personas pasan de un punto al azar a uno junto a una calle.
      if (aj.lugares !== 2) { D.db.personas.forEach(junto); aj.lugares = 2; D.guardar(); }
      return D.db;
    },
    guardar: function () {
      try { localStorage.setItem(CLAVE, JSON.stringify(D.db)); } catch (e) { /* sin espacio: la demo sigue en memoria */ }
    },
    reiniciar: function () {
      var aj = D.db && D.db.ajustes;
      D.db = generar();
      if (aj) { D.db.ajustes.color = aj.color; D.db.ajustes.marca = aj.marca; D.db.ajustes.metaPct = aj.metaPct || 60; }
      D.indexar(); D.db.personas.forEach(junto); D.db.ajustes.lugares = 2; D.guardar();
    },
    indexar: function () {
      D.porId = {};
      ['personas', 'grupos', 'apoyos'].forEach(function (k) { D.db[k].forEach(function (x) { D.porId[x.id] = x; }); });
      D.seccion = {}; G.secciones.forEach(function (s) { D.seccion[s.id] = s; });
      D.tipo = {}; D.db.tipos.forEach(function (t) { D.tipo[t.id] = t; });
    },
    responsableDe: function (db, p) { var g = (db.grupos || []).filter(function (x) { return x.id === p.grupo; })[0]; return g && g.responsable; },
    nuevoId: function (p) { var n = D.db.sig++; return p + n.toString(36) + 'x'; },
    usuario: function (id) { return USUARIOS.filter(function (u) { return u.id === id; })[0] || { nombre: id }; },
    nombre: function (p) { return p ? p.nombre + ' ' + p.ap1 + ' ' + p.ap2 : '(sin nombre)'; },
    rol: function (p) { var r = C.ROLES[p.rol || 'simpatizante']; return r[p.sexo === 'M' ? 0 : 1]; },
    integrantes: function (gid) { return D.db.personas.filter(function (p) { return p.grupo === gid; }); },
    mov: function (m) { m.id = D.nuevoId('m'); m.fecha = m.fecha || Date.now(); D.db.movs.unshift(m); return m; },
    // Meta de cada sección: un porcentaje (60 % de fábrica) de su lista nominal.
    metaPct: function () { return D.db.ajustes.metaPct || 60; },
    metaSeccion: function (id) { return Math.round(D.db.ln[id] * D.metaPct() / 100); },
    listaTotal: function () { return G.secciones.reduce(function (a, s) { return a + D.db.ln[s.id]; }, 0); },
    metaTotal: function () { return G.secciones.reduce(function (a, s) { return a + D.metaSeccion(s.id); }, 0); },
    statsSeccion: function () {
      var st = {};
      G.secciones.forEach(function (s) {
        st[s.id] = { personas: 0, enGrupo: 0, grupos: 0, apoyos: 0, pendientes: 0, ln: D.db.ln[s.id], meta: D.metaSeccion(s.id) };
      });
      D.db.personas.forEach(function (p) { var x = st[p.seccion]; x.personas++; if (p.grupo) x.enGrupo++; });
      D.db.grupos.forEach(function (g) { st[g.seccion].grupos++; });
      D.db.apoyos.forEach(function (a) {
        var p = D.porId[a.persona]; if (!p) return;
        if (a.estado === 'entregado') st[p.seccion].apoyos++; else if (a.estado !== 'rechazado') st[p.seccion].pendientes++;
      });
      G.secciones.forEach(function (s) { var x = st[s.id]; x.avance = x.meta ? Math.round(x.personas * 100 / x.meta) : 0; });
      return st;
    }
  };
})();
