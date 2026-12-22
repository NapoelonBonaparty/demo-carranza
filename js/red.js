// Lo que completa a los datos inventados: quién lleva cada grupo, dónde se reúne y el camino de cada solicitud de apoyo
// (se pide → se turna a una oficina → se entrega o no procede). También las cuentas que usan Grupos y Apoyos.
(function () {
  var D = window.Datos, DIA = D.DIA;

  D.ESTADOS = { pendiente: 'Por revisar', turnado: 'En trámite', entregado: 'Entregado', rechazado: 'No procedió' };
  // «al DIF municipal», «a Obras Públicas»: la oficina con su artículo.
  D.aOficina = function (o) { return (/^(DIF|Centro)/.test(o) ? 'al ' : 'a ') + o; };
  D.OFICINAS = ['DIF municipal', 'Obras Públicas', 'Desarrollo Social', 'Fomento Agropecuario', 'Educación municipal', 'Agua potable', 'Centro de salud'];
  D.NO_PROCEDE = ['Ya lo tiene por otro programa', 'Faltó el comprobante de domicilio', 'Es la misma solicitud que otra', 'La oficina ya no tiene cupo'];

  var MOTIVOS = {
    despensa: ['Se quedó sin trabajo este mes', 'Son siete en la casa', 'Vive sin familia cerca'],
    lamina: ['El viento le levantó el techo', 'Se le gotea la cocina', 'Está techando un cuarto'],
    cemento: ['Va a echar piso firme', 'Se le cuarteó una pared', 'Quiere cerrar su baño'],
    tinaco: ['Les llega el agua cada tercer día', 'Se le rompió el que tenía'],
    escolar: ['Tiene tres hijos en la primaria', 'Su hija entra a la secundaria'],
    fertilizante: ['Siembra dos hectáreas de maíz', 'No alcanzó en la entrega pasada'],
    medicamento: ['No lo hay en la clínica', 'Trae la receta del centro de salud'],
    silla: ['Es para su papá, que ya no camina']
  };
  var LUGARES = ['en la casa ejidal', 'en el domo de la escuela', 'en el salón de la colonia', 'en la cancha', 'en casa de la persona responsable'];
  var DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], HORAS = ['4:00 p. m.', '5:00 p. m.', '6:00 p. m.', '7:00 p. m.'];

  // Usa su propia semilla para no mover las cifras que ya salen de datos.js, y no gasta números «solo si» algo depende del reloj.
  D.completar = function (db, r) {
    var hoy = new Date(db.creado).getTime(), elegir = function (a) { return a[Math.floor(r() * a.length)]; };
    var persona = {}, porGrupo = {}, n = 0;
    db.personas.forEach(function (p) { persona[p.id] = p; if (p.grupo) (porGrupo[p.grupo] = porGrupo[p.grupo] || []).push(p); });

    db.enlaces = {};
    db.personas.forEach(function (p) {
      var ya = persona[db.enlaces[p.seccion]];
      if (p.rol === 'lider' && (!ya || p.alta < ya.alta)) db.enlaces[p.seccion] = p.id;
    });
    db.grupos.forEach(function (g) {
      var gente = (porGrupo[g.id] || []).filter(function (p) { return p.id !== g.responsable; }).sort(function (a, b) { return a.alta - b.alta; });
      var hay = r() < 0.84, cual = r();
      g.suplente = hay && gente.length ? gente[Math.floor(cual * Math.min(5, gente.length))].id : null;
      g.reune = elegir(DIAS) + ', ' + elegir(HORAS) + ', ' + elegir(LUGARES);
    });

    // Los trámites pasan en horario de oficina (de 9 a 5) y siempre en orden: se pide, se turna, se cierra.
    var oficina = function (t, z) {
      var d = new Date(t); d.setHours(9 + Math.floor(z * 8), Math.floor(z * 997) % 60, 0, 0);
      while (d.getTime() > hoy - 600000) d.setDate(d.getDate() - 1);
      return d.getTime();
    };
    var ordenar = function (a, alta, z1, z2, z3) {
      a.pedido = Math.max(alta + 1200000, oficina(a.pedido, z1));
      if (a.turno) a.turno = Math.max(a.pedido + 2400000, oficina(a.turno, z2));
      a.fecha = a.estado === 'pendiente' ? a.pedido : a.estado === 'turnado' ? a.turno : Math.max((a.turno || a.pedido) + 3600000, oficina(a.fecha, z3));
      a.fecha = Math.min(a.fecha, hoy - 60000); if (a.turno) a.turno = Math.min(a.turno, a.fecha); a.pedido = Math.min(a.pedido, a.turno || a.fecha);
    };
    var suMov = {}; db.movs.forEach(function (m) { if (m.apoyo) suMov[m.apoyo] = m; });

    // A lo ya entregado, pedido o rechazado se le pone cuándo se pidió, a quién se turnó y por qué.
    var tipo = {}; db.tipos.forEach(function (t) { tipo[t.id] = t; });
    db.apoyos.forEach(function (a) {
      var tardo = (3 + r() * 16) * DIA, vuelta = r(), motivo = elegir(MOTIVOS[a.tipo]), causa = elegir(D.NO_PROCEDE), z1 = r(), z2 = r(), z3 = r(), alta = persona[a.persona].alta;
      a.nota = motivo; a.dep = null; a.turno = null;
      a.pedido = a.estado === 'pendiente' ? a.fecha : Math.max(alta, a.fecha - tardo);
      if (a.estado === 'rechazado') a.motivo = causa;
      if (a.estado === 'entregado') { a.dep = tipo[a.tipo].dep; a.turno = Math.round(a.pedido + Math.max(0, a.fecha - a.pedido) * (0.1 + vuelta * 0.3)); }
      ordenar(a, alta, z1, z2, z3);
      if (suMov[a.id]) { suMov[a.id].fecha = a.fecha; if (a.motivo) suMov[a.id].nota = a.motivo; }
    });

    // Solicitudes que ya se turnaron y están en espera de la oficina.
    var claves = ['despensa', 'lamina', 'lamina', 'cemento', 'cemento', 'tinaco', 'escolar', 'fertilizante', 'fertilizante', 'medicamento', 'silla'];
    for (var i = 0; i < 38; i++) {
      var p = elegir(db.personas), k = elegir(claves), cant = 1 + Math.floor(r() * tipo[k].max), hace = (2 + r() * 19) * DIA, espera = 0.2 + r() * 1.6;
      var quien = elegir(['capturista', 'u3', 'u4', 'u5', 'capturista']), nota = elegir(MOTIVOS[k]);
      var ap = { id: 'at' + (++n) + 'y', persona: p.id, tipo: k, cantidad: cant, estado: 'turnado', por: quien, folio: 'VC-' + (1560 + i), nota: nota,
        pedido: Math.round(hoy - hace), turno: Math.round(hoy - hace + espera * DIA), dep: tipo[k].dep };
      ordenar(ap, p.alta, r(), r(), r()); db.apoyos.push(ap);
      db.movs.push({ id: 'ms' + n + 'y', tipo: 'solicitud', fecha: ap.pedido, por: quien, persona: p.id, apoyo: ap.id, seccion: p.seccion });
      db.movs.push({ id: 'mt' + n + 'y', tipo: 'turno', fecha: ap.turno, por: 'admin', persona: p.id, apoyo: ap.id, seccion: p.seccion });
    }
    db.movs.sort(function (a, b) { return b.fecha - a.fecha; });
  };

  D.folio = function () {
    return 'VC-' + (D.db.apoyos.reduce(function (m, a) { return Math.max(m, +a.folio.slice(3) || 0); }, 999) + 1);
  };

  // Personas con el mismo nombre completo en la misma sección: { id: [las otras] }. Puede ser la misma registrada dos veces.
  D.homonimos = function () {
    var por = {}, sale = {};
    D.db.personas.forEach(function (p) { var k = p.seccion + ' ' + App.sinAcentos(D.nombre(p)).trim(); (por[k] = por[k] || []).push(p); });
    Object.keys(por).forEach(function (k) {
      if (por[k].length > 1) por[k].forEach(function (p) { sale[p.id] = por[k].filter(function (q) { return q !== p; }); });
    });
    return sale;
  };

  // Cuándo entró cada quien al grupo en el que está hoy (los movimientos van del más nuevo al más viejo).
  D.entradas = function () {
    var f = {};
    D.db.movs.forEach(function (m) {
      var p = (m.tipo === 'alta' || m.tipo === 'cambio') && D.porId[m.persona];
      if (p && !f[p.id] && p.grupo === m.grupo) f[p.id] = m.fecha;
    });
    D.db.personas.forEach(function (p) { if (p.grupo && !f[p.id]) f[p.id] = p.alta; });
    return f;
  };

  // Una vuelta a los datos y sale todo lo que se dice de cada grupo.
  D.resumenGrupos = function () {
    var semana = Date.now() - 7 * DIA, entro = D.entradas(), iguales = D.homonimos(), x = {}, sale = D.db.grupos.map(function (g) {
      return x[g.id] = { g: g, gente: [], n: 0, nuevos: 0, sinIne: 0, repetidos: 0, abiertas: 0, entregados: 0, ultimo: g.creado };
    });
    D.db.personas.forEach(function (p) {
      var o = x[p.grupo]; if (!o) return;
      o.gente.push(p); o.n++;
      if (entro[p.id] > semana) o.nuevos++;
      if (!p.ine) o.sinIne++;
      if (iguales[p.id]) o.repetidos++;
    });
    D.db.apoyos.forEach(function (a) {
      var p = D.porId[a.persona], o = p && x[p.grupo]; if (!o) return;
      if (a.estado === 'entregado') o.entregados++; else if (a.estado !== 'rechazado') o.abiertas++;
    });
    D.db.movs.forEach(function (m) { [m.grupo, m.de].forEach(function (id) { if (x[id] && m.fecha > x[id].ultimo) x[id].ultimo = m.fecha; }); });
    sale.forEach(function (o) { o.pc = Math.round(o.n * 100 / o.g.meta); });
    return sale;
  };
})();
