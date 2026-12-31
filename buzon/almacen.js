// ─────────────────────────────────────────────────────────────
//  Dónde se guardan las cartas del buzón.
//  VERSIÓN DE PRUEBA: solo en este navegador (IndexedDB). Una carta enviada
//  aquí NO llega a otro móvil. La de verdad es nube.js, con estas mismas
//  cuatro funciones; se usa en cuanto config.js tiene la dirección de Supabase.
//    listar()            → Promise<carta[]>  (con las marcas ya aplicadas)
//    enviar(carta)       → Promise
//    marcar(id, marcas)  → Promise           ({ abierta, valeVisto, canjeado })
//    cambiarDia(id, dia) → Promise<bool>     (false si ya estaba abierta)
// ─────────────────────────────────────────────────────────────
window.Almacen = (function () {
  'use strict';
  var conexion = null;

  function abrir() {
    if (conexion) return conexion;
    conexion = new Promise(function (ok, mal) {
      var r = indexedDB.open('buzon-prueba', 1);
      r.onupgradeneeded = function () {
        r.result.createObjectStore('cartas', { keyPath: 'id' });
        r.result.createObjectStore('marcas', { keyPath: 'id' });
      };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { conexion = null; mal(r.error); };
    });
    return conexion;
  }

  function todo(db, tabla) {
    return new Promise(function (ok, mal) {
      var r = db.transaction(tabla).objectStore(tabla).getAll();
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { mal(r.error); };
    });
  }

  function escribir(db, tabla, hacer) {
    return new Promise(function (ok, mal) {
      var tx = db.transaction(tabla, 'readwrite');
      hacer(tx.objectStore(tabla));
      tx.oncomplete = function () { ok(); };
      tx.onerror = tx.onabort = function () { mal(tx.error); };
    });
  }

  /* Las postales de la semana de exámenes, ya abiertas, en el buzón de Andrea */
  function deExamenes() {
    var C = window.POSTALES;
    if (!C) return [];
    var clave = 'canelons-21'; // la misma que en app.js y herramientas/codificar.js
    return C.dias.map(function (d) {
      var x = {}, k;
      for (k in d) x[k] = d[k];
      if (d.d) {
        var bin = atob(d.d), bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) ^ clave.charCodeAt(i % clave.length);
        var extra = JSON.parse(new TextDecoder().decode(bytes));
        for (k in extra) x[k] = extra[k];
      }
      return {
        id: 'examenes-' + x.fecha, de: 'alex', para: 'andrea',
        enviada: new Date(x.fecha + 'T01:00:00').getTime(),
        foto: x.foto ? '../' + x.foto : '', encuadre: x.encuadre || '50% 50%',
        pie: x.pie, frase: x.frase, direccion: C.direccion,
        vale: x.sorpresa || null,
        abierta: true, valeVisto: true
      };
    });
  }

  return {
    prueba: true,
    deExamenes: deExamenes,

    listar: function () {
      return abrir().then(function (db) {
        return Promise.all([todo(db, 'cartas'), todo(db, 'marcas')]);
      }).then(function (r) {
        var marcas = {};
        r[1].forEach(function (m) { marcas[m.id] = m; });
        return deExamenes().concat(r[0]).map(function (c) {
          var m = marcas[c.id] || {};
          for (var k in m) c[k] = m[k];
          return c;
        }).sort(function (a, b) { return b.enviada - a.enviada; });
      });
    },

    enviar: function (carta) {
      return abrir().then(function (db) {
        return escribir(db, 'cartas', function (t) { t.add(carta); });
      });
    },

    cambiarDia: function (id, desde) {
      return abrir().then(function (db) {
        return todo(db, 'marcas').then(function (marcas) {
          if (marcas.some(function (m) { return m.id === id && m.abierta; })) return false;
          return escribir(db, 'cartas', function (t) {
            var r = t.get(id);
            r.onsuccess = function () { r.result.desde = desde; t.put(r.result); };
          }).then(function () { return true; });
        });
      });
    },

    marcar: function (id, marcas) {
      return abrir().then(function (db) {
        return escribir(db, 'marcas', function (t) {
          var r = t.get(id);
          r.onsuccess = function () {
            var m = r.result || { id: id };
            for (var k in marcas) m[k] = marcas[k];
            t.put(m);
          };
        });
      });
    }
  };
})();
