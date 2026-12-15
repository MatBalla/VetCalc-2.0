// Cálculos del sistema. No tocan la pantalla ni la base de datos,
// por eso también se prueban con Node en pruebas/calculos.test.js

const ESPECIES = {
  canine: 'Perro', feline: 'Gato', equine: 'Caballo', bovine: 'Vaca',
  porcine: 'Cerdo', rabbit: 'Conejo', avian: 'Ave', other: 'Otro',
};

// Catálogo de la versión 1.0 de VetCalc: nombre, mg/kg, mg/mL y especies
const FARMACOS = [
  ['amoxicillin', 'Amoxicilina', 10, 50, ['canine', 'feline', 'bovine', 'porcine']],
  ['amoxicillin-clav', 'Amoxicilina + Ácido Clavulánico', 12.5, 62.5, ['canine', 'feline']],
  ['enrofloxacin', 'Enrofloxacina', 5, 100, ['canine', 'feline', 'bovine', 'porcine', 'equine']],
  ['marbofloxacin', 'Marbofloxacina', 2, 40, ['canine', 'feline']],
  ['cefazolin', 'Cefazolina', 22, 100, ['canine', 'feline', 'equine']],
  ['ceftiofur', 'Ceftiofur', 2.2, 50, ['canine', 'feline', 'bovine', 'equine']],
  ['metronidazole', 'Metronidazol', 15, 50, ['canine', 'feline']],
  ['doxycycline', 'Doxiciclina', 5, 100, ['canine', 'feline', 'equine']],
  ['gentamicin', 'Gentamicina', 2.2, 40, ['canine', 'feline', 'equine']],
  ['meloxicam', 'Meloxicam', 0.1, 1.5, ['canine', 'feline', 'bovine', 'porcine']],
  ['carprofen', 'Carprofeno', 4, 50, ['canine']],
  ['ketoprofen', 'Ketoprofeno', 1, 100, ['canine', 'feline', 'equine', 'bovine']],
  ['flunixin-meglumine', 'Flunixin Meglumina', 1.1, 50, ['equine', 'bovine', 'porcine']],
  ['tramadol', 'Tramadol', 4, 50, ['canine', 'feline']],
  ['morphine', 'Morfina', 0.1, 10, ['canine', 'feline', 'equine']],
  ['buprenorphine', 'Buprenorfina', 0.01, 0.3, ['canine', 'feline']],
  ['propofol', 'Propofol', 4, 10, ['canine', 'feline']],
  ['ketamine', 'Ketamina', 5, 100, ['canine', 'feline', 'equine', 'bovine', 'porcine']],
  ['tiletamine-zolazepam', 'Tiletamina + Zolazepam', 3, 100, ['canine', 'feline']],
  ['midazolam', 'Midazolam', 0.2, 5, ['canine', 'feline', 'equine']],
  ['diazepam', 'Diazepam', 0.5, 5, ['canine', 'feline', 'equine']],
  ['dexamethasone', 'Dexametasona', 0.2, 4, ['canine', 'feline', 'equine', 'bovine', 'porcine']],
  ['prednisolone', 'Prednisolona', 1, 20, ['canine', 'feline']],
  ['atropine', 'Atropina', 0.02, 0.5, ['canine', 'feline', 'equine']],
  ['lidocaine', 'Lidocaína', 1, 20, ['canine', 'feline', 'equine']],
  ['naloxone', 'Naloxona', 0.02, 0.4, ['canine', 'feline', 'equine']],
  ['furosemide', 'Furosemida', 2, 10, ['canine', 'feline', 'equine']],
].map(([id, nombre, dosis, conc, especies]) => ({ id, nombre, dosis, conc, especies }));

const farmacoPorId = (id) => FARMACOS.find((f) => f.id === id) || null;

// Protocolo base del módulo de anestesia de la versión 1.0
const PROTOCOLO_ANESTESIA = [
  { id: 'acepromazine', nombre: 'Acepromazina', dosis: 0.02, conc: 10, fase: 'Premedicación' },
  { id: 'butorphanol', nombre: 'Butorfanol', dosis: 0.2, conc: 10, fase: 'Premedicación' },
  { id: 'propofol', nombre: 'Propofol', dosis: 4, conc: 10, fase: 'Inducción' },
];

