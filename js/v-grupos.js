// Grupos: panorama del municipio (cómo van contra su meta) y directorio por sección. El detalle vive en grupo-detalle.js.
(function () {
  var D = window.Datos, G = window.GEO_CARRANZA;
  var filtros = null;
  var TRAMOS = [['ok', 'Meta cumplida<small>100\u00a0% o más</small>', function (o) { return o.pc >= 100; }], ['cerca', 'Ya casi<small>85 a 99\u00a0%</small>', function (o) { return o.pc >= 85 && o.pc < 100; }],
    ['medio', 'En camino<small>70 a 84\u00a0%</small>', function (o) { return o.pc >= 70 && o.pc < 85; }], ['bajo', 'Atrasados<small>menos de 70\u00a0%</small>', function (o) { return o.pc < 70; }]];
  var VER = [['', 'Todos', function () { return true; }], ['nuevos', 'Con gente nueva', function (o) { return o.nuevos; }],
    ['sinsup', 'Sin suplente', function (o) { return !o.g.suplente; }], ['iguales', 'Con nombres repetidos', function (o) { return o.repetidos; }],
    ['quietos', 'Sin movimiento en 15 días', function (o) { return Date.now() - o.ultimo > 15 * D.DIA; }], ['espera', 'Con solicitudes en espera', function (o) { return o.abiertas; }]];
  var tramo = function (k) { return TRAMOS.filter(function (t) { return t[0] === k; })[0]; };
  var de = function (k) { return VER.filter(function (t) { return t[0] === k; })[0]; };

  function renglon(o, conSeccion) {
    var A = App, g = o.g, resp = D.porId[g.responsable], sup = D.porId[g.suplente], corto = function (p) { return A.esc(p.nombre + ' ' + p.ap1); };
    var t = TRAMOS.filter(function (x) { return x[2](o); })[0][0];
    return '<li><a class="gr" href="#/grupos/' + g.id + '"><span class="gr-nom"><b>' + A.esc(g.nombre) + '</b><small>' + (conSeccion ? 'Sección ' + g.seccion + ' · ' : '') +
      (resp ? corto(resp) : 'Sin responsable') + (sup ? ' y ' + corto(sup) : '') + '</small></span>' +
      '<span class="gr-marcas">' + (o.nuevos ? '<span class="et et-nuevo">+' + o.nuevos + ' esta semana</span>' : '') +
      (o.abiertas ? '<span class="et">' + o.abiertas + ' en espera</span>' : '') +
      (o.repetidos ? '<span class="et et-aviso">' + o.repetidos + (o.repetidos === 1 ? ' nombre repetido' : ' nombres repetidos') + '</span>' : '') + '</span>' +
      '<span class="gr-av"><strong>' + o.n + '<small>/' + g.meta + '</small></strong><span class="gr-riel v-' + t + '"><i style="width:' + Math.min(100, o.pc) + '%"></i></span><b>' + o.pc + ' %</b></span></a></li>';
  }

  function lista(el) {
    var A = App, todos = D.resumenGrupos();
    var f = (A.conservar && filtros) || { texto: '', seccion: '', orden: 'seccion', tramo: '', ver: '' };
    var ruta = A.ruta(); if (ruta.q.seccion && !A.conservar) f.seccion = ruta.q.seccion;
    filtros = f;
    var gente = todos.reduce(function (s, o) { return s + o.n; }, 0), nuevos = todos.reduce(function (s, o) { return s + o.nuevos; }, 0);
    A.sub('Quién los lleva y cómo van');
    el.innerHTML = '<section class="gp"><div class="gp-total"><strong>' + todos.length + '</strong><span>grupos en<br>' + G.secciones.length + ' secciones</span></div>' +
      '<div class="gp-reparto"><div class="gp-barra" aria-hidden="true">' + TRAMOS.map(function (t) {
        return '<i class="v-' + t[0] + '" style="flex:' + todos.filter(t[2]).length + '"></i>'; }).join('') + '</div>' +
      '<div class="gp-ley" role="group" aria-label="Filtrar por avance">' + TRAMOS.map(function (t) {
        return '<button data-tramo="' + t[0] + '"><i class="v-' + t[0] + '"></i><b>' + todos.filter(t[2]).length + '</b><span>' + t[1] + '</span></button>'; }).join('') + '</div></div>' +
      '<dl class="gp-datos"><div><dt>Integrantes</dt><dd>' + A.num(gente) + '</dd></div><div><dt>Por grupo, en promedio</dt><dd>' + (todos.length ? Math.round(gente / todos.length) : 0) + '</dd></div>' +
      '<div><dt>Entraron esta semana</dt><dd>' + A.num(nuevos) + '</dd></div></dl></section>' +

      '<div class="herramientas"><label class="buscador">' + ico('search') + '<input id="gBuscar" type="search" placeholder="Buscar grupo o a quien lo lleva" aria-label="Buscar grupo o a quien lo lleva"></label>' +
      '<select id="gSeccion" aria-label="Sección">' + A.opcionesSeccion(f.seccion, true) + '</select>' +
      '<select id="gOrden" aria-label="Ordenar"><option value="seccion">Por sección</option><option value="avance">Más avanzados</option><option value="rezago">Más atrasados</option>' +
      '<option value="grande">Con más gente</option><option value="nuevo">Más nuevos</option><option value="nombre">Por nombre</option></select>' +
      '<button class="btn btn-primario" id="gNuevo" aria-label="Nuevo grupo">' + ico('folderPlus') + '<span>Nuevo grupo</span></button></div>' +
      '<div class="chips" id="gVer" role="group" aria-label="Mostrar">' + VER.map(function (v) {
        return '<button data-ver="' + v[0] + '">' + v[1] + ' <span>' + todos.filter(v[2]).length + '</span></button>'; }).join('') + '</div>' +
      '<nav class="gs-saltos" id="gSaltos" aria-label="Ir a una sección"></nav><p class="conteo" id="gConteo" aria-live="polite"></p><div id="gLista"></div>';

    var $ = function (q) { return el.querySelector(q); };
    var pintar = function () {
      var t = A.sinAcentos(f.texto).split(/\s+/).filter(Boolean);
      var sale = todos.filter(function (o) {
        if (f.seccion && o.g.seccion !== f.seccion || f.tramo && !tramo(f.tramo)[2](o) || !de(f.ver)[2](o)) return false;
        var h = t.length && A.sinAcentos([o.g.nombre].concat([o.g.responsable, o.g.suplente].map(function (id) { return D.porId[id] ? D.nombre(D.porId[id]) : ''; })).join(' '));
        return t.every(function (w) { return h.indexOf(w) >= 0; });
      }).sort({
        seccion: function (a, b) { return a.g.seccion.localeCompare(b.g.seccion) || b.pc - a.pc; }, avance: function (a, b) { return b.pc - a.pc; },
        rezago: function (a, b) { return a.pc - b.pc; }, grande: function (a, b) { return b.n - a.n; },
        nuevo: function (a, b) { return b.g.creado - a.g.creado; }, nombre: function (a, b) { return a.g.nombre.localeCompare(b.g.nombre); }
      }[f.orden]);
      el.querySelectorAll('[data-tramo]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tramo === f.tramo)); });
      el.querySelectorAll('[data-ver]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ver === f.ver)); });
      $('#gConteo').textContent = sale.length === todos.length ? 'Se ven todos los grupos' : 'Se ven ' + sale.length + ' de ' + todos.length + ' grupos';
      var porSec = {}; sale.forEach(function (o) { (porSec[o.g.seccion] = porSec[o.g.seccion] || []).push(o); });
      var secs = f.orden === 'seccion' ? Object.keys(porSec).sort() : [];
      $('#gSaltos').hidden = secs.length < 2;
      $('#gSaltos').innerHTML = secs.map(function (id) { return '<button data-salto="' + id + '" aria-label="Sección ' + id + ', ' + A.esc(D.seccion[id].nombre) + '">' + id + '</button>'; }).join('');
      $('#gLista').innerHTML = !sale.length ? '<p class="vacio">No hay grupos con ese filtro.</p>' :
        f.orden !== 'seccion' ? '<ul class="gs-lista suelta">' + sale.map(function (o) { return renglon(o, true); }).join('') + '</ul>' :
        secs.map(function (id) {
          var os = porSec[id], n = os.reduce(function (s, o) { return s + o.n; }, 0), enl = D.porId[D.db.enlaces[id]];
          return '<section class="gs" id="gs-' + id + '"><header><strong>' + id + '</strong><div><h3>' + A.esc(D.seccion[id].nombre) + '</h3><p>' + os.length + (os.length === 1 ? ' grupo · ' : ' grupos · ') + A.num(n) + ' integrantes</p>' +
            (enl ? '<p>Enlace: ' + A.esc(enl.nombre + ' ' + enl.ap1) + '</p>' : '') + '</div></header><ul class="gs-lista">' + os.map(function (o) { return renglon(o); }).join('') + '</ul></section>';
        }).join('');
    };
    $('#gBuscar').value = f.texto; $('#gOrden').value = f.orden;
    $('#gBuscar').addEventListener('input', function (e) { f.texto = e.target.value; pintar(); });
    $('#gSeccion').addEventListener('change', function (e) { f.seccion = e.target.value; pintar(); });
    $('#gOrden').addEventListener('change', function (e) { f.orden = e.target.value; pintar(); });
    el.onclick = function (e) {
      var b = e.target.closest('button'), x = b && b.dataset; if (!x) return;
      if (x.tramo) { f.tramo = f.tramo === x.tramo ? '' : x.tramo; pintar(); }
      if (x.ver !== undefined) { f.ver = x.ver; pintar(); }
      if (x.salto) { var s = $('#gs-' + x.salto); window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY - 128, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
      if (b.id === 'gNuevo') A.grupos.editar(null);
    };
    pintar();
  }

  App.vistas.grupos = {
    render: function (el, ruta) {
      var g = ruta.id && D.porId[ruta.id];
      if (g) App.detalleGrupo(el, g, ruta); else lista(el);
    },
    salir: function () { App.salirGrupo(App.$('#vista')); }
  };
})();
