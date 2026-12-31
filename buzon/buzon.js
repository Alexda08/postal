(function () {
  'use strict';

  var A = window.Almacen;
  var pantalla = document.getElementById('pantalla');
  var aviso = document.getElementById('aviso');
  var NOMBRE = { alex: 'Alex', andrea: 'Andrea' };
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var QUIEN = 'buzon-soy';
  var CALLE = 'C/ dels Canelons, 21';

  var LLAVE = 'buzon-llave';
  var base = '#';   // en el buzón de verdad lleva la llave: #andrea.xxxx/ruta
  var yo = A.prueba ? leerQuien() : null;
  var cartas = [];
  var pestana = 'recibidas';
  var borrador = nuevoBorrador();
  var animando = false;

  /* ── Iconos ─────────────────────────────────────────── */
  function icono(nombre, dentro) {
    return '<svg width="64" height="40" viewBox="0 0 64 40" fill="none" stroke="#3A2A20" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="' + nombre + '">' + dentro + '</svg>';
  }
  var ICONOS = {
    canelones: icono('canelones', '<rect x="10" y="7" width="44" height="12" rx="6" fill="#F4D9A0"/><rect x="10" y="21" width="44" height="12" rx="6" fill="#F4D9A0"/><ellipse cx="15" cy="13" rx="3" ry="4" fill="#B4583A"/><ellipse cx="15" cy="27" rx="3" ry="4" fill="#B4583A"/><path d="M24 7 c2 6 6 2 8 7 c2 4 6 0 8 -7 M26 21 c2 6 5 2 7 6 c2 4 6 0 8 -6" fill="#FBF6EC"/>'),
    sushi: icono('sushi', '<circle cx="18" cy="20" r="14" fill="#2E3B2F"/><circle cx="18" cy="20" r="9" fill="#FBF6EC"/><circle cx="18" cy="20" r="4" fill="#E8875E" stroke="none"/><rect x="36" y="18" width="26" height="14" rx="6" fill="#FBF6EC"/><path d="M37 18 C42 8 56 8 61 18 Z" fill="#F0997B"/>'),
    maleta: icono('maleta', '<path d="M25 10 V6.5 a2.5 2.5 0 0 1 2.5 -2.5 h9 a2.5 2.5 0 0 1 2.5 2.5 V10"/><rect x="14" y="10" width="36" height="25" rx="4" fill="#E8875E"/><path d="M14 18 H50"/><path d="M23 10 V35 M41 10 V35" stroke="#FBF6EC" stroke-width="3"/><circle cx="19" cy="37.5" r="1.8" fill="#3A2A20" stroke="none"/><circle cx="45" cy="37.5" r="1.8" fill="#3A2A20" stroke="none"/>'),
    peli: icono('peli', '<path d="M20 15 L24 37 H40 L44 15 Z" fill="#FBF6EC"/><path d="M28 15 L29.5 37 M36 15 L34.5 37" stroke="#E8875E" stroke-width="3"/><path d="M19 15 a5 5 0 0 1 5 -7 a6 6 0 0 1 10 -3 a5.500 5.500 0 0 1 7 4 a4 4 0 0 1 4 6 Z" fill="#F4D9A0"/>'),
    cafe: icono('café', '<path d="M16 14 H42 V24 a9 9 0 0 1 -9 9 H25 a9 9 0 0 1 -9 -9 Z" fill="#FBF6EC"/><path d="M42 17 h3 a5 5 0 0 1 0 10 h-4"/><path d="M12 37 H46"/><path d="M24 9 c-2 -3 2 -3 0 -6 M33 9 c-2 -3 2 -3 0 -6" stroke="#1A8BAA"/>'),
    corazon: icono('corazón', '<path d="M32 36 C12 23 15 6 25 6 c4 0 6 3 7 6 c1 -3 3 -6 7 -6 c10 0 13 17 -7 30 Z" fill="#E8875E"/>')
  };
  var CANDADO = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F3EADB" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  /* ── Utilidades ────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel) { return pantalla.querySelector(sel); }
  function leerQuien() { try { var q = localStorage.getItem(QUIEN); return NOMBRE[q] ? q : null; } catch (e) { return null; } }
  function guardarQuien(q) { yo = q; try { if (q) localStorage.setItem(QUIEN, q); else localStorage.removeItem(QUIEN); } catch (e) { /* modo privado */ } }
  function otro() { return yo === 'alex' ? 'andrea' : 'alex'; }
  function diaMes(ms) { var d = new Date(ms); return d.getDate() + ' ' + MESES[d.getMonth()]; }
  function abreEl(c) { return c.desde ? new Date(c.desde + 'T00:01:00').getTime() : 0; }
  function cerradaAun(c) { return c.cerrada || (!c.abierta && Date.now() < abreEl(c)); }
  function ruta() { var h = location.hash, i = h.indexOf('/'); return i < 0 ? '/' : h.slice(i); }
  function ir(r) { location.hash = base + r; }
  function idRuta() { return ruta().slice(7); } // /carta/ID
  function sinMovimiento() { return !Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function carta(id) { return cartas.filter(function (c) { return c.id === id; })[0]; }
  function recibidas() { return cartas.filter(function (c) { return c.para === yo; }); }
  function enviadas() { return cartas.filter(function (c) { return c.de === yo; }); }
  function claseLacre(de) { return de === 'andrea' ? ' de-andrea' : ''; }
  function nuevoBorrador() { return { id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), foto: '', x: 50, y: 50, pie: '', frase: '', xl: false, vale: null, modo: 'ya', desde: '', cuando: '' }; }
  var MOTIVOS = ['me eches de menos', 'tengas un mal día', 'no puedas dormir', 'necesites un abrazo', 'algo te salga genial'];
  function limpiarMotivo(s) { return s.trim().replace(/^(á|a)brela\s+/i, '').replace(/^cuando\s+/i, '').replace(/[\s.…]+$/, ''); }
  function guardada(c) { return !!c.cuando && !c.abierta; } // espera su momento, no un día
  var edicion = null; // { modo, desde } mientras se cambia el día de una postal ya enviada
  function eligeDia() { return edicion || borrador; }
  function manana() {
    var d = new Date(); d.setDate(d.getDate() + 1);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  var temporizador;
  function avisar(texto) {
    aviso.textContent = texto; aviso.hidden = false;
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { aviso.hidden = true; }, 3500);
  }
  function marcar(c, marcas) {
    for (var k in marcas) c[k] = marcas[k];
    return A.marcar(c.id, marcas).catch(function () { avisar('No se ha podido guardar el cambio. Vuelve a probarlo.'); });
  }

  /* ── Piezas ────────────────────────────────────────── */
  function cabecera(sub, titulo) {
    return '<header class="cabecera"><p class="subtitulo">' + esc(sub) + '</p>' +
      '<div class="titulo-fila"><h1 class="titulo" tabindex="-1">' + esc(titulo) + '</h1>' +
      '<img class="elefante-cabecera" src="../assets/elefante.svg" width="46" height="29" alt=""></div></header>';
  }
  function atras(a, texto) { return '<button class="enlace atras" type="button" data-ir="' + (a || '/postales') + '">' + (texto || 'Volver al buzón') + '</button>'; }

  function delante(c) {
    return '<span class="foto-marco">' +
      (c.foto ? '<img class="foto" src="' + esc(c.foto) + '" alt="" draggable="false" style="object-position:' + esc(c.encuadre) + '">'
              : '<span class="sin-foto"><img src="../assets/elefante.svg" alt=""></span>') +
      (c.pie ? '<span class="pie">' + esc(c.pie) + '</span>' : '') + '</span>';
  }

  function direccion(c) {
    var d = new Date(c.enviada || Date.now());
    var lineas = c.direccion || ['Para: ' + NOMBRE[c.para], 'De: ' + NOMBRE[c.de], CALLE];
    return '<span class="separador"></span><span class="detras-direccion">' +
      '<span class="sello"><img src="../assets/elefante.svg" width="32" height="20" alt=""></span>' +
      '<span class="matasellos"><span>' + d.getDate() + '</span><span>' + MESES[d.getMonth()].toUpperCase() + '</span></span>' +
      lineas.map(function (l) { return '<span class="linea-direccion">' + esc(l) + '</span>'; }).join('') + '</span>';
  }

  /* El reverso. En la postal XL es una hoja que crece con el texto. */
  function detras(c, texto) {
    var firma = '<span class="firma">— ' + NOMBRE[c.de] + '</span>';
    return c.xl ? direccion(c) + texto + firma : '<span class="detras-texto">' + texto + firma + '</span>' + direccion(c);
  }

  function sobre(c, cerrado, etiqueta) {
    var linea = cerrado ? '#CBBCA5' : '#C9AE86';
    var cuerpo = '<span class="sobre-cuerpo"><svg width="330" height="214" viewBox="0 0 330 214" aria-hidden="true">' +
      (cerrado ? '<path d="M0 0 L165 118 L330 0" fill="#DDD2C0" stroke="' + linea + '"/>' : '') +
      '<path d="M0 214 L132 100 M330 214 L198 100" fill="none" stroke="' + linea + '"/></svg></span>';
    var para = '<span class="sobre-para' + (c.cuando ? ' sobre-cuando' : '') + '">' + (c.cuando ? 'Ábrela cuando ' + esc(c.cuando) : 'Para ' + NOMBRE[c.para]) + '</span>';
    if (cerrado) return '<div class="sobre sobre-bloqueado" role="img" aria-label="Sobre todavía cerrado">' + cuerpo + '<span class="lacre-candado">' + CANDADO + '</span>' + para + '</div>';
    return '<button class="sobre" type="button" aria-label="' + etiqueta + '">' + cuerpo +
      '<span class="solapa"><svg width="328" height="120" viewBox="0 0 328 120" aria-hidden="true"><path d="M0 0 L165 118 L330 0" fill="#E2CDAA" stroke="#C9AE86"/></svg>' +
      '<span class="lacre' + claseLacre(c.de) + '">A</span></span>' + para + '</button>';
  }

  function mini(c, mia) {
    var cerrada = cerradaAun(c), dibujo, nota;
    if (c.abierta || mia) {
      dibujo = '<span class="mini-postal">' + delante(c) + '</span>';
    } else {
      dibujo = '<span class="mini-sobre' + (cerrada ? ' gris' : '') + '"><svg viewBox="0 0 330 214" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M0 214 L132 100 M330 214 L198 100 M0 0 L165 118 L330 0" fill="none" stroke="' + (cerrada ? '#CBBCA5' : '#C9AE86') + '" stroke-width="2"/></svg>' +
        '<span class="mini-lacre' + claseLacre(c.de) + '">' + (cerrada ? CANDADO : 'A') + '</span></span>';
    }
    if (guardada(c)) nota = 'Ábrela cuando <b>' + esc(c.cuando) + '</b>';
    else if (mia) nota = c.abierta ? diaMes(c.enviada) + ' · abierta' : (cerrada ? 'Se abre el ' + diaMes(abreEl(c)) : diaMes(c.enviada) + ' · sin abrir');
    else if (cerrada) nota = 'Se abre el ' + diaMes(abreEl(c));
    else if (!c.abierta) nota = '<b>Sin abrir</b> · ' + diaMes(c.enviada);
    else nota = diaMes(c.enviada) + (c.vale && !c.valeVisto ? ' · <b>lleva algo más</b>' : '');
    return '<button class="mini" type="button" data-ir="/carta/' + esc(c.id) + '">' + dibujo + '<span class="mini-nota">' + nota + '</span></button>';
  }

  function vale(c, accion, sorpresa) {
    var v = c.vale;
    return '<div class="vale' + (c.canjeado ? ' canjeado' : '') + '">' +
      (sorpresa ? '<p class="vale-sorpresa">¡Sorpresa!</p>' : '') + (ICONOS[v.icono] || '') +
      '<p class="vale-por">VALE POR</p><p class="vale-titulo">' + esc(v.titulo) + '</p>' +
      (v.sub ? '<p class="vale-sub">' + esc(v.sub) + '</p>' : '') + (accion || '') +
      '<div class="vale-pie"><span>' + esc(v.validez) + '</span><span>' + esc(v.numero) + '</span></div></div>';
  }

  /* ── ¿Quién eres? ──────────────────────────────────── */
  function verQuien() {
    function opcion(q) {
      return '<button class="mini" type="button" data-soy="' + q + '"><span class="mini-sobre"><svg viewBox="0 0 330 214" preserveAspectRatio="none" aria-hidden="true"><path d="M0 214 L132 100 M330 214 L198 100 M0 0 L165 118 L330 0" fill="none" stroke="#C9AE86" stroke-width="2"/></svg>' +
        '<span class="mini-lacre' + claseLacre(q) + '">A</span></span><span class="escena-texto">Soy ' + NOMBRE[q] + '</span></button>';
    }
    pantalla.innerHTML = '<div class="quien">' + dibujoBuzon() + '<h1 class="titulo" tabindex="-1">¿De quién es el buzón?</h1><div class="quien-sobres">' + opcion('andrea') + opcion('alex') + '</div></div>';
  }

  /* Sin enlace privado no se entra. Si se ha perdido, se puede pegar aquí. */
  function verSinLlave(texto) {
    pantalla.innerHTML = '<div class="quien">' + dibujoBuzon() + '<h1 class="titulo" tabindex="-1">Este buzón es privado</h1>' +
      '<form class="paso" id="pegar"><p class="ayuda">' + (texto || 'Ábrelo con tu enlace, o pégalo aquí.') + '</p>' +
      '<label class="campo">Tu enlace<input id="enlace" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' +
      '<p class="error" id="error-enlace" role="alert" hidden></p><button class="boton" type="submit">Entrar</button></form></div>';
  }
  function leerLlave(s) { var m = /(?:^|#)(alex|andrea)\.([\w-]{43})(?:\/|$)/.exec(s || ''); return m && { yo: m[1], llave: m[2], todo: m[1] + '.' + m[2] }; }
  function entrar(l) {
    base = '#' + l.todo;
    if (location.hash.indexOf(base) !== 0) history.replaceState(null, '', base + '/');
    pantalla.innerHTML = '<div class="quien">' + dibujoBuzon() + '<p class="escena-texto">Abriendo el buzón...</p></div>';
    return A.entrar(l.yo, l.llave).then(function () { return Promise.all([A.listar(), Bote.cargar()]); }).then(function (r) {
      yo = l.yo; cartas = r[0];
      try { localStorage.setItem(LLAVE, l.todo); } catch (e) { /* modo privado */ }
      pintar();
    }).catch(function (e) {
      if (e.llave) { try { localStorage.removeItem(LLAVE); } catch (x) { /* nada */ } verSinLlave('Este enlace no abre el buzón. Mira que esté entero.'); return; }
      pantalla.innerHTML = '<div class="quien">' + dibujoBuzon() + '<p class="ayuda">No se ha podido abrir el buzón. Mira si tienes conexión.</p><button class="boton" type="button" data-reintentar>Volver a probar</button></div>';
    });
  }

  /* ── Buzón ─────────────────────────────────────────── */
  function dibujoBuzon(nuevas) {
    return '<svg class="' + (nuevas ? 'con-cartas' : '') + '" width="230" height="150" viewBox="0 0 230 150" fill="none" stroke="#3A2A20" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
      '<path d="M106 118 h18 v31 h-18 Z" fill="#C9AE86"/>' +
      '<path d="M66 32 H164 a34 34 0 0 1 34 34 V118 H66 Z" fill="#1A8BAA"/>' +
      '<path d="M32 66 a34 34 0 0 1 68 0 V118 H32 Z" fill="' + (nuevas ? '#2E211A' : '#FBF6EC') + '"/>' +
      (nuevas
        ? '<g><path d="M8 72 L82 62 L88 104 L14 114 Z" fill="#EAD9BE"/><path d="M8 72 L51 92 L82 62" fill="#E2CDAA"/><circle cx="50" cy="90" r="7" fill="' + (yo === 'alex' ? '#7A2A24' : '#1A8BAA') + '" stroke="none"/></g>'
        : '<path d="M52 76 h28"/><circle cx="66" cy="96" r="3" fill="#3A2A20"/>') +
      '<g class="bandera"><path d="M176 76 V24 h24 v15 h-24" fill="#E8875E"/><circle cx="176" cy="76" r="3.500" fill="#3A2A20"/></g></svg>';
  }

  /* La portada: a las postales o al bote */
  function verInicio() {
    function lugar(a, dibujo, nombre, nota) {
      return '<button class="lugar" type="button" data-ir="' + a + '"><span class="lugar-dibujo">' + dibujo + '</span><span class="lugar-nombre">' + nombre + '</span><span class="lugar-nota">' + nota + '</span></button>';
    }
    var e = estadoBuzon();
    pantalla.innerHTML = cabecera('Entre Alex y Andrea', 'Hola, ' + NOMBRE[yo]) + '<div class="portada">' +
      lugar('/postales', dibujoBuzon(e.nuevas.length), 'El buzón', e.texto) +
      (Bote.hay ? lugar('/bote', Bote.dibujo(), 'El bote de planes', Bote.estado()) : '') + '</div>';
  }

  function estadoBuzon() {
    var mias = recibidas();
    var nuevas = mias.filter(function (c) { return !c.abierta && !cerradaAun(c) && !c.cuando; });
    var guardadas = mias.filter(guardada).length;
    var enCamino = mias.filter(cerradaAun).length;
    var texto = nuevas.length === 1 ? 'Tienes una postal sin abrir' : nuevas.length ? 'Tienes ' + nuevas.length + ' postales sin abrir'
      : guardadas ? (guardadas === 1 ? 'Tienes un sobre guardado para su momento' : 'Tienes ' + guardadas + ' sobres guardados para su momento')
      : enCamino ? 'Hay un sobre esperando su día' : 'Hoy no hay nada nuevo';
    return { nuevas: nuevas, texto: texto };
  }

  function verBuzon() {
    var e = estadoBuzon(), nuevas = e.nuevas, texto = e.texto;
    var dibujo = dibujoBuzon(nuevas.length);
    var primera = nuevas[nuevas.length - 1];

    pantalla.innerHTML = atras('/', 'Volver al inicio') + cabecera('Entre Alex y Andrea', 'El buzón de ' + NOMBRE[yo]) +
      '<div class="escena">' + (primera ? '<button type="button" data-ir="/carta/' + esc(primera.id) + '" aria-label="Coger la postal del buzón">' + dibujo + '</button>' : '<div>' + dibujo + '</div>') +
      '<p class="escena-texto">' + texto + '</p></div>' +
      '<button class="boton" type="button" data-ir="/escribir">Escribir una postal a ' + NOMBRE[otro()] + '</button>' +
      '<div class="pestanas" role="tablist">' + [['recibidas', 'Recibidas'], ['vales', 'Vales'], ['enviadas', 'Enviadas']].map(function (p) {
        return '<button class="pestana" type="button" role="tab" id="tab-' + p[0] + '" aria-controls="panel" aria-selected="' + (pestana === p[0]) + '" data-pestana="' + p[0] + '">' + p[1] + '</button>';
      }).join('') + '</div>' +
      '<section class="panel" id="panel" role="tabpanel" aria-labelledby="tab-' + pestana + '">' + panel() + '</section>' +
      '<div class="pie-buzon">' + (A.prueba ? '<p class="nota-prueba">Versión de prueba: las postales se quedan en este navegador y no llegan a otros móviles.</p>' : '') +
      (A.prueba ? '<button class="enlace" type="button" data-cambiar>No soy ' + NOMBRE[yo] + '</button>' : '') + '</div>';
  }

  function panel() {
    if (pestana === 'vales') return panelVales();
    var mia = pestana === 'enviadas';
    var lista = mia ? enviadas() : recibidas();
    if (!lista.length) return '<p class="vacio">' + (mia ? 'Aquí verás las postales que envíes y si ya las ha abierto.' : 'Cuando ' + NOMBRE[otro()] + ' te escriba, el sobre aparecerá aquí.') + '</p>';
    function rejilla(l) { return '<div class="cartas">' + l.map(function (c) { return mini(c, mia); }).join('') + '</div>'; }
    var esperan = mia ? [] : lista.filter(guardada);
    if (!esperan.length) return rejilla(lista);
    var resto = lista.filter(function (c) { return !guardada(c); });
    return '<h2 class="vales-titulo">Para cuando las necesites</h2>' + rejilla(esperan) + (resto.length ? '<h2 class="vales-titulo">Las demás</h2>' + rejilla(resto) : '');
  }

  function panelVales() {
    var mios = recibidas().filter(function (c) { return c.vale && c.abierta && c.valeVisto; });
    var dados = enviadas().filter(function (c) { return c.vale; });
    if (!mios.length && !dados.length) return '<p class="vacio">Los vales que vengan dentro de un sobre se guardan aquí hasta que los canjees.</p>';
    var html = '';
    if (mios.length) html += '<h2 class="vales-titulo">Para ti</h2>' + mios.map(function (c) {
      return vale(c, (c.canjeado ? '<p class="vale-estado">Canjeado</p>' : '') +
        '<button class="vale-accion" type="button" data-canjear="' + esc(c.id) + '">' + (c.canjeado ? 'Deshacer' : 'Canjear este vale') + '</button>');
    }).join('');
    if (dados.length) html += '<h2 class="vales-titulo">Los que has regalado</h2>' + dados.map(function (c) {
      return vale(c, '<p class="vale-estado">' + (c.canjeado ? 'Canjeado' : c.valeVisto ? 'Sin canjear' : 'Aún no lo ha visto') + '</p>');
    }).join('');
    return html;
  }

  /* ── Leer una carta ────────────────────────────────── */
  function verCarta(id) {
    var c = carta(id);
    if (!c || (c.para !== yo && c.de !== yo)) { location.replace(base + '/postales'); return; }
    var mia = c.de === yo;
    var cerrada = !mia && cerradaAun(c);
    var abierta = mia || c.abierta;
    var espera = !mia && guardada(c);
    var titulo = mia ? 'Para ' + NOMBRE[c.para] : espera ? 'Ábrela cuando...' : cerrada ? 'Todavía no...' : 'De ' + NOMBRE[c.de];

    pantalla.innerHTML = atras() + cabecera(mia ? 'Enviada el ' + diaMes(c.enviada) : espera ? 'De ' + NOMBRE[c.de] + ', llegó el ' + diaMes(c.enviada) : llegada(c), titulo) +
      (c.vale && !cerrada ? '<button class="sorpresa" type="button" aria-label="Abrir el sobrecito que venía dentro"' + (abierta ? '' : ' hidden') + '><svg width="112" height="76" viewBox="0 0 112 76" aria-hidden="true"><path d="M0 0 L56 42 L112 0" fill="#ECC3BA" stroke="#C98E83"/></svg><span class="sorpresa-lacre">?</span></button>' : '') +
      '<div class="centro">' +
        '<div class="estado estado-sobre"' + (abierta ? ' hidden' : '') + '>' + sobre(c, cerrada, 'Abrir la postal de ' + NOMBRE[c.de]) +
          (espera ? '<div class="momento" id="momento">' + preguntaMomento(false) + '</div>'
            : '<p class="ayuda">' + (cerrada ? 'Se abre el ' + diaMes(abreEl(c)) + ' a las 00:01' : 'Toca el lacre para abrir tu postal') + '</p>') + '</div>' +
        (cerrada ? '' : '<div class="estado estado-carta"' + (abierta ? '' : ' hidden') + '><div class="postal-persp' + (c.xl ? ' xl' : '') + '"><button class="postal" type="button" aria-label="Dar la vuelta a la postal">' +
          '<span class="cara cara-delante"><span class="washi"></span>' + delante(c) + '</span>' +
          '<span class="cara cara-detras' + (c.xl ? ' hoja' : '') + '">' + detras(c, '<span class="frase' + (c.xl ? ' frase-larga' : '') + '">' + esc(c.frase) + '</span>') + '</span>' +
          '</button></div><p class="ayuda ayuda-giro">Toca la postal para darle la vuelta</p></div>') +
        (mia && !c.abierta ? '<div class="cambio-dia" id="cambio-dia"></div>' : '') +
      '</div>';
    if (mia && !c.abierta) pintarCambio(c);
    if (abierta) ajustar($('.frase'), 15);
  }

  function llegada(c) { return c.cuando ? 'Para cuando ' + c.cuando : 'Llegó el ' + diaMes(c.enviada); }

  /* Un sobre que espera su momento no se abre de un solo toque: no se puede volver a cerrar */
  function preguntaMomento(si) {
    return si
      ? '<p class="escena-texto">¿Es el momento?</p><p class="ayuda">Una vez abierta, ya no se puede volver a cerrar.</p>' +
        '<button class="boton" type="button" data-momento="abrir">Sí, abrirla</button><button class="enlace" type="button" data-ir="/postales">Todavía no</button>'
      : '<p class="ayuda">Guárdala hasta entonces. Cuando llegue el momento, toca el lacre.</p>';
  }

  /* Mientras no la haya abierto, quien la envía puede cambiarle el día */
  function pintarCambio(c) {
    if (c.cuando) { $('#cambio-dia').innerHTML = '<p class="ayuda">En el sobre pone: Ábrela cuando ' + esc(c.cuando) + '</p>'; return; }
    $('#cambio-dia').innerHTML = edicion
      ? '<h2 class="paso-titulo">¿Cuándo la puede abrir?</h2><div id="zona-dia"></div><p class="error" id="error-dia" role="alert" hidden></p>' +
        '<button class="boton" type="button" data-cambio="guardar">Guardar el día</button><button class="enlace" type="button" data-cambio="no">Dejarlo como estaba</button>'
      : '<p class="ayuda">' + (cerradaAun(c) ? 'Se abre el ' + diaMes(abreEl(c)) : NOMBRE[c.para] + ' ya la puede abrir') + '</p>' +
        '<button class="enlace" type="button" data-cambio="si">Cambiar el día</button>';
    if (edicion) pintarDia();
  }
  function cambiarDia(c, que) {
    if (que === 'guardar') return guardarDia(c);
    edicion = que === 'si' ? (c.desde >= manana() ? { modo: 'dia', desde: c.desde } : { modo: 'ya', desde: '' }) : null;
    pintarCambio(c);
    $(edicion ? '[data-dia][aria-pressed="true"]' : '[data-cambio="si"]').focus({ preventScroll: true });
    if (edicion) $('#cambio-dia').scrollIntoView({ block: 'nearest' });
  }
  function guardarDia(c) {
    var desde = edicion.modo === 'dia' ? edicion.desde : '', boton = $('[data-cambio="guardar"]');
    if (edicion.modo === 'dia' && !(desde >= manana())) { error('dia', 'Elige un día a partir de mañana.'); $('#desde').focus(); return; }
    boton.disabled = true; boton.textContent = 'Guardando...';
    A.cambiarDia(c.id, desde).then(function (hecho) {
      if (hecho) c.desde = desde; else c.abierta = true;
      avisar(hecho ? (desde ? 'Ahora se abre el ' + diaMes(abreEl(c)) : 'Ya la puede abrir') : NOMBRE[c.para] + ' ya la ha abierto: el día no se puede cambiar.');
      if (idRuta() !== c.id) return; // se ha ido a otra pantalla mientras guardaba
      edicion = null;
      if (hecho) { pintarCambio(c); $('[data-cambio="si"]').focus({ preventScroll: true }); } else $('#cambio-dia').remove();
    }).catch(function () {
      if (idRuta() !== c.id || !edicion) return avisar('No se ha podido cambiar el día. Vuelve a probarlo.');
      boton.disabled = false; boton.textContent = 'Guardar el día';
      error('dia', 'No se ha podido guardar. Vuelve a probarlo.');
    });
  }

  /* La letra, de 23 px hacia abajo hasta que quepa. Devuelve si cabe. */
  function ajustar(el, minimo) {
    if (!el || !el.clientHeight) return true;
    if (el.classList.contains('frase-larga')) { // postal XL: crece la hoja, no se encoge la letra
      if (el.tagName === 'TEXTAREA') { var y = scrollY; el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; if (scrollY !== y) scrollTo(0, y); }
      return true;
    }
    var s = 23;
    function poner() { el.style.fontSize = s + 'px'; el.style.lineHeight = s < 20 ? '1.08' : (s <= 21 ? '1.15' : '1.2'); }
    poner();
    while (el.scrollHeight > el.clientHeight + 1 && s > minimo) { s -= 0.5; poner(); }
    return el.scrollHeight <= el.clientHeight + 1;
  }

  function girar(el) {
    var girada = el.classList.toggle('girada'), xl = el.parentNode.classList.contains('xl');
    $('.ayuda-giro').textContent = girada ? 'Toca otra vez para ver la foto' : 'Toca la postal para darle la vuelta';
    if (!xl) return;
    el.style.height = el.parentNode.style.height = girada ? getComputedStyle(el.querySelector('.hoja')).height : '';
    pantalla.classList.toggle('desplegada', girada);
    if (scrollY) scrollTo({ top: 0, behavior: sinMovimiento() ? 'auto' : 'smooth' });
  }

  function abrirSobre(c) {
    var s = $('.sobre'), zonaSobre = $('.estado-sobre'), zonaCarta = $('.estado-carta'), sorpresa = $('.sorpresa');
    marcar(c, { abierta: true });
    var rp = pantalla.getBoundingClientRect(), rs = s.getBoundingClientRect();
    if (sinMovimiento()) { zonaSobre.hidden = true; mostrar(); return fin(); }

    animando = true;
    s.style.cssText = 'position:absolute;z-index:3;pointer-events:none;left:' + (rs.left - rp.left) + 'px;top:' + (rs.top - rp.top) + 'px';
    pantalla.appendChild(s);
    zonaSobre.hidden = true;
    mostrar();
    var persp = $('.postal-persp'), r = persp.getBoundingClientRect();
    var dy = (rs.top + rs.height / 2) - (r.top + r.height / 2);
    s.querySelector('.solapa').animate([
      { transform: 'rotateX(0deg)', opacity: 1 }, { transform: 'rotateX(180deg)', opacity: 1, offset: .8 }, { transform: 'rotateX(180deg)', opacity: 0 }
    ], { duration: 500, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
    s.querySelector('.lacre').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
    persp.animate([
      { transform: 'translateY(' + (dy + 30) + 'px)', opacity: 0 }, { transform: 'translateY(' + (dy - 20) + 'px)', opacity: 1, offset: .45 }, { transform: 'none', opacity: 1 }
    ], { duration: 750, delay: 380, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
    [$('.ayuda-giro'), sorpresa].forEach(function (el) { if (el) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 950, fill: 'backwards' }); });
    s.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(50px)', opacity: 0 }], { duration: 450, delay: 600, easing: 'ease-in', fill: 'forwards' }).onfinish = fin;

    function mostrar() {
      if (c.cuando) { $('.titulo').textContent = 'De ' + NOMBRE[c.de]; $('.subtitulo').textContent = llegada(c); }
      zonaCarta.hidden = false; if (sorpresa) sorpresa.hidden = false; ajustar($('.frase'), 15);
    }
    function fin() {
      animando = false;
      if (s.parentNode === pantalla) pantalla.removeChild(s);
      var p = $('.postal'); if (p) p.focus({ preventScroll: true });
    }
  }

  function abrirVale(c) {
    var v = document.createElement('div');
    v.className = 'velo'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Vale');
    v.innerHTML = '<div class="popup"><svg width="300" height="120" viewBox="0 0 300 120" aria-hidden="true"><path d="M0 120 L0 40 L150 -40 L300 40 L300 120 Z" fill="#ECC3BA" stroke="#C98E83"/></svg>' + vale(c, '', true) +
      '<button class="guardar" type="button">' + (c.para === yo ? 'Guardar mi vale' : 'Cerrar') + '</button></div>';
    pantalla.appendChild(v);
    v.querySelector('.guardar').focus();
  }
  function cerrarVale() {
    var v = $('.velo'), c = carta(idRuta());
    if (!v) return;
    v.remove();
    if (c && c.para === yo && !c.valeVisto) { marcar(c, { valeVisto: true }); avisar('Guardado en tus vales'); }
    var b = $('.sorpresa') || $('#sacar') || $('.titulo'); if (b) b.focus({ preventScroll: true });
  }

  /* ── Escribir ──────────────────────────────────────── */
  function verEscribir() {
    var b = borrador;
    pantalla.innerHTML = atras() + cabecera('Una postal nueva', 'Para ' + NOMBRE[otro()]) +
      '<form class="escribir" novalidate>' +
        '<section class="paso"><h2 class="paso-titulo">La foto</h2>' +
          '<div class="papel"><div class="cara cara-delante"><span class="washi"></span><span class="foto-marco" id="marco"></span></div></div>' +
          '<input type="file" id="archivo" accept="image/*" hidden>' +
          '<div class="fila" id="fila-foto"></div><p class="error" id="error-foto" role="alert" hidden></p>' +
          '<label class="campo">Pie de foto<input id="pie" maxlength="24" autocomplete="off" value="' + esc(b.pie) + '"></label></section>' +
        '<section class="paso"><h2 class="paso-titulo">Por detrás</h2>' +
          '<div class="opciones" id="tamanos"></div><div id="zona-frase"></div>' +
          '<p class="error" id="error-frase" role="alert" hidden></p><button class="pasar-xl" id="pasar-xl" type="button" data-tamano="xl" hidden>Pasarla a postal XL</button></section>' +
        '<section class="paso"><h2 class="paso-titulo">Dentro del sobre</h2><div id="zona-vale"></div></section>' +
        '<section class="paso"><h2 class="paso-titulo">¿Cuándo la puede abrir?</h2><div id="zona-dia"></div></section>' +
        '<div class="paso"><p class="error" id="error-enviar" role="alert" hidden></p><button class="boton" type="submit">Cerrar el sobre y enviar</button></div>' +
      '</form>';
    pintarFoto(); pintarFrase(); pintarVale(); pintarDia();
  }

  function pintarFrase() {
    var xl = borrador.xl;
    $('#tamanos').innerHTML = '<button class="opcion" type="button" data-tamano="normal" aria-pressed="' + !xl + '">Postal</button>' +
      '<button class="opcion" type="button" data-tamano="xl" aria-pressed="' + xl + '">Postal XL</button>';
    $('#zona-frase').innerHTML = '<div class="papel' + (xl ? ' papel-xl' : '') + '"><div class="cara cara-detras' + (xl ? ' hoja' : '') + '">' +
      detras({ de: yo, para: otro(), xl: xl }, '<textarea class="frase frase-editor' + (xl ? ' frase-larga' : '') + '" id="frase" aria-label="Tu mensaje" placeholder="' + (xl ? 'Escribe todo lo que quieras...' : 'Escribe aquí...') + '"></textarea>') + '</div></div>';
    $('#frase').value = borrador.frase;
    comprobarFrase();
  }
  function comprobarFrase() {
    var cabe = ajustar($('#frase'), 16);
    error('frase', cabe ? '' : 'No cabe entero en la postal. Acórtalo o usa la XL.');
    $('#pasar-xl').hidden = cabe;
    return cabe;
  }

  function pintarFoto() {
    var b = borrador;
    $('#marco').innerHTML = b.foto
      ? '<img class="foto" src="' + b.foto + '" alt="Tu foto" draggable="false" style="object-position:' + b.x + '% ' + b.y + '%"><span class="pie" id="pie-vista"></span>'
      : '<button class="elegir" type="button" data-foto><img src="../assets/elefante.svg" alt="">Elegir una foto</button>';
    $('#fila-foto').innerHTML = b.foto
      ? '<span class="ayuda-mini">Arrastra la foto para encuadrarla.</span><button class="enlace" type="button" data-foto>Cambiar</button>'
      : '<span class="ayuda-mini">Sin foto, irá el elefante.</span>';
    pintarPie();
  }
  function pintarPie() { var p = $('#pie-vista'); if (p) { p.textContent = borrador.pie; p.hidden = !borrador.pie; } }

  function pintarVale() {
    var v = borrador.vale;
    $('#zona-vale').innerHTML = !v ? '<button class="meter-vale" type="button" data-vale="si">Meter un vale sorpresa</button>' :
      '<div class="papel-vale"><div class="iconos">' + Object.keys(ICONOS).map(function (k) {
        return '<button class="icono" type="button" data-icono="' + k + '" aria-pressed="' + (v.icono === k) + '">' + ICONOS[k] + '</button>';
      }).join('') + '</div>' +
      '<label class="campo">Vale por<input data-v="titulo" maxlength="40" autocomplete="off" value="' + esc(v.titulo) + '"></label>' +
      '<label class="campo">Detalle (opcional)<input data-v="sub" maxlength="60" autocomplete="off" value="' + esc(v.sub) + '"></label>' +
      '<label class="campo">Válido (opcional)<input data-v="validez" maxlength="30" autocomplete="off" placeholder="cuando quieras" value="' + esc(v.validez) + '"></label>' +
      '<button class="enlace" type="button" data-vale="no">Quitar el vale</button></div>';
  }

  function pintarDia() {
    var b = eligeDia();
    function opcion(modo, texto) { return '<button class="opcion" type="button" data-dia="' + modo + '" aria-pressed="' + (b.modo === modo) + '">' + texto + '</button>'; }
    $('#zona-dia').innerHTML = '<div class="opciones">' + opcion('ya', 'En cuanto llegue') + opcion('dia', 'Un día concreto') + (edicion ? '' : opcion('cuando', 'Ábrela cuando...')) + '</div>' +
      (b.modo === 'cuando' ? '<label class="campo" style="margin-top:12px">Ábrela cuando<input id="cuando" maxlength="40" autocomplete="off" autocapitalize="none" value="' + esc(b.cuando) + '"></label>' +
        '<div class="motivos">' + MOTIVOS.map(function (m) { return '<button class="motivo" type="button" data-motivo="' + m + '">' + m + '</button>'; }).join('') + '</div>' : '') +
      (b.modo === 'dia' ? '<label class="campo" style="margin-top:12px">No se abre hasta el<input type="date" id="desde" min="' + manana() + '" value="' + esc(b.desde) + '"></label>' : '');
  }

  function error(id, texto) { var e = $('#error-' + id); if (e) { e.textContent = texto || ''; e.hidden = !texto; } }

  /* Encoger la foto en el propio móvil: máx. 1200 px, JPG 80 */
  function cargarFoto(archivo) {
    encoger(archivo, function (foto) {
      borrador.foto = foto; borrador.x = borrador.y = 50;
      if ($('#marco')) { error('foto'); pintarFoto(); }
    }, function () { error('foto', 'Esta foto no se puede abrir. Prueba con otra o con una captura de pantalla.'); });
  }
  function encoger(archivo, bien, mal) {
    var url = URL.createObjectURL(archivo), img = new Image();
    img.onload = function () {
      var f = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
      var lienzo = document.createElement('canvas');
      lienzo.width = Math.round(img.naturalWidth * f); lienzo.height = Math.round(img.naturalHeight * f);
      lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height);
      URL.revokeObjectURL(url);
      bien(lienzo.toDataURL('image/jpeg', .8));
    };
    img.onerror = function () { URL.revokeObjectURL(url); mal(); };
    img.src = url;
  }

  function enviar() {
    var b = borrador, boton = $('.boton[type="submit"]');
    ['frase', 'enviar'].forEach(function (k) { error(k); });
    if (!b.frase.trim()) { error('frase', 'Falta el mensaje.'); $('#frase').focus(); return; }
    if (!comprobarFrase()) { $('#frase').focus(); return; }
    if (b.vale && !b.vale.titulo.trim()) { error('enviar', 'Escribe por qué es el vale, o quítalo.'); $('[data-v="titulo"]').focus(); return; }
    if (b.modo === 'dia' && !(b.desde >= manana())) { error('enviar', 'Elige un día a partir de mañana.'); $('#desde').focus(); return; }
    var motivo = b.modo === 'cuando' ? limpiarMotivo(b.cuando) : '';
    if (b.modo === 'cuando' && !motivo) { error('enviar', 'Escribe cuándo la tiene que abrir.'); $('#cuando').focus(); return; }

    var ultimo = cartas.reduce(function (n, c) { return c.vale ? Math.max(n, parseInt(String(c.vale.numero).replace(/\D/g, ''), 10) || 0) : n; }, 0);
    var c = {
      id: b.id, // el mismo si hay que reintentar, para no enviarla dos veces
      de: yo, para: otro(), enviada: Date.now(),
      foto: b.foto, encuadre: b.x + '% ' + b.y + '%', pie: b.foto ? b.pie.trim() : '', frase: b.frase.trim(), xl: b.xl,
      desde: b.modo === 'dia' ? b.desde : '', cuando: motivo,
      vale: b.vale ? {
        titulo: b.vale.titulo.trim(), sub: b.vale.sub.trim(), icono: b.vale.icono,
        validez: 'Válido: ' + (b.vale.validez.trim() || 'cuando quieras'), numero: 'Nº ' + ('00' + (ultimo + 1)).slice(-3)
      } : null
    };
    boton.disabled = true; boton.textContent = 'Enviando...';
    A.enviar(c).then(function () {
      cartas.unshift(c);
      borrador = nuevoBorrador();
      pestana = 'enviadas';
      cerrarYEnviar(c);
    }).catch(function () {
      boton.disabled = false; boton.textContent = 'Cerrar el sobre y enviar';
      error('enviar', 'No se ha podido enviar. Tu postal sigue aquí: vuelve a probarlo.');
    });
  }

  function cerrarYEnviar(c) {
    function fin() { animando = false; ir('/postales'); avisar('Ya está en el buzón de ' + NOMBRE[c.para]); }
    if (sinMovimiento()) return fin();
    animando = true;
    pantalla.innerHTML = '<div class="centro">' + sobre(c, false, 'Sobre') + '</div>';
    scrollTo(0, 0);
    $('.solapa').animate([{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0deg)' }], { duration: 550, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'backwards' });
    $('.lacre').animate([{ transform: 'scale(1.8)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, delay: 600, easing: 'ease-in', fill: 'backwards' });
    $('.sobre').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-260px) scale(.35)', opacity: 0 }], { duration: 500, delay: 1300, easing: 'ease-in', fill: 'forwards' }).onfinish = fin;
  }

  /* ── Eventos ───────────────────────────────────────── */
  pantalla.addEventListener('click', function (e) {
    if (animando) return;
    if (e.target.classList.contains('velo')) return cerrarVale();
    var el = e.target.closest('button');
    if (!el) return;
    var d = el.dataset, c;
    if (d.ir) ir(d.ir);
    else if (d.bote) Bote.clic(el);
    else if ('reintentar' in d) location.reload();
    else if (d.soy) { guardarQuien(d.soy); pestana = 'recibidas'; ir('/'); pintar(); }
    else if ('cambiar' in d) { guardarQuien(null); borrador = nuevoBorrador(); pintar(); }
    else if (d.pestana) { pestana = d.pestana; var y = scrollY; verBuzon(); scrollTo(0, y); $('#tab-' + pestana).focus({ preventScroll: true }); }
    else if (d.canjear) { c = carta(d.canjear); marcar(c, { canjeado: !c.canjeado }); $('#panel').innerHTML = panel(); }
    else if ('foto' in d) $('#archivo').click();
    else if (d.vale) { borrador.vale = d.vale === 'si' ? { titulo: '', sub: '', validez: '', icono: 'canelones' } : null; pintarVale(); var t = $(d.vale === 'si' ? '[data-v="titulo"]' : '.meter-vale'); t.focus(); }
    else if (d.icono) { borrador.vale.icono = d.icono; pintarVale(); $('[data-icono="' + d.icono + '"]').focus(); }
    else if (d.tamano) {
      borrador.xl = d.tamano === 'xl'; pintarFrase();
      if (el.id === 'pasar-xl') { var f = $('#frase'); f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length); }
      else $('#tamanos [data-tamano="' + d.tamano + '"]').focus();
    }
    else if (d.dia) { var b = eligeDia(); b.modo = d.dia; if (b.modo === 'dia' && !b.desde) b.desde = manana(); error('enviar'); error('dia'); pintarDia(); $('[data-dia="' + d.dia + '"]').focus(); }
    else if (d.motivo) { borrador.cuando = d.motivo; $('#cuando').value = d.motivo; error('enviar'); }
    else if (d.momento) abrirSobre(carta(idRuta()));
    else if (d.cambio) cambiarDia(carta(idRuta()), d.cambio);
    else if (el.classList.contains('guardar')) cerrarVale();
    else if (el.classList.contains('sorpresa')) abrirVale(carta(idRuta()));
    else if (el.classList.contains('sobre')) {
      if ($('#momento')) { $('#momento').innerHTML = preguntaMomento(true); $('[data-momento]').focus({ preventScroll: true }); $('#momento').scrollIntoView({ block: 'nearest' }); }
      else abrirSobre(carta(idRuta()));
    }
    else if (el.classList.contains('postal')) {
      girar(el);
    }
  });
  pantalla.addEventListener('input', function (e) {
    var t = e.target; error('enviar');
    if (t.id === 'plan-texto') Bote.escribir(t.value);
    else if (t.id === 'pie') { borrador.pie = t.value; pintarPie(); }
    else if (t.id === 'frase') { borrador.frase = t.value; comprobarFrase(); }
    else if (t.id === 'desde') { eligeDia().desde = t.value; error('dia'); }
    else if (t.id === 'cuando') borrador.cuando = t.value;
    else if (t.dataset.v) borrador.vale[t.dataset.v] = t.value;
  });
  pantalla.addEventListener('change', function (e) {
    if (e.target.id === 'archivo' && e.target.files[0]) { cargarFoto(e.target.files[0]); e.target.value = ''; }
    else if (e.target.id === 'foto-plan' && e.target.files[0]) { Bote.ponerFoto(e.target.files[0]); e.target.value = ''; }
  });
  pantalla.addEventListener('submit', function (e) { e.preventDefault();
    if (e.target.id === 'pegar') {
      var l = leerLlave($('#enlace').value.trim());
      if (l) entrar(l); else error('enlace', 'Ese enlace no está entero. Cópialo otra vez.');
    } else if (e.target.id === 'form-plan') Bote.meter();
    else if (!animando) enviar();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarVale(); });

  /* Encuadrar la foto arrastrándola */
  var arrastre = null;
  pantalla.addEventListener('pointerdown', function (e) {
    var img = e.target;
    if (!img.classList.contains('foto') || !img.closest('#marco')) return;
    var esc2 = Math.max(img.clientWidth / img.naturalWidth, img.clientHeight / img.naturalHeight);
    arrastre = { img: img, px: e.clientX, py: e.clientY, x: borrador.x, y: borrador.y,
      sx: img.naturalWidth * esc2 - img.clientWidth, sy: img.naturalHeight * esc2 - img.clientHeight };
    img.setPointerCapture(e.pointerId);
  });
  pantalla.addEventListener('pointermove', function (e) {
    var a = arrastre; if (!a) return;
    function mover(desde, delta, sobra) { return sobra < 1 ? 50 : Math.round(Math.min(100, Math.max(0, desde - delta / sobra * 100))); }
    borrador.x = mover(a.x, e.clientX - a.px, a.sx); borrador.y = mover(a.y, e.clientY - a.py, a.sy);
    a.img.style.objectPosition = borrador.x + '% ' + borrador.y + '%';
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { pantalla.addEventListener(n, function () { arrastre = null; }); });

  var Bote = window.crearBote({
    A: A, $: $, esc: esc, pantalla: pantalla, NOMBRE: NOMBRE, ruta: ruta, ir: ir, atras: atras, cabecera: cabecera, avisar: avisar,
    error: error, encoger: encoger, diaMes: diaMes, sinMovimiento: sinMovimiento, otro: otro, yo: function () { return yo; }
  });

  /* ── Rutas ─────────────────────────────────────────── */
  function pintar() {
    animando = false; edicion = null;
    pantalla.classList.remove('desplegada');
    if (!yo) { if (A.prueba) verQuien(); else verSinLlave(); }
    else if (ruta() === '/escribir') verEscribir();
    else if (ruta().indexOf('/carta/') === 0) verCarta(idRuta());
    else if (Bote.hay && ruta() === '/bote') Bote.entrar();
    else if (Bote.hay && ruta() === '/bote/meter') Bote.verMeter();
    else if (ruta() === '/postales') verBuzon();
    else verInicio();
    pintado = resumen();
    scrollTo(0, 0);
  }
  function cargar() {
    return A.listar().then(function (l) { cartas = l; }).catch(function () { avisar('No se ha podido abrir el buzón. Recarga la página.'); });
  }
  addEventListener('hashchange', function () {
    if (!A.prueba) {
      var l = leerLlave(location.hash);
      if (l && '#' + l.todo !== base) { location.reload(); return; } // han abierto otro enlace
      if (!yo) return;
    }
    pintar();
    var h = $('.titulo'); if (h) h.focus({ preventScroll: true });
  });

  /* Con la portada, el buzón o el bote a la vista, mirar si hay algo nuevo */
  var pintado = ''; // lo que se ve ahora mismo
  function resumen() { return cartas.map(function (c) { return [c.id, c.desde, !!cerradaAun(c), c.abierta, c.valeVisto, c.canjeado].join(); }).join(';') + Bote.resumen(); }
  function mirar() {
    var r = ruta(), vistas = { '/': verInicio, '/postales': verBuzon, '/bote': Bote.ver };
    var c = r.indexOf('/carta/') === 0 && carta(idRuta());
    if (c && $('.sobre-bloqueado')) vistas[r] = function () { verCarta(c.id); }; // esperando delante del sobre
    function parar() { return document.hidden || animando || !yo || ruta() !== r || !vistas[r] || $('.velo') || Bote.ocupado(); }
    if (parar()) return;
    Promise.all([A.listar(), Bote.cargar()]).then(function (l) {
      if (parar()) return;
      cartas = l[0];
      if (resumen() !== pintado) { var y = scrollY; vistas[r](); pintado = resumen(); scrollTo(0, y); }
    }).catch(function () { /* sin conexión: ya se mirará luego */ });
  }
  document.addEventListener('visibilitychange', mirar);
  setInterval(mirar, 60000);
  (function alAbrir() { // justo cuando se abren las del día
    var d = new Date(); d.setHours(0, 1, 1, 0);
    if (d <= Date.now()) d.setDate(d.getDate() + 1);
    setTimeout(function () { mirar(); alAbrir(); }, d - Date.now());
  })();

  (function arrancar() {
    if (!A.prueba) {
      var guardada = null;
      try { guardada = localStorage.getItem(LLAVE); } catch (e) { /* modo privado */ }
      var l = leerLlave(location.hash) || leerLlave(guardada);
      return l ? entrar(l) : Promise.resolve(verSinLlave());
    }
    return cargar().then(pintar);
  })().then(function () {
    if (document.fonts) document.fonts.ready.then(function () { ajustar($('.frase'), $('#frase') ? 16 : 15); });
  });
})();
