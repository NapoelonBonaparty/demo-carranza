// Inicio: tablero de arriba (ver tablero.js), registros por día, movimientos, avance de cada sección contra su meta y apoyos.
(function () {
  var D = window.Datos, G = window.GEO_CARRANZA;
  var detener = null, orden = 'avance';

  function barras(filas, max, enlace) {
    return '<ul class="barras">' + filas.map(function (f) {
      return '<li' + (f.href ? ' class="con-enlace"' : '') + '>' + (f.href ? '<a href="' + f.href + '">' : '<div>') +
        '<span class="b-et">' + f.et + '</span><span class="b-pista"><span class="b-val" style="width:' + Math.max(2, Math.round(f.v * 100 / (max || 1))) + '%"></span></span>' +
        '<span class="b-num">' + f.txt + '</span>' + (f.href ? '</a>' : '</div>') + '</li>';
    }).join('') + '</ul>' + (enlace || '');
  }
  window.filaMov = function (m) {
    var A = window.App, p = D.porId[m.persona], g = D.porId[m.grupo], de = D.porId[m.de], a = D.porId[m.apoyo];
    var n = p ? '<b>' + A.esc(D.nombre(p)) + '</b>' : '', gn = function (x) { return x ? '<b>' + A.esc(x.nombre) + '</b>' : 'un grupo'; };
    var T = {
      grupo: ['folderPlus', 'Nuevo grupo ' + gn(g)],
      alta: ['userPlus', n + ' entró a ' + gn(g)],
      registro: ['user', n + ' quedó registrado'],
      responsable: ['shield', n + ' es la nueva persona responsable de ' + gn(g)],
      suplente: ['shield', n + ' es suplente de ' + gn(g)],
      enlace: ['target', n + ' es enlace de la sección'],
      datos: ['sliders', 'Se actualizaron los datos de ' + gn(g)],
      cambio: ['swap', n + ' pasó de ' + gn(de) + ' a ' + gn(g)],
      baja: ['userMinus', n + ' salió de ' + gn(g)],
      apoyo: ['gift', n + ' recibió ' + (a ? a.cantidad + ' × ' + A.esc(D.tipo[a.tipo].nombre) : 'un apoyo')],
      solicitud: ['clock', 'Se pidió ' + (a ? a.cantidad + ' × ' + A.esc(D.tipo[a.tipo].nombre) : 'un apoyo') + ' para ' + n],
      turno: ['swap', (a ? a.cantidad + ' × ' + A.esc(D.tipo[a.tipo].nombre) : 'Un apoyo') + ' para ' + n + ': se turnó ' + (a && a.dep ? A.esc(D.aOficina(a.dep)) : 'a la oficina')],
      rechazo: ['ban', 'No procedió ' + (a ? A.esc(D.tipo[a.tipo].nombre) : 'un apoyo') + ' para ' + n]
    }[m.tipo] || ['activity', m.tipo];
    return '<li class="mov t-' + m.tipo + '"><span class="mov-ico">' + ico(T[0]) + '</span><div><p>' + T[1] + '</p>' +
      '<small>' + A.esc(D.usuario(m.por).nombre) + ' · Sección ' + (m.seccion || '') + ' · <time title="' + A.fecha(m.fecha, true) + '">' + A.hace(m.fecha) + '</time>' +
      (m.nota ? ' · «' + A.esc(m.nota) + '»' : '') + '</small></div></li>';
  };

  // Lo que pidieron: cada sección con su lista nominal, su meta y cuánto lleva.
  function filasAvance(st) {
    var A = App, lista = G.secciones.slice();
    if (orden === 'avance') lista.sort(function (a, b) { return st[b.id].avance - st[a.id].avance; });
    return lista.map(function (s) {
      var x = st[s.id];
      return '<tr data-sec="' + s.id + '" tabindex="0"><td><b>' + s.id + '</b> ' + A.esc(s.nombre) + '<small class="solo-cel">' + A.num(x.personas) + ' de ' + A.num(x.meta) + '</small></td><td class="num ocultar-cel">' + A.num(x.ln) + '</td>' +
        '<td class="num ocultar-cel">' + A.num(x.meta) + '</td><td class="num ocultar-cel">' + A.num(x.personas) + '</td>' +
        '<td><span class="av"><span class="barra-av"><span style="width:' + Math.min(100, x.avance) + '%"></span></span><b>' + x.avance + ' %</b></span></td></tr>';
    }).join('');
  }

  App.vistas.inicio = {
    render: function (el) {
      var A = window.App, yo = A.usuario, admin = A.esAdmin(), db = D.db, semana = new Date().setHours(0, 0, 0, 0) - 6 * D.DIA;
      var personas = admin ? db.personas : db.personas.filter(function (p) { return p.por === yo.id; });
      var grupos = admin ? db.grupos : db.grupos.filter(function (g) { return g.por === yo.id; });
      var entregados = db.apoyos.filter(function (a) { return a.estado === 'entregado'; });
      var pendientes = db.apoyos.filter(function (a) { return a.estado === 'pendiente' && (admin || a.por === yo.id); });
      var hora = new Date().getHours(), st = D.statsSeccion(), metaTot = D.metaTotal();
      var movs = db.movs.filter(function (m) { return admin || m.por === yo.id; });
      A.sub(new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }));

      // Registros de los últimos 14 días.
      var dias = [];
      for (var i = 13; i >= 0; i--) {
        var d0 = new Date(); d0.setHours(0, 0, 0, 0); var ini = d0.getTime() - i * D.DIA, fin = ini + D.DIA;
        dias.push({ d: new Date(ini), n: personas.filter(function (p) { return p.alta >= ini && p.alta < fin; }).length });
      }
      var maxD = Math.max.apply(null, dias.map(function (x) { return x.n; }).concat([1]));
      var mejorDia = dias.reduce(function (a, b) { return b.n > a.n ? b : a; }), suma = dias.reduce(function (t, x) { return t + x.n; }, 0);
      var porTipo = db.tipos.map(function (t) {
        return { t: t, n: entregados.filter(function (a) { return a.tipo === t.id; }).reduce(function (s, a) { return s + a.cantidad; }, 0) };
      }).sort(function (a, b) { return b.n - a.n; });
      var mejor = G.secciones.map(function (s) { return { s: s, x: st[s.id] }; }).sort(function (a, b) { return b.x.avance - a.x.avance; })[0];
      var tot = { ln: D.listaTotal(), meta: metaTot, personas: db.personas.length };

      el.innerHTML = A.tablero({
        admin: admin, nombre: yo.nombre, saludo: hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches',
        personas: personas.length, nuevas: personas.filter(function (p) { return p.alta > semana; }).length,
        meta: admin ? metaTot : Math.round(metaTot / 4), lista: tot.ln, enGrupo: personas.filter(function (p) { return p.grupo; }).length,
        grupos: grupos.length, entregados: entregados.length, pendientes: pendientes.length, st: st, mejor: mejor }) +

        '<div class="rejilla-2">' +
        '<article class="tarjeta t-registros"><h3>Registros de los últimos 14 días</h3><p class="bajada">' + A.num(suma) + ' en total' +
        (mejorDia.n ? '. El mejor día fue el ' + mejorDia.d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric' }) + ', con ' + mejorDia.n : '') + '.</p><div class="columnas" role="img" aria-label="Registros por día">' +
        dias.map(function (x, i) {
          return '<div class="col' + (x === mejorDia && x.n ? ' mejor' : '') + '" title="' + x.n + ' el ' + A.fecha(x.d) + '"><span class="c-area"><span class="c-val" style="height:' + (x.n * 100 / maxD).toFixed(1) + '%;animation-delay:' + (i * 0.03).toFixed(2) + 's"><span class="c-num">' + (x.n || '') + '</span></span></span>' +
            '<span class="c-et">' + x.d.getDate() + '</span></div>';
        }).join('') + '</div></article>' +
        '<article class="tarjeta"><h3>Últimos movimientos</h3><ul class="movs compacto">' + (movs.slice(0, 5).map(window.filaMov).join('') || '<li class="vacio">Sin movimientos todavía.</li>') + '</ul>' +
        '<a class="enlace" href="#/movimientos">Ver todos los movimientos' + ico('chevron') + '</a></article></div>' +

        '<article class="tarjeta avance-sec"><div class="t-cab"><div><h3>Avance por sección</h3><p class="suave">La meta de cada sección es el ' + D.metaPct() +
        ' % de su lista nominal (cifras de ejemplo).' + (admin ? ' <a href="#/ajustes">Cambiar el porcentaje</a>' : '') + '</p></div>' +
        '<div class="segmentos" role="group" aria-label="Ordenar"><button data-orden="avance" aria-pressed="' + (orden === 'avance') + '">Por avance</button>' +
        '<button data-orden="numero" aria-pressed="' + (orden === 'numero') + '">Por número</button></div></div>' +
        '<div class="tabla-caja"><table class="tabla tabla-avance"><thead><tr><th>Sección</th><th class="num ocultar-cel">Lista nominal</th><th class="num ocultar-cel">Meta</th><th class="num ocultar-cel">Registradas</th><th>Avance</th></tr></thead>' +
        '<tbody>' + filasAvance(st) + '</tbody><tfoot><tr><td>Municipio<small class="solo-cel">' + A.num(tot.personas) + ' de ' + A.num(tot.meta) + '</small></td><td class="num ocultar-cel">' + A.num(tot.ln) + '</td><td class="num ocultar-cel">' + A.num(tot.meta) + '</td>' +
        '<td class="num ocultar-cel">' + A.num(tot.personas) + '</td><td><span class="av"><span class="barra-av"><span style="width:' + Math.min(100, A.pct(tot.personas, tot.meta)) + '%"></span></span><b>' + A.pct(tot.personas, tot.meta) + ' %</b></span></td></tr></tfoot></table></div></article>' +

        '<article class="tarjeta"><h3>Apoyos que ya llegaron, por tipo</h3>' +
        barras(porTipo.map(function (o) {
          return { et: A.esc(o.t.nombre), v: o.n, txt: A.num(o.n) + ' <small>' + o.t.unidad + (o.n === 1 ? '' : 's') + '</small>' };
        }), porTipo[0].n, '<a class="enlace" href="#/apoyos">Ir a apoyos' + ico('chevron') + '</a>') + '</article>';

      detener = A.animarTablero(el, movs.slice(0, 8), !A.conservar);
      el.querySelector('.tb-mapa').addEventListener('click', function (e) {
        var s = e.target.closest('[data-sec]'); A.ir('#/mapa' + (s ? '?seccion=' + s.dataset.sec : ''));
      });
      var cuerpo = el.querySelector('.tabla-avance tbody'), irA = function (e) {
        var tr = e.target.closest('tr[data-sec]'); if (tr && (e.type === 'click' || e.key === 'Enter')) A.ir('#/mapa?seccion=' + tr.dataset.sec);
      };
      cuerpo.addEventListener('click', irA); cuerpo.addEventListener('keydown', irA);
      el.querySelector('.avance-sec .segmentos').addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        orden = b.dataset.orden; cuerpo.innerHTML = filasAvance(st);
        b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    },
    salir: function () { if (detener) detener(); detener = null; }
  };
})();
