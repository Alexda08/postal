// ─────────────────────────────────────────────────────────────
//  El buzón de verdad: cartas en Supabase, cifradas en el móvil antes de salir.
//  La llave va en el enlace privado de cada uno, detrás de la # (esa parte
//  nunca se envía a ningún servidor). De ella salen dos cosas:
//    - la clave que cifra y descifra las cartas (no sale del móvil)
//    - el pase con el que el servidor deja entrar
//  Si config.js no tiene url, se usa la versión de prueba de almacen.js.
// ─────────────────────────────────────────────────────────────
(function () {
  'use strict';
  var CFG = window.BUZON || {};
  if (!CFG.url) return;

  var deExamenes = window.Almacen.deExamenes;
  var yo, pase, claveCartas, cache;
  var texto = new TextEncoder();

  function deBase64url(s) {
    var b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), r = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) r[i] = b.charCodeAt(i);
    return r;
  }
  function aBase64(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    return btoa(s);
  }
  function hkdf(info) { return { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: texto.encode(info) }; }

  function entrar(quien, llave) {
    yo = quien;
    return crypto.subtle.importKey('raw', deBase64url(llave), 'HKDF', false, ['deriveKey', 'deriveBits']).then(function (m) {
      return Promise.all([
        crypto.subtle.deriveKey(hkdf('buzon-cartas'), m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
        crypto.subtle.deriveBits(hkdf('buzon-pase'), m, 256)
      ]);
    }).then(function (r) {
      claveCartas = r[0];
      pase = Array.from(new Uint8Array(r[1])).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  function llamar(funcion, datos) {
    datos.p_llave = pase;
    return fetch(CFG.url + '/rest/v1/rpc/' + funcion, {
      method: 'POST', headers: { apikey: CFG.clave, 'Content-Type': 'application/json' }, body: JSON.stringify(datos)
    }).then(function (r) {
      if (r.ok) return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
      var e = new Error(funcion + ' ' + r.status);
      e.llave = r.status === 401 || r.status === 403;
      throw e;
    });
  }

  /* El id y quien la envía van atados al cifrado: no se puede cambiar una carta por otra */
  function atado(id, de) { return texto.encode(id + '|' + de); }
  function cifrar(id, de, contenido) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: atado(id, de) }, claveCartas, texto.encode(JSON.stringify(contenido))).then(function (c) {
      var todo = new Uint8Array(12 + c.byteLength);
      todo.set(iv); todo.set(new Uint8Array(c), 12);
      return aBase64(todo);
    });
  }
  function descifrar(id, de, cuerpo) {
    var b = deBase64url(cuerpo);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: atado(id, de) }, claveCartas, b.subarray(12)).then(function (t) {
      return JSON.parse(new TextDecoder().decode(t));
    });
  }

  /* Las cartas ya bajadas se quedan en el móvil, cifradas, para no gastar datos cada vez */
  function abrirCache() {
    if (!cache) cache = new Promise(function (ok) {
      var r;
      try { r = indexedDB.open('buzon-cuerpos', 1); } catch (e) { return ok(null); }
      r.onupgradeneeded = function () { r.result.createObjectStore('cuerpos'); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { ok(null); };
    });
    return cache;
  }
  function leerCache(id) {
    return abrirCache().then(function (db) {
      return db && new Promise(function (ok) {
        var r = db.transaction('cuerpos').objectStore('cuerpos').get(id);
        r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); };
      });
    });
  }
  function guardarCache(id, cuerpo) {
    return abrirCache().then(function (db) { if (db) db.transaction('cuerpos', 'readwrite').objectStore('cuerpos').put(cuerpo, id); }).catch(function () { /* sin sitio: se volverá a bajar */ });
  }

  function cuerpo(id) {
    return leerCache(id).then(function (c) {
      return c || llamar('buzon_cuerpo', { p_yo: yo, p_id: id }).then(function (c) { if (c) guardarCache(id, c); return c; });
    });
  }

  function numero(n) { return 'Nº ' + ('00' + n).slice(-3); }

  function montar(m) {
    var c = { id: m.id, de: m.de, para: m.de === 'alex' ? 'andrea' : 'alex', enviada: m.enviada, desde: m.desde || '' };
    return cuerpo(m.id).then(function (t) {
      if (!t) { c.cerrada = true; return c; } // todavía no es su día
      return descifrar(m.id, m.de, t).then(function (x) {
        ['foto', 'encuadre', 'pie', 'frase', 'xl', 'cuando', 'vale'].forEach(function (k) { c[k] = x[k]; });
        if (c.vale) c.vale.numero = numero(m.numero);
        return c;
      }, function () { console.warn('Carta ilegible: ' + m.id); return null; }); // una rota no deja sin buzón
    });
  }

  window.Almacen = {
    prueba: false,
    entrar: entrar,

    listar: function () {
      return llamar('buzon_listar', {}).then(function (r) {
        return Promise.all(r.cartas.map(montar)).then(function (cartas) {
          var marcas = {};
          r.marcas.forEach(function (m) { marcas[m.id] = m; });
          return deExamenes().concat(cartas.filter(Boolean)).map(function (c) {
            var m = marcas[c.id] || {};
            c.abierta = !!(c.abierta || m.abierta);
            c.valeVisto = !!(c.valeVisto || m.valeVisto);
            c.canjeado = !!m.canjeado;
            return c;
          }).sort(function (a, b) { return b.enviada - a.enviada; });
        });
      });
    },

    enviar: function (c) {
      var vale = c.vale && { titulo: c.vale.titulo, sub: c.vale.sub, validez: c.vale.validez, icono: c.vale.icono };
      return cifrar(c.id, c.de, { foto: c.foto, encuadre: c.encuadre, pie: c.pie, frase: c.frase, xl: c.xl, cuando: c.cuando, vale: vale }).then(function (t) {
        return llamar('buzon_enviar', { p_id: c.id, p_de: c.de, p_desde: c.desde || null, p_vale: !!vale, p_cuerpo: t }).then(function (r) {
          guardarCache(c.id, t);
          c.enviada = r.enviada;
          if (c.vale) c.vale.numero = numero(r.numero);
        });
      });
    },

    /* El bote de planes. El texto de un papelito ajeno que sigue dentro llega vacío. */
    bote: {
      listar: function () {
        return llamar('bote_listar', { p_yo: yo }).then(function (l) {
          return Promise.all(l.map(function (p) {
            p.texto = '';
            if (!p.cuerpo) return p;
            return descifrar(p.id, p.de, p.cuerpo).then(function (x) { p.texto = x.texto; return p; },
              function () { console.warn('Papelito ilegible: ' + p.id); return null; });
          }));
        }).then(function (l) { return l.filter(Boolean); });
      },
      meter: function (p) {
        return cifrar(p.id, yo, { texto: p.texto }).then(function (t) { return llamar('bote_meter', { p_yo: yo, p_id: p.id, p_tamano: p.tamano, p_cuerpo: t }); });
      },
      quitar: function (id) { return llamar('bote_quitar', { p_yo: yo, p_id: id }); },
      sacar: function (tamano, menos) { return llamar('bote_sacar', { p_yo: yo, p_tamano: tamano, p_menos: menos }); },
      devolver: function (id) { return llamar('bote_devolver', { p_id: id }); },
      hecho: function (id, si) { return llamar('bote_hecho', { p_id: id, p_hecho: si }); },
      ponerFoto: function (id, url) {
        return cifrar(id, 'foto', { foto: url }).then(function (t) { return llamar('bote_hecho', { p_id: id, p_hecho: true, p_foto: t }); });
      },
      foto: function (id, version) {
        var clave = 'foto-' + id + '-' + version;
        return leerCache(clave).then(function (t) {
          return t || llamar('bote_foto', { p_id: id }).then(function (t) { if (t) guardarCache(clave, t); return t; });
        }).then(function (t) { return t ? descifrar(id, 'foto', t).then(function (x) { return x.foto; }) : ''; });
      }
    },

    cambiarDia: function (id, desde) {
      return llamar('buzon_fecha', { p_yo: yo, p_id: id, p_desde: desde || null });
    },

    marcar: function (id, m) {
      return llamar('buzon_marcar', {
        p_yo: yo, p_id: id,
        p_abierta: 'abierta' in m ? m.abierta : null,
        p_vale_visto: 'valeVisto' in m ? m.valeVisto : null,
        p_canjeado: 'canjeado' in m ? m.canjeado : null
      });
    }
  };
})();
