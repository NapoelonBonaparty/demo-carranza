// Ajustes (solo administrador): nombre del sistema, color de la campaña, meta, cuentas y reinicio de la demo.
(function () {
  var D = window.Datos;
  App.vistas.ajustes = {
    render: function (el) {
      var A = App, aj = D.db.ajustes;
      var cuenta = function (u) {
        var n = D.db.personas.filter(function (p) { return p.por === u.id; }).length;
        var g = D.db.movs.filter(function (m) { return m.por === u.id; }).length;
        return '<tr><td><span class="avatar chico">' + u.nombre.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2) + '</span>' + A.esc(u.nombre) + '</td>' +
          '<td>' + (u.rol === 'admin' ? 'Administrador' : 'Capturista') + '</td><td>' + A.num(n) + '</td><td class="ocultar-cel">' + A.num(g) + '</td></tr>';
      };
      A.sub('Solo el administrador ve esta pantalla');
      el.innerHTML = '<div class="rejilla-2">' +
        '<article class="tarjeta"><h3>Imagen del sistema</h3><label class="campo"><span>Nombre que aparece en la entrada</span><input id="ajMarca" maxlength="32" value="' + A.esc(aj.marca) + '"></label>' +
        '<div class="campo"><span>Color de la campaña</span><div class="muestras" role="radiogroup" aria-label="Color">' + Object.keys(A.COLORES).map(function (k) {
          var c = A.COLORES[k];
          return '<button role="radio" aria-checked="' + (aj.color === k) + '" data-color="' + k + '" style="--m:' + c.hex + '"><span></span>' + c.nombre + '</button>';
        }).join('') + '</div></div>' +
        '<label class="campo"><span>Meta de registro: porcentaje de la lista nominal de cada sección</span><input id="ajMeta" type="number" min="1" max="100" step="5" value="' + D.metaPct() + '" inputmode="numeric"></label>' +
        '<p class="suave" id="ajMetaTxt"></p>' +
        '<button class="btn btn-primario" id="ajGuardar">' + ico('check') + 'Guardar</button></article>' +
        '<article class="tarjeta"><h3>Cuentas de la demo</h3><div class="tabla-caja"><table class="tabla"><thead><tr><th>Nombre</th><th>Rol</th><th>Registros</th><th class="ocultar-cel">Movimientos</th></tr></thead>' +
        '<tbody>' + D.USUARIOS.map(cuenta).join('') + '</tbody></table></div>' +
        '<p class="suave">En el sistema real cada persona del equipo tiene su usuario y contraseña, y el administrador decide qué ve cada quien.</p></article></div>' +
        '<article class="tarjeta zona-reinicio"><div><h3>Reiniciar la demo</h3><p class="suave">Borra lo capturado en este navegador y vuelve a los datos de ejemplo. El nombre y el color se conservan.</p></div>' +
        '<button class="btn btn-peligro" id="ajReiniciar">' + ico('refresh') + 'Reiniciar demo</button></article>' +
        '<article class="tarjeta acerca"><h3>Sobre esta demostración</h3><ul>' +
        '<li>Funciona sin internet y sin base de datos: lo que se captura se guarda solo en este navegador.</li>' +
        '<li>Personas, grupos y apoyos son ficticios.</li>' +
        '<li>El contorno del municipio, las localidades y las calles vienen de OpenStreetMap; el lugar de cada persona es inventado. Las secciones son de ejemplo: en el sistema final se cargan las oficiales del INE.</li>' +
        '<li>El fondo del mapa (calles y satélite) sí necesita internet.</li></ul></article>';

      var color = aj.color, txtMeta = function () {
        var v = +el.querySelector('#ajMeta').value;
        el.querySelector('#ajMetaTxt').textContent = v >= 1 && v <= 100 ? 'Con ' + v + ' %, la meta del municipio es de ' + A.num(window.GEO_CARRANZA.secciones.reduce(function (t, x) { return t + Math.round(D.db.ln[x.id] * v / 100); }, 0)) +
          ' personas (lista nominal de ejemplo: ' + A.num(D.listaTotal()) + ').' : 'Escriba un número del 1 al 100.';
      };
      txtMeta(); el.querySelector('#ajMeta').addEventListener('input', txtMeta);
      el.querySelector('.muestras').addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        color = b.dataset.color;
        el.querySelectorAll('.muestras button').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        document.documentElement.style.setProperty('--acento', A.COLORES[color].hex);
      });
      el.querySelector('#ajGuardar').addEventListener('click', function () {
        aj.marca = el.querySelector('#ajMarca').value.trim() || 'Red Territorial';
        var meta = el.querySelector('#ajMeta').value.trim();
        if (!/^\d+$/.test(meta) || +meta < 1 || +meta > 100) { A.aviso('La meta debe ser un porcentaje entero del 1 al 100', 'mal'); return; }
        aj.color = color; aj.metaPct = +meta;
        D.guardar(); A.aplicarTema(); A.aviso('Ajustes guardados', 'ok');
      });
      el.querySelector('#ajReiniciar').addEventListener('click', function () {
        A.confirmar('Reiniciar la demo', 'Se borra todo lo capturado en este navegador y vuelven los datos de ejemplo.', 'Sí, reiniciar', function () {
          D.reiniciar(); A.aplicarTema(); A.actualizarGlobo(); A.aviso('Demo reiniciada', 'ok'); A.ir('#/inicio');
        });
      });
    },
    salir: function () { App.aplicarTema(); }
  };
})();
