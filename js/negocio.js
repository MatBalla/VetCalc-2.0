// Reglas de la clínica: permisos, citas, inventario, cuentas y cobros

const ROLES = {
  admin: { nombre: 'Administrador', modulos: ['inicio', 'agenda', 'pacientes', 'consulta', 'inventario', 'caja', 'reportes', 'ajustes'] },
  vet: { nombre: 'Veterinario', modulos: ['inicio', 'agenda', 'pacientes', 'consulta', 'inventario'] },
  recepcion: { nombre: 'Recepción', modulos: ['inicio', 'agenda', 'pacientes', 'caja'] },
};
let yo = null;
const puede = (modulo) => !!yo && (modulo === 'herramientas' ? puede('consulta') : ROLES[yo.rol].modulos.includes(modulo));

const ESTADOS_CITA = {
  agendada: ['Agendada', 'celeste'], recepcion: ['En recepción', 'amarillo'], en_sala: ['En sala', 'amarillo'],
  en_consulta: ['En consulta', 'rojo'], por_cobrar: ['Por cobrar', 'amarillo'], pagada: ['Pagada', 'verde'],
  finalizada: ['Finalizada', 'verde'], perdida: ['No asistió', 'gris'], cancelada: ['Cancelada', 'gris'],
};
const ESTADOS_PACIENTE = { Estable: 'verde', Observación: 'amarillo', 'En cirugía': 'rojo', Crítico: 'rojo', 'Dado de alta': 'gris' };
const EN_CLINICA = ['recepcion', 'en_sala', 'en_consulta', 'por_cobrar', 'pagada'];

class Aviso extends Error {}

const registro = (accion) => ({ t: 'auditoria', v: { id: nuevoId(), fecha: ahora(), por: yo ? yo.nombre : 'Sistema', rol: yo ? ROLES[yo.rol].nombre : '', accion } });

const dueno = (p) => uno('propietarios', p && p.propietarioId) || { nombre: 'Sin propietario' };
const especieTexto = (p) => {
  if (p.especie === 'canine') return p.sexo === 'H' ? 'Canina' : 'Canino';
  if (p.especie === 'feline') return p.sexo === 'H' ? 'Felina' : 'Felino';
  return ESPECIES[p.especie] || 'Otro';
};
const mesesDe = (p) => {
  if (!p.nacimiento) return 0;
  return Math.max(0, Math.round(diasEntre(p.nacimiento, hoy()) / 30.44));
};
const pacientesOrden = () => todos('pacientes').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
const citasDe = (dia) => todos('citas').filter((c) => c.dia === dia).sort((a, b) => a.hora.localeCompare(b.hora));
const consultaDeCita = (id) => todos('consultas').find((k) => k.citaId === id) || null;
const cuentaDeCita = (id) => todos('cuentas').find((q) => q.citaId === id) || null;

// ---------- Inventario ----------
const lotesDe = (productoId) => todos('lotes').filter((l) => l.productoId === productoId);
const esDosificable = (p) => p.conc > 0;
const disponibleDe = (productoId) => repartirLotes(lotesDe(productoId), 0.001, hoy()).disponible;
const unidadesTexto = (p, cantidad) => {
  const u = redondear(cantidad / p.contenido, 1);
  return `${num(u, 1)} ${u === 1 ? p.unidad : p.plural}`;
};
const bajoMinimo = (p) => disponibleDe(p.id) / p.contenido < p.minimo;
const diasParaVencer = (l) => diasEntre(hoy(), l.vence);
const porVencer = (l) => l.cantidad > 0 && diasParaVencer(l) <= CFG().diasAviso;

function alertas() {
  const bajos = todos('productos').filter(bajoMinimo).map((p) => ({ p, tipo: 'bajo', texto: unidadesTexto(p, disponibleDe(p.id)) }));
  const vencen = todos('lotes').filter(porVencer).map((l) => {
    const d = diasParaVencer(l);
    return { p: uno('productos', l.productoId), l, tipo: d < 0 ? 'vencido' : 'vence', texto: d < 0 ? 'Vencido' : d === 0 ? 'Vence hoy' : `Vence en ${d} ${d === 1 ? 'día' : 'días'}` };
  });
  return { bajos, vencen, lista: [...bajos, ...vencen] };
}

