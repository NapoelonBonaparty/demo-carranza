// Ubicar personas: fondos del mapa, el alfiler con iniciales, el mapa de la ficha y la búsqueda dentro del Mapa.
(function () {
  var D = window.Datos, G = window.GEO_CARRANZA;
  var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  var CERCA = 300;  // metros

  // Fondos de Esri: no piden llave; solo necesitan internet.
  App.fondoMapa = function (tipo) {
    var capa = function (ruta, op) { return L.tileLayer(ESRI + ruta + '/MapServer/tile/{z}/{y}/{x}', Object.assign({ maxZoom: 19, maxNativeZoom: 18 }, op)); };
    var credito = 'Mapa &copy; Esri, HERE, Garmin, &copy; colaboradores de OpenStreetMap';
    // De lejos se ve el relieve; de cerca, las cuadras. Es una sola capa: con dos quedaba en blanco entre una y otra.
    if (tipo !== 'satelite') {
      var calles = capa('{mapa}', { attribution: credito });
      calles.options.mapa = function (d) { return d.z >= 15 ? 'World_Street_Map' : 'World_Topo_Map'; };
      return calles;
    }
    return L.layerGroup([
      capa('World_Imagery', { attribution: 'Imágenes &copy; Esri, Maxar, Earthstar Geographics' }),
      capa('Reference/World_Transportation', { opacity: 0.75 }),
      capa('Reference/World_Boundaries_and_Places', { opacity: 0.9 })
    ]);
  };

  // Leaflet truena si se quita un mapa a media animación de acercamiento: primero se detiene.
  App.quitarMapa = function (m) { m.stop(); m._animatingZoom = false; m.remove(); };

  App.metros = function (a, b) {
    var k = Math.PI / 180, x = (b.lng - a.lng) * k * Math.cos((a.lat + b.lat) / 2 * k), y = (b.lat - a.lat) * k;
    return Math.sqrt(x * x + y * y) * 6371000;
  };
  App.sinAcentos = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  App.buscarPersonas = function (texto, tope) {
    var palabras = App.sinAcentos(texto).split(/\s+/).filter(Boolean), sale = [];
    if (!palabras.length) return sale;
    D.db.personas.forEach(function (p) {
      var h = App.sinAcentos(D.nombre(p));
      if (palabras.every(function (w) { return h.indexOf(w) >= 0; })) sale.push(p);
    });
    // Primero quien empieza con lo escrito; luego por nombre.
    var ini = palabras[0];
    return sale.sort(function (a, b) {
      return (App.sinAcentos(b.nombre).indexOf(ini) === 0) - (App.sinAcentos(a.nombre).indexOf(ini) === 0) || D.nombre(a).localeCompare(D.nombre(b));
    }).slice(0, tope || 6);
  };

  App.alfiler = function (p, op) {
    return L.marker([p.lat, p.lng], Object.assign({ zIndexOffset: 1000, keyboard: false, alt: 'Ubicación de ' + D.nombre(p),
      icon: L.divIcon({ className: 'alfiler', html: '<i></i><b>' + App.esc(p.nombre[0] + p.ap1[0]) + '</b>', iconSize: [44, 54], iconAnchor: [22, 52] }) }, op));
  };
  // Punto de una persona del padrón: lleno si ya está en un grupo, hueco si falta sumarla.
  App.estiloPunto = function (p, radio) {
    var c = App.colorHex();
    return { radius: radio, weight: radio < 4 ? 1 : 1.8, color: p.grupo && radio >= 4 ? '#fff' : c, fillColor: p.grupo ? c : '#fff', fillOpacity: 0.95 };
  };
  App.rutaGoogle = function (lat, lng) { return 'https://www.google.com/maps/search/?api=1&query=' + lat + '%2C' + lng; };

  function vecinos(p) {
    return D.db.personas.filter(function (q) { return q.id !== p.id && Math.abs(q.lat - p.lat) < 0.02 && Math.abs(q.lng - p.lng) < 0.02; })
      .map(function (q) { return { p: q, m: App.metros(p, q) }; });
  }

  // Mapa de la ficha. Regresa { punto(): ubicación nueva o null, quitar() }.
  App.mapaFicha = function (caja, p, alAbrir) {
    var A = App, s = D.seccion[p.seccion], cerca = vecinos(p), nuevo = null, fondo = null;
    caja.innerHTML = '<div class="fm-lienzo" role="region" aria-label="Mapa con la ubicación de ' + A.esc(D.nombre(p)) + '"></div>' +
      '<div class="segmentos fm-fondo" role="group" aria-label="Fondo del mapa"><button type="button" data-fondo="satelite">Satélite</button><button type="button" data-fondo="calles">Calles</button></div>' +
      '<div class="fm-pie"><p></p><p class="ley-gente"><span class="lleno">En un grupo</span><span>Sin grupo</span></p><div><button type="button" class="btn btn-secundario" data-mover>' + ico('pin') + 'Mover punto</button>' +
      '<a class="btn btn-secundario" data-google target="_blank" rel="noopener noreferrer">' + ico('map') + 'Google Maps</a></div></div>';
    var pie = caja.querySelector('.fm-pie p'), google = caja.querySelector('[data-google]'), mover = caja.querySelector('[data-mover]');
    var mapa = L.map(caja.querySelector('.fm-lienzo'), { preferCanvas: true, zoomSnap: 0.5, maxZoom: 19, scrollWheelZoom: true, attributionControl: true }).setView([p.lat, p.lng], 17);
    mapa.attributionControl.setPrefix(false);

    var ponerFondo = function (t) {
      if (fondo) mapa.removeLayer(fondo);
      fondo = A.fondoMapa(t).addTo(mapa);
      caja.querySelectorAll('[data-fondo]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fondo === t)); });
    };
    ponerFondo('satelite');
    L.polygon(s.anillos, { color: '#fff', weight: 2, dashArray: '6 5', fill: false, interactive: false }).addTo(mapa);
    cerca.forEach(function (v) {
      L.circleMarker([v.p.lat, v.p.lng], A.estiloPunto(v.p, 6)).addTo(mapa)
        .bindTooltip('<b>' + A.esc(D.nombre(v.p)) + '</b><br>' + (v.p.grupo ? A.esc(D.porId[v.p.grupo].nombre) : 'Sin grupo') + ' · a ' + Math.round(v.m) + ' m')
        .on('click', function () { alAbrir(v.p.id); });
    });
    var marca = A.alfiler(p, { draggable: true }).addTo(mapa); marca.dragging.disable();

    var contar = function () {
      var a = nuevo || p, l = cerca.filter(function (v) { return A.metros(a, v.p) <= CERCA; });
      var sin = l.filter(function (v) { return !v.p.grupo; }).length;
      google.href = A.rutaGoogle(a.lat, a.lng);
      pie.innerHTML = (p.aprox && !nuevo ? '<b>Lugar aproximado:</b> falta marcar su casa. ' : '') + (l.length ? '<b>' + l.length + (l.length === 1 ? ' persona' : ' personas') + '</b> del padrón a menos de ' + CERCA + ' m' + (sin ? '; ' + sin + ' sin grupo.' : '.') : 'Nadie más del padrón a menos de ' + CERCA + ' m.');
    };
    contar();
    marca.on('dragend', function () {
      var q = marca.getLatLng(); nuevo = { lat: +q.lat.toFixed(5), lng: +q.lng.toFixed(5) };
      contar();
      if (!D.dentroSeccion(nuevo.lat, nuevo.lng, s)) pie.innerHTML = 'Ese punto queda fuera de la sección ' + s.id + '. Revise si es correcto antes de guardar.';
    });
    mover.addEventListener('click', function () {
      var si = !marca.dragging.enabled();
      si ? marca.dragging.enable() : marca.dragging.disable();
      caja.classList.toggle('moviendo', si); mover.setAttribute('aria-pressed', String(si));
      if (si) pie.textContent = 'Arrastre el alfiler hasta su casa y oprima «Guardar cambios».'; else contar();
    });
    caja.querySelector('.fm-fondo').addEventListener('click', function (e) { var b = e.target.closest('[data-fondo]'); if (b) ponerFondo(b.dataset.fondo); });
    var ajuste = setTimeout(function () { mapa.invalidateSize(); mapa.setView([p.lat, p.lng], 17, { animate: false }); }, 230);  // cuando la ventana termina de subir
    return { mapa: mapa, punto: function () { return nuevo; }, quitar: function () { clearTimeout(ajuste); App.quitarMapa(mapa); } };
  };

  // Buscador del Mapa: escribe, sugiere hasta seis y avisa a quién se eligió.
  App.buscadorMapa = function (caja, alElegir) {
    caja.innerHTML = '<label class="buscador">' + ico('search') + '<input type="search" placeholder="Ubicar a una persona" aria-label="Ubicar a una persona" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="bmLista"></label>' +
      '<ul id="bmLista" role="listbox" hidden></ul>';
    var campo = caja.querySelector('input'), lista = caja.querySelector('ul'), activa = -1, hay = [];
    var pintar = function () {
      hay = App.buscarPersonas(campo.value); activa = hay.length ? 0 : -1;
      lista.innerHTML = hay.map(function (p, i) {
        return '<li role="option" data-i="' + i + '" aria-selected="' + (i === activa) + '"><b>' + App.esc(D.nombre(p)) + '</b><small>Sección ' + p.seccion + ' · ' + App.esc(p.grupo ? D.porId[p.grupo].nombre : 'Sin grupo') + '</small></li>';
      }).join('') || '<li class="nada">Nadie con ese nombre en el padrón.</li>';
      lista.hidden = !campo.value.trim(); campo.setAttribute('aria-expanded', String(!lista.hidden));
    };
    var cerrar = function () { lista.hidden = true; campo.setAttribute('aria-expanded', 'false'); };
    var elegir = function (i) { var p = hay[i]; if (!p) return; campo.value = D.nombre(p); cerrar(); campo.blur(); alElegir(p); };
    campo.addEventListener('input', pintar);
    campo.addEventListener('focus', function () { if (campo.value.trim()) { campo.select(); pintar(); } });
    campo.addEventListener('blur', function () { setTimeout(cerrar, 150); });
    campo.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); elegir(activa); }
      if (e.key === 'Escape') cerrar();
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || !hay.length) return;
      e.preventDefault(); activa = (activa + (e.key === 'ArrowDown' ? 1 : -1) + hay.length) % hay.length;
      lista.querySelectorAll('li').forEach(function (li, i) { li.setAttribute('aria-selected', String(i === activa)); });
    });
    lista.addEventListener('mousedown', function (e) { var li = e.target.closest('[data-i]'); if (li) { e.preventDefault(); elegir(+li.dataset.i); } });
    return { poner: function (t) { campo.value = t; } };
  };

  // Tarjeta de la persona ubicada, en el panel de la derecha del Mapa.
  App.panelPersona = function (p) {
    var A = App, s = D.seccion[p.seccion], g = D.porId[p.grupo];
    var cerca = vecinos(p).filter(function (v) { return v.m <= CERCA; }).sort(function (a, b) { return a.m - b.m; });
    return '<button class="btn-texto" data-volver>' + ico('back') + 'Regresar al municipio</button>' +
      '<div class="pm-cab"><small>' + D.rol(p) + ' · Sección ' + s.id + '</small><h2>' + A.esc(D.nombre(p)) + '</h2>' +
      '<p class="suave">' + (p.dom ? A.esc(p.dom) + ', ' : '') + A.esc(s.nombre) + '<br>' + (g ? A.esc(g.nombre) : 'Sin grupo') + '</p></div>' +
      '<div class="pm-acciones"><button class="btn btn-primario" data-ficha="' + p.id + '">' + ico('idcard') + 'Abrir expediente</button>' +
      '<a class="btn btn-secundario" target="_blank" rel="noopener noreferrer" href="' + A.rutaGoogle(p.lat, p.lng) + '">' + ico('map') + 'Google Maps</a></div>' +
      '<h3 class="pm-sub">' + (cerca.length ? A.num(cerca.length) + (cerca.length === 1 ? ' persona' : ' personas') + ' del padrón a menos de ' + CERCA + ' m' : 'Nadie más del padrón a menos de ' + CERCA + ' m') + '</h3>' +
      '<ol class="lista-sec">' + cerca.slice(0, 12).map(function (v) {
        return '<li><button data-persona="' + v.p.id + '"><span class="ls-pto' + (v.p.grupo ? ' lleno' : '') + '"></span><span class="ls-nom">' + A.esc(D.nombre(v.p)) + '</span><b>' + Math.round(v.m) + ' m</b></button></li>';
      }).join('') + '</ol>';
  };
})();
