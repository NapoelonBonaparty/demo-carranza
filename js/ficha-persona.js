// Ficha de una persona: expediente con su papel en la red, mapa con su ubicación, cifras, pestañas y línea de tiempo.
(function () {
  var D = window.Datos;

  function linea(p, cuantos) {
    var A = App, ev = D.db.movs.filter(function (m) { return m.persona === p.id; }).map(function (m) {
      var caja = document.createElement('div'); caja.innerHTML = window.filaMov(m);
      return { f: m.fecha, ico: caja.querySelector('.mov-ico').innerHTML, txt: caja.querySelector('p').innerHTML, nota: m.nota };
    });
    D.db.personas.forEach(function (q) {
      if (q.invito === p.id) ev.push({ f: q.alta, ico: ico('userPlus'), txt: 'Invitó a <b>' + A.esc(D.nombre(q)) + '</b>' });
    });
    if (p.reu && p.reu[0]) ev.push({ f: p.alta + Math.round((Date.now() - p.alta) * 0.6), ico: ico('users'), txt: 'Asistió a la <b>reunión de sección</b> (' + p.reu[0] + ' en total)' });
    ev.sort(function (a, b) { return b.f - a.f; });
    return ev.length ? '<ul class="linea">' + ev.slice(0, cuantos || 12).map(function (e) {
      return '<li><span class="pt">' + e.ico + '</span><span>' + e.txt + (e.nota ? ' <small>«' + A.esc(e.nota) + '»</small>' : '') + '</span><small>' + A.hace(e.f) + '</small></li>';
    }).join('') + '</ul>' : '<p class="suave">Sin movimientos todavía.</p>';
  }

  App.fichaPersona = function (id) {
    var A = App, p = D.porId[id]; if (!p) return;
    var s = D.seccion[p.seccion], g = D.porId[p.grupo], mujer = p.sexo === 'M';
    var ap = D.db.apoyos.filter(function (a) { return a.persona === p.id; }).sort(function (a, b) { return b.fecha - a.fecha; });
    var recibidos = ap.filter(function (a) { return a.estado === 'entregado'; }).length;
    var invitados = D.db.personas.filter(function (q) { return q.invito === p.id; });
    var quien = p.invito && D.porId[p.invito], dias = Math.max(0, Math.floor((Date.now() - p.alta) / D.DIA));
    var reu = p.reu || [0, 0], esResp = g && g.responsable === p.id, n = g ? D.integrantes(g.id).length : 0;
    var chip = function (clase, icono, texto) { return '<span class="chip ' + clase + '">' + (icono ? ico(icono) : '') + texto + '</span>'; };
    var ubic = null;  // el mapa de la ficha, mientras está abierta
    var cifra = function (v, t) { return '<div><strong>' + v + '</strong><small>' + t + '</small></div>'; };

    A.modal({
      titulo: 'Expediente · Sección ' + s.id, clase: 'modal-ficha ficha-exp', sinFoco: true,
      html: '<div class="fp-hoja"><header class="fp-cab"><span class="fp-av' + (p.aviso ? ' firmado' : '') + '" aria-hidden="true">' + p.nombre[0] + p.ap1[0] + '</span>' +
        '<div><h3>' + A.esc(D.nombre(p)) + '</h3><p>' + (mujer ? 'Mujer' : 'Hombre') + (p.edad ? ', ' + p.edad + ' años' : '') + (p.ocu ? ' · ' + A.esc(p.ocu) : '') +
        ' · Sección ' + s.id + ' · ' + A.esc(s.nombre) + '</p><div class="fp-chips">' +
        chip('ac', 'shield', D.rol(p)) + (esResp ? chip('ac2', 'target', 'Responsable de grupo') : g && g.suplente === p.id ? chip('ac2', 'target', 'Suplente de grupo') : '') + (D.db.enlaces[p.seccion] === p.id ? chip('ac2', 'target', 'Enlace de la sección') : '') +
        (p.ine ? chip('ok', 'idcard', 'INE vigente') : chip('aviso', 'idcard', 'Falta su INE')) +
        (p.aviso === false ? chip('aviso', 'clipboard', 'Falta firmar el aviso de privacidad') : chip('ok', 'check', 'Aviso de privacidad firmado')) + '</div></div>' +
        '</header>' +
        '<div class="fp-tira">' + cifra(recibidos, recibidos === 1 ? 'apoyo recibido' : 'apoyos recibidos') + cifra(A.num(dias), dias === 1 ? 'día en la red' : 'días en la red') +
        cifra(invitados.length, invitados.length === 1 ? 'persona que invitó' : 'personas que invitó') +
        '<div><strong>' + reu[0] + ' <span>de ' + reu[1] + '</span></strong><small>reuniones</small></div></div>' +
        '<div class="fp-tabs" role="tablist"><button role="tab" aria-selected="true" data-tab="res">Resumen</button>' +
        '<button role="tab" aria-selected="false" data-tab="apo">Apoyos (' + ap.length + ')</button><button role="tab" aria-selected="false" data-tab="his">Historial</button></div>' +

        '<section class="fp-panel" data-panel="res"><div class="fp-cols"><div><h4>Datos</h4><dl class="datos">' +
        '<dt>Domicilio</dt><dd>' + (p.dom ? A.esc(p.dom) : '<span class="suave">Sin capturar</span>') + '</dd>' +
        '<dt>Teléfono</dt><dd>' + (p.tel ? '<span title="Teléfono protegido">' + A.telProtegido(p.tel) + '</span>' : '<span class="suave">Sin teléfono</span>') + '</dd>' +
        '<dt>Ocupación</dt><dd>' + (p.ocu ? A.esc(p.ocu) : '<span class="suave">Sin capturar</span>') + '</dd>' +
        '<dt>Registro</dt><dd>' + A.fecha(p.alta) + ' · ' + A.esc(D.usuario(p.por).nombre) + '</dd></dl></div>' +
        '<div><h4>En la red</h4><dl class="datos">' +
        '<dt>Grupo</dt><dd>' + (g ? '<a href="#/grupos/' + g.id + '">' + A.esc(g.nombre) + '</a><span class="barrita"><i style="width:' + Math.min(100, A.pct(n, g.meta)) + '%"></i></span>' +
          '<small class="suave">' + n + ' de ' + g.meta + ' integrantes</small>' : '<span class="suave">Sin grupo</span>') + '</dd>' +
        '<dt>' + (mujer ? 'Invitada' : 'Invitado') + ' por</dt><dd>' + (quien ? '<button class="enlace-btn" data-ver="' + quien.id + '">' + A.esc(D.nombre(quien)) + '</button>' : '<span class="suave">Llegó por su cuenta</span>') + '</dd>' +
        '<dt>Invitó a</dt><dd>' + (invitados.length ? invitados.length + (invitados.length === 1 ? ' persona' : ' personas') + ', ' +
          invitados.filter(function (q) { return q.grupo; }).length + ' ya en grupo' : '<span class="suave">Nadie todavía</span>') + '</dd></dl></div></div>' +
        '<details class="fp-cambio"><summary>' + ico('swap') + 'Cambiar de grupo</summary>' +
        '<label class="campo"><span>Grupo</span><select id="fichaGrupo">' + A.opcionesGrupo(p.seccion, p.grupo) + '</select></label>' +
        '<label class="campo"><span>Motivo del cambio (opcional)</span><input id="fichaNota" placeholder="Ej.: se cambió de domicilio"></label>' +
        '<p class="suave">Al guardar, el cambio queda en Movimientos.</p></details>' +
        '<h4 class="fp-h">Lo más reciente</h4>' + linea(p, 4) + '</section>' +

        '<section class="fp-panel" data-panel="apo" hidden>' + (ap.length ? '<ul class="lista-apoyos">' + ap.map(function (a) {
          return '<li><span class="estado e-' + a.estado + '">' + D.ESTADOS[a.estado] + '</span>' + a.cantidad + ' × ' + A.esc(D.tipo[a.tipo].nombre) + '<small>' + a.folio + ' · ' + A.fecha(a.fecha) + '</small></li>';
        }).join('') + '</ul>' : '<p class="suave">Todavía no tiene solicitudes.</p>') + '</section>' +
        '<section class="fp-panel" data-panel="his" hidden>' + linea(p) + '</section></div>' +
        '<aside class="fp-mapa"><div class="fm"></div><a class="fm-donde" href="#/mapa?persona=' + p.id + '" title="Ver en el mapa del municipio">' +
        A.mapaSvg({ W: 150, H: 104, marca: s.id, punto: [p.lat, p.lng] }) + '<span>Ver en el municipio</span></a></aside>',
      alCerrar: function () { if (ubic) { ubic.quitar(); ubic = null; } },
      alAbrir: function (m, cerrar) {
        ubic = App.mapaFicha(m.querySelector('.fm'), p, function (otra) { cerrar(); App.fichaPersona(otra); });
        m.addEventListener('click', function (e) {
          var t = e.target.closest('[data-tab]');
          if (t) {
            m.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b === t)); });
            m.querySelectorAll('[data-panel]').forEach(function (x) { x.hidden = x.dataset.panel !== t.dataset.tab; });
            return;
          }
          var v = e.target.closest('[data-ver]'); if (v) { cerrar(); App.fichaPersona(v.dataset.ver); return; }
          if (e.target.closest('a[href^="#/"]')) cerrar();
        });
      },
      acciones: [
        { texto: 'Nueva solicitud', ico: 'gift', accion: function (m, cerrar) { cerrar(); App.formApoyo(p.id); return false; } },
        { texto: 'Guardar cambios', clase: 'btn-primario', ico: 'check', accion: function (m) {
          var nuevo = m.querySelector('#fichaGrupo').value || null, lugar = ubic && ubic.punto();
          if (lugar) { p.lat = lugar.lat; p.lng = lugar.lng; p.aprox = false; }
          if (nuevo === (p.grupo || null)) {
            if (!lugar) { A.aviso('No hubo cambios'); return; }
            A.aviso('Ubicación guardada', 'ok'); A.refrescar(); return;
          }
          if (esResp) g.responsable = null;
          App.cambiarGrupo(p, nuevo, m.querySelector('#fichaNota').value.trim());
          A.aviso(nuevo ? 'Grupo actualizado: ' + D.porId[nuevo].nombre : 'Salió de su grupo', 'ok');
          A.refrescar();
        } }]
    });
  };
})();
