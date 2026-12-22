// Menú del sistema: de lado y con secciones para el administrador, en una barra de arriba para el capturista (ve menos
// cosas) y abajo en el celular. Es una sola lista; <body data-menu> decide la forma (css/menu.css).
(function () {
  var D = window.Datos, $ = App.$, CELULAR = matchMedia('(max-width: 860px)'), abierto = false;
  var SECCIONES = [
    { items: ['inicio'] },
    { titulo: 'Padrón', items: ['personas', 'mapa'] },
    { titulo: 'Operación', items: ['grupos', 'apoyos'] },
    { titulo: 'Administración', items: ['movimientos', 'ajustes'] }
  ];
  App.MENU = [
    { id: 'inicio', titulo: 'Inicio', ico: 'home' },
    { id: 'personas', titulo: 'Personas', ico: 'users' },
    { id: 'mapa', titulo: 'Mapa', ico: 'map' },
    { id: 'grupos', titulo: 'Grupos', ico: 'folderPlus' },
    { id: 'apoyos', titulo: 'Apoyos', ico: 'gift' },
    { id: 'movimientos', titulo: 'Movimientos', corto: 'Movim.', ico: 'activity' },
    { id: 'ajustes', titulo: 'Ajustes', ico: 'sliders', soloAdmin: true }
  ];

  function renglon(m) {
    var a = '<a href="#/' + m.id + '" data-vista="' + m.id + '" title="' + m.titulo + '">' + ico(m.ico) + '<span class="txt">' + m.titulo + '</span>' +
      (m.id === 'apoyos' ? '<b class="globo" id="globoApoyos" hidden></b>' : '') + '</a>';
    // Grupos trae una flechita que abre sus secciones sin salir de la pantalla en la que se está.
    return '<li' + (m.id === 'grupos' ? ' class="con-sub"' : '') + '>' + a + (m.id !== 'grupos' ? '' :
      '<button class="sub-abre" id="subAbre" aria-controls="subGrupos" aria-expanded="false" aria-label="Ver los grupos por sección">' + ico('chevron') + '</button><ul class="sub" id="subGrupos" hidden></ul>') + '</li>';
  }
  function pintarSub() {
    var ul = $('#subGrupos'), porSec = {}; if (!ul) return;
    var ver = abierto && App.esAdmin();  // en la barra de arriba del capturista no hay lista, aunque se haya quedado abierta
    ul.hidden = !ver; $('#subAbre').setAttribute('aria-expanded', String(ver));
    if (!ver) return;
    var esta = App.ruta().vista === 'grupos' ? App.ruta().q.seccion : '';
    D.db.grupos.forEach(function (g) { porSec[g.seccion] = (porSec[g.seccion] || 0) + 1; });
    ul.innerHTML = window.GEO_CARRANZA.secciones.map(function (s) {
      return '<li><a href="#/grupos?seccion=' + s.id + '"' + (s.id === esta ? ' aria-current="true"' : '') + ' title="' + App.esc(s.nombre) + '"><b>' + s.id + '</b><span>' + App.esc(s.nombre) + '</span><small aria-label="' + (porSec[s.id] || 0) + ' grupos">' + (porSec[s.id] || 0) + '</small></a></li>';
    }).join('');
  }
  // Hay una sola tarjeta de cuenta: al pie del menú en la computadora, en la barra del título en el celular.
  function acomodarCuenta() { $(CELULAR.matches ? '#cuentaBarra' : '#cuentaMenu').appendChild($('#cuenta')); }
  function encoger(si) {
    document.body.classList.toggle('menu-chico', si);
    $('#btnEncoger').setAttribute('aria-expanded', String(!si));
    $('#btnEncoger').setAttribute('aria-label', si ? 'Agrandar el menú' : 'Encoger el menú');
    $('#btnEncoger').title = si ? 'Agrandar el menú' : 'Encoger el menú';
  }

  App.prepararSistema = function () {
    var btn = $('#usuarioBtn'), menu = $('#usuarioMenu');
    var cerrar = function () { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); });
    document.addEventListener('click', cerrar);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { cerrar(); btn.focus(); } });
    menu.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.accion === 'salir') App.salir();
      if (b.dataset.accion === 'cambiar') App.entrar(App.esAdmin() ? 'capturista' : 'admin');
    });
    acomodarCuenta(); CELULAR.addEventListener('change', acomodarCuenta);

    var chico = false; try { chico = localStorage.getItem('rt-menu') === 'chico'; } catch (e) { /* sin almacenamiento */ }
    encoger(chico);
    $('#btnEncoger').addEventListener('click', function () {
      var si = !document.body.classList.contains('menu-chico'); encoger(si);
      try { localStorage.setItem('rt-menu', si ? 'chico' : 'grande'); } catch (e) { /* nada */ }
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 220);  // el mapa vuelve a medir su espacio
    });
    // En Personas usa el botón de la pantalla (escondido en computadora), que ya sabe qué sección está filtrada.
    $('#btnNuevo').addEventListener('click', function () { var b = $('#pNueva'); if (b) b.click(); else App.nuevaPersona(); });
    $('#menu').addEventListener('click', function (e) {
      if (e.target.closest('#subAbre')) { abierto = !abierto; pintarSub(); return; }
      var a = e.target.closest('.sub a'); if (a) { e.preventDefault(); App.ir(a.getAttribute('href')); }  // también si ya se estaba en esa sección
    });
  };
  App.pintarMenu = function () {
    var ve = App.MENU.filter(function (m) { return !m.soloAdmin || App.esAdmin(); });
    document.body.dataset.menu = App.esAdmin() ? 'lado' : 'arriba';
    $('#menu').innerHTML = SECCIONES.map(function (s) {
      return (s.titulo ? '<p class="menu-tit">' + s.titulo + '</p>' : '') + '<ul>' + ve.filter(function (m) { return s.items.indexOf(m.id) >= 0; }).map(renglon).join('') + '</ul>';
    }).join('');
    $('#menuAbajo').innerHTML = ve.map(function (m) {
      return '<a href="#/' + m.id + '" data-vista="' + m.id + '">' + ico(m.ico) + '<span>' + (m.corto || m.titulo) + '</span></a>';
    }).join('');
    App.actualizarGlobo();
  };
  App.marcarMenu = function (vista) {
    document.querySelectorAll('a[data-vista]').forEach(function (a) {
      var si = a.dataset.vista === vista; a.classList.toggle('activa', si);
      if (si) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    pintarSub();
  };
  App.actualizarGlobo = function () {
    var g = $('#globoApoyos'); if (!g) return;
    var n = D.db.apoyos.filter(function (a) { return a.estado === 'pendiente' && (App.esAdmin() || a.por === App.usuario.id); }).length;
    g.textContent = n; g.hidden = !n; g.title = n + ' por revisar';
  };
})();
