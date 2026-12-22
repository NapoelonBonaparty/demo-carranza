// Grupos: tarjetas con su avance, alta de grupos y la página de cada grupo (integrantes, mover, dar de baja).
(function () {
  var D = window.Datos;
  var filtros = null;

  function nuevoGrupo() {
    var A = App;
    A.modal({
      titulo: 'Nuevo grupo', clase: 'modal-form',
      html: '<form class="form" onsubmit="return false"><label class="campo"><span>Nombre del grupo</span><input name="nombre" placeholder="Ej.: Mujeres del barrio Centro" required></label>' +
        '<label class="campo"><span>Sección</span><select name="seccion">' + A.opcionesSeccion('01') + '</select></label>' +
        '<label class="campo"><span>Meta de integrantes</span><input name="meta" type="number" min="5" max="200" value="25" inputmode="numeric"></label>' +
        '<p class="suave">El responsable se escoge después, entre sus integrantes.</p><p class="error-form" hidden></p></form>',
      acciones: [{ texto: 'Cancelar' }, { texto: 'Crear grupo', clase: 'btn-primario', ico: 'check', accion: function (m) {
        var f = m.querySelector('form'), nombre = f.elements.nombre.value.trim();
        if (nombre.length < 3) { var e = m.querySelector('.error-form'); e.textContent = 'Escriba el nombre del grupo.'; e.hidden = false; return false; }
        var g = { id: D.nuevoId('g'), nombre: nombre, seccion: f.elements.seccion.value, meta: Math.max(5, +f.elements.meta.value || 25),
          responsable: null, creado: Date.now(), por: A.usuario.id };
        D.db.grupos.push(g); D.porId[g.id] = g;
        D.mov({ tipo: 'grupo', grupo: g.id, por: A.usuario.id, seccion: g.seccion });
        D.guardar(); A.aviso('Grupo creado: ' + nombre, 'ok');
        A.ir('#/grupos/' + g.id);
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
          var t = m.querySelector('#agBuscar').value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          var lista = cand.filter(function (p) {
            return !t || t.split(/\s+/).every(function (w) { return D.nombre(p).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').indexOf(w) >= 0; });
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

  function detalle(el, g) {
    var A = App, s = D.seccion[g.seccion], gente = D.integrantes(g.id).sort(function (a, b) { return a.ap1.localeCompare(b.ap1); });
    var resp = D.porId[g.responsable], conIne = gente.filter(function (p) { return p.ine; }).length;
    var movs = D.db.movs.filter(function (m) { return m.grupo === g.id || m.de === g.id; }).slice(0, 10);
    A.sub('Sección ' + s.id + ' · ' + s.nombre);
    el.innerHTML = '<a class="btn-texto" href="#/grupos">' + ico('back') + 'Regresar a grupos</a>' +
      '<section class="grupo-cab tarjeta"><div><small>Sección ' + s.id + ' · ' + A.esc(s.nombre) + '</small><h2>' + A.esc(g.nombre) + '</h2>' +
      '<p class="suave">Responsable: ' + (resp ? '<b>' + A.esc(D.nombre(resp)) + '</b>' : 'sin asignar') + ' · Creado ' + A.fecha(g.creado) + ' por ' + A.esc(D.usuario(g.por).nombre) + '</p></div>' +
      '<div class="grupo-avance"><strong>' + gente.length + '<small>/' + g.meta + '</small></strong><span class="barra-av"><span style="width:' + Math.min(100, A.pct(gente.length, g.meta)) + '%"></span></span>' +
      '<small>' + A.pct(gente.length, g.meta) + '% de la meta · ' + conIne + ' con INE</small></div></section>' +
      '<div class="herramientas"><button class="btn btn-primario" id="gAgregar">' + ico('userPlus') + 'Agregar integrante</button>' +
      '<a class="btn btn-secundario" href="#/mapa?seccion=' + s.id + '">' + ico('map') + 'Ver en el mapa</a></div>' +
      '<div class="rejilla-2 ancho-izq"><article class="tarjeta"><h3>Integrantes (' + gente.length + ')</h3><ul class="integrantes">' + gente.map(function (p) {
        return '<li><button class="int-nom" data-ficha="' + p.id + '"><span class="avatar chico">' + p.nombre[0] + p.ap1[0] + '</span><span><b>' + A.esc(D.nombre(p)) + '</b>' +
          '<small>' + (p.id === g.responsable ? 'Responsable · ' : '') + (p.ine ? 'Con INE' : 'Sin INE') + (p.tel ? ' · ' + App.telProtegido(p.tel) : '') + '</small></span></button>' +
          '<span class="int-acc">' + (p.id !== g.responsable ? '<button class="btn-icono" data-resp="' + p.id + '" title="Hacer responsable" aria-label="Hacer responsable">' + ico('shield') + '</button>' : '') +
          '<button class="btn-icono" data-mover="' + p.id + '" title="Mover a otro grupo" aria-label="Mover a otro grupo">' + ico('swap') + '</button>' +
          '<button class="btn-icono peligro" data-baja="' + p.id + '" title="Sacar del grupo" aria-label="Sacar del grupo">' + ico('userMinus') + '</button></span></li>';
      }).join('') + '</ul>' + (gente.length ? '' : '<p class="vacio">Este grupo todavía no tiene integrantes.</p>') + '</article>' +
      '<article class="tarjeta"><h3>Movimientos del grupo</h3><ul class="movs compacto">' + (movs.map(window.filaMov).join('') || '<li class="vacio">Sin movimientos.</li>') + '</ul></article></div>';

    el.querySelector('#gAgregar').addEventListener('click', function () { agregarIntegrante(g); });
    el.querySelector('.integrantes').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ficha) App.fichaPersona(b.dataset.ficha);
      if (b.dataset.mover) mover(D.porId[b.dataset.mover], g);
      if (b.dataset.baja) baja(D.porId[b.dataset.baja], g);
      if (b.dataset.resp) {
        g.responsable = b.dataset.resp;
        D.mov({ tipo: 'responsable', persona: b.dataset.resp, grupo: g.id, por: A.usuario.id, seccion: g.seccion }); A.aviso('Nuevo responsable: ' + D.nombre(D.porId[b.dataset.resp]), 'ok'); A.refrescar(); }
    });
  }

  App.vistas.grupos = {
    render: function (el, ruta) {
      var A = App;
      if (ruta.id) { var g = D.porId[ruta.id]; if (g) return detalle(el, g); }
      var f = (A.conservar && filtros) || { texto: '', seccion: ruta.q.seccion || '', orden: 'avance' };
      filtros = f;
      A.sub(D.db.grupos.length + ' grupos en el municipio');
      el.innerHTML = '<div class="herramientas"><label class="buscador">' + ico('search') + '<input id="gBuscar" type="search" placeholder="Buscar grupo" aria-label="Buscar grupo"></label>' +
        '<select id="gSeccion" aria-label="Sección">' + A.opcionesSeccion(f.seccion, true) + '</select>' +
        '<select id="gOrden" aria-label="Ordenar"><option value="avance">Más avanzados</option><option value="rezago">Más atrasados</option><option value="nuevo">Más nuevos</option><option value="nombre">Por nombre</option></select>' +
        '<button class="btn btn-primario" id="gNuevo" aria-label="Nuevo grupo">' + ico('folderPlus') + '<span>Nuevo grupo</span></button></div><div class="grupos" id="gLista"></div>';
      var pintar = function () {
        var t = f.texto.toLowerCase();
        var lista = D.db.grupos.filter(function (g) {
          return (!f.seccion || g.seccion === f.seccion) && (!t || g.nombre.toLowerCase().indexOf(t) >= 0);
        }).map(function (g) { var n = D.integrantes(g.id).length; return { g: g, n: n, p: n / g.meta }; });
        lista.sort({
          avance: function (a, b) { return b.p - a.p; }, rezago: function (a, b) { return a.p - b.p; },
          nuevo: function (a, b) { return b.g.creado - a.g.creado; }, nombre: function (a, b) { return a.g.nombre.localeCompare(b.g.nombre); }
        }[f.orden]);
        el.querySelector('#gLista').innerHTML = lista.map(function (o) {
          var g = o.g, resp = D.porId[g.responsable], pc = Math.round(o.p * 100);
          return '<a class="grupo-tarjeta" href="#/grupos/' + g.id + '"><div class="gt-cab"><span class="gt-sec">Sección ' + g.seccion + '</span>' +
            (pc >= 100 ? '<span class="et et-ok">' + ico('check') + 'Meta cumplida</span>' : pc < 40 ? '<span class="et et-aviso">Atrasado</span>' : '') + '</div>' +
            '<h3>' + A.esc(g.nombre) + '</h3><p class="suave">' + (resp ? 'Responsable: ' + A.esc(resp.nombre + ' ' + resp.ap1) : 'Sin responsable') + '</p>' +
            '<span class="gt-num">' + o.n + ' <small>de ' + g.meta + ' integrantes</small></span><span class="barra-av"><span style="width:' + Math.min(100, pc) + '%"></span></span></a>';
        }).join('') || '<p class="vacio">No hay grupos con ese filtro.</p>';
      };
      el.querySelector('#gBuscar').value = f.texto; el.querySelector('#gOrden').value = f.orden;
      el.querySelector('#gBuscar').addEventListener('input', function (e) { f.texto = e.target.value; pintar(); });
      el.querySelector('#gSeccion').addEventListener('change', function (e) { f.seccion = e.target.value; pintar(); });
      el.querySelector('#gOrden').addEventListener('change', function (e) { f.orden = e.target.value; pintar(); });
      el.querySelector('#gNuevo').addEventListener('click', nuevoGrupo);
      pintar();
    }
  };
})();
