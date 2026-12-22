// Arranque, entrada, menú, rutas (#/vista), ventanas y avisos. Cada pantalla vive en su js/v-*.js.
(function () {
  var D = window.Datos;
  var COLORES = {
    petroleo: { nombre: 'Petróleo', hex: '#0d5566' }, indigo: { nombre: 'Índigo', hex: '#4338ca' }, guinda: { nombre: 'Guinda', hex: '#8a1538', claro: '#ffeec2', chispa: '#ffb347' },
    verde: { nombre: 'Verde', hex: '#15803d' }, rojo: { nombre: 'Rojo', hex: '#c81e1e' },
    azul: { nombre: 'Azul', hex: '#1d4ed8' }, naranja: { nombre: 'Naranja', hex: '#c2410c' },
    turquesa: { nombre: 'Turquesa', hex: '#0f766e' }
  };
  var MENU = [
    { id: 'inicio', titulo: 'Inicio', ico: 'home' },
    { id: 'mapa', titulo: 'Mapa', ico: 'map' },
    { id: 'personas', titulo: 'Personas', ico: 'users' },
    { id: 'grupos', titulo: 'Grupos', ico: 'folderPlus' },
    { id: 'movimientos', titulo: 'Movimientos', corto: 'Movim.', ico: 'activity' },
    { id: 'apoyos', titulo: 'Apoyos', ico: 'gift' },
    { id: 'ajustes', titulo: 'Ajustes', ico: 'sliders', soloAdmin: true }
  ];
  var $ = function (s, r) { return (r || document).querySelector(s); };

  var App = window.App = {
    vistas: {}, usuario: null, COLORES: COLORES, $: $,
    esAdmin: function () { return App.usuario && App.usuario.rol === 'admin'; },

    arrancar: function () {
      D.cargar();
      App.aplicarTema();
      pintarIconos();
      try { App.usuario = D.usuario(sessionStorage.getItem('rt-sesion') || localStorage.getItem('rt-sesion')); } catch (e) { App.usuario = null; }
      if (!App.usuario || !App.usuario.rol) App.usuario = null;
      window.addEventListener('hashchange', App.mostrar);
      App.prepararEntrada();
      App.prepararSistema();
      App.usuario ? App.entrar(App.usuario.id, true) : App.verEntrada();
    },

    aplicarTema: function () {
      var aj = D.db.ajustes, c = App.colorHex();
      App.pintarColor(aj.color);
      // La barra del navegador en el celular toma el mismo tono oscuro que el menú.
      $('meta[name=theme-color]').content = '#' + [1, 3, 5].map(function (i) { return Math.round(parseInt(c.substr(i, 2), 16) * 0.55).toString(16).padStart(2, '0'); }).join('');
      document.querySelectorAll('.js-marca').forEach(function (el) { el.textContent = aj.marca; });
      document.title = aj.marca + ' · Venustiano Carranza (demo)';
    },
    colorHex: function () { return (COLORES[D.db.ajustes.color] || COLORES.guinda).hex; },
    // Un color puede traer su propio claro (sobre lo oscuro) y su propio tono de aviso; si no, usa los de base.css.
    pintarColor: function (k) {
      var c = COLORES[k] || COLORES.guinda, e = document.documentElement.style;
      e.setProperty('--acento', c.hex);
      [['--claro', c.claro], ['--chispa', c.chispa]].forEach(function (x) { if (x[1]) e.setProperty(x[0], x[1]); else e.removeProperty(x[0]); });
    },

    // ---------- Entrada ----------
    verEntrada: function () {
      $('#sistema').hidden = true; $('#entrada').hidden = false;
      if (!$('#entradaMapa').firstChild) $('#entradaMapa').innerHTML = App.svgMunicipio({ arte: true });
    },
    prepararEntrada: function () {
      var roles = document.querySelectorAll('.rol');
      roles.forEach(function (b) {
        b.addEventListener('click', function () {
          roles.forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
          $('#entUsuario').value = b.dataset.rol === 'admin' ? 'demo.admin' : 'demo.capturista';
          $('#entClave').value = 'demo';
          $('#entError').hidden = true;
        });
      });
      $('#formEntrada').addEventListener('submit', function (e) {
        e.preventDefault();
        var u = $('#entUsuario').value.trim().toLowerCase(), c = $('#entClave').value.trim();
        var cuenta = D.USUARIOS.filter(function (x) { return x.usuario === u; })[0];
        if (!cuenta || c !== 'demo') {
          $('#entError').textContent = 'Use demo.admin o demo.capturista, con la contraseña «demo».';
          $('#entError').hidden = false; return;
        }
        App.entrar(cuenta.id);
      });
    },
    entrar: function (id, silencioso) {
      App.usuario = D.usuario(id);
      try { localStorage.setItem('rt-sesion', id); } catch (e) { /* sin almacenamiento */ }
      $('#entrada').hidden = true; $('#sistema').hidden = false;
      $('#usuarioNombre').textContent = App.usuario.nombre;
      $('#avatar').textContent = App.usuario.nombre.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2);
      $('#rolChip').textContent = App.esAdmin() ? 'Administrador' : 'Capturista';
      $('#rolChip').className = 'rol-chip ' + (App.esAdmin() ? 'es-admin' : 'es-capt');
      App.pintarMenu();
      if (!silencioso) location.hash = '#/inicio';
      App.mostrar();
      if (!silencioso) App.aviso('Entró como ' + App.usuario.nombre, 'ok');
    },
    salir: function () {
      try { localStorage.removeItem('rt-sesion'); } catch (e) { /* nada */ }
      App.cerrarVista(); App.usuario = null; history.replaceState(null, '', location.pathname); App.verEntrada();
    },

    // ---------- Sistema ----------
    prepararSistema: function () {
      var btn = $('#usuarioBtn'), menu = $('#usuarioMenu');
      btn.addEventListener('click', function (e) {
        e.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden));
      });
      document.addEventListener('click', function () { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); });
      menu.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.accion === 'salir') App.salir();
        if (b.dataset.accion === 'cambiar') App.entrar(App.esAdmin() ? 'capturista' : 'admin');
      });
    },
    pintarMenu: function () {
      var items = MENU.filter(function (m) { return !m.soloAdmin || App.esAdmin(); });
      $('#menu').innerHTML = items.map(function (m) {
        return '<li><a href="#/' + m.id + '" data-vista="' + m.id + '">' + ico(m.ico) + '<span>' + m.titulo + '</span>' +
          (m.id === 'apoyos' ? '<b class="globo" id="globoApoyos" hidden></b>' : '') + '</a></li>';
      }).join('');
      $('#menuAbajo').innerHTML = items.map(function (m) {
        return '<a href="#/' + m.id + '" data-vista="' + m.id + '">' + ico(m.ico) + '<span>' + (m.corto || m.titulo) + '</span></a>';
      }).join('');
      App.actualizarGlobo();
    },
    actualizarGlobo: function () {
      var g = $('#globoApoyos'); if (!g) return;
      var n = D.db.apoyos.filter(function (a) { return a.estado === 'pendiente' && (App.esAdmin() || a.por === App.usuario.id); }).length;
      g.textContent = n; g.hidden = !n;
    },
    ruta: function () {
      var h = (location.hash || '#/inicio').slice(2).split('?');
      var partes = h[0].split('/'), q = {};
      (h[1] || '').split('&').forEach(function (kv) { if (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); } });
      return { vista: partes[0] || 'inicio', id: partes[1], q: q };
    },
    ir: function (h) { if (location.hash === h) App.mostrar(); else location.hash = h; },
    cerrarVista: function () { if (App.actual && App.actual.salir) App.actual.salir(); App.actual = null; },
    mostrar: function () {
      if (!App.usuario) return;
      var r = App.ruta(), def = MENU.filter(function (m) { return m.id === r.vista; })[0];
      if (!def || !App.vistas[r.vista] || (def.soloAdmin && !App.esAdmin())) { location.hash = '#/inicio'; return; }
      App.cerrarVista();
      document.querySelectorAll('[data-vista]').forEach(function (a) {
        var si = a.dataset.vista === r.vista; a.classList.toggle('activa', si);
        if (si) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      document.body.dataset.vista = r.vista;
      $('#tituloVista').textContent = def.titulo; $('#subVista').textContent = '';
      var y = window.scrollY, el = $('#vista'); el.innerHTML = ''; el.className = 'vista vista-' + r.vista + (App.conservar ? ' quieto' : '');
      App.actual = App.vistas[r.vista];
      App.actual.render(el, r);
      pintarIconos(el);
      window.scrollTo(0, App.conservar ? y : 0);  // al guardar algo, la pantalla se queda donde estaba
    },
    sub: function (t) { $('#subVista').textContent = t || ''; },
    refrescar: function () { D.guardar(); D.indexar(); App.actualizarGlobo(); App.conservar = true; App.mostrar(); App.conservar = false; },

    // ---------- Ventanas y avisos ----------
    modal: function (op) {
      var capa = $('#capaModal');
      capa.innerHTML = '<div class="modal ' + (op.clase || '') + '" role="dialog" aria-modal="true" aria-labelledby="modalTitulo">' +
        '<header><h2 id="modalTitulo">' + op.titulo + '</h2><button class="btn-icono" data-cerrar aria-label="Cerrar">' + ico('x') + '</button></header>' +
        '<div class="modal-cuerpo">' + (op.html || '') + '</div>' +
        (op.acciones ? '<footer>' + op.acciones.map(function (a, i) {
          return '<button class="btn ' + (a.clase || 'btn-secundario') + '" data-i="' + i + '">' + (a.ico ? ico(a.ico) : '') + a.texto + '</button>';
        }).join('') + '</footer>' : '') + '</div>';
      capa.hidden = false; document.body.classList.add('con-modal');
      pintarIconos(capa);
      var cerrar = function () { if (op.alCerrar) op.alCerrar(); capa.hidden = true; capa.innerHTML = ''; document.body.classList.remove('con-modal'); document.removeEventListener('keydown', tecla); };
      var tecla = function (e) { if (e.key === 'Escape') cerrar(); };
      document.addEventListener('keydown', tecla);
      capa.onclick = function (e) {
        if (e.target === capa || e.target.closest('[data-cerrar]')) return cerrar();
        var b = e.target.closest('footer button'); if (!b) return;
        var a = op.acciones[+b.dataset.i];
        if (!a.accion || a.accion(capa.querySelector('.modal'), cerrar) !== false) cerrar();
      };
      if (op.alAbrir) op.alAbrir(capa.querySelector('.modal'), cerrar);
      var f = capa.querySelector('input:not([type=hidden]), select, textarea'); if (f && !op.sinFoco) f.focus();
      return cerrar;
    },
    confirmar: function (titulo, texto, siTexto, accion) {
      App.modal({ titulo: titulo, html: '<p>' + texto + '</p>', acciones: [
        { texto: 'Cancelar' }, { texto: siTexto, clase: 'btn-primario', accion: accion }] });
    },
    aviso: function (texto, tipo) {
      var el = document.createElement('div');
      el.className = 'aviso ' + (tipo || '');
      el.innerHTML = ico(tipo === 'mal' ? 'ban' : 'check') + '<span>' + App.esc(texto) + '</span>';
      $('#avisos').appendChild(el);
      setTimeout(function () { el.classList.add('fuera'); }, 3200);
      setTimeout(function () { el.remove(); }, 3700);
    },

    // ---------- Utilidades ----------
    // Los teléfonos de la demo son inventados: se tapan para no exhibir por casualidad el número de alguien real.
    telProtegido: function (t) { return t.slice(0, 3) + ' ••• ••' + t.slice(-2); },
    esc: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
    num: function (n) { return Number(n).toLocaleString('es-MX'); },
    pct: function (a, b) { return b ? Math.round(a * 100 / b) : 0; },
    fecha: function (t, conHora) {
      var d = new Date(t), o = { day: 'numeric', month: 'short' };
      if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
      return d.toLocaleDateString('es-MX', o) + (conHora ? ', ' + d.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }) : '');
    },
    hace: function (t) {
      var m = Math.round((Date.now() - t) / 60000);
      if (m < 1) return 'ahora';
      if (m < 60) return 'hace ' + m + ' min';
      var h = Math.round(m / 60); if (h < 24) return 'hace ' + h + ' h';
      var d = Math.round(h / 24); if (d === 1) return 'ayer';
      return d < 8 ? 'hace ' + d + ' días' : App.fecha(t);
    },
    opcionesSeccion: function (sel, conTodas) {
      return (conTodas ? '<option value="">Todas las secciones</option>' : '') + window.GEO_CARRANZA.secciones.map(function (s) {
        return '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>Sección ' + s.id + ' · ' + App.esc(s.nombre) + '</option>';
      }).join('');
    },
    descargar: function (nombre, texto, tipo) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\ufeff' + texto], { type: tipo || 'text/csv;charset=utf-8' }));
      a.download = nombre; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    },

    // Dibujo del municipio en SVG (arte de la entrada y miniaturas): proyección simple, suficiente a esta escala.
    svgMunicipio: function (op) {
      var G = window.GEO_CARRANZA, k = Math.cos(G.centro[0] * Math.PI / 180);
      var b = [90, 180, -90, -180];
      G.municipio.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
      var W = 1000, esc = W / ((b[3] - b[1]) * k), H = Math.round((b[2] - b[0]) * esc);
      var xy = function (p) { return ((p[1] - b[1]) * k * esc).toFixed(1) + ',' + ((b[2] - p[0]) * esc).toFixed(1); };
      var camino = function (anillo) { return 'M' + anillo.map(xy).join('L') + 'Z'; };
      var s = '<svg viewBox="-20 -20 ' + (W + 40) + ' ' + (H + 40) + '" class="svg-mun' + (op.arte ? ' arte' : '') + '">';
      var st = D.statsSeccion(), max = Math.max.apply(null, G.secciones.map(function (x) { return st[x.id].avance; }).concat([1]));
      G.secciones.forEach(function (sec, i) {
        s += '<path class="sec" style="fill:' + App.tono(st[sec.id].avance / max) + ';animation-delay:' + (i * 0.06).toFixed(2) + 's" d="' + sec.anillos.map(camino).join('') + '"/>';
      });
      s += '<path class="mun" d="' + camino(G.municipio) + '"/>';
      G.localidades.forEach(function (l, i) {
        var c = xy([l.lat, l.lng]).split(',');
        s += '<circle class="loc" style="animation-delay:' + (1 + i * 0.15).toFixed(2) + 's" cx="' + c[0] + '" cy="' + c[1] + '" r="' + (l.tipo === 'cabecera' ? 11 : 7) + '"/>';
        if (op.arte && !/Nuevo Soyatitán|El Calvito/.test(l.nombre)) {
          var izq = /Pujiltic/.test(l.nombre);  // a la izquierda para no encimarse con Soyatitán
          s += '<text x="' + (+c[0] + (izq ? -14 : 14)) + '" y="' + (+c[1] + (/Belisario/.test(l.nombre) ? -14 : 6)) + '"' + (izq ? ' text-anchor="end"' : '') + '>' +
            App.esc(l.nombre.replace('San Francisco Pujiltic', 'Pujiltic')) + '</text>';
        }
      });
      return s + '</svg>';
    }
  };
})();