// Prepara la salida de un producto: lotes, movimientos e ítem de la cuenta
function prepararSalida(producto, cantidad, paciente, cuentaId) {
  const r = repartirLotes(lotesDe(producto.id), cantidad, hoy());
  if (!r.ok) {
    const hay = esDosificable(producto) ? textoVolumen(r.disponible) : unidadesTexto(producto, r.disponible);
    throw new Aviso(`No hay existencias suficientes de ${producto.nombre}. Disponible sin vencer: ${hay}.`);
  }
  const itemId = nuevoId();
  const cambios = [];
  r.partes.forEach((x) => {
    const l = copia(uno('lotes', x.loteId));
    l.cantidad = redondear(l.cantidad - x.cantidad, 3);
    cambios.push({ t: 'lotes', v: l });
    cambios.push({ t: 'movimientos', v: { id: nuevoId(), fecha: ahora(), tipo: 'salida', productoId: producto.id, loteId: l.id, cantidad: x.cantidad, motivo: 'consulta de ' + paciente.nombre, cuentaId, itemId, por: yo.nombre } });
  });
  const cant = esDosificable(producto) ? textoVolumen(cantidad) : unidadesTexto(producto, cantidad);
  const item = { id: itemId, desc: `${producto.nombre.replace(/ [\d,]+ mg\/mL$/, '')} · ${cant}`, precio: centavos(producto.precio * cantidad) / 100, iva: producto.iva, tipo: 'producto', productoId: producto.id, partes: r.partes };
  return { cambios, item };
}

// ---------- Citas ----------
const PASOS = [
  ['llegada', 'Llegada a recepción', 'Marca de hora automática', null],
  ['registro', 'Registro y apertura de historia', 'Tramo de registro', 'registro'],
  ['inicio', 'Espera en sala', 'Hasta iniciar la consulta', 'espera'],
  ['fin', 'Consulta', 'Historia SOAP y cálculos', 'consulta'],
  ['cobro', 'Cobro y comprobante', 'Pago simulado aprobado', 'cobro'],
  ['salida', 'Salida con indicaciones', 'Paciente dado de alta', 'salida'],
];

