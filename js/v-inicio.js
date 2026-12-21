// Inicio: cifras del municipio (administrador) o del propio trabajo (capturista).
(function () {
  var D = window.Datos, G = window.GEO_CARRANZA;

  function kpi(ico_, titulo, valor, pie, clase) {
    return '<div class="kpi ' + (clase || '') + '"><span class="kpi-ico">' + ico(ico_) + '</span><div><small>' + titulo + '</small>' +
      '<strong>' + valor + '</strong><span class="kpi-pie">' + pie + '</span></div></div>';
  }
  function barras(filas, max, enlace) {
    return '<ul class="barras">' + filas.map(function (f) {
      return '<li' + (f.href ? ' class="con-enlace"' : '') + '>' + (f.href ? '<a href="' + f.href + '">' : '<div>') +
        '<span class="b-et">' + f.et + '</span><span class="b-pista"><span class="b-val" style="width:' + Math.max(2, Math.round(f.v * 100 / (max || 1))) + '%"></span></span>' +
        '<span class="b-num">' + f.txt + '</span>' + (f.href ? '</a>' : '</div>') + '</li>';
    }).join('') + '</ul>' + (enlace || '');
  }
  function anillo(p) {
    var r = 52, c = 2 * Math.PI * r, v = Math.min(100, p);
    return '<svg viewBox="0 0 120 120" class="anillo" role="img" aria-label="' + p + ' por ciento"><circle cx="60" cy="60" r="' + r + '" class="a-fondo"/>' +
      '<circle cx="60" cy="60" r="' + r + '" class="a-val" stroke-dasharray="' + (c * v / 100).toFixed(1) + ' ' + c.toFixed(1) + '"/>' +
      '<text x="60" y="58" class="a-num">' + p + '%</text><text x="60" y="78" class="a-txt">de la meta</text></svg>';
  }
  window.filaMov = function (m) {
    var A = window.App, p = D.porId[m.persona], g = D.porId[m.grupo], de = D.porId[m.de], a = D.porId[m.apoyo];
    var n = p ? '<b>' + A.esc(D.nombre(p)) + '</b>' : '', gn = function (x) { return x ? '<b>' + A.esc(x.nombre) + '</b>' : 'un grupo'; };
    var T = {
      grupo: ['folderPlus', 'Nuevo grupo ' + gn(g)],
      alta: ['userPlus', n + ' entró a ' + gn(g)],
      registro: ['user', n + ' quedó registrado'],
      responsable: ['shield', n + ' es la nueva persona responsable de ' + gn(g)],
      cambio: ['swap', n + ' pasó de ' + gn(de) + ' a ' + gn(g)],
      baja: ['userMinus', n + ' salió de ' + gn(g)],
      apoyo: ['gift', n + ' recibió ' + (a ? a.cantidad + ' × ' + A.esc(D.tipo[a.tipo].nombre) : 'un apoyo')],
      solicitud: ['clock', 'Se pidió ' + (a ? a.cantidad + ' × ' + A.esc(D.tipo[a.tipo].nombre) : 'un apoyo') + ' para ' + n],
      rechazo: ['ban', 'No se aprobó ' + (a ? A.esc(D.tipo[a.tipo].nombre) : 'un apoyo') + ' para ' + n]
    }[m.tipo] || ['activity', m.tipo];
    return '<li class="mov t-' + m.tipo + '"><span class="mov-ico">' + ico(T[0]) + '</span><div><p>' + T[1] + '</p>' +
      '<small>' + A.esc(D.usuario(m.por).nombre) + ' · Sección ' + (m.seccion || '') + ' · <time title="' + A.fecha(m.fecha, true) + '">' + A.hace(m.fecha) + '</time>' +
      (m.nota ? ' · «' + A.esc(m.nota) + '»' : '') + '</small></div></li>';
  };

  App.vistas.inicio = {
    render: function (el) {
      var A = window.App, yo = A.usuario, admin = A.esAdmin(), db = D.db, hoy = Date.now(), semana = new Date().setHours(0, 0, 0, 0) - 6 * D.DIA;
      var personas = admin ? db.personas : db.personas.filter(function (p) { return p.por === yo.id; });
      var enGrupo = personas.filter(function (p) { return p.grupo; }).length;
      var nuevas = personas.filter(function (p) { return p.alta > semana; }).length;
      var grupos = admin ? db.grupos : db.grupos.filter(function (g) { return g.por === yo.id; });
      var entregados = db.apoyos.filter(function (a) { return a.estado === 'entregado'; });
      var pendientes = db.apoyos.filter(function (a) { return a.estado === 'pendiente' && (admin || a.por === yo.id); });
      var hora = new Date().getHours(), saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
      var meta = admin ? db.ajustes.meta : Math.round(db.ajustes.meta / 4);
      A.sub(new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }));

      // Registros de los últimos 14 días.
      var dias = [];
      for (var i = 13; i >= 0; i--) {
        var d0 = new Date(); d0.setHours(0, 0, 0, 0); var ini = d0.getTime() - i * D.DIA, fin = ini + D.DIA;
        dias.push({ d: new Date(ini), n: personas.filter(function (p) { return p.alta >= ini && p.alta < fin; }).length });
      }
      var maxD = Math.max.apply(null, dias.map(function (x) { return x.n; }).concat([1]));

      var st = D.statsSeccion();
      var secs = G.secciones.map(function (s) { return { s: s, x: st[s.id] }; }).sort(function (a, b) { return b.x.enGrupo - a.x.enGrupo; });
      var porTipo = db.tipos.map(function (t) {
        return { t: t, n: entregados.filter(function (a) { return a.tipo === t.id; }).reduce(function (s, a) { return s + a.cantidad; }, 0) };
      }).sort(function (a, b) { return b.n - a.n; });
      var movs = db.movs.filter(function (m) { return admin || m.por === yo.id; }).slice(0, 7);

      el.innerHTML =
        '<section class="saludo"><div><h2>' + saludo + ', ' + A.esc(yo.nombre.split(' ')[0] === 'Demo' ? yo.nombre : yo.nombre) + '</h2>' +
        '<p>' + (admin ? 'Así va la organización en Venustiano Carranza.' : 'Este es su avance personal.') + '</p></div>' +
        '<div class="acciones-rapidas"><a class="btn btn-primario" href="#/personas?nueva=1">' + ico('userPlus') + 'Registrar persona</a>' +
        '<a class="btn btn-secundario" href="#/apoyos?nuevo=1">' + ico('gift') + (admin ? 'Entregar apoyo' : 'Pedir apoyo') + '</a></div></section>' +

        '<div class="kpis">' +
        kpi('users', admin ? 'Personas registradas' : 'Mis registros', A.num(personas.length), '+' + nuevas + ' en los últimos 7 días') +
        kpi('folderPlus', admin ? 'En algún grupo' : 'Mis personas en grupo', A.num(enGrupo), A.pct(enGrupo, personas.length) + '% del total') +
        kpi('target', admin ? 'Grupos activos' : 'Grupos que armé', A.num(grupos.length), admin ? 'en ' + G.secciones.length + ' secciones' : 'Total del municipio: ' + db.grupos.length) +
        kpi('gift', admin ? 'Apoyos entregados' : 'Apoyos en el municipio', A.num(entregados.length), pendientes.length + (admin ? ' por aprobar' : ' pedidos míos en espera'), pendientes.length ? 'con-alerta' : '') +
        '</div>' +

        '<div class="rejilla-2">' +
        '<article class="tarjeta meta"><h3>Meta de ' + (admin ? 'registro' : 'mis registros') + '</h3><div class="meta-cuerpo">' + anillo(A.pct(personas.length, meta)) +
        '<div><p class="grande">' + A.num(personas.length) + ' <small>de ' + A.num(meta) + '</small></p><p class="suave">' + (personas.length >= meta ? '¡Meta superada! Van ' + A.num(personas.length - meta) + ' personas de más.' :
        'Faltan ' + A.num(meta - personas.length) + ' personas. A este ritmo (' + Math.round(nuevas / 7 * 10) / 10 + ' por día) ' +
        (nuevas ? 'se alcanza en unas ' + Math.max(1, Math.ceil((meta - personas.length) / (nuevas / 7) / 7)) + ' semanas.' : 'falta empujar.')) + '</p>' +
        (admin ? '<a class="enlace" href="#/ajustes">Cambiar la meta' + ico('chevron') + '</a>' : '') + '</div></div></article>' +
        '<article class="tarjeta"><h3>Registros de los últimos 14 días</h3><div class="columnas" role="img" aria-label="Registros por día">' +
        dias.map(function (x) {
          return '<div class="col" title="' + x.n + ' el ' + A.fecha(x.d) + '"><span class="c-num">' + (x.n || '') + '</span><span class="c-val" style="height:' + Math.max(3, x.n * 100 / maxD) + '%"></span>' +
            '<span class="c-et">' + x.d.getDate() + '</span></div>';
        }).join('') + '</div></article></div>' +

        '<div class="rejilla-2">' +
        '<article class="tarjeta"><h3>Secciones con más gente en grupos</h3>' +
        barras(secs.slice(0, 8).map(function (o) {
          return { et: o.s.id + ' · ' + A.esc(o.s.nombre), v: o.x.enGrupo, txt: o.x.enGrupo + ' <small>de ' + o.x.personas + '</small>', href: '#/mapa?seccion=' + o.s.id };
        }), secs[0].x.enGrupo, '<a class="enlace" href="#/mapa">Ver todas en el mapa' + ico('chevron') + '</a>') + '</article>' +
        '<article class="tarjeta"><h3>Últimos movimientos</h3><ul class="movs compacto">' + (movs.map(window.filaMov).join('') || '<li class="vacio">Sin movimientos todavía.</li>') + '</ul>' +
        '<a class="enlace" href="#/movimientos">Ver todos los movimientos' + ico('chevron') + '</a></article></div>' +

        '<article class="tarjeta"><h3>Apoyos entregados por tipo</h3>' +
        barras(porTipo.map(function (o) {
          return { et: A.esc(o.t.nombre), v: o.n, txt: A.num(o.n) + ' <small>' + o.t.unidad + (o.n === 1 ? '' : 's') + '</small>' };
        }), porTipo[0].n, '<a class="enlace" href="#/apoyos">Ir a apoyos' + ico('chevron') + '</a>') + '</article>';
    }
  };
})();
