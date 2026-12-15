// Arranque, navegación, ventanas y acciones de los botones

const localStorageLeer = (k) => { try { return localStorage.getItem('vch-' + k); } catch { return null; } };
const localStorageGuardar = (k, v) => { try { localStorage.setItem('vch-' + k, v); } catch { /* sin almacenamiento */ } };
const sesion = {
  leer() { try { return JSON.parse(sessionStorage.getItem('vch-sesion')); } catch { return null; } },
  guardar(v) { try { if (v) sessionStorage.setItem('vch-sesion', JSON.stringify(v)); else sessionStorage.removeItem('vch-sesion'); } catch { /* la sesión dura hasta recargar */ } },
};

function avisar(texto, mal = false) {
  const a = document.createElement('div');
  a.className = 'aviso' + (mal ? ' mal' : '');
  a.innerHTML = icono(mal ? 'alerta' : 'check') + `<span>${h(texto)}</span>`;
  $('#avisos').append(a);
  setTimeout(() => a.remove(), mal ? 6500 : 3500);
}
const explicar = (e) => (e instanceof Aviso ? e.message : 'No se pudo guardar el cambio. ' + (e && e.name === 'QuotaExceededError' ? 'El navegador no tiene espacio.' : 'Vuelve a intentarlo.'));

// ---------- Ventanas ----------
const ventana = $('#ventana');
function abrirVentana(titulo, cuerpo, { form = '', datos = '', boton = 'Guardar', clase = 'b-nar' } = {}) {
  ventana.innerHTML = `<form class="vent" data-f="${form}" ${datos}><header><h2 id="vent-t">${titulo}</h2><button type="button" class="quitar" data-a="cerrar-ventana" aria-label="Cerrar">${icono('cerrar')}</button></header>${cuerpo}<p class="error" role="alert"></p><button class="boton ${clase} ancho">${boton}</button></form>`;
  if (!ventana.open) ventana.showModal();
}
const cerrarVentana = () => { if (ventana.open) ventana.close(); ventana.innerHTML = ''; };
const confirmar = (titulo, texto, boton, hacer) => {
  abrirVentana(titulo, `<p>${texto}</p>`, { form: 'confirmar', boton });
  confirmar.hacer = hacer;
};

// ---------- Navegación ----------
const ruta = () => { const [, m = 'inicio', id = ''] = location.hash.split('/'); return { m: m || 'inicio', id: decodeURIComponent(id) }; };
const ir = (r) => { if (location.hash === r) dibujar(); else location.hash = r; };
let pendiente = false;
let moduloActual = '';
let apartadoActual = null;

function dibujar() {
  pendiente = false;
  document.body.classList.toggle('en-ingreso', !yo);
  if (!yo) { $('#app').innerHTML = Vistas.ingreso(); document.title = 'VetCalc Hospital'; moduloActual = ''; apartadoActual = 'ingreso'; return; }
  let { m, id } = ruta();
  if (!Vistas[m] || m === 'ingreso' || !puede(m)) { m = 'inicio'; id = ''; history.replaceState(null, '', '#/inicio'); }
  const x = Vistas[m](id || undefined);
  const activo = m === 'herramientas' ? 'consulta' : m;
  const enlaces = MODULOS.filter(([k]) => puede(k));
  const link = ([k, n, i]) => `<a href="#/${k}" ${k === activo ? 'class="activo" aria-current="page"' : ''}>${icono(i)}${n}</a>`;
  const abajo = enlaces.filter(([k]) => k !== 'reportes' && !(k === 'consulta' && yo.rol === 'admin'));
  const arriba = window.scrollY;
  $('#app').innerHTML = `<div class="app"><aside class="lateral"><a class="marca" href="#/inicio">${icono('huella')} VetCalc <span class="etq-h">Hospital</span></a><nav class="menu" aria-label="Módulos">${enlaces.map(link).join('')}</nav><button class="quien" data-a="cuenta"><img class="avatar" src="img/perro.webp" alt=""><span><b>${h(yo.nombre)}</b><span>${ROLES[yo.rol].nombre}</span></span></button></aside>
    <div class="cuerpo"><header class="barra"><a class="marca" href="#/inicio">${icono('huella')} VetCalc <span class="etq-h">Hospital</span></a><div class="crece titulos"><h1>${x.titulo}</h1><div class="sub">${x.sub}</div></div><div class="buscador">${icono('buscar')}<input type="search" id="global" placeholder="Buscar paciente${puede('inventario') ? ' o producto' : ''}" aria-label="Buscar en el sistema" autocomplete="off"><div class="hallazgos" id="hallazgos" hidden></div></div><button class="pildora" data-a="cuenta">${icono('usuario')} ${ROLES[yo.rol].nombre}</button></header>
    <main id="principal" tabindex="-1">${x.volver ? `<a class="volver" href="${x.volver[0]}">${icono('atras')} ${x.volver[1]}</a>` : ''}${x.sinTitulo || x.tituloMovil === '' ? '' : `<div class="titulo-movil"><h1>${x.tituloMovil || x.titulo}</h1><div class="sub">${x.sub}</div></div>`}${x.html}</main></div>
    <nav class="inferior" aria-label="Módulos">${abajo.map(link).join('')}</nav></div>`;
  document.title = `${x.tituloMovil || x.titulo} · VetCalc Hospital`;
  const clave = m + '/' + id;
  const apartado = m === 'herramientas' ? clave : m;
  if (apartado !== apartadoActual) { if (apartadoActual !== null) Fondo.cambiarTodos(); apartadoActual = apartado; }
  if (clave === moduloActual) window.scrollTo(0, arriba); else window.scrollTo(0, 0);
  moduloActual = clave;
  $$('.soap textarea').forEach(crecer);
  pintarDosis();
  pintarHerramienta();
}
const crecer = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };

// Cambios hechos en otra pestaña: se redibuja cuando la persona no está escribiendo
const escribiendo = () => ventana.open || (document.activeElement && document.activeElement.matches('input,textarea,select'));
DB.alCambiar = () => {
  if (!yo) return;
  const u = uno('usuarios', yo.id);
  if (!u || !u.activo) { cerrarSesion(); return; }
  if (escribiendo()) pendiente = true; else dibujar();
};
document.addEventListener('focusout', () => setTimeout(() => { if (pendiente && !escribiendo()) dibujar(); }, 120));

// ---------- Borrador de la consulta ----------
let reloj = null;
async function guardarBorrador() {
  clearTimeout(reloj);
  reloj = null;
  if (!V.borrador) return;
  await Negocio.guardarConsulta(V.borrador);
  const g = $('#guardado');
  if (g) g.textContent = 'Guardado a las ' + horaDe(ahora()) + '.';
}
const programarGuardado = () => { clearTimeout(reloj); reloj = setTimeout(() => guardarBorrador().catch((e) => avisar(explicar(e), true)), 600); };

