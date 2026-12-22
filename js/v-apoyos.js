// Apoyos: el recorrido de las solicitudes (se piden → se turnan → se entregan), resumen, catálogo, por grupo y por sección.
(function () {
  var D = window.Datos, SEMANA = 7 * D.DIA;
  var est = { tab: 'lista', estado: null, tipo: '', seccion: '', texto: '', mias: null, cuantos: 30 };
  var TABS = [['lista', 'Solicitudes'], ['resumen', 'Resumen'], ['catalogo', 'Catálogo'], ['grupos', 'Por grupo'], ['secciones', 'Por sección']];
  App.apoyosEn = function (estado) { est.tab = 'lista'; est.estado = estado; est.tipo = est.seccion = est.texto = ''; est.visto = false; };  // la siguiente vez se abre ahí

  var barra = function (href, et, v, max, txt) {
    return '<li class="' + (href ? 'con-enlace' : '') + '">' + (href ? '<a href="' + href + '">' : '<div>') + '<span class="b-et">' + et + '</span><span class="b-pista"><span class="b-val" style="width:' + (v ? Math.max(2, v * 100 / (max || 1)) : 0) + '%"></span></span>' +
      '<span class="b-num">' + txt + '</span>' + (href ? '</a>' : '</div>') + '</li>';
  };
  var SON = { pendiente: 'Por revisar', turnado: 'En trámite', entregado: 'Entregadas', rechazado: 'No procedieron' };  // en plural, para las cifras
  var dias = function (t) { return Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / D.DIA); };
  var suma = function (l, f) { return l.reduce(function (s, x) { return s + f(x); }, 0); };

  function resumen(todas) {
    var A = App, dadas = todas.filter(function (a) { return a.estado === 'entregado'; }), fin = Date.now(), sem = [];
    for (var i = 7; i >= 0; i--) (function (a, b) {
      sem.push({ t: b, n: dadas.filter(function (x) { return x.fecha > a && x.fecha <= b; }).length });
    })(fin - (i + 1) * SEMANA, fin - i * SEMANA);
    var max = Math.max.apply(null, sem.map(function (x) { return x.n; }).concat(1)), mejor = sem.reduce(function (a, b) { return b.n > a.n ? b : a; });
    var tipos = D.db.tipos.map(function (t) {
      var l = todas.filter(function (a) { return a.tipo === t.id; }); return { t: t, n: l.length, d: l.filter(function (a) { return a.estado === 'entregado'; }).length };
    }).sort(function (a, b) { return b.n - a.n; });
    var of = D.OFICINAS.map(function (o) {
      var l = todas.filter(function (a) { return a.dep === o; }), d = l.filter(function (a) { return a.estado === 'entregado'; });
      return { o: o, n: l.length, espera: l.filter(function (a) { return a.estado === 'turnado'; }).length, d: d.length, dias: d.length ? Math.round(suma(d, function (a) { return a.fecha - a.turno; }) / d.length / D.DIA) : null };
    }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    return '<div class="rejilla-2"><article class="tarjeta"><h3>Entregas por semana</h3><p class="bajada">' + A.num(suma(sem, function (x) { return x.n; })) + ' en ocho semanas. Cada barra junta los siete días que terminan en su fecha.</p><div class="columnas ap-sem" role="img" aria-label="Entregas por semana: ' + sem.map(function (x) { return x.n; }).join(', ') + '">' +
      sem.map(function (x, i) { return '<div class="col' + (x === mejor && x.n ? ' mejor' : '') + '"><span class="c-area"><span class="c-val" style="height:' + (x.n * 100 / max).toFixed(1) + '%"><span class="c-num">' + x.n + '</span></span></span><span class="c-et">' + (i === 7 ? 'hoy' : A.fecha(x.t)) + '</span></div>'; }).join('') + '</div></article>' +
      '<article class="tarjeta"><h3>Lo que más piden</h3><p class="bajada ap-ley"><i></i>Ya se entregaron <i class="pide"></i>Se han pedido</p><ul class="barras ap-tipos">' + tipos.map(function (x) {
        return '<li><div><span class="b-et">' + A.esc(x.t.nombre) + '</span><span class="b-pista"><i style="width:' + x.n * 100 / (tipos[0].n || 1) + '%"></i><span class="b-val" style="width:' + x.d * 100 / (tipos[0].n || 1) + '%"></span></span><span class="b-num">' + x.d + ' <small>de ' + x.n + '</small></span></div></li>'; }).join('') + '</ul></article></div>' +
      '<article class="tarjeta"><h3>Cómo responde cada oficina</h3><div class="tabla-caja"><table class="tabla ap-of"><thead><tr><th>Oficina</th><th class="num">Turnadas</th><th class="num">En espera</th><th class="num ocultar-cel">Entregadas</th><th class="num">Tarda</th></tr></thead><tbody>' + of.map(function (x) {
        return '<tr><td><b>' + A.esc(x.o) + '</b></td><td class="num">' + x.n + '</td><td class="num">' + x.espera + '</td><td class="num ocultar-cel">' + x.d + '</td><td class="num">' + (x.dias == null ? 'Sin dato' : x.dias + (x.dias === 1 ? ' día' : ' días')) + '</td></tr>'; }).join('') + '</tbody></table></div></article>';
  }

  function catalogo(todas) {
    var A = App, admin = A.esAdmin();
    return (admin ? '<div class="herramientas fin"><button class="btn btn-secundario" data-tipo-nuevo>' + ico('plus') + 'Agregar al catálogo</button></div>' : '') + '<ul class="cat">' + D.db.tipos.map(function (t) {
      var l = todas.filter(function (a) { return a.tipo === t.id; }), dados = suma(l.filter(function (a) { return a.estado === 'entregado'; }), function (a) { return a.cantidad; });
      var total = (t.existencia || 0) + dados, bajo = t.existencia != null && t.existencia < total * 0.15;
      return '<li><div><h3>' + A.esc(t.nombre) + '</h3><p>' + A.esc(t.dep) + '</p><p class="suave">Se pide: ' + A.esc(t.req) + '</p></div>' +
        '<div class="cat-cupo' + (bajo ? ' bajo' : '') + '"><strong>' + (t.existencia == null ? 'Sin tope' : A.num(t.existencia)) + '</strong><small>' + (t.existencia == null ? A.num(dados) + ' entregados' : 'de cupo · ' + A.num(dados) + ' entregados') + (bajo ? ' · queda poco' : '') + '</small>' +
        (t.existencia == null ? '' : '<span class="barra-av"><span style="width:' + A.pct(t.existencia, total) + '%"></span></span>') + '</div>' +
        '<div class="cat-sol"><b>' + l.length + '</b><small>solicitudes</small></div>' + (admin ? '<button class="btn-texto" data-tipo="' + t.id + '" aria-label="Editar ' + A.esc(t.nombre) + '">Editar</button>' : '') + '</li>';
    }).join('') + '</ul>';
  }

  function porGrupo() {
    var A = App, os = D.resumenGrupos().map(function (o) { o.sol = o.abiertas + o.entregados; return o; }).filter(function (o) { return o.sol; }).sort(function (a, b) { return b.abiertas - a.abiertas || b.sol - a.sol; });
    return '<p class="suave">Primero los grupos con más solicitudes en espera. Toque uno para ver quién pidió qué.</p><div class="tabla-caja"><table class="tabla ap-gr"><thead><tr><th>Grupo</th><th class="num">En espera</th><th class="num">Entregadas</th></tr></thead><tbody>' + os.map(function (o) {
      return '<tr data-grupo="' + o.g.id + '" tabindex="0"><td><a href="#/grupos/' + o.g.id + '?ver=apoyos">' + A.esc(o.g.nombre) + '</a><small>Sección ' + o.g.seccion + ' · ' + o.n + ' integrantes</small></td><td class="num">' + (o.abiertas ? '<b>' + o.abiertas + '</b>' : '0') + '</td><td class="num">' + o.entregados + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }

  function porSeccion() {
    var A = App, st = D.statsSeccion(), orden = window.GEO_CARRANZA.secciones.slice().sort(function (a, b) { return st[b.id].apoyos - st[a.id].apoyos; });
    return '<ul class="barras">' + orden.map(function (s) {
      return barra('#/mapa?seccion=' + s.id, s.id + ' · ' + A.esc(s.nombre), st[s.id].apoyos, st[orden[0].id].apoyos, st[s.id].apoyos + (st[s.id].pendientes ? ' <small>+' + st[s.id].pendientes + ' en espera</small>' : '')); }).join('') + '</ul>';
  }

  App.vistas.apoyos = {
    render: function (el, ruta) {
      var A = App, admin = A.esAdmin();
      if (!A.conservar && !ruta.q.nuevo && est.visto) { est.tab = 'lista'; est.estado = null; est.tipo = est.seccion = est.texto = ''; est.mias = null; }
      if (est.mias === null) est.mias = !admin;
      est.visto = true; est.cuantos = 30;
      var todas = function () { return D.db.apoyos.filter(function (a) { return !est.mias || a.por === A.usuario.id; }); };
      if (est.estado === null) est.estado = admin && todas().some(function (a) { return a.estado === 'pendiente'; }) ? 'pendiente' : '';
      A.sub(admin ? 'Solicitudes de la gente y en qué van' : 'Sus solicitudes y en qué van');
      el.innerHTML = '<section class="flujo" id="aFlujo" role="group" aria-label="Filtrar por etapa"></section>' +
        '<div class="ap-barra"><div class="pestanas" role="tablist">' + TABS.map(function (t) { return '<button role="tab" data-p="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<button class="btn btn-primario" id="aNuevo">' + ico('plus') + 'Nueva solicitud</button></div><div id="aCuerpo"></div>';
      var cuerpo = el.querySelector('#aCuerpo'), $ = function (q) { return el.querySelector(q); };

      var flujo = function () {
        var l = todas(), c = function (e) { return l.filter(function (a) { return a.estado === e; }).length; }, dadas = l.filter(function (a) { return a.estado === 'entregado'; }), gente = {}, tipos = {};
        dadas.forEach(function (a) { gente[a.persona] = 1; }); l.forEach(function (a) { tipos[a.tipo] = (tipos[a.tipo] || 0) + 1; });
        var top = Object.keys(tipos).sort(function (a, b) { return tipos[b] - tipos[a]; })[0];
        var paso = function (e, pie) { return '<button class="fl fl-' + e + '" data-e="' + e + '" aria-pressed="' + (est.tab === 'lista' && est.estado === e) + '"><strong>' + A.num(c(e)) + '</strong><span>' + SON[e] + '</span><small>' + pie + '</small></button>'; };
        $('#aFlujo').innerHTML = '<div class="fl-pasos">' + paso('pendiente', 'acaban de llegar') + paso('turnado', 'ya las tiene la oficina') + paso('entregado', 'la persona ya lo recibió') + paso('rechazado', 'se le explicó por qué') + '</div>' +
          '<dl><div><dt>Personas atendidas</dt><dd>' + A.num(Object.keys(gente).length) + '</dd></div><div><dt>De que se pide a que llega</dt><dd>' + (dadas.length ? Math.round(suma(dadas, function (a) { return a.fecha - a.pedido; }) / dadas.length / D.DIA) + ' días' : 'Sin dato') + '</dd></div>' +
          '<div><dt>Lo que más piden</dt><dd>' + (top ? A.esc(D.tipo[top].nombre) : 'Sin dato') + '</dd></div></dl>';
      };

      var filas = function () {
        var t = A.sinAcentos(est.texto).split(/\s+/).filter(Boolean);
        var l = todas().filter(function (a) {
          var p = D.porId[a.persona];
          if (!p || est.estado && a.estado !== est.estado || est.tipo && a.tipo !== est.tipo || est.seccion && p.seccion !== est.seccion) return false;
          var h = t.length && A.sinAcentos(D.nombre(p) + ' ' + a.folio + ' ' + (a.dep || '')); return t.every(function (w) { return h.indexOf(w) >= 0; });
        }).sort(function (a, b) { return b.fecha - a.fecha; });
        $('#aConteo').textContent = A.num(l.length) + (l.length === 1 ? ' solicitud' : ' solicitudes') + (est.estado ? ' · ' + D.ESTADOS[est.estado].toLowerCase() : '');
        $('#aLista').innerHTML = l.slice(0, est.cuantos).map(function (a) {
          var p = D.porId[a.persona], espera = dias(a.pedido), abierta = a.estado === 'pendiente' || a.estado === 'turnado';
          return '<li class="sol s-' + a.estado + '"><button class="sol-txt" data-hoja="' + a.id + '"><span class="sol-que">' + A.apoyos.que(a) + '</span><span class="sol-quien">' + A.esc(D.nombre(p)) + ' <small>sección ' + p.seccion + '</small></span>' +
            '<small>' + (a.nota ? '«' + A.esc(a.nota) + '» · ' : '') + a.folio + ' · ' + A.esc(D.usuario(a.por).nombre) + '</small></button>' +
            '<div class="sol-va"><span class="estado e-' + a.estado + '">' + D.ESTADOS[a.estado] + '</span><small>' + (a.estado === 'rechazado' ? A.esc(a.motivo || '') : a.dep ? A.esc(a.dep) : 'Le toca ' + A.esc(D.aOficina(D.tipo[a.tipo].dep))) + '</small>' +
            '<small' + (abierta && espera > 14 ? ' class="tarde"' : '') + '>' + (abierta ? (espera < 1 ? 'Llegó hoy' : espera === 1 ? 'Llegó ayer' : 'Lleva ' + espera + ' días') : A.fecha(a.fecha)) + '</small></div>' +
            '<div class="ap-acc">' + (a.estado === 'entregado' ? '<button class="btn btn-secundario btn-chico" data-comp="' + a.id + '">' + ico('printer') + 'Comprobante</button>' :
              !admin || !abierta ? '' : (a.estado === 'pendiente' ? '<button class="btn btn-primario btn-chico" data-turnar="' + a.id + '">Turnar</button>' : '<button class="btn btn-primario btn-chico" data-ok="' + a.id + '">Ya se entregó</button>') +
              '<button class="btn btn-secundario btn-chico" data-no="' + a.id + '">No procede</button>') + '</div></li>';
        }).join('') || '<li class="vacio">No hay solicitudes con ese filtro.</li>';
        $('#aMas').hidden = l.length <= est.cuantos;
        return l;
      };

      var pintar = function () {
        flujo();
        el.querySelectorAll('.pestanas button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.p === est.tab)); });
        if (est.tab !== 'lista') {
          cuerpo.innerHTML = { resumen: resumen, catalogo: catalogo, grupos: porGrupo, secciones: porSeccion }[est.tab](todas());
          return;
        }
        cuerpo.innerHTML = '<div class="herramientas"><label class="buscador">' + ico('search') + '<input id="aBuscar" type="search" placeholder="Buscar persona, folio u oficina" aria-label="Buscar persona, folio u oficina"></label>' +
          '<select id="aTipo" aria-label="Tipo de apoyo"><option value="">Todos los apoyos</option>' + D.db.tipos.map(function (t) { return '<option value="' + t.id + '">' + A.esc(t.nombre) + '</option>'; }).join('') + '</select>' +
          '<select id="aSeccion" aria-label="Sección">' + A.opcionesSeccion(est.seccion, true) + '</select>' +
          (admin ? '' : '<label class="interruptor"><input type="checkbox" id="aMias"' + (est.mias ? ' checked' : '') + '> Solo las mías</label>') +
          '<button class="btn btn-secundario" id="aCsv" aria-label="Descargar para Excel">' + ico('download') + '<span>Descargar</span></button></div>' +
          '<p class="conteo"><span id="aConteo" aria-live="polite"></span>' + (est.estado ? ' <button class="enlace-btn" data-e="">Ver todas</button>' : '') + '</p><ul class="sol-lista" id="aLista"></ul><button class="btn btn-secundario btn-mas" id="aMas" hidden>Ver más</button>';
        $('#aBuscar').value = est.texto; $('#aTipo').value = est.tipo;
        $('#aBuscar').addEventListener('input', function (e) { est.texto = e.target.value; est.cuantos = 30; filas(); });
        $('#aTipo').addEventListener('change', function (e) { est.tipo = e.target.value; est.cuantos = 30; filas(); });
        $('#aSeccion').addEventListener('change', function (e) { est.seccion = e.target.value; est.cuantos = 30; filas(); });
        if (!admin) $('#aMias').addEventListener('change', function (e) { est.mias = e.target.checked; est.cuantos = 30; flujo(); filas(); });
        filas();
      };

      el.onclick = function (e) {
        var b = e.target.closest('button'), x = b && b.dataset;
        if (!x) { var tr = e.target.closest('tr[data-grupo]'); if (tr && !e.target.closest('a')) A.ir('#/grupos/' + tr.dataset.grupo + '?ver=apoyos'); return; }
        if (x.p) { est.tab = x.p; pintar(); }
        if (x.e !== undefined) { est.estado = est.tab === 'lista' && est.estado === x.e ? '' : x.e; est.tab = 'lista'; est.cuantos = 30; pintar(); var q = $('.fl[data-e="' + x.e + '"]'); if (q) q.focus({ preventScroll: true }); }
        if (b.id === 'aNuevo') A.formApoyo();
        if (b.id === 'aMas') { est.cuantos += 30; filas(); }
        if (x.hoja) A.apoyos.hoja(D.porId[x.hoja]);
        if (x.comp) A.apoyos.comprobante(D.porId[x.comp]);
        if (x.turnar) A.apoyos.turnar(D.porId[x.turnar]);
        if (x.ok) A.apoyos.entregada(D.porId[x.ok]);
        if (x.no) A.apoyos.noProcede(D.porId[x.no]);
        if (x.tipo) A.apoyos.tipo(D.tipo[x.tipo]);
        if (x.tipoNuevo !== undefined) A.apoyos.tipo(null);
        if (b.id === 'aCsv') {
          var q2 = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }, f = function (t) { return t ? new Date(t).toLocaleDateString('es-MX') : ''; };
          A.descargar('solicitudes-carranza.csv', [['Folio', 'Persona', 'Sección', 'Apoyo', 'Cantidad', 'Motivo', 'Etapa', 'Oficina', 'Se pidió', 'Se turnó', 'Se cerró', 'Registró']].concat(filas().map(function (a) {
            var p = D.porId[a.persona], cerrada = a.estado === 'entregado' || a.estado === 'rechazado';
            return [a.folio, D.nombre(p), p.seccion, D.tipo[a.tipo].nombre, a.cantidad, a.nota, D.ESTADOS[a.estado], a.dep, f(a.pedido), f(a.turno), cerrada ? f(a.fecha) : '', D.usuario(a.por).nombre];
          })).map(function (r) { return r.map(q2).join(','); }).join('\r\n'));
          A.aviso('Se descargó el archivo para Excel', 'ok');
        }
      };
      pintar();
      if (ruta.q.nuevo) { history.replaceState(null, '', '#/apoyos'); A.formApoyo(); }
    },
    salir: function () { App.$('#vista').onclick = null; }
  };
})();
