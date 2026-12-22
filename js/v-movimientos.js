// Movimientos: la bitácora de todo lo que pasa en grupos y apoyos, por día, con filtros y descarga en Excel (CSV).
(function () {
  var D = window.Datos;
  var TIPOS = [['', 'Todos'], ['alta', 'Altas'], ['cambio', 'Cambios'], ['baja', 'Bajas'], ['grupo', 'Grupos y cargos'],
    ['apoyo', 'Apoyos'], ['solicitud', 'Solicitudes'], ['registro', 'Registros']];
  // Los tipos chicos se ven dentro del botón de su familia.
  var FAMILIA = { rechazo: 'apoyo', turno: 'solicitud', responsable: 'grupo', suplente: 'grupo', enlace: 'grupo', datos: 'grupo' };
  var NOMBRE_TIPO = { alta: 'Alta en grupo', cambio: 'Cambio de grupo', baja: 'Baja de grupo', grupo: 'Grupo nuevo',
    apoyo: 'Apoyo entregado', solicitud: 'Apoyo pedido', turno: 'Solicitud turnada', rechazo: 'No procedió',
    registro: 'Registro', responsable: 'Nuevo responsable', suplente: 'Nuevo suplente', enlace: 'Nuevo enlace de sección', datos: 'Datos del grupo' };

  function dia(t) {
    var d = new Date(t); d.setHours(0, 0, 0, 0);
    var h = new Date(); h.setHours(0, 0, 0, 0);
    var n = Math.round((h - d) / D.DIA);
    return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  App.vistas.movimientos = {
    render: function (el, ruta) {
      var A = App, f = { tipo: '', seccion: ruta.q.seccion || '', mios: !A.esAdmin(), cuantos: 60, texto: '' };
      el.innerHTML = '<div class="chips" role="group" aria-label="Tipo de movimiento">' + TIPOS.map(function (t) {
          return '<button data-tipo="' + t[0] + '" aria-pressed="' + (t[0] === '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="herramientas"><label class="buscador">' + ico('search') + '<input id="mBuscar" type="search" placeholder="Buscar persona o grupo" aria-label="Buscar"></label>' +
        '<select id="mSeccion" aria-label="Sección">' + A.opcionesSeccion(f.seccion, true) + '</select>' +
        '<label class="interruptor"><input type="checkbox" id="mMios"' + (f.mios ? ' checked' : '') + '> Solo los míos</label>' +
        '<button class="btn btn-secundario" id="mCsv" aria-label="Descargar para Excel">' + ico('download') + '<span>Descargar</span></button></div>' +
        '<p class="conteo" id="mConteo"></p><div id="mLista" class="linea-tiempo"></div><button class="btn btn-secundario btn-mas" id="mMas" hidden>Ver más</button>';

      var filtrar = function () {
        var t = f.texto.toLowerCase();
        return D.db.movs.filter(function (m) {
          if (f.tipo && (FAMILIA[m.tipo] || m.tipo) !== f.tipo) return false;
          if (f.seccion && m.seccion !== f.seccion) return false;
          if (f.mios && m.por !== A.usuario.id) return false;
          if (t) {
            var p = D.porId[m.persona], g = D.porId[m.grupo];
            return ((p ? D.nombre(p) : '') + ' ' + (g ? g.nombre : '')).toLowerCase().indexOf(t) >= 0;
          }
          return true;
        });
      };
      var pintar = function () {
        var lista = filtrar(), vis = lista.slice(0, f.cuantos), html = '', ultimo = '';
        vis.forEach(function (m) {
          var d = dia(m.fecha);
          if (d !== ultimo) { html += (ultimo ? '</ul>' : '') + '<h3 class="lt-dia">' + d + '</h3><ul class="movs">'; ultimo = d; }
          html += window.filaMov(m);
        });
        el.querySelector('#mLista').innerHTML = (html ? html + '</ul>' : '<p class="vacio">No hay movimientos con ese filtro.</p>');
        el.querySelector('#mConteo').textContent = A.num(lista.length) + ' movimientos';
        el.querySelector('#mMas').hidden = vis.length >= lista.length;
      };
      el.querySelector('.chips').addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        f.tipo = b.dataset.tipo; f.cuantos = 60;
        el.querySelectorAll('.chips button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        pintar();
      });
      el.querySelector('#mBuscar').addEventListener('input', function (e) { f.texto = e.target.value; f.cuantos = 60; pintar(); });
      el.querySelector('#mSeccion').addEventListener('change', function (e) { f.seccion = e.target.value; pintar(); });
      el.querySelector('#mMios').addEventListener('change', function (e) { f.mios = e.target.checked; pintar(); });
      el.querySelector('#mMas').addEventListener('click', function () { f.cuantos += 60; pintar(); });
      el.querySelector('#mCsv').addEventListener('click', function () {
        var q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
        var filas = [['Fecha', 'Tipo', 'Persona', 'Grupo', 'Grupo anterior', 'Apoyo', 'Sección', 'Hizo', 'Nota']].concat(filtrar().map(function (m) {
          var p = D.porId[m.persona], g = D.porId[m.grupo], de = D.porId[m.de], a = D.porId[m.apoyo];
          return [new Date(m.fecha).toLocaleString('es-MX'), NOMBRE_TIPO[m.tipo] || m.tipo, p ? D.nombre(p) : '', g ? g.nombre : '', de ? de.nombre : '',
            a ? a.cantidad + ' x ' + D.tipo[a.tipo].nombre : '', m.seccion, D.usuario(m.por).nombre, m.nota || ''];
        }));
        A.descargar('movimientos-carranza.csv', filas.map(function (r) { return r.map(q).join(','); }).join('\r\n'));
        A.aviso('Se descargó el archivo para Excel', 'ok');
      });
      A.sub(A.esAdmin() ? 'Todo lo que pasa en grupos y apoyos' : 'Lo que usted ha hecho');
      pintar();
    }
  };
})();
