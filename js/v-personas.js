// Personas: buscador, ficha de cada persona, alta de personas nuevas y cambios de grupo (con su movimiento).
(function () {
  var D = window.Datos, G = window.GEO_CARRANZA;
  var POR_PAGINA = 40, filtros = null;

  // Cambiar a alguien de grupo deja su huella en Movimientos.
  App.cambiarGrupo = function (p, gid, nota) {
    var antes = p.grupo;
    if (antes === gid) return;
    p.grupo = gid || null;
    var base = { persona: p.id, por: App.usuario.id, seccion: p.seccion, nota: nota || '' };
    if (!antes) D.mov(Object.assign(base, { tipo: 'alta', grupo: gid }));
    else if (!gid) D.mov(Object.assign(base, { tipo: 'baja', grupo: antes }));
    else D.mov(Object.assign(base, { tipo: 'cambio', de: antes, grupo: gid }));
  };

  function opcionesGrupo(seccion, sel) {
    var gs = D.db.grupos.slice().sort(function (a, b) {
      return (b.seccion === seccion) - (a.seccion === seccion) || a.nombre.localeCompare(b.nombre);
    });
    return '<option value="">Sin grupo</option>' + gs.map(function (g) {
      return '<option value="' + g.id + '"' + (g.id === sel ? ' selected' : '') + '>' + App.esc(g.nombre) + ' (sección ' + g.seccion + ')</option>';
    }).join('');
  }

  App.nuevaPersona = function (op) {
    op = op || {};
    App.modal({
      titulo: 'Registrar persona', clase: 'modal-form',
      html: '<form class="form" onsubmit="return false">' +
        '<div class="fila-3"><label class="campo"><span>Nombre(s)</span><input name="nombre" required></label>' +
        '<label class="campo"><span>Primer apellido</span><input name="ap1" required></label>' +
        '<label class="campo"><span>Segundo apellido</span><input name="ap2"></label></div>' +
        '<div class="fila-3"><label class="campo"><span>Sexo</span><select name="sexo"><option value="M">Mujer</option><option value="H">Hombre</option></select></label>' +
        '<label class="campo"><span>Edad</span><input name="edad" type="number" min="18" max="110" inputmode="numeric"></label>' +
        '<label class="campo"><span>Teléfono</span><input name="tel" inputmode="tel" maxlength="10" placeholder="10 números"></label></div>' +
        '<label class="campo"><span>Sección</span><select name="seccion">' + App.opcionesSeccion(op.seccion || '01') + '</select></label>' +
        '<label class="campo"><span>Grupo</span><select name="grupo">' + opcionesGrupo(op.seccion || '01', op.grupo) + '</select></label>' +
        '<label class="check"><input type="checkbox" name="ine" checked> Mostró su credencial para votar</label>' +
        '<p class="error-form" hidden></p></form>',
      alAbrir: function (m) {
        m.querySelector('[name=seccion]').addEventListener('change', function (e) {
          m.querySelector('[name=grupo]').innerHTML = opcionesGrupo(e.target.value, m.querySelector('[name=grupo]').value);
        });
      },
      acciones: [{ texto: 'Cancelar' }, { texto: 'Guardar', clase: 'btn-primario', ico: 'check', accion: function (m) {
        var f = m.querySelector('form'), v = function (n) { return f.elements[n].value.trim(); };
        var err = m.querySelector('.error-form');
        if (!v('nombre') || !v('ap1')) { err.textContent = 'Escriba al menos el nombre y el primer apellido.'; err.hidden = false; return false; }
        if (v('edad') && !(+v('edad') >= 18 && +v('edad') <= 110 && /^\d+$/.test(v('edad')))) { err.textContent = 'La edad debe ser un número entre 18 y 110.'; err.hidden = false; return false; }
        if (v('tel') && !/^\d{10}$/.test(v('tel'))) { err.textContent = 'El teléfono debe tener 10 números.'; err.hidden = false; return false; }
        var s = D.seccion[v('seccion')], b = D.caja(s), lat = s.lat, lng = s.lng;
        for (var k = 0; k < 60; k++) {
          var la = b[0] + Math.random() * (b[2] - b[0]), ln = b[1] + Math.random() * (b[3] - b[1]);
          if (D.dentroSeccion(la, ln, s)) { lat = +la.toFixed(5); lng = +ln.toFixed(5); break; }
        }
        var p = { id: D.nuevoId('p'), nombre: v('nombre'), ap1: v('ap1'), ap2: v('ap2'), sexo: v('sexo'), edad: +v('edad') || null,
          tel: v('tel'), ine: f.elements.ine.checked, seccion: s.id, grupo: null, lat: lat, lng: lng, alta: Date.now(), por: App.usuario.id };
        D.db.personas.push(p); D.porId[p.id] = p;
        if (v('grupo')) App.cambiarGrupo(p, v('grupo'));
        else D.mov({ tipo: 'registro', persona: p.id, por: App.usuario.id, seccion: p.seccion });
        App.aviso(D.nombre(p) + ' quedó registrado', 'ok');
        if (op.alGuardar) op.alGuardar(p);
        App.refrescar();
      } }]
    });
  };

  App.fichaPersona = function (id) {
    var A = App, p = D.porId[id]; if (!p) return;
    var s = D.seccion[p.seccion], g = D.porId[p.grupo];
    var ap = D.db.apoyos.filter(function (a) { return a.persona === p.id; }).sort(function (a, b) { return b.fecha - a.fecha; });
    var movs = D.db.movs.filter(function (m) { return m.persona === p.id; }).slice(0, 8);
    A.modal({
      titulo: A.esc(D.nombre(p)), clase: 'modal-ficha', sinFoco: true,
      html: '<div class="ficha-cab"><span class="avatar grande">' + p.nombre[0] + p.ap1[0] + '</span><div>' +
        '<p>' + (p.sexo === 'M' ? 'Mujer' : 'Hombre') + (p.edad ? ', ' + p.edad + ' años' : '') + '</p>' +
        '<p class="suave">Sección ' + s.id + ' · ' + A.esc(s.nombre) + '</p>' +
        '<div class="etiquetas">' + (p.ine ? '<span class="et et-ok">' + ico('idcard') + 'Con INE</span>' : '<span class="et et-aviso">' + ico('idcard') + 'Sin INE</span>') +
        (p.tel ? '<span class="et" title="Teléfono protegido: solo se ven los primeros y los últimos números">' + ico('phone') + App.telProtegido(p.tel) + '</span>' : '') + '</div></div></div>' +
        '<label class="campo"><span>Grupo</span><select id="fichaGrupo">' + opcionesGrupo(p.seccion, p.grupo) + '</select></label>' +
        '<label class="campo"><span>Motivo del cambio (opcional)</span><input id="fichaNota" placeholder="Ej.: se cambió de domicilio"></label>' +
        '<h3 class="sub-ficha">Apoyos (' + ap.length + ')</h3>' + (ap.length ? '<ul class="lista-apoyos">' + ap.map(function (a) {
          return '<li><span class="estado e-' + a.estado + '">' + a.estado + '</span>' + a.cantidad + ' × ' + A.esc(D.tipo[a.tipo].nombre) + '<small>' + A.fecha(a.fecha) + '</small></li>';
        }).join('') + '</ul>' : '<p class="suave">Todavía no recibe apoyos.</p>') +
        '<h3 class="sub-ficha">Historial</h3><ul class="movs compacto">' + movs.map(window.filaMov).join('') + '</ul>' +
        '<p class="suave pie-ficha">Registró: ' + A.esc(D.usuario(p.por).nombre) + ' · ' + A.fecha(p.alta, true) + '</p>',
      acciones: [
        { texto: A.esAdmin() ? 'Entregar apoyo' : 'Pedir apoyo', ico: 'gift', accion: function (m, cerrar) { cerrar(); App.formApoyo(p.id); return false; } },
        { texto: 'Guardar cambios', clase: 'btn-primario', ico: 'check', accion: function (m) {
          var nuevo = m.querySelector('#fichaGrupo').value || null;
          if (nuevo === (p.grupo || null)) { A.aviso('No hubo cambios'); return; }
          App.cambiarGrupo(p, nuevo, m.querySelector('#fichaNota').value.trim());
          A.aviso(nuevo ? 'Grupo actualizado: ' + D.porId[nuevo].nombre : 'Salió de su grupo', 'ok');
          A.refrescar();
        } }]
    });
  };

  App.vistas.personas = {
    render: function (el, ruta) {
      var A = App, f = (A.conservar && filtros) || { texto: '', seccion: ruta.q.seccion || '', estado: '', pagina: 1 };
      filtros = f;
      el.innerHTML = '<div class="herramientas">' +
        '<label class="buscador">' + ico('search') + '<input id="pBuscar" type="search" placeholder="Buscar por nombre o teléfono" aria-label="Buscar"></label>' +
        '<select id="pSeccion" aria-label="Sección">' + A.opcionesSeccion(f.seccion, true) + '</select>' +
        '<select id="pEstado" aria-label="Situación"><option value="">Todas</option><option value="con">En un grupo</option><option value="sin">Sin grupo</option>' +
        '<option value="apoyo">Con apoyo</option><option value="noine">Sin INE</option>' + (A.esAdmin() ? '' : '<option value="mias">Registradas por mí</option>') + '</select>' +
        '<button class="btn btn-primario" id="pNueva" aria-label="Registrar persona">' + ico('userPlus') + '<span>Registrar persona</span></button></div>' +
        '<p class="conteo" id="pConteo"></p><div class="tabla-caja"><table class="tabla"><thead><tr><th>Nombre</th><th>Sección</th><th class="ocultar-cel">Grupo</th>' +
        '<th class="ocultar-cel">INE</th><th class="ocultar-cel">Registro</th></tr></thead><tbody id="pFilas"></tbody></table></div>' +
        '<button class="btn btn-secundario btn-mas" id="pMas" hidden>Ver más</button>';

      var conApoyo = {}; D.db.apoyos.forEach(function (a) { if (a.estado === 'entregado') conApoyo[a.persona] = 1; });
      var pintar = function () {
        var t = f.texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        var lista = D.db.personas.filter(function (p) {
          if (f.seccion && p.seccion !== f.seccion) return false;
          if (f.estado === 'con' && !p.grupo) return false;
          if (f.estado === 'sin' && p.grupo) return false;
          if (f.estado === 'apoyo' && !conApoyo[p.id]) return false;
          if (f.estado === 'noine' && p.ine) return false;
          if (f.estado === 'mias' && p.por !== A.usuario.id) return false;
          if (t) {
            var h = (D.nombre(p) + ' ' + p.tel).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            return t.split(/\s+/).every(function (w) { return h.indexOf(w) >= 0; });
          }
          return true;
        }).sort(function (a, b) { return b.alta - a.alta; });
        el.querySelector('#pConteo').textContent = A.num(lista.length) + (lista.length === 1 ? ' persona' : ' personas');
        var vis = lista.slice(0, f.pagina * POR_PAGINA);
        el.querySelector('#pFilas').innerHTML = vis.map(function (p) {
          var g = D.porId[p.grupo];
          return '<tr data-id="' + p.id + '" tabindex="0"><td><span class="avatar chico">' + p.nombre[0] + p.ap1[0] + '</span><span class="t-nom">' + A.esc(D.nombre(p)) +
            '<small class="solo-cel">' + (g ? A.esc(g.nombre) : 'Sin grupo') + '</small></span></td><td>' + p.seccion + '</td>' +
            '<td class="ocultar-cel">' + (g ? A.esc(g.nombre) : '<span class="suave">Sin grupo</span>') + '</td>' +
            '<td class="ocultar-cel">' + (p.ine ? '<span class="punto ok" title="Con INE"></span>Sí' : '<span class="punto"></span>No') + '</td>' +
            '<td class="ocultar-cel">' + A.hace(p.alta) + '</td></tr>';
        }).join('') || '<tr><td colspan="5" class="vacio">No hay personas con ese filtro.</td></tr>';
        el.querySelector('#pMas').hidden = vis.length >= lista.length;
      };
      el.querySelector('#pBuscar').value = f.texto; el.querySelector('#pEstado').value = f.estado;
      var espera;
      el.querySelector('#pBuscar').addEventListener('input', function (e) {
        clearTimeout(espera); espera = setTimeout(function () { f.texto = e.target.value; f.pagina = 1; pintar(); }, 120);
      });
      el.querySelector('#pSeccion').addEventListener('change', function (e) { f.seccion = e.target.value; f.pagina = 1; pintar(); });
      el.querySelector('#pEstado').addEventListener('change', function (e) { f.estado = e.target.value; f.pagina = 1; pintar(); });
      el.querySelector('#pMas').addEventListener('click', function () { f.pagina++; pintar(); });
      el.querySelector('#pNueva').addEventListener('click', function () { App.nuevaPersona({ seccion: f.seccion || undefined }); });
      var abrir = function (e) { var tr = e.target.closest('tr[data-id]'); if (tr) App.fichaPersona(tr.dataset.id); };
      el.querySelector('#pFilas').addEventListener('click', abrir);
      el.querySelector('#pFilas').addEventListener('keydown', function (e) { if (e.key === 'Enter') abrir(e); });
      A.sub(f.seccion ? 'Sección ' + f.seccion + ' · ' + D.seccion[f.seccion].nombre : 'Todo el municipio');
      pintar();
      if (ruta.q.nueva) { history.replaceState(null, '', '#/personas'); App.nuevaPersona(); }
    }
  };
})();