// ---------- Sesión ----------
async function entrarClinica(id) {
  await DB.abrir(id);
  await DB.cargar();
  if (!CFG()) {
    const cl = CLINICAS.find((c) => c.id === id);
    await DB.guardar([...Semilla.base(cl), ...(id === 'demo' ? Semilla.demo() : [])]);
  }
}
function cerrarSesion() {
  yo = null;
  V.borrador = null; V.fluidos = {}; V.anestesia = {}; V.suelta = null; V.proceso = null;
  sesion.guardar(null);
  cerrarVentana();
  history.replaceState(null, '', '#/inicio');
  dibujar();
}

// ---------- Formularios de ventanas ----------
const dato = (f, n) => String(new FormData(f).get(n) ?? '').trim();
const exigir = (cond, texto) => { if (!cond) throw new Aviso(texto); };

function ventanaCita(id, pacienteId) {
  const c = id ? uno('citas', id) : { pacienteId, dia: V.dia < hoy() ? hoy() : V.dia, hora: '', motivo: '' };
  if (!S.pacientes.size) { avisar('Primero registra un paciente.', true); return; }
  abrirVentana(id ? 'Reprogramar cita' : 'Nueva cita', `${campo('Paciente', `<select name="pacienteId" required>${opciones([['', 'Elige un paciente'], ...pacientesOrden().map((p) => [p.id, `${p.nombre} · ${dueno(p).nombre}`])], c.pacienteId)}</select>`)}<div class="rejilla r2">${campo('Fecha', `<input type="date" name="dia" value="${c.dia}" min="${hoy()}" required>`)}${campo('Hora', `<input type="time" name="hora" value="${c.hora}" required>`)}</div>${campo('Motivo', `<input name="motivo" value="${h(c.motivo)}" maxlength="80" placeholder="Vacunación, control, consulta" required>`)}`, { form: 'cita', datos: `data-v="${id || ''}"`, boton: id ? 'Guardar cambios' : 'Agendar cita' });
}
function ventanaPaciente(id) {
  const p = id ? uno('pacientes', id) : { especie: 'canine', sexo: 'H', estado: 'Estable' };
  const ds = todos('propietarios').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  abrirVentana(id ? 'Editar paciente' : 'Nuevo paciente', `<div class="rejilla r2">${campo('Nombre', `<input name="nombre" value="${h(p.nombre)}" maxlength="40" required>`)}${campo('Especie', `<select name="especie">${opciones(Object.entries(ESPECIES), p.especie)}</select>`)}${campo('Raza', `<input name="raza" value="${h(p.raza)}" maxlength="40" required>`)}${campo('Sexo', `<select name="sexo">${opciones([['H', 'Hembra'], ['M', 'Macho']], p.sexo)}</select>`)}${campo('Edad en meses', `<input name="meses" inputmode="numeric" value="${id ? mesesDe(p) : ''}" required>`)}${campo('Peso (kg)', `<input name="peso" inputmode="decimal" value="${decimal(p.pesoKg)}" required>`)}</div>
    ${campo('Propietario', `<select name="propietarioId" data-nuevo-dueno>${opciones([...ds.map((o) => [o.id, o.nombre]), ['nuevo', 'Registrar un propietario nuevo']], p.propietarioId || (ds[0] ? ds[0].id : 'nuevo'))}</select>`)}
    <div class="pila" id="dueno-nuevo" ${ds.length ? 'hidden' : ''}><div class="rejilla r2">${campo('Nombre del propietario', '<input name="oNombre" maxlength="60">')}${campo('Teléfono', '<input name="oTel" inputmode="tel" maxlength="15">')}</div>${campo('Email', '<input name="oMail" type="email" maxlength="80">')}<label class="fila"><input type="checkbox" name="oOk"><span class="chico">El propietario acepta que la clínica guarde sus datos para la atención de su animal.</span></label></div>
    <div class="rejilla r2">${campo('Alergias', `<input name="alergias" value="${h(p.alergias)}" placeholder="Ninguna conocida" maxlength="80">`)}${campo('Microchip', `<input name="microchip" value="${h(p.microchip)}" maxlength="20">`)}${campo('Próxima vacuna', `<input name="vac" value="${h(p.vacuna && p.vacuna.nombre)}" maxlength="30">`)}${campo('Fecha de la vacuna', `<input type="date" name="vacDia" value="${(p.vacuna && p.vacuna.dia) || ''}">`)}</div>${campo('Estado', `<select name="estado">${opciones(Object.keys(ESTADOS_PACIENTE).map((e) => [e, e]), p.estado)}</select>`)}`, { form: 'paciente', datos: `data-v="${id || ''}"`, boton: 'Guardar paciente' });
}
function ventanaEntrada() {
  const ps = todos('productos').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  abrirVentana('Registrar entrada', `${campo('Producto', `<select name="productoId" data-nuevo-prod>${opciones([...ps.map((p) => [p.id, p.nombre]), ['nuevo', 'Crear un producto nuevo']], ps[0] ? ps[0].id : 'nuevo')}</select>`)}
    <div class="pila" id="prod-nuevo" ${ps.length ? 'hidden' : ''}>${campo('Fármaco del catálogo', `<select name="farmacoId">${opciones([['', 'Insumo u otro producto'], ...FARMACOS.map((f) => [f.id, f.nombre])])}</select>`)}${campo('Nombre del producto', '<input name="nombre" maxlength="50">')}<div class="rejilla r2">${campo('Concentración (mg/mL, 0 si es insumo)', '<input name="conc" inputmode="decimal" value="0">')}${campo('mL por unidad (1 si es insumo)', '<input name="contenido" inputmode="decimal" value="1">')}${campo('Unidad', '<input name="unidad" value="frasco" maxlength="15">')}${campo('Plural', '<input name="plural" value="frascos" maxlength="15">')}${campo('Stock mínimo', '<input name="minimo" inputmode="numeric" value="3">')}${campo('Precio por mL o unidad', '<input name="precio" inputmode="decimal" value="0">')}</div></div>
    <div class="rejilla r2">${campo('Lote', '<input name="lote" maxlength="20" required>')}${campo('Vencimiento', `<input type="date" name="vence" min="${sumarDias(hoy(), 1)}" required>`)}${campo('Cantidad de unidades', '<input name="unidades" inputmode="numeric" required>')}${campo('Costo total ($)', '<input name="costo" inputmode="decimal" value="0">')}</div>`, { form: 'entrada', boton: 'Registrar entrada' });
}

