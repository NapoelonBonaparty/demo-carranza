// Parte de arriba de Inicio: la cifra grande, el avance a la meta, el municipio pintado por sección y la línea «Ahora».
// También dibuja mapitas del municipio en SVG (aquí y en la ficha de cada persona).
(function () {
  var D = window.Datos, G = window.GEO_CARRANZA;
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function cajaDe(puntos, margen) {
    var b = [90, 180, -90, -180], m = margen || 0;
    puntos.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
    return [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
  }
  // La sección enfocada ocupa buena parte del mapita, sea chica (cabecera) o grande (rancherías).
  function margenDe(anillo) { var b = cajaDe(anillo); return Math.max(b[2] - b[0], b[3] - b[1]) * 0.22; }
  function proyector(b, W, H, pad) {
    var k = Math.cos(((b[0] + b[2]) / 2) * Math.PI / 180), w = (b[3] - b[1]) * k, h = b[2] - b[0];
    var s = Math.min((W - 2 * pad) / w, (H - 2 * pad) / h), ox = (W - w * s) / 2, oy = (H - h * s) / 2;
    return function (p) { return [ox + (p[1] - b[1]) * k * s, oy + (b[2] - p[0]) * s]; };
  }
  function camino(anillo, pr) {
    return anillo.map(function (p, i) { var q = pr(p); return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + 'Z';
  }
  // Del oscuro (poco avance) al color de la campaña y luego al claro (lo más avanzado).
  App.tono = function (t) {
    t = Math.max(0, Math.min(1, t));
    return t < 0.5 ? 'color-mix(in oklab, var(--acento) ' + Math.round(35 + t * 130) + '%, var(--tinta))'
      : 'color-mix(in oklab, var(--acento) ' + Math.round(100 - (t - 0.5) * 180) + '%, var(--senal))';
  };

  // op: { W, H, valores: {id: 0..1}, titulos: {id: texto}, enfoque: id de sección, punto: [lat, lng], pueblos: true }
  App.mapaSvg = function (op) {
    var W = op.W || 420, H = op.H || 300, foco = op.enfoque && D.seccion[op.enfoque];
    var b = foco ? cajaDe(foco.anillos[0], margenDe(foco.anillos[0])) : cajaDe(G.municipio, 0), pr = proyector(b, W, H, foco ? 2 : 8);
    var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="mapa-svg' + (foco ? ' enfocado' : '') + '" role="img" aria-label="' +
      (foco ? 'Ubicación en la sección ' + foco.id : 'Mapa del municipio por sección') + '">';
    G.secciones.forEach(function (s, i) {
      var v = op.valores ? op.valores[s.id] : 0;
      h += '<path class="sec' + (foco && s.id === foco.id ? ' esta' : '') + '" data-sec="' + s.id + '" d="' + s.anillos.map(function (a) { return camino(a, pr); }).join('') + '"' +
        (op.valores ? ' style="fill:' + App.tono(v) + ';animation-delay:' + (1 + i * 0.04).toFixed(2) + 's"' : '') + '>' +
        (op.titulos ? '<title>' + App.esc(op.titulos[s.id]) + '</title>' : '') + '</path>';
    });
    if (!foco) h += '<path class="contorno" d="' + camino(G.municipio, pr) + '"/>';
    if (op.pueblos) G.localidades.filter(function (l) { return /Venustiano|Pujiltic|Aguacatenango/.test(l.nombre); }).forEach(function (l) {
      var q = pr([l.lat, l.lng]), cab = l.tipo === 'cabecera';
      h += '<circle class="onda" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="6"/><circle class="pueblo" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3"/>' +
        '<text x="' + (q[0] + (cab ? 8 : -8)).toFixed(1) + '" y="' + (q[1] + 4).toFixed(1) + '"' + (cab ? '' : ' text-anchor="end"') + '>' + App.esc(l.nombre.replace(/^(Venustiano|San Francisco) /, '')) + '</text>';
    });
    if (op.punto) {
      var q = pr(op.punto);
      h += '<circle class="onda" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="7"/><circle class="punto" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="4"/>';
    }
    return h + '</svg>';
  };

  // c: cifras ya calculadas en Inicio.
  App.tablero = function (c) {
    var A = App, st = c.st, max = Math.max.apply(null, G.secciones.map(function (s) { return st[s.id].avance; }).concat([1]));
    var valores = {}, titulos = {};
    G.secciones.forEach(function (s) {
      var x = st[s.id]; valores[s.id] = x.avance / max;
      titulos[s.id] = 'Sección ' + s.id + ' · ' + s.nombre + ': ' + A.num(x.personas) + ' de ' + A.num(x.meta) + ' (' + x.avance + ' %)';
    });
    var p = A.pct(c.personas, c.meta), faltan = c.meta - c.personas, mejor = c.mejor;
    var dato = function (titulo, valor, pie, clase) {
      return '<div' + (clase ? ' class="' + clase + '"' : '') + '><dt>' + titulo + '</dt><dd><span data-cuenta="' + valor + '">' + A.num(valor) + '</span><small>' + pie + '</small></dd></div>';
    };
    return '<section class="tablero" aria-label="Resumen">' +
      '<div class="tb-izq"><p class="tb-saludo">' + c.saludo + ', ' + A.esc(c.nombre) + '.</p>' +
      '<div class="tb-cifra"><strong data-cuenta="' + c.personas + '">' + A.num(c.personas) + '</strong><span>' + (c.admin ? 'personas<br>registradas' : 'personas que<br>usted registró') +
      '<em>+' + A.num(c.nuevas) + ' esta semana</em></span></div>' +
      '<div class="tb-riel" data-p="' + Math.min(100, p) + '" role="progressbar" aria-label="Avance a la meta" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '">' +
      '<span class="lleno"><u style="width:' + Math.min(100, c.personas ? c.nuevas * 100 / c.personas : 0).toFixed(1) + '%"></u></span><i style="left:25%"></i><i style="left:50%"></i><i style="left:75%"></i><b>' + p + ' %</b></div>' +
      '<p class="tb-meta">' + (c.admin ? 'Meta: <b>' + A.num(c.meta) + '</b> personas, el ' + D.metaPct() + ' % de la lista nominal (' + A.num(c.lista) + ').'
        : 'Su meta: <b>' + A.num(c.meta) + '</b> personas, la cuarta parte de la del municipio.') +
      (faltan > 0 ? ' Faltan <b>' + A.num(faltan) + '</b>.' : ' <b>¡Meta superada!</b>') + '</p>' +
      '<div class="tb-acc"><a class="btn b1" href="#/personas?nueva=1">' + ico('userPlus') + 'Registrar persona</a>' +
      '<a class="btn b2" href="#/apoyos?nuevo=1">' + ico('gift') + (c.admin ? 'Entregar apoyo' : 'Pedir apoyo') + '</a></div></div>' +
      '<figure class="tb-mapa">' + App.mapaSvg({ valores: valores, titulos: titulos, pueblos: true }) +
      '<figcaption>Menos avance <span class="esc" aria-hidden="true"></span> Más avance</figcaption></figure>' +
      '<dl class="tb-tira">' +
      dato(c.admin ? 'En algún grupo' : 'Sus personas en grupo', c.enGrupo, A.pct(c.enGrupo, c.personas) + ' %') +
      dato(c.admin ? 'Grupos activos' : 'Grupos que armó', c.grupos, c.admin ? 'en ' + G.secciones.length + ' secciones' : 'de ' + D.db.grupos.length + ' en total') +
      dato(c.admin ? 'Apoyos entregados' : 'Apoyos en el municipio', c.entregados, c.pendientes + (c.admin ? ' por aprobar' : ' pedidos suyos en espera'), c.pendientes ? 'alerta' : '') +
      '<div><dt>Sección más avanzada</dt><dd>' + mejor.s.id + '<small>' + A.esc(mejor.s.nombre) + ' · ' + mejor.x.avance + ' %</small></dd></div></dl>' +
      '</section>' +
      '<div class="tb-ahora" aria-live="off"><span class="vivo" aria-hidden="true"></span><b>Ahora</b><p></p></div>';
  };

  // Animaciones: cifras que cuentan, barra que se llena y la línea «Ahora» que cambia sola. Devuelve cómo detenerlas.
  App.animarTablero = function (el, movs, animar) {
    var riel = el.querySelector('.tb-riel'), reloj = null, i = 0;
    var poner = function () { riel.querySelector('.lleno').style.width = riel.dataset.p + '%'; riel.querySelector('b').style.left = riel.dataset.p + '%'; };
    if (!animar || quieto) { riel.classList.add('sin-anim'); poner(); el.querySelector('.tablero').classList.add('sin-anim'); }
    else {
      el.querySelectorAll('[data-cuenta]').forEach(function (n) {
        var fin = +n.dataset.cuenta, t0 = performance.now();
        (function paso(t) {
          var x = Math.min(1, (t - t0) / 1400), e = x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
          n.textContent = Math.round(fin * e).toLocaleString('es-MX');
          if (x < 1 && n.isConnected) requestAnimationFrame(paso);
        })(t0);
      });
      void riel.offsetWidth;  // fija el punto de partida para que la barra se llene con transición
      setTimeout(poner, 40);
    }
    var linea = el.querySelector('.tb-ahora p'), caja = document.createElement('div');
    var siguiente = function () {
      if (!linea.isConnected || !movs.length) return;
      caja.innerHTML = window.filaMov(movs[i++ % movs.length]);
      var n = linea.cloneNode(); n.innerHTML = caja.querySelector('p').innerHTML + ' <small>' + caja.querySelector('small').innerHTML + '</small>';
      linea.replaceWith(n); linea = n;
    };
    siguiente();
    if (!quieto) reloj = setInterval(siguiente, 4000);
    return function () { clearInterval(reloj); };
  };
})();
