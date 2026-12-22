// Ventanas de Grupos: crear o editar, agregar, mover o sacar a alguien, cambiar quién lo lleva y revisar nombres repetidos.
(function () {
  var D = window.Datos;
  var DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  // Alta y edición son la misma ventana: sin grupo, crea uno.
  function editar(g) {
    var A = App, r = (g && g.reune || '').split(', ');
    A.modal({
      titulo: g ? 'Editar grupo' : 'Nuevo grupo', clase: 'modal-form',
      html: '<form class="form" onsubmit="return false"><label class="campo"><span>Nombre del grupo</span><input name="nombre" maxlength="60" value="' + A.esc(g ? g.nombre : '') + '" placeholder="Ej.: Mujeres del barrio Centro" required></label>' +
        '<div class="fila-2"><label class="campo"><span>Sección</span><select name="seccion"' + (g ? ' disabled' : '') + '>' + A.opcionesSeccion(g ? g.seccion : '01') + '</select></label>' +
        '<label class="campo"><span>Meta de integrantes</span><input name="meta" type="number" min="5" max="200" value="' + (g ? g.meta : 25) + '" inputmode="numeric"></label></div>' +
        '<div class="fila-2"><label class="campo"><span>Día de reunión</span><select name="dia"><option value="">Sin día fijo</option>' + DIAS.map(function (d) {
          return '<option' + (r[0] === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo"><span>Hora y lugar</span><input name="lugar" maxlength="80" value="' + A.esc(r.slice(1).join(', ')) + '" placeholder="Ej.: 5:00 p. m., en la casa ejidal"></label></div>' +
        (g ? '' : '<p class="suave">Quién lo lleva se escoge después, entre sus integrantes.</p>') + '<p class="error-form" role="alert" hidden></p></form>',
      acciones: [{ texto: 'Cancelar' }, { texto: g ? 'Guardar' : 'Crear grupo', clase: 'btn-primario', ico: 'check', accion: function (m) {
        var f = m.querySelector('form').elements, nombre = f.nombre.value.trim(), meta = +f.meta.value, e = m.querySelector('.error-form');
        var mal = nombre.length < 3 ? 'Escriba el nombre del grupo.' : !(meta >= 5 && meta <= 200 && meta % 1 === 0) ? 'La meta va de 5 a 200 integrantes.' : '';
        if (mal) { e.textContent = mal; e.hidden = false; return false; }
        var reune = f.dia.value ? [f.dia.value].concat(f.lugar.value.trim() || []).join(', ') : '';
        if (g) {
          g.nombre = nombre; g.meta = meta; g.reune = reune;
          D.mov({ tipo: 'datos', grupo: g.id, por: A.usuario.id, seccion: g.seccion });
          A.aviso('Grupo actualizado', 'ok'); A.refrescar(); return;
        }
        g = { id: D.nuevoId('g'), nombre: nombre, seccion: f.seccion.value, meta: meta, responsable: null, suplente: null, reune: reune, creado: Date.now(), por: A.usuario.id };
        D.db.grupos.push(g); D.porId[g.id] = g;
        D.mov({ tipo: 'grupo', grupo: g.id, por: A.usuario.id, seccion: g.seccion });
        D.guardar(); A.aviso('Grupo creado: ' + nombre, 'ok'); A.ir('#/grupos/' + g.id);
      } }]
    });
  }

  function agregarIntegrante(g) {
    var A = App, cand = D.db.personas.filter(function (p) { return p.grupo !== g.id; })
      .sort(function (a, b) {  // primero los de la misma sección, y entre ellos los que no tienen grupo
        return ((b.seccion === g.seccion) - (a.seccion === g.seccion)) || ((!b.grupo) - (!a.grupo));
      });
    A.modal({
      titulo: 'Agregar a ' + A.esc(g.nombre), clase: 'modal-form',
      html: '<label class="buscador">' + ico('search') + '<input id="agBuscar" type="search" placeholder="Buscar persona por nombre" aria-label="Buscar persona"></label>' +
        '<ul class="lista-elegir" id="agLista"></ul><button class="btn btn-texto" id="agNueva">' + ico('userPlus') + 'No está: registrar persona nueva</button>',
      alAbrir: function (m, cerrar) {
        var pintar = function () {
          var t = A.sinAcentos(m.querySelector('#agBuscar').value);
          var lista = cand.filter(function (p) {
            return !t || t.split(/\s+/).every(function (w) { return A.sinAcentos(D.nombre(p)).indexOf(w) >= 0; });
          }).slice(0, 12);
          m.querySelector('#agLista').innerHTML = lista.map(function (p) {
            var otro = D.porId[p.grupo];
            return '<li><button data-id="' + p.id + '"><span class="avatar chico">' + p.nombre[0] + p.ap1[0] + '</span><span><b>' + A.esc(D.nombre(p)) + '</b>' +
              '<small>Sección ' + p.seccion + ' · ' + (otro ? 'hoy en ' + A.esc(otro.nombre) : 'sin grupo') + '</small></span>' + ico('plus') + '</button></li>';
          }).join('') || '<li class="vacio">Nadie con ese nombre.</li>';
        };
        pintar();
        m.querySelector('#agBuscar').addEventListener('input', pintar);
        m.querySelector('#agLista').addEventListener('click', function (e) {
          var b = e.target.closest('button[data-id]'); if (!b) return;
          var p = D.porId[b.dataset.id], antes = D.porId[p.grupo];
          if (p.grupo === g.id) return;  // doble toque: ya entró
          App.cambiarGrupo(p, g.id, antes ? 'Agregado desde el grupo' : '');
          cerrar(); A.aviso(D.nombre(p) + (antes ? ' pasó de ' + antes.nombre : ' entró al grupo'), 'ok'); A.refrescar();
        });
        m.querySelector('#agNueva').addEventListener('click', function () {
          cerrar(); App.nuevaPersona({ seccion: g.seccion, grupo: g.id });
        });
      }
    });
  }

  function mover(p, g) {
    var A = App, otros = D.db.grupos.filter(function (x) { return x.id !== g.id; })
      .sort(function (a, b) { return (b.seccion === g.seccion) - (a.seccion === g.seccion) || a.nombre.localeCompare(b.nombre); });
    A.modal({
      titulo: 'Mover a ' + A.esc(D.nombre(p)), clase: 'modal-form',
      html: '<label class="campo"><span>Nuevo grupo</span><select id="mvGrupo">' + otros.map(function (x) {
        return '<option value="' + x.id + '">' + A.esc(x.nombre) + ' (sección ' + x.seccion + ')</option>'; }).join('') + '</select></label>' +
        '<label class="campo"><span>Motivo</span><input id="mvNota" placeholder="Ej.: se cambió de domicilio"></label>',
      acciones: [{ texto: 'Cancelar' }, { texto: 'Mover', clase: 'btn-primario', ico: 'swap', accion: function (m) {
        var destino = m.querySelector('#mvGrupo').value;
        var nota = m.querySelector('#mvNota').value.trim();
        if (g.responsable === p.id) { g.responsable = null; nota = (nota ? nota + '. ' : '') + 'Era responsable: el grupo quedó sin responsable'; }
        App.cambiarGrupo(p, destino, nota);
        A.aviso(D.nombre(p) + ' pasó a ' + D.porId[destino].nombre, 'ok'); A.refrescar();
      } }]
    });
  }

  function baja(p, g) {
    var A = App;
    A.modal({
      titulo: 'Sacar del grupo', clase: 'modal-form',
      html: '<p><b>' + A.esc(D.nombre(p)) + '</b> saldrá de <b>' + A.esc(g.nombre) + '</b>. Sigue registrada en Personas.</p>' +
        '<label class="campo"><span>Motivo</span><select id="bjNota"><option>Ya no quiso participar</option><option>Se fue a vivir fuera</option>' +
        '<option>Duplicado en otro grupo</option><option>Falleció</option></select></label>',
      acciones: [{ texto: 'Cancelar' }, { texto: 'Sacar del grupo', clase: 'btn-peligro', ico: 'userMinus', accion: function (m) {
        var nota = m.querySelector('#bjNota').value;
        if (g.responsable === p.id) { g.responsable = null; nota += '. Era responsable: el grupo quedó sin responsable'; }
        App.cambiarGrupo(p, null, nota);
        A.aviso(D.nombre(p) + ' salió del grupo', 'ok'); A.refrescar();
      } }]
    });
  }

  // cargo: 'responsable' o 'suplente' (del grupo) o 'enlace' (de toda la sección).
  function cargo(g, cual, directo) {
    var A = App, sec = cual === 'enlace', ahora = sec ? D.db.enlaces[g.seccion] : g[cual];
    var gente = sec ? D.db.personas.filter(function (p) { return p.seccion === g.seccion && p.rol !== 'simpatizante'; }) : D.integrantes(g.id);
    var poner = function (id) {
      if ((id || null) === (ahora || null)) return;
      if (sec) D.db.enlaces[g.seccion] = id || null;
      else {
        if (cual === 'responsable' && g.suplente === id) g.suplente = null;
        if (cual === 'suplente' && g.responsable === id) g.responsable = null;
        g[cual] = id || null;
      }
      if (id) D.mov({ tipo: cual, persona: id, grupo: sec ? null : g.id, por: A.usuario.id, seccion: g.seccion });
      A.aviso(id ? D.nombre(D.porId[id]) + ' queda como ' + cual : 'Quedó sin ' + cual, 'ok'); A.refrescar();
    };
    if (directo) return poner(directo);
    if (!gente.length) return A.aviso(sec ? 'Esa sección no tiene promotores ni líderes todavía' : 'Primero agregue integrantes al grupo', 'mal');
    gente.sort(function (a, b) { return D.nombre(a).localeCompare(D.nombre(b)); });
    A.modal({
      titulo: 'Cambiar ' + cual, clase: 'modal-form',
      html: '<label class="campo"><span>' + (sec ? 'Enlace de la sección ' + g.seccion + ' (atiende a todos sus grupos)' : 'Escoja entre los integrantes') + '</span><select id="cgQuien"><option value="">Sin asignar</option>' +
        gente.map(function (p) { return '<option value="' + p.id + '"' + (p.id === ahora ? ' selected' : '') + '>' + A.esc(D.nombre(p)) + '</option>'; }).join('') + '</select></label>',
      acciones: [{ texto: 'Cancelar' }, { texto: 'Guardar', clase: 'btn-primario', ico: 'check', accion: function (m) { poner(m.querySelector('#cgQuien').value); } }]
    });
  }

  function iguales(p) {
    var A = App, lista = [p].concat(D.homonimos()[p.id] || []);
    A.modal({
      titulo: 'Mismo nombre en la sección', clase: 'modal-form', sinFoco: true,
      html: '<p>En la sección ' + p.seccion + ' hay ' + lista.length + ' personas que se llaman <b>' + A.esc(D.nombre(p)) + '</b>. Revise si es la misma registrada dos veces.</p><ul class="lista-elegir">' + lista.map(function (q) {
        var g = D.porId[q.grupo];
        return '<li><button data-id="' + q.id + '"><span class="avatar chico">' + q.nombre[0] + q.ap1[0] + '</span><span><b>' + A.esc(q.dom || 'Sin domicilio') + '</b><small>' +
          (q.edad ? q.edad + ' años · ' : '') + (g ? A.esc(g.nombre) : 'sin grupo') + '</small></span>' + ico('chevron') + '</button></li>'; }).join('') + '</ul>',
      alAbrir: function (m, cerrar) {
        m.querySelector('.lista-elegir').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { cerrar(); A.fichaPersona(b.dataset.id); } });
      },
      acciones: [{ texto: 'Cerrar' }]
    });
  }

  App.grupos = { editar: editar, agregar: agregarIntegrante, mover: mover, baja: baja, cargo: cargo, iguales: iguales };
})();
