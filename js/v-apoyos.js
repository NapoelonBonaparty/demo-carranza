// Apoyos: inventario, entregas, pedidos por aprobar (el capturista pide, el administrador aprueba) y comprobante.
(function () {
  var D = window.Datos;
  var pestana = 'entregas';

  function entregar(a) {
    var t = D.tipo[a.tipo];
    if (t.existencia < a.cantidad) { App.aviso('No alcanza: quedan ' + t.existencia + ' de ' + t.nombre, 'mal'); return false; }
    t.existencia -= a.cantidad; a.estado = 'entregado'; a.fecha = Date.now();
    D.mov({ tipo: 'apoyo', persona: a.persona, apoyo: a.id, por: App.usuario.id, seccion: D.porId[a.persona].seccion });
    return true;
  }

  App.formApoyo = function (personaId) {
    var A = App, admin = A.esAdmin(), elegida = personaId ? D.porId[personaId] : null;
    A.modal({
      titulo: admin ? 'Entregar apoyo' : 'Pedir apoyo', clase: 'modal-form',
      html: '<form class="form" onsubmit="return false"><div class="campo"><span>Persona</span>' +
        '<div id="apPersona">' + (elegida ? '' : '<label class="buscador">' + ico('search') + '<input id="apBuscar" type="search" placeholder="Escriba el nombre" aria-label="Buscar persona"></label><ul class="lista-elegir" id="apLista"></ul>') + '</div></div>' +
        '<div class="fila-2"><label class="campo"><span>Tipo de apoyo</span><select name="tipo">' + D.db.tipos.map(function (t) {
          return '<option value="' + t.id + '"' + (t.existencia ? '' : ' disabled') + '>' + A.esc(t.nombre) + ' (quedan ' + t.existencia + ')</option>'; }).join('') + '</select></label>' +
        '<label class="campo"><span>Cantidad</span><input name="cantidad" type="number" min="1" max="50" value="1" inputmode="numeric"></label></div>' +
        '<label class="campo"><span>Nota</span><input name="nota" placeholder="' + (admin ? 'Ej.: entregado en su domicilio' : 'Ej.: su casa perdió el techo con la lluvia') + '"></label>' +
        (admin ? '' : '<p class="suave">' + ico('clock') + ' El pedido queda en espera hasta que el administrador lo apruebe.</p>') + '<p class="error-form" hidden></p></form>',
      alAbrir: function (m) {
        var caja = m.querySelector('#apPersona');
        var fijar = function (p) {
          elegida = p;
          caja.innerHTML = '<div class="elegida"><span class="avatar chico">' + p.nombre[0] + p.ap1[0] + '</span><span><b>' + A.esc(D.nombre(p)) + '</b><small>Sección ' + p.seccion +
            (p.grupo ? ' · ' + A.esc(D.porId[p.grupo].nombre) : '') + '</small></span>' + (personaId ? '' : '<button type="button" class="btn-texto" id="apOtra">Cambiar</button>') + '</div>';
          var o = caja.querySelector('#apOtra'); if (o) o.addEventListener('click', function () { personaId = null; elegida = null; App.formApoyo(); });
        };
        if (elegida) return fijar(elegida);
        var pintar = function () {
          var t = m.querySelector('#apBuscar').value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          var lista = t.length < 2 ? [] : D.db.personas.filter(function (p) {
            var h = D.nombre(p).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            return t.split(/\s+/).every(function (w) { return h.indexOf(w) >= 0; });
          }).slice(0, 8);
          m.querySelector('#apLista').innerHTML = t.length < 2 ? '<li class="vacio">Escriba al menos dos letras.</li>' : lista.map(function (p) {
            return '<li><button type="button" data-id="' + p.id + '"><span class="avatar chico">' + p.nombre[0] + p.ap1[0] + '</span><span><b>' + A.esc(D.nombre(p)) + '</b><small>Sección ' + p.seccion + '</small></span></button></li>';
          }).join('') || '<li class="vacio">Nadie con ese nombre.</li>';
        };
        m.querySelector('#apBuscar').addEventListener('input', pintar); pintar();
        m.querySelector('#apLista').addEventListener('click', function (e) { var b = e.target.closest('button[data-id]'); if (b) fijar(D.porId[b.dataset.id]); });
      },
      acciones: [{ texto: 'Cancelar' }, { texto: admin ? 'Entregar' : 'Enviar pedido', clase: 'btn-primario', ico: admin ? 'gift' : 'clock', accion: function (m) {
        var f = m.querySelector('form'), err = m.querySelector('.error-form');
        if (!elegida) { err.textContent = 'Escoja a la persona.'; err.hidden = false; return false; }
        var a = { id: D.nuevoId('a'), persona: elegida.id, tipo: f.elements.tipo.value, cantidad: Math.max(1, +f.elements.cantidad.value || 1),
          estado: 'pendiente', fecha: Date.now(), por: A.usuario.id, folio: 'VC-' + (1000 + D.db.apoyos.length), nota: f.elements.nota.value.trim() };
        if (admin) {
          if (D.tipo[a.tipo].existencia < a.cantidad) { err.textContent = 'Solo quedan ' + D.tipo[a.tipo].existencia + ' en bodega.'; err.hidden = false; return false; }
          D.db.apoyos.push(a); entregar(a);
          A.aviso('Apoyo entregado a ' + D.nombre(elegida), 'ok');
        } else {
          D.db.apoyos.push(a);
          D.mov({ tipo: 'solicitud', persona: a.persona, apoyo: a.id, por: A.usuario.id, seccion: elegida.seccion });
          A.aviso('Pedido enviado: espera aprobación', 'ok');
        }
        pestana = admin ? 'entregas' : 'pendientes';
        if (A.ruta().vista === 'apoyos') A.refrescar(); else { D.guardar(); D.indexar(); A.actualizarGlobo(); A.ir('#/apoyos'); }
      } }]
    });
  };

  function comprobante(a) {
    var A = App, p = D.porId[a.persona], t = D.tipo[a.tipo], s = D.seccion[p.seccion];
    A.modal({
      titulo: 'Comprobante ' + a.folio, clase: 'modal-comprobante', sinFoco: true,
      html: '<div class="comprobante" id="comprobante"><div class="cp-cab"><span class="logo"></span><div><b>' + A.esc(D.db.ajustes.marca) + '</b><small>Venustiano Carranza, Chiapas</small></div>' +
        '<span class="cp-folio">Folio ' + a.folio + '</span></div><h3>Comprobante de entrega de apoyo</h3>' +
        '<dl><dt>Recibe</dt><dd>' + A.esc(D.nombre(p)) + '</dd><dt>Sección</dt><dd>' + s.id + ' · ' + A.esc(s.nombre) + '</dd>' +
        '<dt>Apoyo</dt><dd>' + a.cantidad + ' × ' + A.esc(t.nombre) + '</dd>' +
        '<dt>Fecha</dt><dd>' + A.fecha(a.fecha, true) + '</dd><dt>Entregó</dt><dd>' + A.esc(D.usuario(a.por === 'admin' ? 'admin' : a.por).nombre) + '</dd></dl>' +
        '<div class="cp-firmas"><span>Firma de quien recibe</span><span>Firma de quien entrega</span></div><p class="cp-demo">Documento de demostración · sin validez</p></div>',
      acciones: [{ texto: 'Cerrar' }, { texto: 'Imprimir', clase: 'btn-primario', ico: 'printer', accion: function () { window.print(); return false; } }]
    });
  }

  App.vistas.apoyos = {
    render: function (el, ruta) {
      var A = App, admin = A.esAdmin();
      var pend = D.db.apoyos.filter(function (a) { return a.estado === 'pendiente' && (admin || a.por === A.usuario.id); });
      var entregados = D.db.apoyos.filter(function (a) { return a.estado === 'entregado'; });
      var dados = {}; entregados.forEach(function (a) { dados[a.tipo] = (dados[a.tipo] || 0) + a.cantidad; });
      A.sub(admin ? 'Bodega, entregas y pedidos' : 'Pida apoyos para su gente');
      el.innerHTML = '<div class="herramientas fin"><button class="btn btn-primario" id="aNuevo">' + ico('gift') + (admin ? 'Entregar apoyo' : 'Pedir apoyo') + '</button></div>' +
        '<div class="bodega">' + D.db.tipos.map(function (t) {
          var total = t.existencia + (dados[t.id] || 0), bajo = t.existencia < total * 0.15;
          return '<div class="bod' + (bajo ? ' bajo' : '') + '"><span class="bod-ico">' + ico('package') + '</span><b>' + A.esc(t.nombre) + '</b>' +
            '<strong>' + A.num(t.existencia) + '</strong><small>en bodega · ' + A.num(dados[t.id] || 0) + ' entregados</small>' +
            '<span class="barra-av"><span style="width:' + A.pct(t.existencia, total) + '%"></span></span></div>';
        }).join('') + '</div>' +
        '<div class="pestanas" role="tablist"><button role="tab" data-p="entregas" aria-selected="' + (pestana === 'entregas') + '">Entregados (' + entregados.length + ')</button>' +
        '<button role="tab" data-p="pendientes" aria-selected="' + (pestana === 'pendientes') + '">' + (admin ? 'Por aprobar' : 'Mis pedidos') + ' (' + pend.length + ')</button>' +
        '<button role="tab" data-p="secciones" aria-selected="' + (pestana === 'secciones') + '">Por sección</button></div><div id="aCuerpo" class="tarjeta"></div>';

      var cuerpo = el.querySelector('#aCuerpo');
      var fila = function (a, acciones) {
        var p = D.porId[a.persona], t = D.tipo[a.tipo];
        return '<li class="ap-fila"><span class="estado e-' + a.estado + '">' + a.estado + '</span><div class="ap-txt"><button class="btn-texto ap-nom" data-ficha="' + p.id + '">' + A.esc(D.nombre(p)) + '</button>' +
          '<small>' + a.cantidad + ' × ' + A.esc(t.nombre) + ' · Sección ' + p.seccion + ' · ' + A.hace(a.fecha) + ' · ' + A.esc(D.usuario(a.por).nombre) + (a.nota ? ' · «' + A.esc(a.nota) + '»' : '') + '</small></div>' +
          '<div class="ap-acc">' + acciones + '</div></li>';
      };
      var pintar = function () {
        el.querySelectorAll('.pestanas button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.p === pestana)); });
        if (pestana === 'entregas') {
          cuerpo.innerHTML = '<ul class="ap-lista">' + entregados.slice().sort(function (a, b) { return b.fecha - a.fecha; }).slice(0, 80).map(function (a) {
            return fila(a, '<button class="btn btn-secundario btn-chico" data-comp="' + a.id + '">' + ico('printer') + 'Comprobante</button>');
          }).join('') + '</ul>';
        } else if (pestana === 'pendientes') {
          var todos = D.db.apoyos.filter(function (a) { return a.estado !== 'entregado' && (admin ? a.estado === 'pendiente' : a.por === A.usuario.id); })
            .sort(function (a, b) { return b.fecha - a.fecha; });
          cuerpo.innerHTML = todos.length ? '<ul class="ap-lista">' + todos.map(function (a) {
            return fila(a, admin && a.estado === 'pendiente' ? '<button class="btn btn-primario btn-chico" data-ok="' + a.id + '">' + ico('check') + 'Aprobar y entregar</button>' +
              '<button class="btn btn-secundario btn-chico" data-no="' + a.id + '">' + ico('ban') + 'Rechazar</button>' : '');
          }).join('') + '</ul>' : '<p class="vacio">No hay pedidos en espera.</p>';
        } else {
          var st = D.statsSeccion(), orden = window.GEO_CARRANZA.secciones.slice().sort(function (a, b) { return st[b.id].apoyos - st[a.id].apoyos; });
          var max = Math.max(1, st[orden[0].id].apoyos);
          cuerpo.innerHTML = '<ul class="barras">' + orden.map(function (s) {
            return '<li class="con-enlace"><a href="#/mapa?seccion=' + s.id + '"><span class="b-et">' + s.id + ' · ' + A.esc(s.nombre) + '</span><span class="b-pista"><span class="b-val" style="width:' +
              Math.max(2, st[s.id].apoyos * 100 / max) + '%"></span></span><span class="b-num">' + st[s.id].apoyos + (st[s.id].pendientes ? ' <small>+' + st[s.id].pendientes + ' en espera</small>' : '') + '</span></a></li>';
          }).join('') + '</ul>';
        }
        pintarIconos(cuerpo);
      };
      el.querySelector('.pestanas').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { pestana = b.dataset.p; pintar(); } });
      el.querySelector('#aNuevo').addEventListener('click', function () { App.formApoyo(); });
      cuerpo.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.ficha) App.fichaPersona(b.dataset.ficha);
        if (b.dataset.comp) comprobante(D.porId[b.dataset.comp]);
        if (b.dataset.ok) { var a = D.porId[b.dataset.ok]; if (entregar(a)) { A.aviso('Aprobado y entregado a ' + D.nombre(D.porId[a.persona]), 'ok'); A.refrescar(); } }
        if (b.dataset.no) {
          var r = D.porId[b.dataset.no];
          A.confirmar('Rechazar pedido', '¿Rechazar ' + r.cantidad + ' × ' + A.esc(D.tipo[r.tipo].nombre) + ' para ' + A.esc(D.nombre(D.porId[r.persona])) + '?', 'Rechazar', function () {
            r.estado = 'rechazado';
            D.mov({ tipo: 'rechazo', persona: r.persona, apoyo: r.id, por: A.usuario.id, seccion: D.porId[r.persona].seccion });
            A.aviso('Pedido rechazado'); A.refrescar();
          });
        }
      });
      pintar();
      if (ruta.q.nuevo) { history.replaceState(null, '', '#/apoyos'); App.formApoyo(); }
    }
  };
})();