const TASAS_MANTENIMIENTO = {
  canine: { adulto: 60, neonato: 80, geriatrico: 50 },
  feline: { adulto: 40, neonato: 60, geriatrico: 35 },
  equine: { adulto: 40, neonato: 60, geriatrico: 35 },
  bovine: { adulto: 50, neonato: 80, geriatrico: 40 },
  porcine: { adulto: 50, neonato: 70, geriatrico: 40 },
  rabbit: { adulto: 100, neonato: 120, geriatrico: 80 },
  avian: { adulto: 80, neonato: 100, geriatrico: 60 },
  other: { adulto: 50, neonato: 70, geriatrico: 40 },
};

const redondear = (n, d = 2) => Number(Math.round(Number(n + 'e' + d)) + 'e-' + d) || 0;

// El volumen se redondea igual en pantalla, en el inventario y en la cuenta
const redondearVolumen = (mL) => (mL < 0.1 ? redondear(Number(mL.toFixed(8)), 3) : redondear(Number(mL.toFixed(8)), 2));

function calcularDosis(pesoKg, dosisMgKg, concMgMl) {
  const errores = [];
  if (!(pesoKg > 0)) errores.push('El peso debe ser mayor a 0 kg.');
  if (!(dosisMgKg > 0)) errores.push('La dosis debe ser mayor a 0 mg/kg.');
  if (!(concMgMl > 0)) errores.push('La concentración debe ser mayor a 0 mg/mL.');
  if (errores.length) return { ok: false, errores, mg: 0, mL: 0 };
  const mg = pesoKg * dosisMgKg;
  return { ok: true, errores, mg: redondear(Number(mg.toFixed(8)), 3), mL: redondearVolumen(mg / concMgMl) };
}

function calcularFluidos({ especie, etapa = 'adulto', peso, deshidratacion, tasa, perdidas, horas, goteo }) {
  const errores = [];
  if (!(peso > 0)) errores.push('El peso debe ser mayor a 0 kg.');
  if (!(deshidratacion >= 0 && deshidratacion <= 15)) errores.push('La deshidratación debe estar entre 0 y 15 %.');
  if (!(tasa > 0)) errores.push('La tasa de mantenimiento debe ser mayor a 0.');
  if (!(perdidas >= 0)) errores.push('Las pérdidas no pueden ser negativas.');
  if (!(horas > 0)) errores.push('Las horas de tratamiento deben ser mayores a 0.');
  if (![10, 15, 20, 60].includes(goteo)) errores.push('El factor de goteo no es válido.');
  if (errores.length) return { ok: false, errores };
  const deficit = peso * deshidratacion * 10;
  const mantenimiento = peso * tasa;
  const total = deficit + mantenimiento + perdidas;
  const mlHora = total / horas;
  const gotasMin = (mlHora * goteo) / 60;
  const avisos = [];
  if (deshidratacion > 8) avisos.push('Deshidratación mayor al 8 %. Conviene una monitorización estrecha.');
  if (especie === 'feline' && peso < 2.5) avisos.push('Gato de peso muy bajo. Ajustar la velocidad con precaución.');
  if (especie === 'equine' && horas < 6) avisos.push('En equinos la fluidoterapia suele administrarse en al menos 6 a 8 horas.');
  if (etapa === 'neonato') avisos.push('Paciente neonatal. Considerar equipo de microgoteo de 60 gotas/mL.');
  if (etapa === 'geriatrico') avisos.push('Paciente geriátrico. Vigilar la función renal y cardíaca.');
  if (mlHora > 20 && especie !== 'equine') avisos.push('Velocidad de infusión alta. Supervisar signos de sobrecarga.');
  return { ok: true, errores, deficit, mantenimiento, perdidas, total, mlHora, gotasMin, avisos };
}

