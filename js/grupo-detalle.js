// La página de un grupo: su avance, quién lo lleva, cifras que filtran la lista, mapa, crecimiento e historial.
(function () {
  var D = window.Datos, SEMANA = 7 * D.DIA;
  var est = null, mapa = null;

  function persona(titulo, p, g, cual, puede) {
    var A = App;
    return '<li><span class="gl-cargo">' + titulo + '</span>' + (p ? '<button class="gl-quien" data-ficha="' + p.id + '"><span class="avatar">' + p.nombre[0] + p.ap1[0] + '</span><span><b>' + A.esc(p.nombre + ' ' + p.ap1) + '</b>' +
      '<small>' + (p.tel ? A.telProtegido(p.tel) : 'Sin teléfono') + '</small></span></button>' : '<span class="gl-quien vacante"><span class="avatar" aria-hidden="true">?</span><span><b>Sin asignar</b><small>Falta nombrar a alguien</small></span></span>') +
      (puede ? '<button class="btn-texto" data-cargo="' + cual + '" aria-label="Cambiar ' + titulo.toLowerCase() + '">' + (p ? 'Cambiar' : 'Nombrar') + '</button>' : '') + '</li>';
  }

  // Cuántos de los que hoy están ya habían entrado al cierre de cada una de las últimas ocho semanas.
  function crecimiento(gente, entro) {
    var fin = Date.now(), pasos = [];
    for (var i = 7; i >= 0; i--) { var t = fin - i * SEMANA; pasos.push({ t: t, n: gente.filter(function (p) { return entro[p.id] <= t; }).length }); }
    var max = Math.max(1, pasos[7].n);
    return '<div class="columnas gd-crece" role="img" aria-label="Integrantes por semana: ' + pasos.map(function (x) { return x.n; }).join(', ') + '">' + pasos.map(function (x, i) {
      return '<div class="col' + (i === 7 ? ' mejor' : '') + '"><span class="c-area"><span class="c-val" style="height:' + (x.n * 100 / max).toFixed(1) + '%"><span class="c-num">' + x.n + '</span></span></span>' +
        '<span class="c-et">' + (i === 7 ? 'hoy' : App.fecha(x.t)) + '</span></div>';
    }).join('') + '</div>';
  }

  App.detalleGrupo = function (el, g, ruta) {
    var A = App, s = D.seccion[g.seccion], o = D.resumenGrupos().filter(function (x) { return x.g === g; })[0];
    var entro = D.entradas(), iguales = D.homonimos(), semana = Date.now() - SEMANA, sol = {};
    D.db.apoyos.forEach(function (a) { if (a.estado !== 'rechazado') (sol[a.persona] = sol[a.persona] || []).push(a); });
    if (!(A.conservar && est && est.id === g.id)) est = { id: g.id, filtro: ruta.q.ver || 'todos', orden: 'nuevos', texto: '', hist: '', cuantos: 8 };
    var FILTROS = {
      todos: ['Integrantes', function () { return true; }],
      nuevos: ['Entraron esta semana', function (p) { return entro[p.id] > semana; }],
      ine: ['Falta su INE', function (p) { return !p.ine; }],
      apoyos: ['Con solicitudes', function (p) { return sol[p.id]; }],
      iguales: ['Nombre repetido', function (p) { return iguales[p.id]; }]
    };
    if (!FILTROS[est.filtro]) est.filtro = 'todos';
    var resp = D.porId[g.responsable], sup = D.porId[g.suplente], enl = D.porId[D.db.enlaces[g.seccion]], falta = g.meta - o.n;
    A.sub('Sección ' + s.id + ' · ' + s.nombre);

    el.innerHTML = '<a class="btn-texto" href="#/grupos">' + ico('back') + 'Regresar a grupos</a>' +
      '<section class="gd-cab"><div class="gd-nom"><small>Sección ' + s.id + ' · ' + A.esc(s.nombre) + '</small><h2>' + A.esc(g.nombre) + '</h2>' +
      '<p>' + ico('clock') + (g.reune ? 'Se reúne: ' + A.esc(g.reune.charAt(0).toLowerCase() + g.reune.slice(1)) : 'Sin día de reunión') + '</p><p>' + ico('folderPlus') + 'Creado el ' + A.fecha(g.creado) + ' por ' + A.esc(D.usuario(g.por).nombre) + '</p></div>' +
      '<div class="gd-av"><strong>' + o.n + '</strong><span>de ' + g.meta + '<br>integrantes</span><span class="gd-riel"><i style="width:' + Math.min(100, o.pc) + '%"></i></span>' +
      '<small>' + (falta > 0 ? 'Le faltan ' + falta + ' para su meta (' + o.pc + ' %)' : 'Ya cumplió su meta (' + o.pc + ' %)') + '</small></div></section>' +

      '<div class="herramientas"><button class="btn btn-primario" data-hacer="agregar">' + ico('userPlus') + 'Agregar integrante</button>' +
      '<button class="btn btn-secundario" data-hacer="solicitud">' + ico('gift') + 'Solicitud para el grupo</button>' +
      '<button class="btn btn-secundario" data-hacer="editar">' + ico('sliders') + 'Editar grupo</button>' +
      '<button class="btn btn-secundario" data-hacer="lista">' + ico('download') + 'Descargar lista</button></div>' +

      '<section class="tarjeta gd-lleva"><h3>Quién lo lleva</h3><ul>' + persona('Enlace de la sección', enl, g, 'enlace', A.esAdmin()) +
      persona('Responsable', resp, g, 'responsable', true) + persona('Suplente', sup, g, 'suplente', true) + '</ul></section>' +

      '<div class="gd-cols"><section class="gd-gente"><div class="gd-cifras" role="group" aria-label="Filtrar integrantes">' + Object.keys(FILTROS).map(function (k) {
        return '<button data-f="' + k + '"><strong>' + o.gente.filter(FILTROS[k][1]).length + '</strong><small>' + FILTROS[k][0] + '</small></button>'; }).join('') + '</div>' +
      '<div class="herramientas"><label class="buscador">' + ico('search') + '<input id="gdBuscar" type="search" placeholder="Buscar en este grupo" aria-label="Buscar en este grupo"></label>' +
      '<select id="gdOrden" aria-label="Ordenar"><option value="nuevos">Recién llegados primero</option><option value="cargo">Primero quien lo lleva</option><option value="nombre">Por apellido</option></select></div>' +
      '<p class="conteo" id="gdConteo" aria-live="polite"></p><ul class="integrantes" id="gdLista"></ul></section>' +

      '<aside class="gd-lado"><article class="tarjeta"><h3>Dónde viven</h3><div class="gd-mapa" id="gdMapa" role="region" aria-label="Mapa de los integrantes"></div>' +
      '<p class="suave">Toque un punto para abrir su expediente. Lugares de ejemplo.</p></article>' +
      '<article class="tarjeta"><h3>Cómo ha crecido</h3>' + (o.n ? crecimiento(o.gente, entro) : '<p class="suave">Todavía no tiene integrantes.</p>') + '</article>' +
      '<article class="tarjeta"><h3>Historial del grupo</h3><div class="chips" id="gdHist" role="group" aria-label="Filtrar historial">' +
      [['', 'Todo'], ['entra', 'Entraron'], ['sale', 'Salieron'], ['cargo', 'Cargos y datos']].map(function (x) { return '<button data-h="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<ul class="movs compacto" id="gdMovs"></ul><button class="btn-texto" id="gdMas" hidden>Ver más</button></article></aside></div>';

    var $ = function (q) { return el.querySelector(q); };
    var visibles = function () {
      var t = A.sinAcentos(est.texto).split(/\s+/).filter(Boolean), peso = function (p) { return p.id === g.responsable ? 0 : p.id === g.suplente ? 1 : 2; };
      return o.gente.filter(function (p) {
        if (!FILTROS[est.filtro][1](p)) return false;
        var h = A.sinAcentos(D.nombre(p)); return t.every(function (w) { return h.indexOf(w) >= 0; });
      }).sort(function (a, b) {
        var az = a.ap1.localeCompare(b.ap1) || a.nombre.localeCompare(b.nombre);
        return est.orden === 'nombre' ? az : est.orden === 'cargo' ? peso(a) - peso(b) || az : entro[b.id] - entro[a.id];
      });
    };
    var pintar = function () {
      var lista = visibles();
      el.querySelectorAll('[data-f]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === est.filtro)); });
      $('#gdConteo').textContent = lista.length === o.n ? 'Se ven los ' + o.n : 'Se ven ' + lista.length + ' de ' + o.n;
      $('#gdLista').innerHTML = lista.map(function (p) {
        var ap = sol[p.id] || [], dados = ap.filter(function (a) { return a.estado === 'entregado'; }).length, espera = ap.length - dados;
        var marca = (p.id === g.responsable ? '<span class="et et-cargo">Responsable</span>' : p.id === g.suplente ? '<span class="et et-cargo">Suplente</span>' : '') +
          (entro[p.id] > semana ? '<span class="et et-nuevo">Nuevo</span>' : '');
        return '<li><button class="int-nom" data-ficha="' + p.id + '"><span class="avatar chico">' + p.nombre[0] + p.ap1[0] + '</span><span><b>' + A.esc(D.nombre(p)) + '</b>' + marca +
          '<small>Entró el ' + A.fecha(entro[p.id]) + ' · ' + (p.ine ? 'Con INE' : 'Falta su INE') +
          (dados ? ' · ' + dados + (dados === 1 ? ' apoyo' : ' apoyos') : '') + (espera ? ' · ' + espera + ' en espera' : '') + (ap.length ? '' : ' · Sin solicitudes') + '</small></span></button>' +
          (iguales[p.id] ? '<button class="et et-aviso et-boton" data-iguales="' + p.id + '">Nombre repetido</button>' : '') +
          '<span class="int-acc">' + (p.id !== g.responsable ? '<button class="btn-icono" data-resp="' + p.id + '" title="Hacer responsable" aria-label="Hacer responsable">' + ico('shield') + '</button>' : '') +
          '<button class="btn-icono" data-mover="' + p.id + '" title="Mover a otro grupo" aria-label="Mover a otro grupo">' + ico('swap') + '</button>' +
          '<button class="btn-icono peligro" data-baja="' + p.id + '" title="Sacar del grupo" aria-label="Sacar del grupo">' + ico('userMinus') + '</button></span></li>';
      }).join('') || '<li class="vacio">' + (o.n ? 'Nadie con ese filtro.' : 'Este grupo todavía no tiene integrantes.') + '</li>';
    };
    var historial = function () {
      var movs = D.db.movs.filter(function (m) {
        if (m.grupo !== g.id && m.de !== g.id) return false;
        var sale = m.tipo === 'baja' || m.de === g.id, entra = (m.tipo === 'alta' || m.tipo === 'cambio') && m.grupo === g.id;
        return !est.hist || (est.hist === 'entra' ? entra : est.hist === 'sale' ? sale : !sale && !entra);
      });
      el.querySelectorAll('[data-h]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.h === est.hist)); });
      $('#gdMovs').innerHTML = movs.slice(0, est.cuantos).map(window.filaMov).join('') || '<li class="vacio">Sin movimientos de ese tipo.</li>';
      $('#gdMas').hidden = movs.length <= est.cuantos;
    };
    $('#gdBuscar').value = est.texto; $('#gdOrden').value = est.orden;
    pintar(); historial();

    $('#gdBuscar').addEventListener('input', function (e) { est.texto = e.target.value; pintar(); });
    $('#gdOrden').addEventListener('change', function (e) { est.orden = e.target.value; pintar(); });
    $('#gdMas').addEventListener('click', function () { est.cuantos += 12; historial(); });
    el.onclick = function (e) {
      var b = e.target.closest('button'), x = b && b.dataset; if (!x) return;
      if (x.f) { est.filtro = x.f; pintar(); }
      if (x.h !== undefined) { est.hist = x.h; est.cuantos = 8; historial(); }
      if (x.ficha) A.fichaPersona(x.ficha);
      if (x.iguales) A.grupos.iguales(D.porId[x.iguales]);
      if (x.mover) A.grupos.mover(D.porId[x.mover], g);
      if (x.baja) A.grupos.baja(D.porId[x.baja], g);
      if (x.resp) A.grupos.cargo(g, 'responsable', x.resp);
      if (x.cargo) A.grupos.cargo(g, x.cargo);
      if (x.hacer === 'agregar') A.grupos.agregar(g);
      if (x.hacer === 'editar') A.grupos.editar(g);
      if (x.hacer === 'solicitud') A.formApoyo(null, g.id);
      if (x.hacer === 'lista') {
        var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
        A.descargar('grupo-seccion-' + g.seccion + '.csv', [['Nombre', 'Cargo', 'Sección', 'Domicilio', 'Entró', 'INE', 'Apoyos entregados']].concat(visibles().map(function (p) {
          return [D.nombre(p), p.id === g.responsable ? 'Responsable' : p.id === g.suplente ? 'Suplente' : 'Integrante', p.seccion, p.dom, new Date(entro[p.id]).toLocaleDateString('es-MX'), p.ine ? 'Sí' : 'No',
            (sol[p.id] || []).filter(function (a) { return a.estado === 'entregado'; }).length];
        })).map(function (f) { return f.map(q).join(','); }).join('\r\n'));
        A.aviso('Se descargó la lista para Excel', 'ok');
      }
    };

    // Mapa del grupo (la rueda del ratón baja la página, no acerca el mapa).
    mapa = L.map($('#gdMapa'), { preferCanvas: true, zoomSnap: 0.5, maxZoom: 19, scrollWheelZoom: false, zoomAnimation: false });
    mapa.attributionControl.setPrefix(false);
    // Primero el encuadre y luego el fondo: al revés, Leaflet se topa con el máximo de la capa de lejos y no pinta calles.
    mapa.fitBounds(o.n ? o.gente.map(function (p) { return [p.lat, p.lng]; }) : s.anillos[0], { padding: [26, 26], maxZoom: 16.5 });
    A.fondoMapa('calles').addTo(mapa);
    L.polygon(s.anillos, { color: A.colorHex(), weight: 2, dashArray: '6 5', fillOpacity: 0.05, interactive: false }).addTo(mapa);
    o.gente.forEach(function (p) {
      L.circleMarker([p.lat, p.lng], A.estiloPunto(p, p.id === g.responsable ? 9 : 6)).addTo(mapa)
        .bindTooltip('<b>' + A.esc(D.nombre(p)) + '</b>' + (p.id === g.responsable ? '<br>Responsable' : '')).on('click', function () { A.fichaPersona(p.id); });
    });
  };
  App.salirGrupo = function (el) { if (mapa) { App.quitarMapa(mapa); mapa = null; } if (el) el.onclick = null; };
})();
