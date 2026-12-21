// Datos de la demo: se inventan una vez (siempre los mismos, con semilla fija) y se guardan en este navegador.
// No hay base de datos: todo vive en localStorage y «Reiniciar demo» lo vuelve a armar.
(function () {
  var G = window.GEO_CARRANZA;
  var CLAVE = 'rt-carranza-v1';
  var DIA = 86400000;

  var USUARIOS = [
    { id: 'admin', nombre: 'Demo Administrador', rol: 'admin', usuario: 'demo.admin' },
    { id: 'capturista', nombre: 'Demo Capturista', rol: 'capturista', usuario: 'demo.capturista' },
    { id: 'u3', nombre: 'Rosa Gómez', rol: 'capturista' },
    { id: 'u4', nombre: 'Miguel Ángel Díaz', rol: 'capturista' },
    { id: 'u5', nombre: 'Lucía Morales', rol: 'capturista' }
  ];
  var TIPOS_APOYO = [
    { id: 'despensa', nombre: 'Despensa', unidad: 'pieza', existencia: 420, max: 1 },
    { id: 'lamina', nombre: 'Lámina galvanizada', unidad: 'pieza', existencia: 320, max: 10 },
    { id: 'cemento', nombre: 'Bulto de cemento', unidad: 'bulto', existencia: 260, max: 6 },
    { id: 'tinaco', nombre: 'Tinaco 1,100 L', unidad: 'pieza', existencia: 45, max: 1 },
    { id: 'escolar', nombre: 'Paquete escolar', unidad: 'paquete', existencia: 160, max: 3 },
    { id: 'fertilizante', nombre: 'Fertilizante', unidad: 'bulto', existencia: 210, max: 4 },
    { id: 'medicamento', nombre: 'Medicamento', unidad: 'receta', existencia: 90, max: 1 },
    { id: 'silla', nombre: 'Silla de ruedas', unidad: 'pieza', existencia: 8, max: 1 }
  ];
  var NOMBRES_M = ['María', 'Guadalupe', 'Rosa', 'Margarita', 'Carmen', 'Josefina', 'Ana', 'Elena', 'Martha', 'Verónica',
    'Fernanda', 'Yesenia', 'Rubí', 'Petrona', 'Candelaria', 'Hermelinda', 'Leticia', 'Sandra', 'Claudia', 'Patricia',
    'Juana', 'Esperanza', 'Isabel', 'Karla', 'Diana', 'Araceli', 'Noemí', 'Alicia', 'Teresa', 'Gabriela'];
  var NOMBRES_H = ['José', 'Juan', 'Pedro', 'Manuel', 'Francisco', 'Antonio', 'Luis', 'Miguel', 'Jorge', 'Carlos',
    'Alejandro', 'Andrés', 'Domingo', 'Sebastián', 'Abelardo', 'Eliseo', 'Reynaldo', 'Gilberto', 'Isidro', 'Ramiro',
    'Arturo', 'Rubén', 'Héctor', 'Javier', 'Óscar', 'Mario', 'Rafael', 'Ernesto', 'Fernando', 'Roberto'];
  var APELLIDOS = ['Gómez', 'López', 'Pérez', 'Hernández', 'Díaz', 'Méndez', 'Ruiz', 'Velasco', 'Santiago', 'Jiménez',
    'Morales', 'Vázquez', 'Cruz', 'Gutiérrez', 'Ramírez', 'Aguilar', 'Moreno', 'Cancino', 'Albores', 'Coutiño',
    'Trujillo', 'Castellanos', 'Solís', 'Espinosa', 'Zúñiga', 'Toledo', 'Grajales', 'Velázquez', 'Hidalgo',
    'Domínguez', 'Penagos', 'Culebro', 'Sánchez', 'Nájera', 'Roblero', 'Escobar', 'Ozuna', 'Mendoza'];
  var TIPOS_GRUPO = ['Comité vecinal', 'Mujeres de', 'Jóvenes de', 'Productores de', 'Red vecinal', 'Adultos mayores de', 'Comerciantes de'];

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
  function corto(s) {
    return s.nombre.replace('Cabecera ', 'Carranza ').replace('Periferia de la cabecera', 'Periferia Carranza')
      .replace('San Francisco (El Calvito)', 'El Calvito').replace('San Francisco Pujiltic', 'Pujiltic');
  }

  function generar() {
    var r = azar(2027);
    var hoy = Date.now();
    var elegir = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    var normal = function () { return Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r()); };
    var id = 0, nuevoId = function (p) { return p + (++id).toString(36); };
    var db = { version: 1, creado: new Date(hoy).toISOString(), personas: [], grupos: [], apoyos: [], movs: [],
      tipos: JSON.parse(JSON.stringify(TIPOS_APOYO)),
      ajustes: { marca: 'Red Territorial', color: 'indigo', meta: 1500 } };

    function peso(s) {
      if (/^Cabecera/.test(s.nombre)) return 3.2;
      if (/Periferia/.test(s.nombre)) return 1;
      if (/Pujiltic/.test(s.nombre)) return 2.8;
      if (/^Rancherías/.test(s.nombre)) return 0.4;
      if (/Paraíso/.test(s.nombre)) return 0.6;
      return 1.3;
    }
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
    function antesDeHoy(t) { return t < hoy - 1800000 ? t : hoy - Math.floor((0.5 + r() * 40) * 3600000); }
    function fechaAlta() {  // en horario de trabajo: de 8 de la mañana a 7 de la noche
      var d = new Date(hoy - Math.floor(Math.pow(r(), 1.6) * 75 * DIA));
      d.setHours(8 + Math.floor(r() * 11), Math.floor(r() * 60), 0, 0);
      return d.getTime() > hoy ? d.getTime() - DIA : d.getTime();
    }

    // Personas por sección, según su tamaño.
    var total = 780, suma = G.secciones.reduce(function (a, s) { return a + peso(s); }, 0);
    G.secciones.forEach(function (s) {
      var n = Math.round(total * peso(s) / suma);
      var centros = /^Cabecera/.test(s.nombre) ? null : /^Rancherías|Periferia/.test(s.nombre)
        ? [punto(s), punto(s), punto(s)] : [[s.lat, s.lng]];
      for (var i = 0; i < n; i++) {
        var mujer = r() < 0.56;
        var p = punto(s, centros);
        db.personas.push({
          id: nuevoId('p'), nombre: elegir(mujer ? NOMBRES_M : NOMBRES_H), ap1: elegir(APELLIDOS), ap2: elegir(APELLIDOS),
          sexo: mujer ? 'M' : 'H', edad: 18 + Math.floor(Math.pow(r(), 1.3) * 62), seccion: s.id,
          tel: r() < 0.7 ? '96' + String(Math.floor(r() * 1e8)).padStart(8, '0') : '', ine: r() < 0.64,
          grupo: null, lat: p[0], lng: p[1], alta: fechaAlta(), por: capturista()
        });
      }
    });

    // Grupos: de 1 a 4 por sección, con sus integrantes.
    G.secciones.forEach(function (s) {
      var gente = db.personas.filter(function (p) { return p.seccion === s.id; });
      var ng = Math.max(1, Math.min(4, Math.round(peso(s) * 1.1)));
      var tipos = TIPOS_GRUPO.slice().sort(function () { return r() - 0.5; });
      for (var g = 0; g < ng; g++) {
        var meta = elegir([20, 25, 30, 35]);
        db.grupos.push({ id: nuevoId('g'), nombre: tipos[g] + (tipos[g] === 'Comité vecinal' || tipos[g] === 'Red vecinal' ? ' ' : ' ') + corto(s),
          seccion: s.id, meta: meta, responsable: null, creado: hoy, por: capturista() });
      }
      var suyos = db.grupos.filter(function (x) { return x.seccion === s.id; });
      gente.forEach(function (p) {
        if (r() < 0.64) {
          var g = elegir(suyos);
          if (db.personas.filter(function (q) { return q.grupo === g.id; }).length < g.meta * 1.05) p.grupo = g.id;
        }
      });
    });
    db.grupos.forEach(function (g) {
      var miembros = db.personas.filter(function (p) { return p.grupo === g.id; }).sort(function (a, b) { return a.alta - b.alta; });
      g.creado = miembros.length ? miembros[0].alta - DIA : hoy - 40 * DIA;
      g.responsable = miembros.length ? miembros[0].id : null;
      g.por = miembros.length ? miembros[0].por : g.por;
      db.movs.push({ id: nuevoId('m'), tipo: 'grupo', fecha: g.creado, por: g.por, grupo: g.id, seccion: g.seccion });
    });

    // Movimientos: altas, cambios de grupo y bajas.
    db.personas.forEach(function (p) {
      if (!p.grupo) {
        db.movs.push({ id: nuevoId('m'), tipo: 'registro', fecha: p.alta, por: p.por, persona: p.id, seccion: p.seccion });
        return;
      }
      var x = r(), otros = db.grupos.filter(function (g) { return g.seccion === p.seccion && g.id !== p.grupo; });
      if (x < 0.07 && otros.length) {
        var antes = elegir(otros), cuando = antesDeHoy(p.alta + Math.floor(r() * 20 * DIA));
        db.movs.push({ id: nuevoId('m'), tipo: 'alta', fecha: p.alta, por: p.por, persona: p.id, grupo: antes.id, seccion: p.seccion });
        db.movs.push({ id: nuevoId('m'), tipo: 'cambio', fecha: cuando, por: capturista(), persona: p.id, de: antes.id, grupo: p.grupo, seccion: p.seccion,
          nota: elegir(['Se cambió de domicilio', 'Prefiere al grupo de su colonia', 'Lo pidió su responsable', 'Mismo grupo que su familia']) });
      } else {
        db.movs.push({ id: nuevoId('m'), tipo: 'alta', fecha: p.alta, por: p.por, persona: p.id, grupo: p.grupo, seccion: p.seccion });
        if (x > 0.965) {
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
    for (var a = 0; a < 200; a++) {
      var k = elegir(bolsa), t = db.tipos.filter(function (x) { return x.id === k; })[0];
      var p = r() < 0.8 ? elegir(conGrupo) : elegir(db.personas);
      var cant = 1 + Math.floor(r() * t.max);
      var estado = a < 172 ? 'entregado' : a < 192 ? 'pendiente' : 'rechazado';
      var fecha = estado === 'pendiente' ? hoy - Math.floor(r() * 6 * DIA) : Math.max(p.alta + DIA, hoy - Math.floor(Math.pow(r(), 1.3) * 55 * DIA));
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
    db.movs.sort(function (a, b) { return b.fecha - a.fecha; });
    return db;
  }

  // ---------- Almacén ----------
  var D = window.Datos = {
    USUARIOS: USUARIOS, DIA: DIA, dentroSeccion: dentroSeccion, caja: caja, corto: corto,
    db: null,
    cargar: function () {
      try { D.db = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) { D.db = null; }
      if (!D.db || D.db.version !== 1) { D.db = generar(); D.guardar(); }
      D.indexar();
      return D.db;
    },
    guardar: function () {
      try { localStorage.setItem(CLAVE, JSON.stringify(D.db)); } catch (e) { /* sin espacio: la demo sigue en memoria */ }
    },
    reiniciar: function () {
      var aj = D.db && D.db.ajustes;
      D.db = generar();
      if (aj) { D.db.ajustes.color = aj.color; D.db.ajustes.marca = aj.marca; }
      D.guardar(); D.indexar();
    },
    indexar: function () {
      D.porId = {};
      ['personas', 'grupos', 'apoyos'].forEach(function (k) { D.db[k].forEach(function (x) { D.porId[x.id] = x; }); });
      D.seccion = {}; G.secciones.forEach(function (s) { D.seccion[s.id] = s; });
      D.tipo = {}; D.db.tipos.forEach(function (t) { D.tipo[t.id] = t; });
    },
    nuevoId: function (p) { var n = D.db.sig++; return p + n.toString(36) + 'x'; },
    usuario: function (id) { return USUARIOS.filter(function (u) { return u.id === id; })[0] || { nombre: id }; },
    nombre: function (p) { return p ? p.nombre + ' ' + p.ap1 + ' ' + p.ap2 : '(sin nombre)'; },
    integrantes: function (gid) { return D.db.personas.filter(function (p) { return p.grupo === gid; }); },
    mov: function (m) { m.id = D.nuevoId('m'); m.fecha = m.fecha || Date.now(); D.db.movs.unshift(m); return m; },
    statsSeccion: function () {
      var st = {};
      G.secciones.forEach(function (s) { st[s.id] = { personas: 0, enGrupo: 0, grupos: 0, apoyos: 0, pendientes: 0 }; });
      D.db.personas.forEach(function (p) { var x = st[p.seccion]; x.personas++; if (p.grupo) x.enGrupo++; });
      D.db.grupos.forEach(function (g) { st[g.seccion].grupos++; });
      D.db.apoyos.forEach(function (a) {
        var p = D.porId[a.persona]; if (!p) return;
        if (a.estado === 'entregado') st[p.seccion].apoyos++; else if (a.estado === 'pendiente') st[p.seccion].pendientes++;
      });
      return st;
    }
  };
})();
