(function () {
  'use strict';

  var C = window.POSTALES;
  var pantalla = document.getElementById('pantalla');

  var DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  var MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  var CLAVE = 'canelons-21'; // debe coincidir con herramientas/codificar.js
  var STORAGE = 'postales-abiertas-v1';
  var HORA = (C.unlockHour === 1 ? 'la ' : 'las ') + C.unlockHour + ':00'; // "a la 1:00" / "a las 7:00"

  /* ── Iconos ─────────────────────────────────────────── */
  function candado(size, color) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + color +
      '" stroke-width="1.8" stroke-linecap="round" aria-label="bloqueada" role="img"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  }
  var ICONOS = {
    maleta: '<svg width="64" height="40" viewBox="0 0 64 40" fill="none" stroke="#3A2A20" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="maleta"><path d="M25 10 V6.5 a2.5 2.5 0 0 1 2.5 -2.5 h9 a2.5 2.5 0 0 1 2.5 2.5 V10"/><rect x="14" y="10" width="36" height="25" rx="4" fill="#E8875E"/><path d="M14 18 H50" /><path d="M23 10 V35 M41 10 V35" stroke="#FBF6EC" stroke-width="3"/><circle cx="19" cy="37.5" r="1.8" fill="#3A2A20" stroke="none"/><circle cx="45" cy="37.5" r="1.8" fill="#3A2A20" stroke="none"/><path d="M54 8 l1.2 2.6 2.8 .4 -2 2 .5 2.8 -2.5 -1.3 -2.5 1.3 .5 -2.8 -2 -2 2.8 -.4 Z" fill="#1A8BAA" stroke="none"/></svg>',
    sushi: '<svg width="64" height="40" viewBox="0 0 64 40" fill="none" stroke="#3A2A20" stroke-width="1.6" role="img" aria-label="sushi"><ellipse cx="18" cy="20" rx="14" ry="14" fill="#2E3B2F"/><ellipse cx="18" cy="20" rx="9" ry="9" fill="#FBF6EC"/><circle cx="18" cy="20" r="4" fill="#E8875E" stroke="none"/><rect x="36" y="18" width="26" height="14" rx="6" fill="#FBF6EC"/><path d="M37 18 C42 8 56 8 61 18 Z" fill="#F0997B"/></svg>'
  };

  /* ── Datos ──────────────────────────────────────────── */
  function decodificar(s) {
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) ^ CLAVE.charCodeAt(i % CLAVE.length);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  var dias = C.dias.map(function (d) {
    var x = {};
    var k;
    for (k in d) if (k !== 'd') x[k] = d[k];
    if (d.d) { var extra = decodificar(d.d); for (k in extra) x[k] = extra[k]; }
    var p = d.fecha.split('-').map(Number);
    x.y = p[0]; x.m = p[1]; x.dd = p[2];
    x.medianoche = Date.UTC(p[0], p[1] - 1, p[2]);
    x.unlock = Date.UTC(p[0], p[1] - 1, p[2], C.unlockHour);
    x.dow = new Date(x.medianoche).getUTCDay();
    return x;
  });

  /* ── Hora de Madrid ("reloj de pared" como ms UTC) ─── */
  var fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: C.timezone, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  var inicio = Date.now();
  var basePrueba = null;
  var prueba = new URLSearchParams(location.search).get('fecha');
  if (prueba) {
    var mm = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{1,2}):(\d{2}))?$/.exec(prueba);
    if (mm) basePrueba = Date.UTC(+mm[1], +mm[2] - 1, +mm[3], +(mm[4] || 0), +(mm[5] || 0));
  }
  function ahora() {
    if (basePrueba !== null) return basePrueba + (Date.now() - inicio);
    var p = {};
    fmt.formatToParts(new Date()).forEach(function (t) { p[t.type] = t.value; });
    var h = +p.hour; if (h === 24) h = 0;
    return Date.UTC(+p.year, +p.month - 1, +p.day, h, +p.minute, +p.second);
  }
  function hoyMedianoche(t) { var d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
  function diasHasta(dia, t) { return Math.round((dia.medianoche - hoyMedianoche(t)) / 86400000); }

  function abiertos(t) { return dias.map(function (d) { return t >= d.unlock; }); }
  function indiceActual(ab) { var r = -1; ab.forEach(function (a, i) { if (a) r = i; }); return r; }

  /* ── Recordar postales abiertas ────────────────────── */
  function leerAbiertas() { try { return JSON.parse(localStorage.getItem(STORAGE)) || {}; } catch (e) { return {}; } }
  function marcarAbierta(fecha, si) {
    try {
      var a = leerAbiertas();
      if (si) a[fecha] = true; else delete a[fecha];
      localStorage.setItem(STORAGE, JSON.stringify(a));
    } catch (e) { /* modo privado: no pasa nada */ }
  }

  /* ── Utilidades ────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function $(sel) { return pantalla.querySelector(sel); }
  function reducirMovimiento() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ── Estado ────────────────────────────────────────── */
  var estado = { ver: 0, abierta: false, girada: false, sorpresa: false, actual: -1 };
  var animando = false;

  function irA(i, enfocarCasilla) {
    var ab = abiertos(ahora());
    estado.ver = i;
    // Días pasados: siempre abiertos. El de hoy: según si ya lo abrió en este móvil.
    estado.abierta = ab[i] ? (i < indiceActual(ab) || !!leerAbiertas()[dias[i].fecha]) : false;
    estado.girada = false;
    estado.sorpresa = false;
    render();
    if (enfocarCasilla) { var b = $('[data-dia="' + i + '"]'); if (b) b.focus(); }
  }

  /* ── Plantillas ────────────────────────────────────── */
  function cabecera(i, abierto) {
    return '<header class="cabecera">' +
      '<p class="subtitulo">Semana de exámenes · día ' + (i + 1) + ' de ' + dias.length + '</p>' +
      '<div class="titulo-fila"><h1 class="titulo">' + (abierto ? 'Buenos días, amoriño' : 'Todavía no...') + '</h1>' +
      '<img class="elefante-cabecera" src="assets/elefante.svg" width="46" height="29" alt="elefante"></div>' +
      '</header>';
  }

  function sobreSvg(borde) {
    return '<span class="sobre-cuerpo"><svg width="330" height="214" viewBox="0 0 330 214" aria-hidden="true">' +
      '<path d="M0 214 L132 100 M330 214 L198 100" fill="none" stroke="' + borde + '" stroke-width="1"/></svg></span>';
  }
  function solapaSvg(relleno, borde) {
    return '<svg width="328" height="120" viewBox="0 0 328 120" aria-hidden="true">' +
      '<path d="M0 0 L165 118 L330 0" fill="' + relleno + '" stroke="' + borde + '" stroke-width="1"/></svg>';
  }

  function postal(d) {
    return '<div class="postal-persp">' +
      '<button class="postal' + (estado.girada ? ' girada' : '') + '" type="button" aria-label="Dar la vuelta a la postal">' +
        '<span class="cara cara-delante">' +
          '<span class="washi"></span>' +
          '<span class="foto-marco">' +
            '<span class="foto-hueco">Vuestra foto</span>' +
            (d.foto ? '<img class="foto" src="' + esc(d.foto) + '" alt=""' +
              (d.encuadre ? ' style="object-position:' + esc(d.encuadre) + '"' : '') + '>' : '') +
            '<span class="pie">' + esc(d.pie) + '</span>' +
          '</span>' +
        '</span>' +
        '<span class="cara cara-detras">' +
          '<span class="detras-texto">' +
            '<span class="frase">' + esc(d.frase) + '</span>' +
            '<span class="firma">' + esc(C.firma) + '</span>' +
          '</span>' +
          '<span class="separador"></span>' +
          '<span class="detras-direccion">' +
            '<span class="sello"><img src="assets/elefante.svg" width="32" height="20" alt="elefante"></span>' +
            '<span class="matasellos"><span>' + d.dd + '</span><span>' + MESES[d.m - 1] + '</span></span>' +
            C.direccion.map(function (l) { return '<span class="linea-direccion">' + esc(l) + '</span>'; }).join('') +
          '</span>' +
        '</span>' +
      '</button>' +
    '</div>';
  }

  function vistaAbierta(d) {
    var nombre = DIAS_SEMANA[d.dow];
    return '<div class="centro">' +
      '<div class="estado estado-sobre"' + (estado.abierta ? ' hidden' : '') + '>' +
        '<button class="sobre" type="button" aria-label="Abrir la postal del ' + nombre + '">' +
          sobreSvg('#C9AE86') +
          '<span class="solapa">' + solapaSvg('#E2CDAA', '#C9AE86') + '<span class="lacre">A</span></span>' +
          '<span class="sobre-para">Para ti · ' + nombre + ' ' + d.dd + '</span>' +
        '</button>' +
        '<p class="ayuda">Toca el lacre para abrir tu postal</p>' +
      '</div>' +
      '<div class="estado estado-carta"' + (estado.abierta ? '' : ' hidden') + '>' +
        postal(d) +
        '<p class="ayuda ayuda-giro">' + textoGiro() + '</p>' +
        '<button class="volver" type="button">Volver a meterla en el sobre</button>' +
      '</div>' +
    '</div>';
  }

  function textoGiro() { return estado.girada ? 'Toca otra vez para ver la foto' : 'Toca la postal para darle la vuelta'; }

  function textoSeAbre(d, t) {
    var n = diasHasta(d, t);
    if (n <= 0) return 'Se abre hoy a ' + HORA;
    if (n === 1) return 'Se abre mañana a ' + HORA;
    if (n <= 6) return 'Se abre el ' + DIAS_SEMANA[d.dow] + ' a ' + HORA;
    return 'Se abre el ' + DIAS_SEMANA[d.dow] + ' ' + d.dd + ' a ' + HORA;
  }

  function vistaBloqueada(d, t) {
    var nombre = DIAS_SEMANA[d.dow];
    return '<div class="centro"><div class="estado estado-bloqueada">' +
      '<div class="sobre sobre-bloqueado" role="img" aria-label="Postal del ' + nombre + ', todavía cerrada">' +
        '<span class="sobre-cuerpo"><svg width="330" height="214" viewBox="0 0 330 214" aria-hidden="true">' +
          '<path d="M0 0 L165 118 L330 0" fill="#DDD2C0" stroke="#CBBCA5" stroke-width="1"/>' +
          '<path d="M0 214 L132 100 M330 214 L198 100" fill="none" stroke="#CBBCA5" stroke-width="1"/></svg></span>' +
        '<span class="lacre-candado">' + candado(22, '#F3EADB') + '</span>' +
        '<span class="sobre-para">Para ti · ' + nombre + ' ' + d.dd + '</span>' +
      '</div>' +
      '<p class="se-abre">' + textoSeAbre(d, t) + '</p>' +
      '<div class="cuenta" aria-live="off">' +
        '<div class="cuenta-caja"><p class="cuenta-num" data-cuenta="h">00</p><p class="cuenta-etq">horas</p></div>' +
        '<div class="cuenta-caja"><p class="cuenta-num" data-cuenta="m">00</p><p class="cuenta-etq">min</p></div>' +
      '</div>' +
      '<p class="a-dormir">Ahora a dormir, que mañana hay otra.</p>' +
      '<div class="canelones"><img src="assets/canelon.svg" width="34" height="20" alt="canelón"><span>y a soñar con canelones</span></div>' +
    '</div></div>';
  }

  function tira(ab, t, abiertoVer) {
    var actual = indiceActual(ab);
    var html = dias.map(function (d, i) {
      var clase = '', estadoHtml, etiqueta;
      var corto = DIAS_CORTOS[d.dow];
      if (ab[i]) {
        if (abiertoVer && i === actual) {
          clase = 'marcada'; etiqueta = 'hoy';
          estadoHtml = '<span class="casilla-estado acento">hoy</span>';
        } else {
          clase = (abiertoVer && i === estado.ver) ? 'marcada' : 'leida'; etiqueta = 'leída';
          estadoHtml = '<span class="casilla-estado">leída</span>';
        }
      } else if (!abiertoVer && i === estado.ver) {
        clase = 'marcada';
        var n = diasHasta(d, t);
        if (n <= 1) {
          etiqueta = n <= 0 ? 'hoy' : 'mañana';
          estadoHtml = '<span class="casilla-estado acento">' + etiqueta + '</span>';
        } else {
          etiqueta = 'bloqueada';
          estadoHtml = '<span class="casilla-candado">' + candado(14, '#6B5444') + '</span>';
        }
      } else {
        etiqueta = 'bloqueada';
        estadoHtml = '<span class="casilla-candado">' + candado(14, '#6B5444') + '</span>';
      }
      return '<button class="casilla ' + clase + '" type="button" data-dia="' + i + '"' +
        (i === estado.ver ? ' aria-current="true"' : '') +
        ' aria-label="Postal del ' + DIAS_SEMANA[d.dow] + ' ' + d.dd + ', ' + etiqueta + '">' +
        '<span class="casilla-dia">' + corto + '</span>' +
        '<span class="casilla-num">' + d.dd + '</span>' + estadoHtml + '</button>';
    }).join('');
    return '<nav class="tira" aria-label="Tus postales"><p class="tira-etq">Tus postales</p><div class="casillas">' + html + '</div></nav>';
  }

  function sorpresa(s, abierto) {
    var icono = ICONOS[s.icono] || '';
    var boton = '<button class="sorpresa' + (abierto ? '' : ' sorpresa-cerrada') + '" type="button" aria-label="' +
        (abierto ? 'Abrir el sobre sorpresa' : 'Sobre sorpresa, todavía cerrado') + '">' +
        '<svg width="112" height="76" viewBox="0 0 112 76" aria-hidden="true"><path d="M0 0 L56 42 L112 0" fill="#ECC3BA" stroke="#C98E83" stroke-width="1"/></svg>' +
        '<span class="sorpresa-lacre">?</span>' +
      '</button>';
    // Si el día aún está bloqueado, el sobre asoma pero el vale no está ni en la página
    if (!abierto) return boton;
    return boton +
      '<div class="velo" role="dialog" aria-modal="true" aria-label="Sobre sorpresa" hidden>' +
        '<div class="popup">' +
          '<svg width="300" height="120" viewBox="0 0 300 120" aria-hidden="true"><path d="M0 120 L0 40 L150 -40 L300 40 L300 120 Z" fill="#ECC3BA" stroke="#C98E83" stroke-width="1"/><path d="M0 40 L150 110 L300 40" fill="none" stroke="#C98E83" stroke-width="1"/></svg>' +
          '<div class="vale">' +
            '<p class="vale-sorpresa">¡Sorpresa!</p>' + icono +
            '<p class="vale-por">VALE POR</p>' +
            '<p class="vale-titulo">' + esc(s.titulo) + '</p>' +
            '<p class="vale-sub">' + esc(s.sub) + '</p>' +
            '<div class="vale-pie"><span>' + esc(s.validez) + '</span><span>' + esc(s.numero) + '</span></div>' +
          '</div>' +
          '<button class="guardar" type="button">Guardar mi vale</button>' +
        '</div>' +
      '</div>';
  }

  /* ── Render ────────────────────────────────────────── */
  function render() {
    var t = ahora();
    var ab = abiertos(t);
    estado.actual = indiceActual(ab);
    var d = dias[estado.ver];
    var abierto = ab[estado.ver];

    pantalla.innerHTML =
      cabecera(estado.ver, abierto) +
      (d.sorpresa ? sorpresa(d.sorpresa, abierto) : '') +
      (abierto ? vistaAbierta(d) : vistaBloqueada(d, t)) +
      tira(ab, t, abierto);

    var img = $('.foto');
    if (img) img.addEventListener('error', function () { img.hidden = true; });
    ajustarTitulo();
    if (!abierto) actualizarCuenta();
    if (abierto && estado.abierta) ajustarFrase();
  }

  /* El título en una sola línea: 42 px, o algo menos si no cabe */
  function ajustarTitulo() {
    var h = $('.titulo');
    if (!h) return;
    var size = 42;
    h.style.fontSize = size + 'px';
    while (h.offsetHeight > size * 1.6 && size > 30) {
      size -= 1;
      h.style.fontSize = size + 'px';
    }
  }

  /* La frase entre 20 y 23 px, lo más grande que quepa */
  function ajustarFrase() {
    var el = $('.frase');
    if (!el || !el.offsetHeight) return;
    var size = 23;
    el.style.fontSize = size + 'px';
    el.style.lineHeight = '1.2';
    // Normalmente entre 20 y 23 px; si la frase es larga, baja hasta 16 px y aprieta el interlineado
    while (el.scrollHeight > el.clientHeight + 1 && size > 16) {
      size -= 0.5;
      el.style.fontSize = size + 'px';
      el.style.lineHeight = size < 20 ? '1.08' : (size <= 21 ? '1.15' : '1.2');
    }
  }

  function actualizarCuenta() {
    var h = $('[data-cuenta="h"]'), m = $('[data-cuenta="m"]');
    if (!h) return;
    var resta = dias[estado.ver].unlock - ahora();
    var min = Math.max(0, Math.ceil(resta / 60000));
    h.textContent = dos(Math.floor(min / 60));
    m.textContent = dos(min % 60);
  }

  /* ── Abrir el sobre ────────────────────────────────── */
  function abrirSobre() {
    if (animando) return;
    var d = dias[estado.ver];
    var sobre = $('.sobre');
    var wrapSobre = $('.estado-sobre'), wrapCarta = $('.estado-carta');
    estado.abierta = true;
    estado.girada = false;
    marcarAbierta(d.fecha, true);

    if (!sobre.animate) { // navegador sin Web Animations: corte directo
      wrapSobre.hidden = true; wrapCarta.hidden = false; ajustarFrase();
      $('.postal').focus();
      return;
    }

    animando = true;
    var rapido = reducirMovimiento();
    var rp = pantalla.getBoundingClientRect();
    var rs = sobre.getBoundingClientRect();

    // El sobre se queda flotando donde estaba, encima de la postal
    sobre.style.position = 'absolute';
    sobre.style.left = (rs.left - rp.left) + 'px';
    sobre.style.top = (rs.top - rp.top) + 'px';
    sobre.style.zIndex = '3';
    sobre.style.pointerEvents = 'none';
    pantalla.appendChild(sobre);
    wrapSobre.hidden = true;
    wrapCarta.hidden = false;
    ajustarFrase();

    var persp = $('.postal-persp');
    var rpo = persp.getBoundingClientRect();
    var dy = (rs.top + rs.height / 2) - (rpo.top + rpo.height / 2);
    var extras = [$('.ayuda-giro'), $('.volver')];

    if (rapido) {
      persp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: 'backwards' });
      sobre.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }).onfinish = fin;
    } else {
      $('.solapa').animate([
        { transform: 'rotateX(0deg)', opacity: 1 },
        { transform: 'rotateX(180deg)', opacity: 1, offset: 0.8 },
        { transform: 'rotateX(180deg)', opacity: 0 }
      ], { duration: 500, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
      $('.lacre').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      persp.animate([
        { transform: 'translateY(' + (dy + 30) + 'px)', opacity: 0 },
        { transform: 'translateY(' + (dy - 20) + 'px)', opacity: 1, offset: 0.45 },
        { transform: 'translateY(0)', opacity: 1 }
      ], { duration: 750, delay: 380, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
      sobre.animate([
        { transform: 'translateY(0)', opacity: 1 },
        { transform: 'translateY(50px)', opacity: 0 }
      ], { duration: 450, delay: 600, easing: 'ease-in', fill: 'forwards' }).onfinish = fin;
      extras.forEach(function (el) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 950, fill: 'backwards' });
      });
    }

    function fin() {
      if (sobre.parentNode) sobre.parentNode.removeChild(sobre);
      animando = false;
      var p = $('.postal'); if (p) p.focus({ preventScroll: true });
    }
  }

  function girar() {
    estado.girada = !estado.girada;
    $('.postal').classList.toggle('girada', estado.girada);
    $('.ayuda-giro').textContent = textoGiro();
  }

  function volverAlSobre() {
    estado.abierta = false;
    estado.girada = false;
    marcarAbierta(dias[estado.ver].fecha, false);
    render();
    var s = $('.sobre'); if (s) s.focus();
  }

  /* ── Sorpresa ──────────────────────────────────────── */
  // Día bloqueado: el sobre solo se menea, todavía no se abre
  function sacudir(el) {
    if (!el.animate || reducirMovimiento()) return;
    el.animate([
      { transform: 'rotate(-52deg)' }, { transform: 'rotate(-44deg)' }, { transform: 'rotate(-60deg)' },
      { transform: 'rotate(-48deg)' }, { transform: 'rotate(-52deg)' }
    ], { duration: 450, easing: 'ease-in-out' });
  }
  function abrirSorpresa() {
    estado.sorpresa = true;
    var v = $('.velo'); v.hidden = false;
    $('.guardar').focus();
  }
  function cerrarSorpresa() {
    estado.sorpresa = false;
    var v = $('.velo'); if (v) v.hidden = true;
    var b = $('.sorpresa'); if (b) b.focus();
  }

  /* ── Eventos ───────────────────────────────────────── */
  pantalla.addEventListener('click', function (e) {
    var el = e.target.closest('button');
    if (!el || animando) return;
    if (el.classList.contains('sobre')) abrirSobre();
    else if (el.classList.contains('postal')) girar();
    else if (el.classList.contains('volver')) volverAlSobre();
    else if (el.classList.contains('sorpresa-cerrada')) sacudir(el);
    else if (el.classList.contains('sorpresa')) abrirSorpresa();
    else if (el.classList.contains('guardar')) cerrarSorpresa();
    else if (el.hasAttribute('data-dia')) {
      var i = +el.getAttribute('data-dia');
      if (i !== estado.ver) irA(i, true);
    }
  });
  pantalla.addEventListener('click', function (e) {
    if (e.target.classList && e.target.classList.contains('velo')) cerrarSorpresa();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && estado.sorpresa) cerrarSorpresa();
  });

  /* Cada 30 s: cuenta atrás y, si se ha abierto un día nuevo, saltar a él */
  function tic() {
    if (animando || estado.sorpresa) return;
    var ab = abiertos(ahora());
    var actual = indiceActual(ab);
    if (actual !== estado.actual) {
      // Ha llegado la hora de una postal nueva: si estaba viendo el día de hoy o uno bloqueado, ir a la nueva
      if (estado.ver === estado.actual || !ab[estado.ver] || estado.ver === actual) irA(Math.max(actual, 0));
      else render();
      return;
    }
    actualizarCuenta();
  }
  setInterval(tic, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tic(); });

  /* ── Arranque ──────────────────────────────────────── */
  (function arrancar() {
    var ab = abiertos(ahora());
    var actual = indiceActual(ab);
    var i = actual >= 0 ? actual : 0;
    var d = dias[i];
    if (ab[i] && d.foto) {
      var l = document.createElement('link');
      l.rel = 'preload'; l.as = 'image'; l.href = d.foto;
      document.head.appendChild(l);
    }
    irA(i);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ajustarTitulo(); ajustarFrase(); });
  })();
})();