// ---------- Acciones ----------
const A = {
  perfil: (b) => { const f = $('[data-f="ingresar"]'); f.email.value = USUARIOS_DEMO.find((u) => u.email.startsWith(b.dataset.v)).email; f.clave.value = CLAVE_DEMO; $('.b-nar', f).focus(); },
  olvido: () => avisar('El administrador puede cambiar tu contraseña en Ajustes, sección Usuarios.'),
  'cerrar-ventana': cerrarVentana,
  cuenta: () => { abrirVentana(h(yo.nombre), `<p class="suave">${ROLES[yo.rol].nombre} · ${h(CFG().nombre)}</p>${puede('ajustes') ? `<a class="boton b-lin ancho" href="#/ajustes">${icono('ajustes')} Ajustes de la clínica</a>` : ''}`, { form: 'salir', boton: 'Cerrar sesión', clase: 'b-sua' }); },
  jornada: async () => { const c = Semilla.jornada(); exigir(uno('pacientes', 'p1'), 'Los pacientes de ejemplo ya no existen.'); const cfg = copia(CFG()); await DB.guardar([...c, { t: 'config', v: { ...cfg, secuencial: Math.max(cfg.secuencial, 15) } }]); dibujar(); },

  dia: (b) => { V.dia = b.dataset.v; ir('#/agenda'); },
  'dia-hoy': () => { V.dia = hoy(); ir('#/agenda'); },
  semana: (b) => { V.dia = sumarDias(V.dia, Number(b.dataset.v)); ir('#/agenda'); },
  'filtro-cita': (b) => { V.filtroCita = b.dataset.v; dibujar(); },
  cita: (b) => ventanaCita(b.dataset.v, b.dataset.p),
  llegada: async (b) => { await Negocio.marcarLlegada(b.dataset.v); dibujar(); A.registro(b); },
  registro: (b) => {
    const c = uno('citas', b.dataset.v); if (!c || c.estado !== 'recepcion') return;
    const p = uno('pacientes', c.pacienteId); const o = dueno(p);
    abrirVentana(`Registro de ${h(p.nombre)}`, `<p>Llegada registrada a las <b>${horaDe(c.marcas.llegada)}</b>. Confirma los datos para pasarlo a sala.</p><div class="tarjeta bc"><b>${h(o.nombre)}</b><br><span class="suave">${h([o.telefono, o.email].filter(Boolean).join(' · '))}</span></div>${campo('Peso de hoy (kg)', `<input name="peso" inputmode="decimal" value="${decimal(p.pesoKg)}" required>`)}${o.consentimiento ? `<p class="fila chico" style="color:var(--verde)">${icono('escudo')} Consentimiento de datos registrado el ${fechaCorta(o.consentimiento.fecha)}</p>` : '<label class="fila"><input type="checkbox" name="ok"><span class="chico">El propietario acepta que la clínica guarde sus datos para la atención de su animal.</span></label>'}`, { form: 'registro', datos: `data-v="${c.id}"`, boton: 'Abrir historia y pasar a sala' });
  },
  iniciar: async (b) => { ir('#/consulta/' + await Negocio.iniciarConsulta(b.dataset.v)); },
  salida: async (b) => { await Negocio.registrarSalida(b.dataset.v); avisar('Salida registrada. El recorrido quedó completo.'); ir('#/agenda/' + b.dataset.v); },
  'cerrar-cita': (b) => { const p = uno('pacientes', uno('citas', b.dataset.v).pacienteId); const per = b.dataset.e === 'perdida'; confirmar(per ? 'No asistió' : 'Cancelar cita', `La cita de ${h(p.nombre)} se marcará como ${per ? 'perdida y contará en los reportes' : 'cancelada'}.`, per ? 'Marcar como no asistió' : 'Cancelar la cita', () => Negocio.cerrarCita(b.dataset.v, b.dataset.e)); },

  'ver-duenos': (b) => { V.verDuenos = !!b.dataset.v; dibujar(); },
  paciente: (b) => ventanaPaciente(b.dataset.v),
  dueno: (b) => { const o = uno('propietarios', b.dataset.v); abrirVentana('Editar propietario', `${campo('Nombre', `<input name="nombre" value="${h(o.nombre)}" required>`)}<div class="rejilla r2">${campo('Cédula o RUC', `<input name="cedula" inputmode="numeric" value="${h(o.cedula)}" maxlength="13">`)}${campo('Teléfono', `<input name="telefono" inputmode="tel" value="${h(o.telefono)}" maxlength="15">`)}</div>${campo('Email', `<input name="email" type="email" value="${h(o.email)}">`)}<label class="fila"><input type="checkbox" name="ok" ${o.consentimiento ? 'checked' : ''}><span class="chico">Consentimiento para guardar sus datos. Si lo desmarcas queda revocado.</span></label>`, { form: 'dueno', datos: `data-v="${o.id}"` }); },
  'consulta-directa': (b) => { const p = uno('pacientes', b.dataset.v); const ab = todos('consultas').find((k) => k.pacienteId === p.id && k.estado === 'borrador'); if (ab) { ir('#/consulta/' + ab.id); return; } abrirVentana(`Nueva consulta de ${h(p.nombre)}`, campo('Motivo', '<input name="motivo" maxlength="80" required>'), { form: 'consulta-directa', datos: `data-v="${p.id}"`, boton: 'Iniciar consulta' }); },

  'guardar-borrador': async () => { await guardarBorrador(); avisar('Borrador guardado.'); },
  finalizar: async (b) => { await guardarBorrador(); await Negocio.finalizarConsulta(b.dataset.v); const c = uno('citas', uno('consultas', b.dataset.v).citaId); V.borrador = null; avisar('Consulta finalizada. La cuenta pasó a caja.'); if (puede('caja')) ir('#/caja/' + cuentaDeCita(c.id).id); else dibujar(); },
  'agregar-dosis': async (b) => {
    const d = { ...V.dosis }; const x = uno('productos', d.productoId); const p = uno('pacientes', V.borrador.pacienteId);
    const r = calcularDosis(d.peso, d.dosis, d.conc); exigir(r.ok, r.errores.join(' '));
    const nombre = x.farmacoId ? farmacoPorId(x.farmacoId).nombre : x.nombre;
    const hacer = async () => { await guardarBorrador(); await Negocio.agregarFarmacos(b.dataset.v, [{ productoId: x.id, nombre, mg: r.mg, mL: r.mL }]); avisar(`${nombre} agregado. Se descontó del lote y se cargó a la cuenta.`); };
    const graves = avisosFarmaco(x.nombre, x.farmacoId, d.dosis, p);
    if (graves.length) confirmar('Revisa antes de agregar', graves.map(h).join('<br>') + '<br><br>Continúa solo si lo verificó el veterinario responsable.', 'Agregar de todas formas', hacer);
    else { await hacer(); dibujar(); }
  },
  'quitar-item': async (b) => { await guardarBorrador(); await Negocio.quitarItem(b.dataset.v, b.dataset.i); dibujar(); },
  nota: (b) => abrirVentana('Agregar nota', campo('Nota', '<textarea name="texto" maxlength="600" required></textarea>'), { form: 'nota', datos: `data-v="${b.dataset.v}"` }),

  'filtro-inv': (b) => { V.filtroInv = b.dataset.v; dibujar(); },
  entrada: ventanaEntrada,
  contar: (b) => { const l = uno('lotes', b.dataset.v); const p = uno('productos', l.productoId); const u = esDosificable(p) ? 'mL' : p.plural; abrirVentana('Conteo físico', `<p><b>${h(p.nombre)}</b>, lote ${h(l.lote)}. El sistema tiene <b>${num(l.cantidad, 3)} ${u}</b>.</p>${campo(`Cantidad contada (${u})`, '<input name="contado" inputmode="decimal" required>')}${campo('Motivo', `<select name="motivo">${opciones(['conteo de rutina', 'producto caducado', 'rotura o pérdida'].map((x) => [x, x[0].toUpperCase() + x.slice(1)]))}</select>`)}`, { form: 'contar', datos: `data-v="${l.id}"`, boton: 'Registrar conteo' }); },

  cobrar: async (b) => {
    const cuentaId = b.dataset.v; const pr = { cuentaId, espera: 'Conectando con la pasarela' }; V.proceso = pr;
    const paso = (ms) => new Promise((s) => setTimeout(s, ms));
    const metodo = V.metodo; const prueba = V.prueba; const refrescar = () => { if (ruta().m === 'caja') dibujar(); };
    refrescar();
    if (metodo === 'Tarjeta de prueba') {
      await paso(900);
      if (prueba !== 'aprobada') { V.proceso = { cuentaId, error: prueba === 'fondos' ? 'La tarjeta de prueba no tiene fondos suficientes.' : 'El banco simulado rechazó la tarjeta de prueba.' }; refrescar(); return; }
    }
    pr.espera = 'Autorizando en el SRI simulado'; refrescar();
    await paso(900);
    try { await Negocio.cobrar(cuentaId, metodo); } finally { V.proceso = null; refrescar(); }
    avisar('Pago aprobado y comprobante de prueba generado.');
  },
  xml: (b) => { const x = uno('cobros', b.dataset.v); descargar(`comprobante-prueba-${x.numero}.xml`, xmlComprobante(x), 'application/xml'); },
  imprimir: () => window.print(),

  rep: (b) => { V.rep = b.dataset.v; dibujar(); },
  gasto: () => abrirVentana('Registrar gasto', `${campo('Descripción', '<input name="desc" maxlength="60" required>')}${campo('Valor ($)', '<input name="valor" inputmode="decimal" required>')}`, { form: 'gasto' }),
  csv: () => {
    const q = (v) => (v === null || v === undefined ? '' : num(v));
    const filas = {
      tiempos: [['Fecha', 'Registro min', 'Espera min', 'Consulta min', 'Cobro min', 'Salida min', 'Total min', 'Acceso días', 'Cita perdida', 'Origen'], ...filasTiempos().sort((a, b) => a.dia.localeCompare(b.dia)).map((t) => [t.dia, q(t.registro), q(t.espera), q(t.consulta), q(t.cobro), q(t.salida), q(t.total), q(t.acceso), t.perdida ? 'Sí' : 'No', t.ejemplo ? 'Ejemplo' : 'Sistema'])],
      inventario: [['Producto', 'Lote', 'Vence', 'Cantidad', 'Medida', 'Mínimo', 'Precio'], ...todos('lotes').map((l) => { const p = uno('productos', l.productoId); return [p.nombre, l.lote, l.vence, num(l.cantidad, 3), esDosificable(p) ? 'mL' : p.plural, p.minimo, num(p.precio, 4)]; })],
      caja: [['Fecha', 'Hora', 'Número', 'Cliente', 'Paciente', 'Método', 'Base', 'IVA', 'Total', 'Origen'], ...todos('cobros').filter((x) => V.origen === 'todos' || !x.ejemplo).sort((a, b) => a.fecha.localeCompare(b.fecha)).map((x) => [x.dia, horaDe(x.fecha), x.numero, x.cliente, x.paciente, x.metodo, num(x.base + x.sinIva), num(x.iva), num(x.total), x.ejemplo ? 'Ejemplo' : 'Sistema'])],
    }[V.rep];
    descargar(`vetcalc-${V.rep}-${hoy()}.csv`, csv(filas), 'text/csv;charset=utf-8'); avisar('Archivo CSV creado.');
  },
  'csv-animales': () => descargar(`animales-${hoy()}.csv`, csv([['Microchip', 'Nombre', 'Especie', 'Raza', 'Sexo', 'Nacimiento', 'Propietario', 'Teléfono', 'Email', 'Consentimiento'], ...pacientesOrden().map((p) => { const o = dueno(p); return [p.microchip, p.nombre, ESPECIES[p.especie], p.raza, p.sexo === 'H' ? 'Hembra' : 'Macho', p.nacimiento, o.nombre, o.telefono, o.email, o.consentimiento ? o.consentimiento.fecha : 'No']; })]), 'text/csv;charset=utf-8'),
  respaldo: () => { const datos = {}; TABLAS.filter((t) => t !== 'usuarios').forEach((t) => { datos[t] = todos(t); }); descargar(`respaldo-vetcalc-${hoy()}.json`, JSON.stringify({ sistema: 'VetCalc Hospital', version: 1, fecha: ahora(), datos }), 'application/json'); avisar('Respaldo creado. Contiene datos personales, guárdalo en un lugar seguro.'); },
  reiniciar: () => confirmar(DB.clinica === 'demo' ? 'Restablecer ejemplo' : 'Vaciar clínica', 'Se borrará todo lo registrado en este navegador para esta clínica, incluidos los usuarios creados. No se puede deshacer.', 'Borrar y empezar de nuevo', async () => { const cl = CLINICAS.find((c) => c.id === DB.clinica); await DB.guardar([...Semilla.base(cl), ...(cl.id === 'demo' ? Semilla.demo() : [])], TABLAS); V.borrador = null; V.dia = hoy(); if (!uno('usuarios', yo.id)) cerrarSesion(); else { yo = uno('usuarios', yo.id); avisar('Datos restablecidos.'); } }),

  herramienta: (b) => ir('#/herramientas/' + b.dataset.v),
  conv: (b) => { V.conv = b.dataset.v; dibujar(); },
  'guardar-dosis': async () => { const d = V.suelta; const r = calcularDosis(d.peso, d.dosis, d.conc); exigir(r.ok, r.errores.join(' ')); await guardarCalculo('Dosis', d.pacienteId, `${farmacoPorId(d.farmaco).nombre}: ${num(r.mg, 2)} mg, ${textoVolumen(r.mL)}`); },
  'guardar-fluidos': async (b) => {
    const r = resultadoFluidos(); exigir(r.ok, r.errores.join(' ')); const t = `${num(r.total, 1)} mL en ${num(V.fluidos.horas)} h, ${num(r.mlHora, 1)} mL/h, ${num(r.gotasMin, 0)} gotas/min`;
    if (b.dataset.v) await agregarResumen(b.dataset.v, V.fluidos.pacienteId, () => Negocio.agregarFarmacos(b.dataset.v, [], { nombre: 'Fluidoterapia', detalle: t })); else await guardarCalculo('Fluidoterapia', V.fluidos.pacienteId, t);
  },
  'guardar-anestesia': async (b) => {
    const fs = resultadoAnestesia(); exigir(fs.length, 'Elige al menos un fármaco.'); exigir(fs.every((f) => f.ok), 'El peso debe ser mayor a 0 kg.');
    if (b.dataset.v) await agregarResumen(b.dataset.v, V.anestesia.pacienteId, () => Negocio.agregarFarmacos(b.dataset.v, fs.map((f) => { const x = todos('productos').find((y) => y.farmacoId === f.id && y.conc === f.conc); return { nombre: f.nombre, mg: f.mg, mL: f.mL, productoId: x && x.id }; }), { nombre: 'Protocolo de anestesia', detalle: `ASA ${V.anestesia.asa}, ${num(V.anestesia.peso)} kg, fluidos ${num(V.anestesia.peso * 5, 1)} mL por hora` }));
    else await guardarCalculo('Anestesia', V.anestesia.pacienteId, `ASA ${V.anestesia.asa}. ${fs.map((f) => `${f.nombre} ${textoVolumen(f.mL)}`).join(', ')}`);
  },
  'borrar-calculo': (b) => confirmar('Eliminar cálculo', 'Este cálculo se borrará del historial.', 'Eliminar', () => DB.guardar([{ t: 'calculos', borrar: b.dataset.v }])),

  ajuste: (b) => { V.ajuste = b.dataset.v; dibujar(); },
  usuario: (b) => { const u = b.dataset.v ? uno('usuarios', b.dataset.v) : { rol: 'vet', activo: true }; abrirVentana(b.dataset.v ? 'Editar usuario' : 'Nuevo usuario', `${campo('Nombre', `<input name="nombre" value="${h(u.nombre)}" required>`)}${campo('Email', `<input name="email" type="email" value="${h(u.email)}" required>`)}<div class="rejilla r2">${campo('Perfil', `<select name="rol">${opciones(Object.entries(ROLES).map(([k, r]) => [k, r.nombre]), u.rol)}</select>`)}${campo('Estado', `<select name="activo">${opciones([['1', 'Activo'], ['0', 'Inactivo']], u.activo ? '1' : '0')}</select>`)}</div>${campo(b.dataset.v ? 'Contraseña nueva (vacía para no cambiarla)' : 'Contraseña', `<input name="clave" type="password" minlength="8" autocomplete="new-password" ${b.dataset.v ? '' : 'required'}>`)}`, { form: 'usuario', datos: `data-v="${b.dataset.v || ''}"` }); },
  servicio: (b) => { const s = b.dataset.v ? uno('servicios', b.dataset.v) : { iva: true }; abrirVentana(b.dataset.v ? 'Editar servicio' : 'Nuevo servicio', `${campo('Nombre', `<input name="nombre" value="${h(s.nombre)}" maxlength="50" required>`)}<div class="rejilla r2">${campo('Precio con IVA ($)', `<input name="precio" inputmode="decimal" value="${decimal(s.precio)}" required>`)}${campo('IVA', `<select name="iva">${opciones([['1', `${num(CFG().ivaPct)} %`], ['0', '0 %']], s.iva ? '1' : '0')}</select>`)}</div>`, { form: 'servicio', datos: `data-v="${b.dataset.v || ''}"` }); },
  producto: (b) => { const p = uno('productos', b.dataset.v); abrirVentana(h(p.nombre), `<div class="rejilla r2">${campo(esDosificable(p) ? 'Precio por mL con IVA ($)' : 'Precio con IVA ($)', `<input name="precio" inputmode="decimal" value="${num(p.precio, 4)}" required>`)}${campo('Stock mínimo', `<input name="minimo" inputmode="numeric" value="${p.minimo}" required>`)}${campo('IVA', `<select name="iva">${opciones([['1', `${num(CFG().ivaPct)} %`], ['0', '0 %']], p.iva ? '1' : '0')}</select>`)}</div>`, { form: 'producto', datos: `data-v="${p.id}"` }); },
};

