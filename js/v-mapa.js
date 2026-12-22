// Mapa: secciones pintadas por avance, localidades, la gente del padrón como puntos y el panel de cada sección o persona.
(function () {
  var D = window.Datos, G = window.GEO_CARRANZA;
  var mapa = null, capaSec = null, capaLoc = null, capaPer = null, capaBase = null;
  var estado = { pinta: 'avance', loc: true, per: false, base: 'calles', elegida: false };
  var PINTA = { avance: 'Avance', enGrupo: 'En grupos', personas: 'Registradas', apoyos: 'Apoyos' };

  function valor(x) { return x[estado.pinta]; }

  function panelMunicipio(st) {
    var A = window.App, t = { personas: 0, enGrupo: 0, grupos: 0, apoyos: 0, ln: 0, meta: 0 };
    Object.keys(st).forEach(function (k) { Object.keys(t).forEach(function (c) { t[c] += st[k][c]; }); });
    var orden = G.secciones.slice().sort(function (a, b) { return valor(st[b.id]) - valor(st[a.id]); });
    return '<div class="pm-cab"><small>Municipio</small><h2>Venustiano Carranza</h2><p class="suave">' + G.secciones.length + ' secciones · ' + G.localidades.length + ' localidades en el mapa</p>' +
      '<p class="nota-demo">' + ico('layers') + '<span>Secciones de demostración. En el sistema final se cargan las oficiales del INE.</span></p></div>' +
      '<div class="mini-kpis"><div><strong>' + A.num(t.personas) + '</strong><small>registradas</small></div><div><strong>' + A.num(t.enGrupo) + '</strong><small>en grupos</small></div>' +
      '<div><strong>' + A.num(t.grupos) + '</strong><small>grupos</small></div><div><strong>' + A.num(t.apoyos) + '</strong><small>apoyos</small></div></div>' +
      metaBloque(t.ln, t.meta, t.personas) +
      '<h3 class="pm-sub">Secciones por «' + PINTA[estado.pinta].toLowerCase() + '»</h3><ol class="lista-sec">' + orden.map(function (s) {
        return '<li><button data-sec="' + s.id + '"><span class="ls-num">' + s.id + '</span><span class="ls-nom">' + A.esc(s.nombre) + '</span><b>' + A.num(valor(st[s.id])) + (estado.pinta === 'avance' ? ' %' : '') + '</b></button></li>';
      }).join('') + '</ol>';
  }
  // Lista nominal, meta (un % de ella) y cuánto se lleva: lo que pidieron ver por sección.
  function metaBloque(ln, meta, personas) {
    var A = window.App, p = A.pct(personas, meta);
    return '<div class="pm-meta"><div class="pm-meta-num"><strong>' + p + ' %</strong><small>de la meta</small></div><div>' +
      '<span class="barra-av"><span style="width:' + Math.min(100, p) + '%"></span></span>' +
      '<p>' + A.num(personas) + ' de ' + A.num(meta) + ' · meta del ' + D.metaPct() + ' % de una lista nominal de ' + A.num(ln) + '</p></div></div>';
  }
  function panelSeccion(s, st) {
    var A = window.App, x = st[s.id], grupos = D.db.grupos.filter(function (g) { return g.seccion === s.id; });
    var ap = D.db.apoyos.filter(function (a) { var p = D.porId[a.persona]; return p && p.seccion === s.id && a.estado === 'entregado'; });
    var porTipo = {}; ap.forEach(function (a) { porTipo[a.tipo] = (porTipo[a.tipo] || 0) + a.cantidad; });
    return '<button class="btn-texto" data-volver>' + ico('back') + 'Regresar al municipio</button>' +
      '<div class="pm-cab"><small>Sección ' + s.id + ' · demostración</small><h2>' + A.esc(s.nombre) + '</h2><p class="suave">' +
      (s.localidad === 'Rancherías' ? 'Rancherías y parajes' : 'Localidad: ' + A.esc(s.localidad)) + ' · ' + s.km2 + ' km²</p></div>' +
      '<div class="mini-kpis"><div><strong>' + x.personas + '</strong><small>registradas</small></div><div><strong>' + x.enGrupo + '</strong><small>en grupos (' + A.pct(x.enGrupo, x.personas) + '%)</small></div>' +
      '<div><strong>' + x.apoyos + '</strong><small>entregas de apoyo</small></div><div><strong>' + x.pendientes + '</strong><small>por aprobar</small></div></div>' +
      metaBloque(x.ln, x.meta, x.personas) +
      '<h3 class="pm-sub">Grupos de la sección (' + grupos.length + ')</h3><ul class="lista-grupos">' + grupos.map(function (g) {
        var n = D.integrantes(g.id).length;
        return '<li><a href="#/grupos/' + g.id + '"><span>' + A.esc(g.nombre) + '</span><span class="lg-barra"><span style="width:' + Math.min(100, A.pct(n, g.meta)) + '%"></span></span><b>' + n + '/' + g.meta + '</b></a></li>';
      }).join('') + '</ul>' +
      (ap.length ? '<h3 class="pm-sub">Lo que se entregó en esas ' + ap.length + ' entregas</h3><ul class="chips-lista">' + Object.keys(porTipo).map(function (k) {
        return '<li>' + A.esc(D.tipo[k].nombre) + ' <b>' + porTipo[k] + '</b></li>'; }).join('') + '</ul>' : '') +
      '<div class="pm-acciones"><a class="btn btn-primario" href="#/personas?seccion=' + s.id + '">' + ico('users') + 'Ver las ' + x.personas + ' personas</a>' +
      '<a class="btn btn-secundario" href="#/movimientos?seccion=' + s.id + '">' + ico('activity') + 'Movimientos</a></div>';
  }

  App.vistas.mapa = {
    render: function (el, ruta) {
      var A = window.App, color = A.colorHex();
      A.sub('Venustiano Carranza, Chiapas');
      el.innerHTML = '<div class="mapa-caja"><div id="mapaL" class="mapa-l" aria-label="Mapa del municipio"></div>' +
        '<div class="mapa-controles"><div class="busca-mapa" id="buscaMapa"></div>' +
        '<div class="segmentos pinta-sec" role="group" aria-label="Pintar secciones por">' + Object.keys(PINTA).map(function (k) {
          return '<button data-pinta="' + k + '" aria-pressed="' + (estado.pinta === k) + '">' + PINTA[k] + '</button>'; }).join('') + '</div>' +
        '<div class="segmentos" role="group" aria-label="Fondo del mapa"><button data-base="calles" aria-pressed="' + (estado.base === 'calles') + '">Mapa</button>' +
        '<button data-base="satelite" aria-pressed="' + (estado.base === 'satelite') + '">Satélite</button></div>' +
        '<label class="interruptor"><input type="checkbox" data-capa="loc"' + (estado.loc ? ' checked' : '') + '> Localidades</label>' +
        '<label class="interruptor"><input type="checkbox" data-capa="per"' + (estado.per ? ' checked' : '') + '> Personas</label></div>' +
        '<div class="mapa-leyenda" id="leyenda"></div></div>' +
        '<aside class="mapa-panel" id="panelMapa" aria-live="polite"></aside>';

      var st = D.statsSeccion(), panel = el.querySelector('#panelMapa');
      mapa = L.map(el.querySelector('#mapaL'), { zoomControl: true, attributionControl: true, preferCanvas: true, zoomSnap: 0.25 });
      var base = function (tipo) {
        if (tipo) estado.base = tipo;
        el.querySelectorAll('[data-base]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.base === estado.base)); });
        if (capaBase) mapa.removeLayer(capaBase);
        capaBase = A.fondoMapa(estado.base).addTo(mapa);
      };
      base();
      L.polygon(G.municipio, { color: '#15191a', weight: 3, fill: false, dashArray: '8 6', interactive: false }).addTo(mapa);

      var max = 1, seleccion = null, persona = null, marca = null, marco = null, radio = 3;
      var direccion = function (q) { history.replaceState(null, '', '#/mapa' + (q || '')); };  // al guardar algo, el mapa vuelve al mismo lugar
      var todo = function () { mapa.fitBounds(L.polygon(G.municipio).getBounds(), { padding: [10, 10] }); };
      var pintar = function () {
        max = Math.max.apply(null, G.secciones.map(function (s) { return valor(st[s.id]); }).concat([1]));
        capaSec.eachLayer(function (ly) {
          var v = valor(st[ly.seccion.id]) / max, sat = estado.base === 'satelite';
          ly.setStyle({ fillColor: color, fillOpacity: persona ? 0.06 : (sat ? 0.05 : 0.1) + (sat ? 0.4 : 0.55) * v });
        });
        // El marco de la sección elegida va aparte para no tapar los puntos de la gente.
        if (marco) { mapa.removeLayer(marco); marco = null; }
        if (seleccion) marco = L.polygon(D.seccion[seleccion].anillos, { color: estado.base === 'satelite' ? '#fff' : '#15191a', weight: 3.5, fill: false, interactive: false }).addTo(mapa);
        el.querySelector('#leyenda').innerHTML = '<small>' + (estado.pinta === 'avance' ? 'Avance a la meta' : PINTA[estado.pinta]) + ' por sección</small><div class="ley-barra" style="--c:' + color + '"></div>' +
          '<div class="ley-num"><span>0</span><span>' + A.num(max) + (estado.pinta === 'avance' ? ' %' : '') + '</span></div>' +
          (estado.per ? '<p class="ley-gente" style="--c:' + color + '"><span class="lleno">En un grupo</span><span>Sin grupo</span></p>' : '');
      };
      var soltar = function () {
        if (persona && !estado.elegida) base('calles');
        persona = null; el.classList.remove('con-persona'); if (marca) { mapa.removeLayer(marca); marca = null; }
      };
      var verMunicipio = function () {
        soltar(); seleccion = null; pintar(); panel.innerHTML = panelMunicipio(st); pintarIconos(panel); direccion(); busca.poner('');
        el.classList.remove('con-seccion');
      };
      var verSeccion = function (id, mover) {
        var ly = capas[id]; if (!ly) return;
        soltar(); seleccion = id; pintar(); panel.innerHTML = panelSeccion(ly.seccion, st); pintarIconos(panel); panel.scrollTop = 0; direccion('?seccion=' + id); busca.poner('');
        el.classList.add('con-seccion');
        if (mover) mapa.fitBounds(ly.getBounds(), { padding: [30, 30], maxZoom: 15 });
      };
      var verPersona = function (p, mover) {
        soltar(); persona = p; seleccion = p.seccion; el.classList.add('con-persona');
        if (!estado.elegida) base('satelite');  // de cerca se reconocen mejor las casas
        verGente(true); pintar();
        marca = A.alfiler(p).addTo(mapa).on('click', function () { App.fichaPersona(p.id); });
        panel.innerHTML = A.panelPersona(p); pintarIconos(panel); panel.scrollTop = 0; el.classList.add('con-seccion');
        direccion('?persona=' + p.id); busca.poner(D.nombre(p));
        if (mover) mapa.setView([p.lat, p.lng], Math.max(17, mapa.getZoom()));
      };

      var capas = {};
      capaSec = L.featureGroup().addTo(mapa);
      G.secciones.forEach(function (s) {
        var ly = L.polygon(s.anillos, { weight: 1.4, color: '#fff' });
        ly.seccion = s; capas[s.id] = ly;
        ly.bindTooltip('<b>Sección ' + s.id + '</b><br>' + A.esc(s.nombre) + '<br>' + A.num(st[s.id].personas) + ' de ' + A.num(st[s.id].meta) + ' de la meta (' + st[s.id].avance + ' %)<br>Lista nominal: ' + A.num(st[s.id].ln), { sticky: true });
        ly.on('click', function () { verSeccion(s.id, false); });
        ly.addTo(capaSec);
      });
      var etiquetas = L.layerGroup().addTo(mapa), etUrbanas = L.layerGroup();
      capaSec.eachLayer(function (ly) {
        var s = ly.seccion, c = ly.getBounds().getCenter();
        var urbana = /^Cabecera/.test(s.nombre);
        var donde = urbana || !D.dentroSeccion(c.lat, c.lng, s) ? [s.lat, s.lng] : [c.lat, c.lng];
        L.marker(donde, { interactive: false,
          icon: L.divIcon({ className: 'et-sec', html: s.id, iconSize: [26, 18] }) }).addTo(urbana ? etUrbanas : etiquetas);
      });
      // Las secciones de la cabecera son chicas: su número sale al acercarse.
      var verUrbanas = function () { mapa.getZoom() >= 13 ? etUrbanas.addTo(mapa) : mapa.removeLayer(etUrbanas); };
      mapa.on('zoomend', verUrbanas);

      capaLoc = L.layerGroup();
      G.localidades.forEach(function (l) {
        var fijo = /Venustiano|Pujiltic|Aguacatenango/.test(l.nombre), izq = /Aguacatenango/.test(l.nombre);
        var dir = /Pujiltic/.test(l.nombre) ? 'bottom' : izq ? 'left' : 'right';
        L.circleMarker([l.lat, l.lng], { radius: l.tipo === 'cabecera' ? 8 : 5.5, color: '#fff', weight: 2, fillColor: '#15191a', fillOpacity: 1 })
          .bindTooltip(A.esc(fijo ? l.nombre.replace('San Francisco ', '') : l.nombre), { permanent: fijo, direction: dir, className: 'et-loc', offset: dir === 'bottom' ? [0, 6] : [izq ? -8 : 8, 0] })
          .addTo(capaLoc);
      });
      capaPer = L.layerGroup();
      var ponerPersonas = function () {
        capaPer.clearLayers();
        D.db.personas.forEach(function (p) {
          var c = L.circleMarker([p.lat, p.lng], A.estiloPunto(p, radio)); c.persona = p;
          c.bindTooltip(A.esc(D.nombre(p)) + (p.grupo ? '<br>' + A.esc(D.porId[p.grupo].nombre) : '<br>Sin grupo'))
            .on('click', function (e) { L.DomEvent.stopPropagation(e); verPersona(p, false); }).addTo(capaPer);
        });
      };
      var verGente = function (si) {
        estado.per = si; el.querySelector('[data-capa="per"]').checked = si;
        if (si && !capaPer.getLayers().length) ponerPersonas();
        si ? capaPer.addTo(mapa) : mapa.removeLayer(capaPer);
      };
      // De cerca, los puntos crecen para poder tocarlos con el dedo.
      mapa.on('zoomend', function () {
        var z = mapa.getZoom(), r = z >= 15 ? 6.5 : z >= 13 ? 4.5 : 3;
        if (r === radio) return;
        radio = r; capaPer.eachLayer(function (c) { var e = A.estiloPunto(c.persona, r); c.setStyle(e); c.setRadius(r); });
      });
      if (estado.loc) capaLoc.addTo(mapa);
      if (estado.per) verGente(true);
      var busca = A.buscadorMapa(el.querySelector('#buscaMapa'), function (p) { verPersona(p, true); });

      todo();
      var este = mapa;
      setTimeout(function () {  // ya con su tamaño final, se vuelve a encuadrar
        if (mapa !== este) return;
        mapa.invalidateSize();
        if (persona) mapa.setView([persona.lat, persona.lng], 17);
        else if (seleccion) mapa.fitBounds(capas[seleccion].getBounds(), { padding: [30, 30], maxZoom: 15 });
        else todo();
      }, 120);

      el.querySelector('.mapa-controles').addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.pinta) estado.pinta = b.dataset.pinta;
        if (b.dataset.pinta) b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (b.dataset.base) { estado.elegida = true; base(b.dataset.base); }
        persona ? pintar() : seleccion ? verSeccion(seleccion) : verMunicipio();
      });
      el.querySelector('.mapa-controles').addEventListener('change', function (e) {
        var c = e.target.dataset.capa; if (!c) return;
        if (c === 'per') { verGente(e.target.checked); return pintar(); }
        estado.loc = e.target.checked;
        estado.loc ? capaLoc.addTo(mapa) : mapa.removeLayer(capaLoc);
      });
      panel.addEventListener('click', function (e) {
        var b = e.target.closest('[data-sec]'); if (b) return verSeccion(b.dataset.sec, true);
        var q = e.target.closest('[data-persona]'); if (q) return verPersona(D.porId[q.dataset.persona], true);
        var f = e.target.closest('[data-ficha]'); if (f) return App.fichaPersona(f.dataset.ficha);
        if (e.target.closest('[data-volver]')) { verMunicipio(); todo(); }
      });

      if (D.porId[ruta.q.persona]) verPersona(D.porId[ruta.q.persona], true);
      else ruta.q.seccion ? verSeccion(ruta.q.seccion, true) : verMunicipio();
    },
    salir: function () { if (mapa) { App.quitarMapa(mapa); mapa = null; capaBase = null; } }
  };
})();