const CONVERSIONES = {
  peso: { nombre: 'Peso', a: 'lb', b: 'kg', ida: (x) => x / 2.20462, vuelta: (x) => x * 2.20462, nota: '1 kg equivale aproximadamente a 2,2 lb.' },
  temperatura: { nombre: 'Temperatura', a: '°F', b: '°C', ida: (x) => ((x - 32) * 5) / 9, vuelta: (x) => (x * 9) / 5 + 32, nota: 'El rango normal en perros y gatos va de 38 a 39,2 °C aproximadamente.' },
  volumen: { nombre: 'Volumen', a: 'fl oz', b: 'mL', ida: (x) => x * 29.5735, vuelta: (x) => x / 29.5735, nota: 'En clínica 1 fl oz se aproxima a 30 mL.' },
};

// Reparte una salida entre lotes: primero el que vence antes, nunca uno vencido
function repartirLotes(lotes, cantidad, hoy) {
  const utiles = lotes
    .filter((l) => l.cantidad > 0 && l.vence >= hoy)
    .sort((a, b) => a.vence.localeCompare(b.vence) || a.lote.localeCompare(b.lote));
  const disponible = redondear(utiles.reduce((s, l) => s + l.cantidad, 0), 3);
  if (!(cantidad > 0) || disponible < cantidad) return { ok: false, disponible, partes: [] };
  const partes = [];
  let falta = cantidad;
  for (const l of utiles) {
    if (falta <= 0) break;
    const usa = redondear(Math.min(l.cantidad, falta), 3);
    partes.push({ loteId: l.id, lote: l.lote, cantidad: usa });
    falta = redondear(falta - usa, 3);
  }
  return { ok: true, disponible, partes };
}

// Los precios incluyen IVA. Se trabaja en centavos para no arrastrar decimales
const centavos = (n) => Math.round(Number((n * 100).toFixed(6)));
function totalesCuenta(items, ivaPct) {
  let total = 0;
  let gravado = 0;
  for (const i of items) {
    const c = centavos(i.precio);
    total += c;
    if (i.iva) gravado += c;
  }
  const base = Math.round(gravado / (1 + ivaPct / 100));
  return { total: total / 100, base: base / 100, sinIva: (total - gravado) / 100, iva: (gravado - base) / 100 };
}

function modulo11(digitos) {
  let suma = 0;
  let peso = 2;
  for (let i = digitos.length - 1; i >= 0; i--) {
    suma += Number(digitos[i]) * peso;
    peso = peso === 7 ? 2 : peso + 1;
  }
  const dv = 11 - (suma % 11);
  return dv === 11 ? 0 : dv === 10 ? 1 : dv;
}

// Clave de 49 dígitos con la estructura del SRI y siempre en ambiente 1, que es el de pruebas
function claveAcceso({ dia, ruc, serie, secuencial }) {
  const [a, m, d] = dia.split('-');
  const sec = String(secuencial).padStart(9, '0');
  const base = d + m + a + '01' + ruc + '1' + serie + sec + sec.slice(1) + '1';
  return base + modulo11(base);
}

const minutosEntre = (a, b) => (a && b ? Math.max(0, Math.round((new Date(b) - new Date(a)) / 60000)) : null);

function tramosCita(m) {
  return {
    registro: minutosEntre(m.llegada, m.registro),
    espera: minutosEntre(m.registro, m.inicio),
    consulta: minutosEntre(m.inicio, m.fin),
    cobro: minutosEntre(m.fin, m.cobro),
    salida: minutosEntre(m.cobro, m.salida),
    total: minutosEntre(m.llegada, m.salida),
  };
}

const promedio = (xs) => {
  const v = xs.filter((x) => x !== null && x !== undefined);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

if (typeof module !== 'undefined') {
  module.exports = { FARMACOS, calcularDosis, calcularFluidos, CONVERSIONES, repartirLotes, totalesCuenta, modulo11, claveAcceso, tramosCita, promedio, redondear, redondearVolumen, PROTOCOLO_ANESTESIA };
}