async function guardarCalculo(tipo, pacienteId, resumen) {
  const p = uno('pacientes', pacienteId);
  await DB.guardar([{ t: 'calculos', v: { id: nuevoId(), tipo, fecha: ahora(), paciente: p ? p.nombre : 'Sin paciente', resumen, por: yo.nombre } }]);
  avisar('Cálculo guardado en el historial.'); dibujar();
}
// Evita cargar a una consulta el cálculo hecho con otro paciente
async function agregarResumen(consultaId, pacienteId, hacer) {
  const k = uno('consultas', consultaId); const p = uno('pacientes', k.pacienteId);
  exigir(pacienteId === p.id, `El cálculo no corresponde a ${p.nombre}. Elige ese paciente antes de agregarlo.`);
  await hacer(); avisar('Agregado a la consulta de ' + p.nombre + '.'); ir('#/consulta/' + consultaId);
}

function xmlComprobante(b) {
  const c = CFG(); const n = (x) => Number(x).toFixed(2);
  const [a, m, d] = b.dia.split('-');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- DOCUMENTO DE PRUEBA SIN VALIDEZ TRIBUTARIA. No fue firmado ni enviado al SRI -->
<factura id="comprobante" version="1.1.0">
  <infoTributaria>
    <ambiente>1</ambiente><tipoEmision>1</tipoEmision>
    <razonSocial>${h(c.nombre)}</razonSocial><ruc>${h(c.ruc)}</ruc>
    <claveAcceso>${b.clave}</claveAcceso><codDoc>01</codDoc>
    <estab>001</estab><ptoEmi>001</ptoEmi><secuencial>${b.numero.slice(-9)}</secuencial>
    <dirMatriz>${h(c.direccion)}</dirMatriz>
  </infoTributaria>
  <infoFactura>
    <fechaEmision>${d}/${m}/${a}</fechaEmision>
    <razonSocialComprador>${h(b.cliente)}</razonSocialComprador>
    <totalSinImpuestos>${n(b.base + b.sinIva)}</totalSinImpuestos>
    <valorIva tarifa="${b.ivaPct}">${n(b.iva)}</valorIva>
    <importeTotal>${n(b.total)}</importeTotal><moneda>DOLAR</moneda>
  </infoFactura>
  <detalles>
${b.items.map((i) => `    <detalle><descripcion>${h(i.desc)}</descripcion><precioConIva>${n(i.precio)}</precioConIva></detalle>`).join('\n')}
  </detalles>
  <infoAdicional>
    <campoAdicional nombre="Aviso">DOCUMENTO DE PRUEBA SIN VALIDEZ TRIBUTARIA</campoAdicional>
    <campoAdicional nombre="RUC proveedor del sistema">${h(c.rucProveedor)}</campoAdicional>
    <campoAdicional nombre="Paciente">${h(b.paciente)}</campoAdicional>
  </infoAdicional>
</factura>
`;
}

// ---------- Envío de formularios ----------
const mayor = (f, n, texto, cero = false) => { const v = leerNum(dato(f, n)); exigir(cero ? v >= 0 : v > 0, texto); return v; };
const entero = (f, n, texto) => { const v = mayor(f, n, texto, true); exigir(Number.isInteger(v), texto); return v; };
const F = {
  ingresar: async (f) => {
    const id = dato(f, 'clinica');
    await entrarClinica(id);
    const email = dato(f, 'email').toLowerCase();
    const u = todos('usuarios').find((x) => x.email.toLowerCase() === email);
    exigir(u && u.activo && resumenClave(f.clave.value, u.sal) === u.clave, 'Credenciales incorrectas.');
    yo = u; localStorageGuardar('clinica', id); sesion.guardar({ clinica: id, usuario: u.id });
    V.dia = hoy(); V.origen = 'todos'; history.replaceState(null, '', '#/inicio');
  },
  salir: cerrarSesion,
  confirmar: async () => { await confirmar.hacer(); },
  cita: async (f) => {
    const id = f.dataset.v; const p = uno('pacientes', dato(f, 'pacienteId')); exigir(p, 'Elige un paciente.');
    const dia = dato(f, 'dia'); const hora = dato(f, 'hora'); exigir(dia >= hoy(), 'La fecha ya pasó.');
    const choque = citasDe(dia).find((c) => c.id !== id && c.hora === hora && !['cancelada', 'perdida', 'finalizada'].includes(c.estado));
    exigir(!choque, choque && `Ya existe una cita a las ${hora} para ${uno('pacientes', choque.pacienteId).nombre}. Elige otra hora.`);
    const c = id ? copia(uno('citas', id)) : { id: nuevoId(), estado: 'agendada', marcas: {}, solicitada: ahora() };
    exigir(c.estado === 'agendada', 'Esta cita ya no se puede reprogramar.');
    Object.assign(c, { pacienteId: p.id, dia, hora, motivo: dato(f, 'motivo') });
    await DB.guardar([{ t: 'citas', v: c }, registro(`${id ? 'Reprogramó' : 'Agendó'} la cita de ${p.nombre} para el ${fechaCorta(dia)} a las ${hora}`)]);
    V.dia = dia; V.filtroCita = 'todas'; cerrarVentana(); avisar(id ? 'Cita reprogramada.' : 'Cita agendada.'); ir('#/agenda');
  },
  registro: async (f) => { await Negocio.confirmarRegistro(f.dataset.v, { peso: mayor(f, 'peso', 'Escribe un peso mayor a 0.'), consiente: !!(f.ok && f.ok.checked) }); avisar('Historia abierta. El paciente está en sala.'); },
  paciente: async (f) => {
    const id = f.dataset.v; const p = id ? copia(uno('pacientes', id)) : { id: nuevoId(), pesos: [], creado: hoy() };
    const peso = mayor(f, 'peso', 'Escribe un peso mayor a 0.'); const meses = entero(f, 'meses', 'La edad debe ser un número entero de meses.');
    const cambios = []; let oid = dato(f, 'propietarioId');
    if (oid === 'nuevo') {
      exigir(dato(f, 'oNombre'), 'Escribe el nombre del propietario.'); exigir(f.oOk.checked, 'Se necesita el consentimiento del propietario para guardar sus datos.');
      oid = nuevoId(); cambios.push({ t: 'propietarios', v: { id: oid, nombre: dato(f, 'oNombre'), telefono: dato(f, 'oTel'), email: dato(f, 'oMail'), cedula: '', consentimiento: { fecha: hoy(), por: yo.nombre } } });
    }
    if (p.pesoKg !== peso) p.pesos.push({ dia: hoy(), kg: peso });
    if (!id || mesesDe(p) !== meses) p.nacimiento = sumarDias(hoy(), -Math.round(meses * 30.44));
    const vd = dato(f, 'vacDia'); const vn = dato(f, 'vac'); exigir(!vn === !vd, 'Para programar la vacuna escribe el nombre y la fecha.');
    Object.assign(p, { nombre: dato(f, 'nombre'), especie: dato(f, 'especie'), raza: dato(f, 'raza'), sexo: dato(f, 'sexo'), pesoKg: peso, propietarioId: oid, alergias: dato(f, 'alergias'), microchip: dato(f, 'microchip'), vacuna: vn ? { nombre: vn, dia: vd } : null, estado: dato(f, 'estado') });
    await DB.guardar([...cambios, { t: 'pacientes', v: p }, registro(`${id ? 'Editó' : 'Registró'} la ficha de ${p.nombre}`)]);
    V.q = ''; V.verDuenos = false; cerrarVentana(); avisar('Ficha guardada.'); ir('#/pacientes/' + p.id);
  },
  dueno: async (f) => { const o = copia(uno('propietarios', f.dataset.v)); const ok = f.ok.checked; const cambio = ok !== !!o.consentimiento; Object.assign(o, { nombre: dato(f, 'nombre'), cedula: dato(f, 'cedula'), telefono: dato(f, 'telefono'), email: dato(f, 'email') }); if (cambio) o.consentimiento = ok ? { fecha: hoy(), por: yo.nombre } : null; await DB.guardar([{ t: 'propietarios', v: o }, registro(cambio ? `${ok ? 'Registró' : 'Revocó'} el consentimiento de datos de ${o.nombre}` : `Editó los datos de ${o.nombre}`)]); avisar('Propietario guardado.'); },
  'consulta-directa': async (f) => { const id = await Negocio.consultaDirecta(f.dataset.v, dato(f, 'motivo')); cerrarVentana(); ir('#/consulta/' + id); },
  nota: async (f) => { await Negocio.agregarNota(f.dataset.v, dato(f, 'texto')); },
  'agregar-item': async (f) => { const ref = dato(f, 'ref'); const cant = entero(f, 'cant', 'La cantidad debe ser un número entero.'); exigir(cant > 0 && ref, 'La cantidad debe ser mayor a 0.'); await guardarBorrador(); await Negocio.agregarItem(f.dataset.v, ref, cant); },
  entrada: async (f) => {
    let p = uno('productos', dato(f, 'productoId'));
    if (!p) {
      const fa = farmacoPorId(dato(f, 'farmacoId')); const nombre = dato(f, 'nombre'); exigir(nombre, 'Escribe el nombre del producto.');
      exigir(!todos('productos').some((x) => sinTildes(x.nombre) === sinTildes(nombre)), 'Ya existe un producto con ese nombre.');
      const conc = mayor(f, 'conc', 'La concentración no es válida.', true); exigir(!fa || conc > 0, 'Un fármaco necesita su concentración en mg/mL.');
      p = { id: nuevoId(), nombre, farmacoId: fa ? fa.id : null, conc, contenido: mayor(f, 'contenido', 'El contenido por unidad debe ser mayor a 0.'), unidad: dato(f, 'unidad') || 'unidad', plural: dato(f, 'plural') || 'unidades', minimo: entero(f, 'minimo', 'El stock mínimo debe ser un número entero.'), precio: mayor(f, 'precio', 'Escribe el precio de venta.'), iva: true };
    }
    const vence = dato(f, 'vence'); exigir(vence > hoy(), 'El lote ya está vencido.');
    const unidades = entero(f, 'unidades', 'La cantidad debe ser un número entero.'); exigir(unidades > 0, 'La cantidad debe ser mayor a 0.');
    await Negocio.registrarEntrada({ producto: p, lote: dato(f, 'lote'), vence, unidades, costo: mayor(f, 'costo', 'El costo no es válido.', true) }); avisar('Entrada registrada.');
  },
  contar: async (f) => { await Negocio.contarLote(f.dataset.v, mayor(f, 'contado', 'Escribe la cantidad contada.', true), dato(f, 'motivo')); avisar('Conteo registrado.'); },
  gasto: async (f) => { const valor = mayor(f, 'valor', 'Escribe un valor mayor a 0.'); await DB.guardar([{ t: 'gastos', v: { id: nuevoId(), dia: hoy(), desc: dato(f, 'desc'), valor } }, registro(`Registró el gasto ${dato(f, 'desc')} por ${dinero(valor)}`)]); avisar('Gasto registrado.'); },
  clinica: async (f) => { const c = copia(CFG()); const iva = mayor(f, 'ivaPct', 'El IVA no es válido.', true); exigir(iva <= 100, 'El IVA no es válido.'); Object.keys(c.antes).forEach((k) => { c.antes[k] = mayor(f, 'a_' + k, 'Revisa los valores de la medición anterior.', true); }); Object.assign(c, { nombre: dato(f, 'nombre'), ruc: dato(f, 'ruc'), rucProveedor: dato(f, 'rucProveedor'), direccion: dato(f, 'direccion'), ivaPct: iva, diasAviso: entero(f, 'diasAviso', 'Los días de aviso deben ser un número entero.') }); await DB.guardar([{ t: 'config', v: c }, registro('Cambió los ajustes de la clínica')]); avisar('Ajustes guardados.'); },
  usuario: async (f) => {
    const id = f.dataset.v; const u = id ? copia(uno('usuarios', id)) : { id: nuevoId() }; const email = dato(f, 'email').toLowerCase(); const clave = f.clave.value;
    exigir(!todos('usuarios').some((x) => x.id !== u.id && x.email.toLowerCase() === email), 'Ese email ya está registrado.'); exigir(!clave || clave.length >= 8, 'La contraseña necesita al menos 8 caracteres.');
    Object.assign(u, { nombre: dato(f, 'nombre'), email, rol: dato(f, 'rol'), activo: dato(f, 'activo') === '1' });
    exigir([...todos('usuarios').filter((x) => x.id !== u.id), u].some((x) => x.rol === 'admin' && x.activo), 'Debe quedar al menos un administrador activo.'); exigir(u.id !== yo.id || u.activo, 'No puedes desactivar tu propio usuario.');
    if (clave) { u.sal = nuevoId(); u.clave = resumenClave(clave, u.sal); }
    await DB.guardar([{ t: 'usuarios', v: u }, registro(`${id ? 'Editó' : 'Creó'} el usuario ${u.nombre}`)]); if (u.id === yo.id) yo = u; avisar('Usuario guardado.');
  },
  servicio: async (f) => { const s = { id: f.dataset.v || nuevoId(), nombre: dato(f, 'nombre'), precio: mayor(f, 'precio', 'Escribe un precio mayor a 0.'), iva: dato(f, 'iva') === '1' }; await DB.guardar([{ t: 'servicios', v: s }, registro(`Guardó el servicio ${s.nombre} a ${dinero(s.precio)}`)]); avisar('Servicio guardado.'); },
  producto: async (f) => { const p = copia(uno('productos', f.dataset.v)); Object.assign(p, { precio: mayor(f, 'precio', 'Escribe un precio mayor a 0.'), minimo: entero(f, 'minimo', 'El stock mínimo debe ser un número entero.'), iva: dato(f, 'iva') === '1' }); await DB.guardar([{ t: 'productos', v: p }, registro(`Cambió el precio o mínimo de ${p.nombre}`)]); avisar('Producto guardado.'); },
};

// ---------- Eventos ----------
let ocupado = false;
async function ejecutar(fn, error) {
  if (ocupado) return;
  ocupado = true;
  try { await fn(); } catch (e) {
    if (!(e instanceof Aviso)) console.error(e);
    if (error && error.isConnected) error.textContent = explicar(e); else avisar(explicar(e), true);
  } finally { ocupado = false; }
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]');
  if (b) { ev.preventDefault(); if (!b.disabled) ejecutar(() => A[b.dataset.a](b)); return; }
  if (ev.target.closest('#ventana a')) cerrarVentana();
  const f = ev.target.closest('tr[data-ir]');
  if (f && !ev.target.closest('a,button')) ir(f.dataset.ir);
  if (!ev.target.closest('.buscador') && $('#hallazgos')) $('#hallazgos').hidden = true;
  if (ev.target === ventana) cerrarVentana();
});
document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = ev.target; const err = $('.error', f); const enVentana = ventana.contains(f);
  if (err) err.textContent = '';
  ejecutar(async () => { await F[f.dataset.f](f); if (enVentana && f.isConnected) cerrarVentana(); if (document.activeElement) document.activeElement.blur(); dibujar(); }, err);
});
document.addEventListener('input', (ev) => {
  const t = ev.target; const d = t.dataset;
  if (d.soap && V.borrador) { V.borrador[d.soap] = t.value; crecer(t); programarGuardado(); }
  else if (d.signo && V.borrador) { const v = leerNum(t.value); V.borrador.signos[d.signo] = v > 0 ? v : null; if (d.signo === 'peso') { V.dosis.peso = v; const p = $('[data-dosis="peso"]'); if (p) p.value = t.value; pintarDosis(); } programarGuardado(); }
  else if (d.dosis && d.dosis !== 'productoId') { V.dosis[d.dosis] = leerNum(t.value); pintarDosis(); }
  else if (d.i) { V[d.i] = t.value; const pos = t.selectionStart; dibujar(); const n = $(`[data-i="${d.i}"]`); n.focus(); n.setSelectionRange(pos, pos); }
  else if (d.su && t.matches('input')) { V.suelta[d.su] = leerNum(t.value); pintarHerramienta(); }
  else if (d.fl && t.matches('input')) { V.fluidos[d.fl] = leerNum(t.value); pintarHerramienta(); }
  else if (d.an && t.matches('input')) { V.anestesia[d.an] = leerNum(t.value); pintarHerramienta(); }
  else if (d.conv) { const c = CONVERSIONES[V.conv]; const v = leerNum(t.value); $(d.conv === 'ida' ? '#cv-b' : '#cv-a').value = Number.isNaN(v) ? '' : num(c[d.conv](v), 2); }
  else if (t.id === 'global') {
    const q = sinTildes(t.value); const caja = $('#hallazgos'); caja.hidden = !q; if (!q) return;
    const ps = pacientesOrden().filter((p) => sinTildes(p.nombre + ' ' + dueno(p).nombre).includes(q)).slice(0, 5).map((p) => `<a href="#/pacientes/${p.id}"><b class="fuerte">${h(p.nombre)}</b> · ${h(dueno(p).nombre)}</a>`);
    const xs = puede('inventario') ? todos('productos').filter((p) => sinTildes(p.nombre).includes(q)).slice(0, 4).map((p) => `<a href="#/inventario" data-producto="${h(p.nombre)}">${h(p.nombre)}</a>`) : [];
    caja.innerHTML = [...ps, ...xs].join('') || '<p class="suave">Sin resultados.</p>';
  }
});
document.addEventListener('click', (ev) => { const a = ev.target.closest('[data-producto]'); if (a) { V.qInv = a.dataset.producto; V.filtroInv = 'todos'; if (ruta().m === 'inventario') { ev.preventDefault(); dibujar(); } } }, true);
document.addEventListener('change', (ev) => {
  const t = ev.target; const d = t.dataset;
  if (d.dosis === 'productoId') { elegirFarmaco(t.value, uno('pacientes', V.borrador.pacienteId)); dibujar(); }
  else if (d.metodo) { V.metodo = d.metodo; V.proceso = null; dibujar(); }
  else if (d.prueba !== undefined) V.prueba = t.value;
  else if (d.origen !== undefined) { V.origen = t.value; dibujar(); }
  else if (d.nuevoDueno !== undefined) $('#dueno-nuevo').hidden = t.value !== 'nuevo';
  else if (d.nuevoProd !== undefined) $('#prod-nuevo').hidden = t.value !== 'nuevo';
  else if (t.name === 'farmacoId') { const f = farmacoPorId(t.value); const x = t.form; if (f) { x.nombre.value = `${f.nombre} ${num(f.conc)} mg/mL`; x.conc.value = num(f.conc); if (x.contenido.value === '1') x.contenido.value = '20'; } }
  else if (d.su && t.matches('select')) { V.suelta[d.su] = t.value; if (d.su === 'farmaco') { const f = farmacoPorId(t.value); V.suelta.dosis = f.dosis; V.suelta.conc = f.conc; } else if (t.value) V.suelta.peso = uno('pacientes', t.value).pesoKg; dibujar(); }
  else if (d.fl && t.matches('select')) {
    const f = V.fluidos; f[d.fl] = d.fl === 'goteo' ? Number(t.value) : t.value;
    if (d.fl === 'pacienteId' && t.value) { const p = uno('pacientes', t.value); f.peso = p.pesoKg; f.especie = p.especie; }
    if (['pacienteId', 'especie', 'etapa'].includes(d.fl)) f.tasa = TASAS_MANTENIMIENTO[f.especie][f.etapa];
    dibujar();
  } else if (d.an && t.matches('select')) { V.anestesia[d.an] = t.value; if (d.an === 'pacienteId' && t.value) V.anestesia.peso = uno('pacientes', t.value).pesoKg; dibujar(); }
  else if (d.usa) { V.anestesia.usa[d.usa] = t.checked; }
  else if (d.restaurar !== undefined && t.files[0]) {
    const archivo = t.files[0];
    archivo.text().then((texto) => {
      let r; try { r = JSON.parse(texto); } catch { r = null; }
      const tablas = TABLAS.filter((x) => x !== 'usuarios');
      const valido = r && r.sistema === 'VetCalc Hospital' && r.version === 1 && r.datos && tablas.every((x) => Array.isArray(r.datos[x]) && r.datos[x].every((y) => y && typeof y.id === 'string')) && r.datos.config.some((x) => x.id === 'clinica');
      if (!valido) { avisar('El archivo no es un respaldo de VetCalc Hospital.', true); return; }
      confirmar('Restaurar respaldo', `Se reemplazarán los datos actuales por los del respaldo del ${fechaCorta(diaDe(new Date(r.fecha)))}.`, 'Restaurar', async () => { await DB.guardar(tablas.flatMap((x) => r.datos[x].map((v) => ({ t: x, v }))), tablas); V.borrador = null; avisar('Respaldo restaurado.'); });
    });
    t.value = '';
  }
});
ventana.addEventListener('close', () => { ventana.innerHTML = ''; if (pendiente) dibujar(); });
window.addEventListener('hashchange', () => { if (reloj) guardarBorrador().catch((e) => avisar(explicar(e), true)); dibujar(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && reloj) guardarBorrador().catch(() => {}); });
// Los minutos de espera avanzan solos en la agenda y el panel
setInterval(() => { if (yo && !document.hidden && !escribiendo() && ['inicio', 'agenda'].includes(ruta().m)) dibujar(); }, 30000);

// ---------- Arranque ----------
(async () => {
  const s = sesion.leer();
  if (s) {
    try { await entrarClinica(s.clinica); const u = uno('usuarios', s.usuario); if (u && u.activo) yo = u; } catch (e) { console.error(e); }
  }
  dibujar();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