const Negocio = {
  async marcarLlegada(citaId) {
    const c = copia(uno('citas', citaId));
    if (c.estado !== 'agendada') return;
    if (c.dia !== hoy()) throw new Aviso('La llegada solo se registra el día de la cita.');
    c.estado = 'recepcion';
    c.marcas.llegada = ahora();
    await DB.guardar([{ t: 'citas', v: c }, registro(`Registró la llegada de ${uno('pacientes', c.pacienteId).nombre}`)]);
  },

  async confirmarRegistro(citaId, { peso, consiente }) {
    const c = copia(uno('citas', citaId));
    if (c.estado !== 'recepcion') return;
    const p = copia(uno('pacientes', c.pacienteId));
    const o = copia(dueno(p));
    const cambios = [];
    if (peso !== p.pesoKg) {
      p.pesoKg = peso;
      p.pesos.push({ dia: hoy(), kg: peso });
      cambios.push({ t: 'pacientes', v: p });
    }
    if (consiente && !o.consentimiento && o.id) {
      o.consentimiento = { fecha: hoy(), por: yo.nombre };
      cambios.push({ t: 'propietarios', v: o }, registro(`Registró el consentimiento de datos de ${o.nombre}`));
    }
    c.estado = 'en_sala';
    c.marcas.registro = ahora();
    await DB.guardar([...cambios, { t: 'citas', v: c }, registro(`Abrió la historia de ${p.nombre} y lo pasó a sala`)]);
  },

  async iniciarConsulta(citaId) {
    const existente = consultaDeCita(citaId);
    if (existente) return existente.id;
    const c = copia(uno('citas', citaId));
    if (c.estado !== 'en_sala') throw new Aviso('El paciente todavía no está en sala.');
    const p = uno('pacientes', c.pacienteId);
    c.estado = 'en_consulta';
    c.marcas.inicio = ahora();
    const k = { id: nuevoId(), citaId, pacienteId: p.id, motivo: c.motivo, inicio: c.marcas.inicio, vet: yo.nombre, estado: 'borrador', signos: { temp: null, fc: null, fr: null, peso: p.pesoKg }, s: '', o: '', a: '', p: '', tratamientos: [], notas: [] };
    const s = uno('servicios', 's-consulta');
    const q = { id: nuevoId(), citaId, consultaId: k.id, pacienteId: p.id, estado: 'abierta', items: s ? [{ id: nuevoId(), desc: s.nombre, precio: s.precio, iva: s.iva, tipo: 'servicio' }] : [] };
    await DB.guardar([{ t: 'citas', v: c }, { t: 'consultas', v: k }, { t: 'cuentas', v: q }, registro(`Inició la consulta de ${p.nombre}`)]);
    return k.id;
  },

  // Paciente que llega sin cita: se crea la cita con las marcas de este momento
  async consultaDirecta(pacienteId, motivo) {
    const abierta = todos('citas').find((c) => c.pacienteId === pacienteId && ['en_sala', 'en_consulta'].includes(c.estado));
    if (abierta) return Negocio.iniciarConsulta(abierta.id);
    const t = ahora();
    const c = { id: nuevoId(), dia: hoy(), hora: horaDe(t), pacienteId, motivo, estado: 'en_sala', marcas: { llegada: t, registro: t }, solicitada: t, sinCita: true };
    await DB.guardar([{ t: 'citas', v: c }]);
    return Negocio.iniciarConsulta(c.id);
  },

  async guardarConsulta(k) {
    const actual = uno('consultas', k.id);
    if (!actual || actual.estado !== 'borrador') return;
    // Los tratamientos se leen de la base para no perder uno agregado en otra pestaña
    await DB.guardar([{ t: 'consultas', v: { ...copia(k), tratamientos: copia(actual.tratamientos) } }]);
  },

  async finalizarConsulta(id) {
    const k = copia(uno('consultas', id));
    if (k.estado !== 'borrador') return;
    const faltan = [['s', 'Subjetivo'], ['o', 'Objetivo'], ['a', 'Evaluación'], ['p', 'Plan']].filter(([x]) => !k[x].trim()).map(([, n]) => n);
    if (faltan.length) throw new Aviso('Completa la historia antes de finalizar. Falta: ' + faltan.join(', ') + '.');
    k.estado = 'finalizada';
    k.fin = ahora();
    const cambios = [{ t: 'consultas', v: k }];
    const p = copia(uno('pacientes', k.pacienteId));
    if (k.signos.peso > 0 && k.signos.peso !== p.pesoKg) {
      p.pesoKg = k.signos.peso;
      p.pesos.push({ dia: hoy(), kg: p.pesoKg });
      cambios.push({ t: 'pacientes', v: p });
    }
    const c = k.citaId && copia(uno('citas', k.citaId));
    if (c) {
      c.estado = 'por_cobrar';
      c.marcas.fin = k.fin;
      cambios.push({ t: 'citas', v: c });
    }
    await DB.guardar([...cambios, registro(`Finalizó la consulta de ${p.nombre}`)]);
  },

  async agregarNota(id, texto) {
    const k = copia(uno('consultas', id));
    k.notas.push({ fecha: ahora(), por: yo.nombre, texto });
    await DB.guardar([{ t: 'consultas', v: k }, registro(`Agregó una nota a la consulta de ${uno('pacientes', k.pacienteId).nombre}`)]);
  },

  cuentaAbierta(consultaId) {
    const k = uno('consultas', consultaId);
    const q = k && todos('cuentas').find((x) => x.consultaId === consultaId);
    if (!k || k.estado !== 'borrador' || !q || q.estado !== 'abierta') throw new Aviso('La consulta ya está cerrada.');
    return { k: copia(k), q: copia(q), p: uno('pacientes', k.pacienteId) };
  },

  // Varios fármacos en una sola operación. Cada uno trae productoId si existe en el inventario
  async agregarFarmacos(consultaId, farmacos, resumen) {
    const { k, q, p } = Negocio.cuentaAbierta(consultaId);
    const cambios = [];
    farmacos.forEach((f) => {
      const t = { id: nuevoId(), nombre: f.nombre, detalle: `${num(f.mg, 3)} mg · ${textoVolumen(f.mL)}`, enCuenta: false };
      if (f.productoId) {
        const s = prepararSalida(uno('productos', f.productoId), f.mL, p, q.id);
        cambios.push(...s.cambios);
        q.items.push(s.item);
        t.itemId = s.item.id;
        t.enCuenta = true;
      }
      k.tratamientos.push(t);
    });
    if (resumen) k.tratamientos.push({ id: nuevoId(), ...resumen, enCuenta: false });
    await DB.guardar([...cambios, { t: 'cuentas', v: q }, { t: 'consultas', v: k }, registro(`Agregó ${farmacos.map((f) => f.nombre).join(', ') || resumen.nombre} a la consulta de ${p.nombre}`)]);
  },

  async agregarItem(consultaId, ref, cantidad) {
    const { q, p } = Negocio.cuentaAbierta(consultaId);
    const [tipo, id] = ref.split(':');
    const cambios = [];
    if (tipo === 's') {
      const s = uno('servicios', id);
      q.items.push({ id: nuevoId(), desc: cantidad > 1 ? `${s.nombre} · ${cantidad}` : s.nombre, precio: centavos(s.precio * cantidad) / 100, iva: s.iva, tipo: 'servicio' });
    } else {
      const r = prepararSalida(uno('productos', id), cantidad, p, q.id);
      cambios.push(...r.cambios);
      q.items.push(r.item);
    }
    await DB.guardar([...cambios, { t: 'cuentas', v: q }, registro(`Cargó ${q.items[q.items.length - 1].desc} a la cuenta de ${p.nombre}`)]);
  },

  // Quitar un producto devuelve la cantidad exacta a los mismos lotes
  async quitarItem(consultaId, itemId) {
    const { k, q, p } = Negocio.cuentaAbierta(consultaId);
    const item = q.items.find((i) => i.id === itemId);
    if (!item) return;
    const cambios = [];
    (item.partes || []).forEach((x) => {
      const l = copia(uno('lotes', x.loteId));
      l.cantidad = redondear(l.cantidad + x.cantidad, 3);
      cambios.push({ t: 'lotes', v: l }, { t: 'movimientos', v: { id: nuevoId(), fecha: ahora(), tipo: 'devolucion', productoId: l.productoId, loteId: l.id, cantidad: x.cantidad, motivo: 'retirado de la cuenta de ' + p.nombre, cuentaId: q.id, itemId, por: yo.nombre } });
    });
    q.items = q.items.filter((i) => i.id !== itemId);
    k.tratamientos = k.tratamientos.filter((t) => t.itemId !== itemId);
    await DB.guardar([...cambios, { t: 'cuentas', v: q }, { t: 'consultas', v: k }, registro(`Quitó ${item.desc} de la cuenta de ${p.nombre}`)]);
  },

  async cobrar(cuentaId, metodo) {
    const q = copia(uno('cuentas', cuentaId));
    if (q.estado !== 'abierta') throw new Aviso('Esta cuenta ya fue cobrada.');
    const c = copia(uno('citas', q.citaId));
    if (c.estado !== 'por_cobrar') throw new Aviso('La consulta todavía no está finalizada.');
    const p = uno('pacientes', q.pacienteId);
    const cfg = copia(CFG());
    const sec = cfg.secuencial;
    cfg.secuencial += 1;
    q.estado = 'pagada';
    c.estado = 'pagada';
    c.marcas.cobro = ahora();
    const cobro = {
      id: nuevoId(), dia: hoy(), fecha: c.marcas.cobro, cuentaId, pacienteId: p.id, paciente: p.nombre, cliente: dueno(p).nombre, cedula: dueno(p).cedula || '',
      items: q.items, ...totalesCuenta(q.items, cfg.ivaPct), ivaPct: cfg.ivaPct, metodo, referencia: 'SIM-' + String(sec).padStart(6, '0'),
      numero: '001-001-' + String(sec).padStart(9, '0'), clave: claveAcceso({ dia: hoy(), ruc: cfg.ruc, serie: '001001', secuencial: sec }), por: yo.nombre,
    };
    await DB.guardar([{ t: 'config', v: cfg }, { t: 'cuentas', v: q }, { t: 'citas', v: c }, { t: 'cobros', v: cobro }, registro(`Cobró ${dinero(cobro.total)} de ${p.nombre} con ${metodo.toLowerCase()}`)]);
    return cobro.id;
  },

  async registrarSalida(citaId) {
    const c = copia(uno('citas', citaId));
    if (c.estado !== 'pagada') return;
    c.estado = 'finalizada';
    c.marcas.salida = ahora();
    const t = { id: c.id, dia: c.dia, ...tramosCita(c.marcas), acceso: c.sinCita ? null : Math.max(0, diasEntre(diaDe(new Date(c.solicitada)), c.dia)), perdida: false, ejemplo: !!c.ejemplo };
    await DB.guardar([{ t: 'citas', v: c }, { t: 'tiempos', v: t }, registro(`Registró la salida de ${uno('pacientes', c.pacienteId).nombre}`)]);
  },

  async cerrarCita(citaId, estado) {
    const c = copia(uno('citas', citaId));
    if (c.estado !== 'agendada') return;
    c.estado = estado;
    const cambios = [{ t: 'citas', v: c }];
    if (estado === 'perdida') cambios.push({ t: 'tiempos', v: { id: c.id, dia: c.dia, perdida: true, ejemplo: false } });
    await DB.guardar([...cambios, registro(`Marcó la cita de ${uno('pacientes', c.pacienteId).nombre} como ${ESTADOS_CITA[estado][0].toLowerCase()}`)]);
  },

  async registrarEntrada({ producto, lote, vence, unidades, costo }) {
    const cantidad = redondear(unidades * producto.contenido, 3);
    const previo = lotesDe(producto.id).find((l) => l.lote.toLowerCase() === lote.toLowerCase());
    if (previo && previo.vence !== vence) throw new Aviso(`El lote ${lote} ya existe con vencimiento ${fechaCorta(previo.vence)}. Revisa la fecha.`);
    const l = previo ? copia(previo) : { id: nuevoId(), productoId: producto.id, lote, vence, cantidad: 0 };
    l.cantidad = redondear(l.cantidad + cantidad, 3);
    const nuevo = !uno('productos', producto.id);
    await DB.guardar([...(nuevo ? [{ t: 'productos', v: producto }] : []), { t: 'lotes', v: l },
      { t: 'movimientos', v: { id: nuevoId(), fecha: ahora(), tipo: 'entrada', productoId: producto.id, loteId: l.id, cantidad, costo, motivo: 'compra', por: yo.nombre } },
      registro(`Registró la entrada de ${unidadesTexto(producto, cantidad)} de ${producto.nombre}, lote ${lote}`)]);
  },

  async contarLote(loteId, contado, motivo) {
    const l = copia(uno('lotes', loteId));
    const dif = redondear(contado - l.cantidad, 3);
    const p = uno('productos', l.productoId);
    l.cantidad = contado;
    await DB.guardar([{ t: 'lotes', v: l },
      { t: 'movimientos', v: { id: nuevoId(), fecha: ahora(), tipo: 'conteo', productoId: p.id, loteId, cantidad: dif, valor: centavos(Math.abs(dif) * p.precio) / 100, motivo, por: yo.nombre } },
      registro(`Contó ${p.nombre}, lote ${l.lote}, con diferencia de ${num(dif)}`)]);
  },
};
