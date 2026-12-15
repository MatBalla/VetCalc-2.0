// Ejecutar con: node --test pruebas/calculos.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const c = require('../js/calculos.js');
const u = require('../js/util.js');

test('dosis de metronidazol para 28,5 kg', () => {
  const r = c.calcularDosis(28.5, 15, 50);
  assert.equal(r.mg, 427.5); assert.equal(r.mL, 8.55);
});
test('dosis de amoxicilina del manual de la versión 1.0', () => {
  const r = c.calcularDosis(12.5, 10, 50);
  assert.equal(r.mg, 125); assert.equal(r.mL, 2.5);
});
test('dosis rechaza valores vacíos, cero y negativos', () => {
  for (const x of [0, -1, NaN]) assert.equal(c.calcularDosis(x, 10, 50).ok, false);
});
test('fluidoterapia del manual de la versión 1.0', () => {
  const r = c.calcularFluidos({ especie: 'canine', peso: 12.5, deshidratacion: 8, tasa: 60, perdidas: 150, horas: 24, goteo: 15 });
  assert.equal(r.deficit, 1000); assert.equal(r.mantenimiento, 750); assert.equal(r.total, 1900);
  assert.equal(r.mlHora.toFixed(1), '79.2'); assert.equal(Math.round(r.gotasMin), 20);
});
test('fluidoterapia rechaza deshidratación fuera de 0 a 15', () => {
  assert.equal(c.calcularFluidos({ especie: 'canine', peso: 10, deshidratacion: 16, tasa: 60, perdidas: 0, horas: 24, goteo: 15 }).ok, false);
});
test('conversiones', () => {
  assert.equal(c.CONVERSIONES.peso.ida(22).toFixed(2), '9.98');
  assert.equal(c.CONVERSIONES.temperatura.ida(212), 100);
  assert.equal(c.CONVERSIONES.volumen.vuelta(29.5735), 1);
});
test('el inventario usa primero el lote que vence antes y omite los vencidos', () => {
  const l = [{ id: 'a', lote: 'A', vence: '2027-05-01', cantidad: 10 }, { id: 'b', lote: 'B', vence: '2027-01-01', cantidad: 3 }, { id: 'v', lote: 'V', vence: '2026-01-01', cantidad: 50 }];
  assert.deepEqual(c.repartirLotes(l, 5, '2026-12-15').partes.map((x) => [x.loteId, x.cantidad]), [['b', 3], ['a', 2]]);
  assert.equal(c.repartirLotes(l, 14, '2026-12-15').ok, false);
});
test('el IVA incluido cuadra al centavo', () => {
  const t = c.totalesCuenta([{ precio: 20, iva: true }, { precio: 4.5, iva: true }, { precio: 10, iva: false }], 15);
  assert.equal(t.total, 34.5); assert.equal(t.base, 21.3); assert.equal(t.iva, 3.2); assert.equal(t.sinIva, 10);
});
test('clave de acceso de 49 dígitos en ambiente de pruebas', () => {
  const k = c.claveAcceso({ dia: '2026-12-08', ruc: '9999999999001', serie: '001001', secuencial: 15 });
  assert.match(k, /^\d{49}$/); assert.equal(k.slice(0, 8), '08122026'); assert.equal(k[23], '1'); assert.equal(c.modulo11(k.slice(0, 48)), Number(k[48]));
});
test('tramos del recorrido', () => {
  const f = (m) => new Date(Date.UTC(2026, 11, 8, 14, m)).toISOString();
  assert.deepEqual(c.tramosCita({ llegada: f(2), registro: f(5), inicio: f(14), fin: f(41), cobro: f(48), salida: f(50) }), { registro: 3, espera: 9, consulta: 27, cobro: 7, salida: 2, total: 48 });
});
test('sha256 coincide con el de Node', () => {
  for (const t of ['', 'abc', 'ñandú '.repeat(30)]) assert.equal(u.sha256(t), crypto.createHash('sha256').update(t).digest('hex'));
});
test('números con coma y CSV sin fórmulas', () => {
  assert.equal(u.num(8.55, 3, 2), '8,55'); assert.equal(u.num(2.5, 3, 2), '2,50'); assert.equal(u.num(1000000), '1000000'); assert.equal(u.num(100, 1), '100'); assert.equal(u.num(10), '10');
  assert.equal(u.leerNum('28,5'), 28.5); assert.ok(Number.isNaN(u.leerNum('2,5,1')));
  assert.ok(u.csv([['=1+1']]).includes("'=1+1")); assert.equal(u.h('<b>"'), '&lt;b&gt;&quot;');
});
