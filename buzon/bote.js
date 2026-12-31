// ─────────────────────────────────────────────────────────────
//  El bote de planes: papelitos con cosas que hacer juntos.
//  Los de la otra persona no se leen hasta que salen (el servidor no los da).
//  Lo que sale se queda fuera, pinchado: primero lo pendiente, luego lo hecho.
//  buzon.js le pasa sus utilidades en `h`; los datos van por Almacen.bote (nube.js).
// ─────────────────────────────────────────────────────────────
window.crearBote = function (h) {
  'use strict';
  var B = h.A.bote, $ = h.$, esc = h.esc;
  var TAMANOS = { rato: 'Un rato', dia: 'Un día', viaje: 'Un viaje' };
  var COLOR = { alex: '#BFDFE6', andrea: '#EDC3BA' };

  var planes = null;      // null: no se han podido leer
  var filtro = '';        // '' = lo que sea
  var plan = nuevo();     // el papelito que se está escribiendo
  var devuelto = null;    // el último que ha vuelto al bote, para que no salga otra vez seguido
  var recien = null;      // el que acaba de caer dentro
  var quitando = null;    // pidiendo confirmación para quitar este
  var mios = false;       // desplegado "Los tuyos, aún dentro"
  var fotoPara = null, fotos = {}, ocupado = false;

  function nuevo() { return { id: 'plan-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), texto: '', tamano: 'rato', editando: false }; }
  function lista(f) { return (planes || []).filter(f); }
  function dentro() { return lista(function (p) { return !p.sacado; }); }
  function fuera() { return lista(function (p) { return p.sacado && !p.hecho; }).sort(function (a, b) { return b.sacado - a.sacado; }); }
  function hechos() { return lista(function (p) { return p.hecho; }).sort(function (a, b) { return b.hecho - a.hecho; }); }
  function uno(id) { return lista(function (p) { return p.id === id; })[0]; }
  function cuantos(n) { return n === 1 ? '1 papelito dentro' : n + ' papelitos dentro'; }

  /* Devuelve si se ha podido leer. Si falla, el buzón sigue funcionando sin el bote. */
  function cargar() {
    if (!B) return Promise.resolve(false);
    return B.listar().then(function (l) { planes = l; return true; }, function () { return false; });
  }

  /* ── Dibujo ────────────────────────────────────────── */
  function papelito(p, i) {
    var n = 0; for (var k = 0; k < p.id.length; k++) n = (n * 31 + p.id.charCodeAt(k)) % 9973; // siempre cae igual
    var fila = Math.floor(i / 5), x = 75 + (i % 5) * 20 + (fila % 2 ? 5 : 0) + n % 5 - 2, y = 168 - fila * 17 + n % 4;
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (n % 51 - 25) + ')"><g' + (p.id === recien ? ' class="cae"' : '') + '>' +
      '<rect x="-14" y="-9.500" width="28" height="19" rx="1.5" fill="' + COLOR[p.de] + '"/><path d="M-14 -2.500 H14" stroke-width="1.1"/></g></g>';
  }
  function dibujo() {
    var cuerpo = 'M74 34 C74 50 52 50 52 74 V166 a18 18 0 0 0 18 18 H160 a18 18 0 0 0 18 -18 V74 C178 50 156 50 156 34 Z';
    return '<svg class="bote" width="230" height="190" viewBox="0 0 230 190" fill="none" stroke="#3A2A20" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
      '<path d="' + cuerpo + '" fill="#FBF6EC" stroke="none"/>' + dentro().slice(0, 30).map(papelito).join('') +
      '<path d="' + cuerpo + '" fill="#9CD0DA" fill-opacity=".2"/>' +
      '<rect x="67" y="18" width="96" height="16" rx="6" fill="#DCE9E6"/>' +
      '<path d="M64 82 V142" stroke="#fff" stroke-width="5" opacity=".75"/>' +
      '<path d="M156 40 C168 42 176 46 182 54"/><g transform="rotate(10 196 66)"><rect x="168" y="54" width="58" height="26" rx="4" fill="#F4D9A0"/>' +
      '<text x="197" y="73" text-anchor="middle" fill="#3A2A20" stroke="none" font-family="Caveat, cursive" font-weight="700" font-size="21">planes</text></g></svg>';
  }

  /* Lo que se cuenta en la portada */
  function estado() {
    if (!planes) return 'Ahora no se puede mirar dentro';
    var d = dentro().length, f = fuera().length;
    if (!planes.length) return 'Está vacío: mete el primer plan';
    return (d ? cuantos(d) : 'No queda ninguno dentro') + (f ? ' y ' + f + ' por hacer' : '');
  }

  /* ── El bote ───────────────────────────────────────── */
  function boton(accion, texto, p, clase) { return '<button class="' + (clase || 'enlace') + '" type="button" data-bote="' + accion + '"' + (p ? ' data-id="' + esc(p.id) + '"' : '') + '>' + texto + '</button>'; }
  function deQuien(p) { return (p.de === h.yo() ? 'Lo metiste tú' : 'Lo metió ' + h.NOMBRE[p.de]) + ' · ' + TAMANOS[p.tamano].toLowerCase(); }

  function nota(p) {
    return '<li class="nota de-' + p.de + '">' + (p.foto ? '<span class="nota-foto" id="foto-' + esc(p.id) + '"></span>' : '') +
      '<p class="nota-texto">' + esc(p.texto) + '</p><p class="nota-pie">' + deQuien(p) + '<br>' + (p.hecho ? 'Hecho el ' + h.diaMes(p.hecho) : 'Salió el ' + h.diaMes(p.sacado)) + '</p>' +
      '<div class="nota-acciones">' + (p.hecho ? boton('foto', p.foto ? 'Cambiar la foto' : 'Ponerle una foto', p) + boton('deshacer', 'Aún no está hecho', p)
        : boton('hecho', 'Ya lo hemos hecho', p, 'pasar-xl') + boton('devolver', 'Devolver al bote', p)) + '</div></li>';
  }

  function ver() {
    var d = dentro(), f = fuera(), ya = hechos(), tuyos = d.filter(function (p) { return p.de === h.yo(); });
    var deEste = filtro ? d.filter(function (p) { return p.tamano === filtro; }).length : d.length;
    var html = h.atras('/', 'Volver al inicio') + h.cabecera('Cosas que hacer juntos', 'El bote de planes');
    if (!planes) {
      h.pantalla.innerHTML = html + '<div class="escena"><div>' + dibujo() + '</div></div><p class="ayuda">No se ha podido mirar el bote. Mira si tienes conexión.</p><button class="boton" type="button" data-reintentar>Volver a probar</button>';
      return;
    }
    html += '<div class="escena"><div>' + dibujo() + '</div><p class="escena-texto">' + (d.length ? cuantos(d.length) : planes.length ? 'No queda ninguno dentro' : 'Está vacío: mete el primer plan') + '</p></div>';
    if (d.length) html += '<section class="paso"><h2 class="paso-titulo">¿Cuánto tiempo tenéis?</h2><div class="motivos filtros">' +
      [['', 'Lo que sea']].concat(Object.keys(TAMANOS).map(function (t) { return [t, TAMANOS[t]]; })).map(function (t) {
        return '<button class="motivo" type="button" data-bote="filtro" data-tam="' + t[0] + '" aria-pressed="' + (filtro === t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      (deEste ? '' : '<p class="ayuda-mini">Ahora no queda ninguno de esos.</p>') +
      '<button class="boton" type="button" id="sacar" data-bote="sacar"' + (deEste ? '' : ' disabled') + '>Sacar un papelito</button></section>';
    html += boton('meter', 'Meter un plan', null, 'boton' + (d.length ? ' claro' : ''));
    if (f.length || ya.length) html += '<section class="paso"><h2 class="paso-titulo">Fuera del bote</h2><div class="corcho">' +
      (f.length ? '<h3 class="corcho-titulo">Por hacer</h3><ul class="notas">' + f.map(nota).join('') + '</ul>' : '') +
      (ya.length ? '<h3 class="corcho-titulo">Ya hechos</h3><ul class="notas">' + ya.map(nota).join('') + '</ul>' : '') + '</div></section>';
    if (tuyos.length) html += '<section class="paso">' + '<button class="enlace mios" type="button" data-bote="mios" aria-expanded="' + mios + '">' + (mios ? 'Esconder los tuyos' : 'Ver los tuyos que siguen dentro (' + tuyos.length + ')') + '</button>' +
      (mios ? '<ul class="mis-planes">' + tuyos.map(function (p) {
        return '<li><p class="nota-texto">' + esc(p.texto) + '</p><p class="nota-pie">' + TAMANOS[p.tamano] + '</p><div class="nota-acciones">' +
          (quitando === p.id ? '<span class="nota-pie">¿Quitarlo del todo?</span>' + boton('quitar-si', 'Sí, quitarlo', p) + boton('quitar-no', 'No', p) : boton('cambiar', 'Cambiarlo', p) + boton('quitar', 'Quitarlo', p)) + '</div></li>';
      }).join('') + '</ul>' : '') + '</section>';
    h.pantalla.innerHTML = html + '<input type="file" id="foto-plan" accept="image/*" hidden>';
    recien = null;
    ya.forEach(pintarFoto);
  }
  function repintar(foco) {
    if (h.ruta() !== '/bote') return;
    var y = scrollY; ver(); scrollTo(0, y);
    var e = $(foco || '.titulo') || $('.titulo'); e.focus({ preventScroll: true });
  }

  function pintarFoto(p) {
    if (!p.foto) return;
    var clave = p.id + '-' + p.foto;
    fotos[clave] = fotos[clave] || B.foto(p.id, p.foto);
    fotos[clave].then(function (url) {
      var marco = document.getElementById('foto-' + p.id);
      if (marco && url) marco.innerHTML = '<img src="' + esc(url) + '" alt="">';
    }, function () { delete fotos[clave]; });
  }

  /* ── Meter uno ─────────────────────────────────────── */
  function verMeter() {
    h.pantalla.innerHTML = h.atras('/bote', 'Volver al bote') + h.cabecera('Para el bote', plan.editando ? 'Cambiar el papelito' : 'Un plan nuevo') +
      '<form class="escribir" id="form-plan" novalidate>' +
        '<section class="paso"><div class="nota nota-nueva de-' + h.yo() + '"><textarea class="nota-texto" id="plan-texto" maxlength="120" rows="6" aria-label="El plan" placeholder="¿Qué os apetece hacer?">' + esc(plan.texto) + '</textarea></div>' +
          '<p class="ayuda-mini">' + h.NOMBRE[h.otro()] + ' no verá lo que pone hasta que salga.</p><p class="error" id="error-plan" role="alert" hidden></p></section>' +
        '<section class="paso"><h2 class="paso-titulo">¿Cuánto ocupa?</h2><div class="opciones tres" id="tamanos-plan"></div></section>' +
        '<button class="boton" type="submit">' + (plan.editando ? 'Volver a meterlo' : 'Doblarlo y meterlo') + '</button></form>';
    pintarTamanos();
  }
  function pintarTamanos() {
    $('#tamanos-plan').innerHTML = Object.keys(TAMANOS).map(function (t) {
      return '<button class="opcion" type="button" data-bote="tamano" data-tam="' + t + '" aria-pressed="' + (plan.tamano === t) + '">' + TAMANOS[t] + '</button>';
    }).join('');
  }
  function meter() {
    if (ocupado) return;
    var p = plan, texto = p.texto.trim(), b = $('.boton[type="submit"]'), antes = b.textContent;
    if (!texto) { h.error('plan', 'Escribe el plan.'); $('#plan-texto').focus(); return; }
    ocupado = true; b.disabled = true; b.textContent = 'Metiéndolo...';
    B.meter({ id: p.id, texto: texto, tamano: p.tamano }).then(function (vale) {
      return cargar().then(function () {
        ocupado = false; plan = nuevo();
        if (vale && !p.editando) recien = p.id;
        h.avisar(vale ? 'Ya está en el bote' : 'Ese papelito ya ha salido: no se puede cambiar.');
        if (h.ruta() === '/bote/meter') h.ir('/bote');
      });
    }).catch(function () {
      ocupado = false; b.disabled = false; b.textContent = antes;
      h.error('plan', 'No se ha podido meter. Tu plan sigue aquí: vuelve a probarlo.');
    });
  }

  /* ── Sacar uno ─────────────────────────────────────── */
  function sacar() {
    var b = $('#sacar'), quieto = h.sinMovimiento();
    ocupado = true; b.disabled = true; b.textContent = 'A ver qué sale...';
    if (!quieto) { $('.bote').classList.add('agita'); $('.escena').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    Promise.all([B.sacar(filtro || null, devuelto), new Promise(function (ok) { setTimeout(ok, quieto ? 0 : 750); })]).then(function (r) {
      return cargar().then(function () {
        ocupado = false;
        var p = r[0] && uno(r[0]);
        repintar();
        if (!r[0]) h.avisar('Ya no quedaba ninguno de esos dentro.');
        else if (!p || !p.texto) h.avisar('Ha salido uno, pero no se ha podido leer. Vuelve a entrar.');
        else if (h.ruta() === '/bote') abrir(p);
      });
    }).catch(function () { ocupado = false; repintar('#sacar'); h.avisar('No se ha podido sacar. Vuelve a probarlo.'); });
  }
  function abrir(p) {
    var v = document.createElement('div');
    v.className = 'velo'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Ha salido un plan');
    v.innerHTML = '<div class="popup salido"><div class="nota nota-salida de-' + p.de + '"><p class="nota-pie">Ha salido...</p><p class="nota-texto">' + esc(p.texto) + '</p><p class="nota-pie">' + deQuien(p) + '</p></div>' +
      '<button class="guardar" type="button">¡Lo hacemos!</button>' + boton('devolver', 'Hoy no, devolverlo al bote', p, 'enlace en-velo') + '</div>';
    h.pantalla.appendChild(v);
    v.querySelector('.guardar').focus({ preventScroll: true });
  }

  /* ── Botones ───────────────────────────────────────── */
  function hacer(promesa, texto, foco) {
    ocupado = true;
    promesa.then(function (vale) {
      return cargar().then(function () { ocupado = false; repintar(foco); h.avisar(vale === false ? 'Eso ya había cambiado en el otro móvil.' : texto); });
    }).catch(function () { ocupado = false; h.avisar('No se ha podido. Vuelve a probarlo.'); });
  }
  function clic(el) {
    var que = el.dataset.bote, id = el.dataset.id, p;
    if (ocupado) return;
    if (que === 'filtro') { filtro = el.dataset.tam; repintar('[data-tam="' + filtro + '"]'); }
    else if (que === 'tamano') { plan.tamano = el.dataset.tam; pintarTamanos(); $('[data-tam="' + plan.tamano + '"]').focus({ preventScroll: true }); }
    else if (que === 'sacar') sacar();
    else if (que === 'meter') { if (plan.editando) plan = nuevo(); h.ir('/bote/meter'); }
    else if (que === 'mios') { mios = !mios; quitando = null; repintar('.mios'); }
    else if (que === 'cambiar') { p = uno(id); plan = { id: id, texto: p.texto, tamano: p.tamano, editando: true }; h.ir('/bote/meter'); }
    else if (que === 'quitar') { quitando = id; repintar('[data-bote="quitar-no"]'); }
    else if (que === 'quitar-no') { quitando = null; repintar('[data-bote="quitar"][data-id="' + id + '"]'); }
    else if (que === 'quitar-si') { quitando = null; hacer(B.quitar(id), 'Quitado', '.mios'); }
    else if (que === 'devolver') { var v = $('.velo'); if (v) v.remove(); devuelto = id; hacer(B.devolver(id), 'De vuelta al bote', '#sacar'); }
    else if (que === 'hecho') hacer(B.hecho(id, true), '¡Uno menos en la lista!');
    else if (que === 'deshacer') hacer(B.hecho(id, false), 'Vuelve a estar por hacer');
    else if (que === 'foto') { fotoPara = id; $('#foto-plan').click(); }
  }
  function ponerFoto(archivo) {
    var id = fotoPara;
    h.avisar('Poniendo la foto...');
    h.encoger(archivo, function (url) { hacer(B.ponerFoto(id, url), 'Foto puesta'); }, function () { h.avisar('Esta foto no se puede abrir. Prueba con otra.'); });
  }

  return {
    hay: !!B, cargar: cargar, dibujo: dibujo, estado: estado, ver: ver, entrar: function () { quitando = null; ver(); }, verMeter: verMeter, meter: meter, clic: clic, ponerFoto: ponerFoto,
    escribir: function (t) { plan.texto = t; h.error('plan'); },
    ocupado: function () { return ocupado || !!quitando && h.ruta() === '/bote'; },
    resumen: function () { return (planes || ['nada']).map(function (p) { return [p.id, p.tamano, p.sacado, p.hecho, p.foto].join(); }).join(';'); }
  };
};
