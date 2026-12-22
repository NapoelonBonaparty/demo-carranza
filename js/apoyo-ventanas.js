// Ventanas de Apoyos: registrar una solicitud (para una persona o varias de un grupo), turnarla a una oficina,
// marcar si se entregó o no procedió, su hoja con el recorrido, el comprobante y el catálogo.
(function () {
  var D = window.Datos;
  var que = function (a) { return a.cantidad + ' × ' + App.esc(D.tipo[a.tipo].nombre); };
  var oficinas = function (sel) { return D.OFICINAS.map(function (o) { return '<option' + (o === sel ? ' selected' : '') + '>' + App.esc(o) + '</option>'; }).join(''); };

  function mover(a, tipo) { D.mov({ tipo: tipo, persona: a.persona, apoyo: a.id, por: App.usuario.id, seccion: D.porId[a.persona].seccion, nota: tipo === 'rechazo' ? a.motivo : '' }); }

  App.formApoyo = function (personaId, grupoId) {
    var A = App, admin = A.esAdmin(), elegida = personaId ? D.porId[personaId] : null, varias = !!grupoId;
    A.modal({
      titulo: 'Nueva solicitud', clase: 'modal-form',
      html: '<form class="form" onsubmit="return false">' + (personaId ? '' : '<div class="segmentos sol-para" role="group" aria-label="Para quién es"><button type="button" data-para="una">Para una persona</button><button type="button" data-para="varias">Para varias de un grupo</button></div>') +
        '<div class="campo"><div id="apPersona"></div></div>' +
        '<div class="fila-2"><label class="campo"><span>Qué necesita</span><select name="tipo">' + D.db.tipos.map(function (t) { return '<option value="' + t.id + '">' + A.esc(t.nombre) + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo"><span>Cantidad<span class="solo-varias"> para cada quien</span></span><input name="cantidad" type="number" min="1" max="50" value="1" inputmode="numeric"></label></div>' +
        '<p class="suave sol-req" id="apReq"></p>' +
        '<label class="campo"><span>Para qué lo necesita</span><input name="nota" maxlength="120" placeholder="Ej.: el viento le levantó el techo"></label>' +
        (admin ? '<label class="campo"><span>Turnar a</span><select name="dep">' + oficinas() + '<option value="">Dejarla por revisar</option></select></label>'
          : '<p class="suave">' + ico('clock') + ' El administrador la revisa y la turna a la oficina que toca.</p>') + '<p class="error-form" role="alert" hidden></p></form>',
      alAbrir: function (m) {
        var caja = m.querySelector('#apPersona'), tipo = m.querySelector('[name=tipo]');
        var requisitos = function () {
          var t = D.tipo[tipo.value];
          m.querySelector('#apReq').innerHTML = '<b>Se pide:</b> ' + A.esc(t.req || 'INE') + '. ' + (t.existencia == null ? '' : t.existencia > 0 ? 'Quedan ' + A.num(t.existencia) + ' en el cupo de ' + A.esc(t.dep) + '.' : '<b>Ya no hay cupo en ' + A.esc(t.dep) + '.</b>');
          if (m.querySelector('[name=dep]')) m.querySelector('[name=dep]').value = t.dep;
        };
        var fijar = function (p) {
          elegida = p;
          caja.innerHTML = '<div class="elegida"><span class="avatar chico">' + p.nombre[0] + p.ap1[0] + '</span><span><b>' + A.esc(D.nombre(p)) + '</b><small>Sección ' + p.seccion +
            (p.grupo ? ' · ' + A.esc(D.porId[p.grupo].nombre) : '') + '</small></span>' + (personaId ? '' : '<button type="button" class="btn-texto" id="apOtra">Cambiar</button>') + '</div>';
          var o = caja.querySelector('#apOtra'); if (o) o.addEventListener('click', buscar);
        };
        var buscar = function () {
          elegida = null;
          caja.innerHTML = '<label class="buscador">' + ico('search') + '<input id="apBuscar" type="search" placeholder="Escriba el nombre de la persona" aria-label="Buscar persona"></label><ul class="lista-elegir" id="apLista"></ul>';
          var campo = caja.querySelector('#apBuscar'), pintar = function () {
            var t = campo.value.trim(), lista = t.length < 2 ? [] : A.buscarPersonas(t, 8);
            caja.querySelector('#apLista').innerHTML = t.length < 2 ? '<li class="vacio">Escriba al menos dos letras.</li>' : lista.map(function (p) {
              return '<li><button type="button" data-id="' + p.id + '"><span class="avatar chico">' + p.nombre[0] + p.ap1[0] + '</span><span><b>' + A.esc(D.nombre(p)) + '</b><small>Sección ' + p.seccion + '</small></span></button></li>';
            }).join('') || '<li class="vacio">Nadie con ese nombre.</li>';
          };
          campo.addEventListener('input', pintar); pintar();
        };
        var grupo = function () {
          caja.innerHTML = '<label class="campo"><span>Grupo</span><select id="apGrupo">' + A.opcionesGrupo('01', grupoId).replace('<option value="">Sin grupo</option>', '') + '</select></label>' +
            '<div class="sol-marcar"><span id="apCuantas"></span><button type="button" class="btn-texto" id="apTodas">Marcar a todos</button></div><ul class="sol-gente" id="apGente"></ul>';
          var sel = caja.querySelector('#apGrupo'), cuenta = function () {
            var n = caja.querySelectorAll('#apGente input:checked').length, de = caja.querySelectorAll('#apGente input').length;
            caja.querySelector('#apCuantas').textContent = n + ' de ' + de + ' marcadas'; caja.querySelector('#apTodas').textContent = n === de && n ? 'Quitar a todos' : 'Marcar a todos';
          };
          var pintar = function () {
            caja.querySelector('#apGente').innerHTML = D.integrantes(sel.value).sort(function (a, b) { return D.nombre(a).localeCompare(D.nombre(b)); }).map(function (p) {
              return '<li><label><input type="checkbox" value="' + p.id + '"> ' + A.esc(D.nombre(p)) + '</label></li>'; }).join('') || '<li class="vacio">Ese grupo no tiene integrantes.</li>';
            cuenta();
          };
          sel.addEventListener('change', pintar); caja.querySelector('#apGente').addEventListener('change', cuenta);
          caja.querySelector('#apTodas').addEventListener('click', function () {
            var cs = [].slice.call(caja.querySelectorAll('#apGente input')), poner = !cs.every(function (c) { return c.checked; });
            cs.forEach(function (c) { c.checked = poner; }); cuenta();
          });
          pintar();
        };
        var modo = function (v) {
          varias = v; m.classList.toggle('para-varias', v);
          m.querySelectorAll('[data-para]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.para === 'varias') === v)); });
          if (v) grupo(); else if (elegida) fijar(elegida); else buscar();
        };
        m.addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b) return;
          if (b.dataset.para) modo(b.dataset.para === 'varias');
          if (b.dataset.id) fijar(D.porId[b.dataset.id]);
        });
        tipo.addEventListener('change', requisitos); requisitos(); modo(varias);
      },
      acciones: [{ texto: 'Cancelar' }, { texto: 'Guardar solicitud', clase: 'btn-primario', ico: 'check', accion: function (m) {
        var f = m.querySelector('form').elements, err = m.querySelector('.error-form'), cant = +f.cantidad.value;
        var ids = varias ? [].map.call(m.querySelectorAll('#apGente input:checked'), function (c) { return c.value; }) : elegida ? [elegida.id] : [];
        var mal = !ids.length ? (varias ? 'Marque al menos a una persona del grupo.' : 'Escoja a la persona.') : !(cant >= 1 && cant <= 50 && cant % 1 === 0) ? 'La cantidad va de 1 a 50.' : '';
        if (mal) { err.textContent = mal; err.hidden = false; return false; }
        var dep = admin ? f.dep.value : '', ya = Date.now();
        ids.forEach(function (id) {
          var a = { id: D.nuevoId('a'), persona: id, tipo: f.tipo.value, cantidad: cant, estado: dep ? 'turnado' : 'pendiente', fecha: ya, pedido: ya, turno: dep ? ya : null, dep: dep || null,
            por: A.usuario.id, folio: D.folio(), nota: f.nota.value.trim() };
          D.db.apoyos.push(a); D.porId[a.id] = a; mover(a, 'solicitud'); if (dep) mover(a, 'turno');
        });
        A.aviso(ids.length === 1 ? 'Solicitud guardada' + (dep ? ' y turnada ' + D.aOficina(dep) : '') : ids.length + ' solicitudes guardadas' + (dep ? ' y turnadas ' + D.aOficina(dep) : ''), 'ok');
        A.apoyosEn(dep ? 'turnado' : 'pendiente');
        if (A.ruta().vista === 'apoyos') A.refrescar(); else { D.guardar(); D.indexar(); A.actualizarGlobo(); A.ir('#/apoyos'); }
      } }]
    });
  };

  function turnar(a) {
    var A = App, p = D.porId[a.persona];
    A.modal({
      titulo: 'Turnar solicitud', clase: 'modal-form',
      html: '<p><b>' + A.esc(D.nombre(p)) + '</b> pide ' + que(a) + (a.nota ? ': «' + A.esc(a.nota) + '»' : '') + '.</p><label class="campo"><span>Oficina que la atiende</span><select id="tuDep">' + oficinas(D.tipo[a.tipo].dep) + '</select></label>',
      acciones: [{ texto: 'Cancelar' }, { texto: 'Turnar', clase: 'btn-primario', ico: 'swap', accion: function (m) {
        a.dep = m.querySelector('#tuDep').value; a.turno = a.fecha = Date.now(); a.estado = 'turnado'; mover(a, 'turno');
        A.aviso('Turnada ' + D.aOficina(a.dep), 'ok'); A.refrescar();
      } }]
    });
  }
  function entregada(a) {
    var t = D.tipo[a.tipo];
    if (t.existencia != null && t.existencia < a.cantidad) return App.aviso('No alcanza el cupo: quedan ' + t.existencia + ' de ' + t.nombre, 'mal');
    App.confirmar('Marcar como entregado', '¿' + App.esc(a.dep) + ' ya entregó ' + que(a) + ' a <b>' + App.esc(D.nombre(D.porId[a.persona])) + '</b>?', 'Sí, ya se entregó', function () {
      if (t.existencia != null) t.existencia -= a.cantidad;
      a.estado = 'entregado'; a.fecha = Date.now(); mover(a, 'apoyo'); App.aviso('Marcado como entregado', 'ok'); App.refrescar();
    });
  }
  function noProcede(a) {
    var A = App;
    A.modal({
      titulo: 'No procede', clase: 'modal-form',
      html: '<p>' + que(a) + ' para <b>' + A.esc(D.nombre(D.porId[a.persona])) + '</b>.</p><label class="campo"><span>Motivo (para poder explicárselo)</span><select id="npMotivo">' + D.NO_PROCEDE.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></label>',
      acciones: [{ texto: 'Cancelar' }, { texto: 'Guardar', clase: 'btn-peligro', ico: 'ban', accion: function (m) {
        a.motivo = m.querySelector('#npMotivo').value; a.estado = 'rechazado'; a.fecha = Date.now(); mover(a, 'rechazo'); A.aviso('Quedó como no procedió'); A.refrescar();
      } }]
    });
  }

  // La hoja de una solicitud: su recorrido completo y lo que sigue.
  function hoja(a) {
    var A = App, p = D.porId[a.persona], admin = A.esAdmin(), cerrada = a.estado === 'entregado' || a.estado === 'rechazado';
    var paso = function (listo, titulo, detalle) { return '<li class="' + (listo ? 'listo' : '') + '"><b>' + titulo + '</b><small>' + detalle + '</small></li>'; };
    var dias = Math.max(0, Math.round((a.fecha - a.pedido) / D.DIA)), ac = [{ texto: 'Cerrar' }];
    var luego = function (fn) { return function (m, cerrar) { cerrar(); fn(a); return false; }; };
    if (admin && !cerrada) ac.push({ texto: 'No procede', ico: 'ban', accion: luego(noProcede) });
    if (admin && a.estado === 'pendiente') ac.push({ texto: 'Turnar', clase: 'btn-primario', ico: 'swap', accion: luego(turnar) });
    if (admin && a.estado === 'turnado') ac.push({ texto: 'Ya se entregó', clase: 'btn-primario', ico: 'check', accion: luego(entregada) });
    if (a.estado === 'entregado') ac.push({ texto: 'Comprobante', clase: 'btn-primario', ico: 'printer', accion: luego(comprobante) });
    A.modal({
      titulo: 'Solicitud ' + a.folio, clase: 'modal-form', sinFoco: true, acciones: ac,
      html: '<div class="hoja-sol"><span class="estado e-' + a.estado + '">' + D.ESTADOS[a.estado] + '</span><h3>' + que(a) + '</h3>' +
        '<p>Para <button class="enlace-btn" data-ver>' + A.esc(D.nombre(p)) + '</button>, sección ' + p.seccion + (p.grupo ? ', ' + A.esc(D.porId[p.grupo].nombre) : '') + '</p>' + (a.nota ? '<p class="suave">«' + A.esc(a.nota) + '»</p>' : '') +
        '<ol class="recorrido">' + paso(true, 'Se pidió', A.fecha(a.pedido, true) + ' · la registró ' + A.esc(D.usuario(a.por).nombre)) +
        (a.turno || !cerrada ? paso(!!a.turno, a.turno ? 'Se turnó ' + A.esc(D.aOficina(a.dep)) : 'Turnar a una oficina', a.turno ? A.fecha(a.turno, true) : 'Le toca ' + A.esc(D.aOficina(D.tipo[a.tipo].dep))) : '') +
        (a.estado === 'rechazado' ? paso(true, 'No procedió', A.fecha(a.fecha, true) + (a.motivo ? ' · ' + A.esc(a.motivo) : '')) :
          paso(a.estado === 'entregado', a.estado === 'entregado' ? 'Se entregó' : 'Entrega', a.estado === 'entregado' ? A.fecha(a.fecha, true) + ' · tardó ' + dias + (dias === 1 ? ' día' : ' días') : 'En espera')) + '</ol></div>',
      alAbrir: function (m, cerrar) { m.querySelector('[data-ver]').addEventListener('click', function () { cerrar(); A.fichaPersona(p.id); }); }
    });
  }

  function comprobante(a) {
    var A = App, p = D.porId[a.persona], s = D.seccion[p.seccion];
    A.modal({
      titulo: 'Comprobante ' + a.folio, clase: 'modal-comprobante', sinFoco: true,
      html: '<div class="comprobante" id="comprobante"><div class="cp-cab"><span class="logo"></span><div><b>' + A.esc(D.db.ajustes.marca) + '</b><small>Venustiano Carranza, Chiapas</small></div>' +
        '<span class="cp-folio">Folio ' + a.folio + '</span></div><h3>Comprobante de entrega de apoyo</h3>' +
        '<dl><dt>Recibe</dt><dd>' + A.esc(D.nombre(p)) + '</dd><dt>Sección</dt><dd>' + s.id + ' · ' + A.esc(s.nombre) + '</dd><dt>Apoyo</dt><dd>' + que(a) + '</dd>' +
        '<dt>Entrega</dt><dd>' + A.esc(a.dep) + '</dd><dt>Se pidió</dt><dd>' + A.fecha(a.pedido) + '</dd><dt>Se entregó</dt><dd>' + A.fecha(a.fecha, true) + '</dd><dt>Gestionó</dt><dd>' + A.esc(D.usuario(a.por).nombre) + '</dd></dl>' +
        '<div class="cp-firmas"><span>Firma de quien recibe</span><span>Firma y sello de la oficina</span></div><p class="cp-demo">Documento de demostración · sin validez</p></div>',
      acciones: [{ texto: 'Cerrar' }, { texto: 'Imprimir', clase: 'btn-primario', ico: 'printer', accion: function () { window.print(); return false; } }]
    });
  }

  function tipo(t) {
    var A = App;
    A.modal({
      titulo: t ? 'Editar apoyo' : 'Agregar al catálogo', clase: 'modal-form',
      html: '<form class="form" onsubmit="return false"><label class="campo"><span>Nombre del apoyo</span><input name="nombre" maxlength="40" value="' + A.esc(t ? t.nombre : '') + '" placeholder="Ej.: Lentes"></label>' +
        '<div class="fila-2"><label class="campo"><span>Oficina que lo atiende</span><select name="dep">' + oficinas(t && t.dep) + '</select></label>' +
        '<label class="campo"><span>Cupo disponible</span><input name="cupo" type="number" min="0" max="99999" value="' + (t && t.existencia != null ? t.existencia : '') + '" placeholder="Vacío: sin tope" inputmode="numeric"></label></div>' +
        '<label class="campo"><span>Requisitos</span><input name="req" maxlength="120" value="' + A.esc(t ? t.req : '') + '" placeholder="Ej.: INE y receta"></label><p class="error-form" role="alert" hidden></p></form>',
      acciones: [{ texto: 'Cancelar' }, { texto: 'Guardar', clase: 'btn-primario', ico: 'check', accion: function (m) {
        var f = m.querySelector('form').elements, n = f.nombre.value.trim(), c = f.cupo.value.trim(), e = m.querySelector('.error-form');
        if (n.length < 3 || (c && !(/^\d+$/.test(c)))) { e.textContent = n.length < 3 ? 'Escriba el nombre del apoyo.' : 'El cupo debe ser un número entero.'; e.hidden = false; return false; }
        if (!t) { t = { id: D.nuevoId('t'), unidad: 'pieza', max: 1 }; D.db.tipos.push(t); }
        t.nombre = n; t.dep = f.dep.value; t.existencia = c ? +c : null; t.req = f.req.value.trim() || 'INE';
        A.aviso('Catálogo actualizado', 'ok'); A.refrescar();
      } }]
    });
  }

  App.apoyos = { turnar: turnar, entregada: entregada, noProcede: noProcede, hoja: hoja, comprobante: comprobante, tipo: tipo, que: que };
})();
