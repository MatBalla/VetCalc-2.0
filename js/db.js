// Base de datos local. Cada clínica usa su propia base IndexedDB en el navegador.
// Al entrar se carga en memoria (S) y cada cambio se guarda en una sola transacción.

const CLINICAS = [
  { id: 'demo', nombre: 'Clínica Veterinaria Demo' },
  { id: 'nueva', nombre: 'Clínica Nueva sin datos' },
];

const TABLAS = ['config', 'usuarios', 'propietarios', 'pacientes', 'citas', 'consultas', 'cuentas', 'servicios',
  'productos', 'lotes', 'movimientos', 'cobros', 'gastos', 'calculos', 'tiempos', 'auditoria'];

const S = {};
TABLAS.forEach((t) => { S[t] = new Map(); });

const DB = {
  con: null,
  clinica: null,
  canal: null,

  abrir(clinica) {
    return new Promise((ok, mal) => {
      if (!window.indexedDB) { mal(new Error('Este navegador no permite guardar datos locales.')); return; }
      const p = indexedDB.open('VetCalcHospital-' + clinica, 1);
      p.onupgradeneeded = () => TABLAS.forEach((t) => p.result.createObjectStore(t, { keyPath: 'id' }));
      p.onerror = () => mal(p.error);
      p.onblocked = () => mal(new Error('Cierra las otras pestañas del sistema y vuelve a intentar.'));
      p.onsuccess = () => {
        if (DB.con) DB.con.close();
        DB.con = p.result;
        DB.con.onversionchange = () => DB.con.close();
        DB.clinica = clinica;
        if (DB.canal) DB.canal.close();
        if (window.BroadcastChannel) {
          DB.canal = new BroadcastChannel('vetcalc-hospital-' + clinica);
          DB.canal.onmessage = async () => { await DB.cargar(); if (DB.alCambiar) DB.alCambiar(); };
        }
        ok();
      };
    });
  },

  cargar() {
    return new Promise((ok, mal) => {
      const tx = DB.con.transaction(TABLAS, 'readonly');
      const leido = {};
      TABLAS.forEach((t) => {
        tx.objectStore(t).getAll().onsuccess = (e) => { leido[t] = new Map(e.target.result.map((x) => [x.id, x])); };
      });
      tx.oncomplete = () => { Object.assign(S, leido); ok(); };
      tx.onerror = () => mal(tx.error);
    });
  },

  // cambios: [{ t: tabla, v: objeto }] o [{ t: tabla, borrar: id }]. O se guardan todos o ninguno
  guardar(cambios, vaciar = []) {
    return new Promise((ok, mal) => {
      const tx = DB.con.transaction(TABLAS, 'readwrite');
      vaciar.forEach((t) => tx.objectStore(t).clear());
      cambios.forEach((c) => {
        if (c.borrar) tx.objectStore(c.t).delete(c.borrar);
        else tx.objectStore(c.t).put(c.v);
      });
      tx.oncomplete = () => {
        vaciar.forEach((t) => S[t].clear());
        cambios.forEach((c) => { if (c.borrar) S[c.t].delete(c.borrar); else S[c.t].set(c.v.id, c.v); });
        if (DB.canal) DB.canal.postMessage('cambio');
        ok();
      };
      tx.onerror = () => mal(tx.error);
      tx.onabort = () => mal(tx.error || new Error('No se pudo guardar.'));
    });
  },
};

const todos = (t) => [...S[t].values()];
const uno = (t, id) => S[t].get(id) || null;
const CFG = () => uno('config', 'clinica');
