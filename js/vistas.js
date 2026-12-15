// Pantallas. Cada vista devuelve título, subtítulo y HTML a partir de los datos en memoria

// Lo que la persona tiene elegido en pantalla y no se guarda en la base
const V = { dia: hoy(), filtroCita: 'todas', verDuenos: false, q: '', filtroInv: 'todos', qInv: '', metodo: 'Tarjeta de prueba', prueba: 'aprobada', rep: 'tiempos', origen: 'todos', borrador: null, dosis: {}, proceso: null, fluidos: {}, anestesia: {}, conv: 'peso', ajuste: 'clinica' };

const IMAGEN = { canine: 'perro', feline: 'gato', bovine: 'vaca', porcine: 'cerdo', rabbit: 'conejo', avian: 'canario' };
const avatar = (especie, cls = '') => (IMAGEN[especie] ? `<img class="avatar ${cls}" src="img/${IMAGEN[especie]}.webp" alt="">` : `<span class="avatar ${cls}">${icono('huella')}</span>`);
const chip = (texto, color) => `<span class="chip ${color}">${h(texto)}</span>`;
const chipCita = (c) => chip(...ESTADOS_CITA[c.estado]);
const filtros = (accion, lista, actual) => `<div class="filtros">${lista.map(([v, t]) => `<button data-a="${accion}" data-v="${v}" aria-pressed="${v === actual}">${t}</button>`).join('')}</div>`;
const vacio = (ic, texto, boton = '') => `<div class="vacio">${icono(ic)}<p>${texto}</p>${boton}</div>`;
const campo = (texto, control) => `<label class="campo">${texto}${control}</label>`;
const opciones = (lista, actual) => lista.map(([v, t]) => `<option value="${h(v)}" ${String(v) === String(actual ?? '') ? 'selected' : ''}>${h(t)}</option>`).join('');
const decimal = (n) => (n === null || n === undefined || Number.isNaN(n) ? '' : num(n, 3));
const AVISO_CLINICO = `<div class="nota">${icono('alerta')}<span>Los resultados son orientativos y deben ser verificados por un profesional clínico autorizado antes de su aplicación.</span></div>`;
const MODULOS = [['inicio', 'Inicio', 'inicio'], ['agenda', 'Agenda', 'agenda', 'Citas y recordatorios', 'bn'], ['pacientes', 'Pacientes', 'usuario', 'Fichas y propietarios', 'bn'], ['consulta', 'Consulta', 'consulta', 'Historia clínica SOAP', 'bc'],
  ['inventario', 'Inventario', 'caja3d', 'Lotes y vencimientos', 'bc'], ['caja', 'Caja', 'cartera', 'Cobros y comprobantes', 'br'], ['reportes', 'Reportes', 'barras', 'Tiempos e indicadores', 'br']];
const HERRAMIENTAS = [['dosis', 'Dosis', 'pastilla'], ['fluidos', 'Fluidos', 'gota'], ['anestesia', 'Anestesia', 'viento'], ['convertir', 'Convertir', 'cambio']];

const Vistas = {};

// ---------- Ingreso ----------
Vistas.ingreso = () => `<div class="ingreso">
  <section class="portada"><div class="marca">${icono('huella')} VetCalc Hospital</div><p>Agenda, historia clínica, inventario y caja de la clínica veterinaria en un solo sistema.</p><img src="img/perro.webp" alt=""></section>
  <section class="acceso decorado"><div class="ficha">
    <form class="tarjeta" data-f="ingresar">
      <div class="cabeza"><div class="redondo">${icono('huella')}</div><h1>VetCalc <span class="cel">Hospital</span></h1><p class="suave">Inicia sesión para continuar</p></div>
      ${campo('Clínica', `<select name="clinica">${opciones(CLINICAS.map((c) => [c.id, c.nombre]), localStorageLeer('clinica'))}</select>`)}
      ${campo('Email', '<input name="email" type="email" autocomplete="username" placeholder="veterinario@ejemplo.com" required>')}
      ${campo('Contraseña', '<input name="clave" type="password" autocomplete="current-password" placeholder="••••••••" required>')}
      <p class="error" role="alert"></p>
      <button class="boton b-nar ancho">Ingresar</button>
      <button type="button" class="enlace" style="text-align:center" data-a="olvido">¿Olvidaste tu contraseña? Pide un nuevo acceso al administrador</button>
      <p class="perfiles">Perfiles de acceso de prueba<br><button type="button" data-a="perfil" data-v="admin">Administrador</button> · <button type="button" data-a="perfil" data-v="veterinario">Veterinario</button> · <button type="button" data-a="perfil" data-v="recepcion">Recepción</button></p>
    </form></div></section></div>`;

// ---------- Inicio ----------
Vistas.inicio = () => {
  const citas = citasDe(hoy()).filter((c) => c.estado !== 'cancelada');
  const sala = citas.filter((c) => EN_CLINICA.includes(c.estado)).length;
  const al = alertas();
  const caja = todos('cobros').filter((b) => b.dia === hoy()).reduce((s, b) => s + centavos(b.total), 0) / 100;
  const t = todos('tiempos').filter((x) => x.dia === hoy() && !x.perdida);
  const media = (k) => num(promedio(t.map((x) => x[k])), 0);
  const inv = puede('inventario');
  const ver = [...citas.filter((c) => EN_CLINICA.includes(c.estado)), ...citas.filter((c) => c.estado === 'agendada'), ...citas.filter((c) => c.estado === 'finalizada')].slice(0, 6).sort((a, b) => a.hora.localeCompare(b.hora));
  const cifra = (borde, color, texto, valor) => `<div class="tarjeta dato ${borde}"><span>${texto}</span><b class="${color} num">${valor}</b></div>`;
  return {
    titulo: 'Panel principal', sub: fechaLarga(hoy()), sinTitulo: true,
    html: `<section class="saludo"><h2>Te damos la bienvenida, ${h(yo.nombre)}</h2><p>Panel clínico · ${citas.length === 1 ? 'Hoy hay 1 cita agendada' : `Hoy hay ${citas.length} citas agendadas`}</p><img src="img/perro.webp" alt=""></section>
    <div class="rejilla r4 cifras" style="margin-bottom:13px">
      ${cifra('bn', 'nar', 'Citas de hoy', citas.length)}${cifra('bc', 'cel', 'Pacientes en clínica', sala)}
      ${inv ? cifra('br', 'cor', 'Con stock bajo', al.bajos.length) : cifra('br', 'cor', 'Por cobrar', citas.filter((c) => c.estado === 'por_cobrar').length)}
      ${puede('caja') ? cifra('br', '', 'Caja del día', dinero(caja)) : cifra('br', '', 'En sala de espera', citas.filter((c) => c.estado === 'en_sala').length)}
    </div>
    <div class="modulos" style="margin-bottom:14px">${MODULOS.slice(1).filter(([m]) => puede(m)).map(([m, n, i, d, b]) => `<a class="tarjeta ${b}" href="#/${m}"><span class="cuadro">${icono(i)}</span><b>${n}</b><small>${d}</small></a>`).join('')}</div>
    <div class="dual d-ag">
      <section class="tarjeta inicio-det"><div class="fila entre" style="margin-bottom:8px"><h2>Agenda de hoy</h2><a class="enlace nar" href="#/agenda">VER AGENDA</a></div>
        ${ver.length ? `<div class="lineas">${ver.map((c) => { const p = uno('pacientes', c.pacienteId); return `<a class="fila" href="#/agenda/${c.id}" style="border-top:1px solid #ECEEE9"><b class="num" style="width:44px;font:600 13.5px Inter">${c.hora}</b>${avatar(p.especie)}<span class="crece"><b style="font:600 13.5px Inter;display:block">${h(p.nombre)}</b>${h(c.motivo)}</span>${chipCita(c)}</a>`; }).join('')}</div>`
    : vacio('agenda', 'No hay citas para hoy.', DB.clinica === 'demo' ? '<button class="boton b-lin" data-a="jornada">Cargar citas de ejemplo para hoy</button>' : '<a class="boton b-lin" href="#/agenda">Ir a la agenda</a>')}</section>
      <div class="pila">
        ${inv ? `<section class="tarjeta"><h2 style="margin-bottom:6px">Alertas de inventario</h2>${al.lista.length ? `<div class="lineas">${al.lista.slice(0, 5).map((a) => `<a class="fila entre" href="#/inventario"><span class="fuerte">${h(a.p.nombre)}</span>${chip(a.texto, a.tipo === 'vence' ? 'amarillo' : 'rojo')}</a>`).join('')}</div>` : '<p class="suave">Sin alertas por ahora.</p>'}</section>` : ''}
        <section class="tarjeta bc"><h2>Tiempo promedio en la clínica hoy</h2>${t.length ? `<b class="grande cel" style="font-size:25px;display:block;margin:5px 0 3px">${media('total')} min</b><p>Espera en sala ${media('espera')} min · Consulta ${media('consulta')} min</p>` : '<p class="suave">Se calcula cuando un paciente completa su recorrido.</p>'}</section>
        ${puede('herramientas') ? `<section class="tarjeta"><h2>Herramientas clínicas</h2><div class="herr">${HERRAMIENTAS.map(([r, n, i]) => `<a href="#/herramientas/${r}">${icono(i)}${n}</a>`).join('')}</div></section>` : ''}
      </div></div>`,
  };
};

// ---------- Agenda ----------
function accionCita(c) {
  const b = (a, t, cls = 'b-nar') => `<button class="boton ${cls} crece" data-a="${a}" data-v="${c.id}">${t}</button>`;
  if (c.estado === 'agendada') return (c.dia === hoy() && yo.rol !== 'vet' ? b('llegada', 'Registrar llegada') : '');
  if (c.estado === 'recepcion') return yo.rol !== 'vet' ? b('registro', 'Completar registro') : '';
  if (c.estado === 'en_sala') return puede('consulta') ? b('iniciar', 'Iniciar consulta') : '';
  if (c.estado === 'en_consulta') return puede('consulta') ? `<a class="boton b-nar crece" href="#/consulta/${consultaDeCita(c.id).id}">Abrir consulta</a>` : '';
  if (c.estado === 'por_cobrar') return puede('caja') ? `<a class="boton b-nar crece" href="#/caja/${cuentaDeCita(c.id).id}">Ir a cobro</a>` : '';
  if (c.estado === 'pagada') return yo.rol !== 'vet' ? b('salida', 'Registrar salida') : '';
  return '';
}
const ESPERANDO = { recepcion: 'Recepción está completando el registro.', en_sala: 'Esperando que el veterinario inicie la consulta.', en_consulta: 'El paciente está con el veterinario.', por_cobrar: 'Pendiente de cobro en recepción.', pagada: 'Pendiente de registrar la salida.' };

Vistas.agenda = (id) => {
  const elegida = id && uno('citas', id);
  if (elegida) V.dia = elegida.dia;
  const lunes = sumarDias(V.dia, -((new Date(V.dia + 'T12:00:00').getDay() + 6) % 7));
  const delDia = citasDe(V.dia);
  const grupo = { todas: () => true, agendada: (c) => c.estado === 'agendada', en_sala: (c) => ['recepcion', 'en_sala'].includes(c.estado), en_consulta: (c) => c.estado === 'en_consulta', caja: (c) => ['por_cobrar', 'pagada'].includes(c.estado), finalizada: (c) => ['finalizada', 'perdida', 'cancelada'].includes(c.estado) };
  const lista = delDia.filter(grupo[V.filtroCita]);
  const sel = elegida || delDia.find((c) => c.estado === 'en_consulta') || delDia.find((c) => EN_CLINICA.includes(c.estado)) || delDia[0];
  const lado = (c) => {
    const m = c.marcas;
    if (c.estado === 'finalizada') return 'Salida ' + horaDe(m.salida);
    if (c.estado === 'en_consulta') return 'Inicio ' + horaDe(m.inicio);
    if (c.estado === 'en_sala') return `Espera ${minutosEntre(m.registro, ahora())} min`;
    if (c.estado === 'recepcion') return yo.rol !== 'vet' ? `<button class="enlace" data-a="registro" data-v="${c.id}">Completar registro</button>` : 'Llegó ' + horaDe(m.llegada);
    if (c.estado === 'agendada' && c.dia === hoy() && yo.rol !== 'vet') return `<button class="enlace" data-a="llegada" data-v="${c.id}">Registrar llegada</button>`;
    if (c.estado === 'por_cobrar') return 'Fin ' + horaDe(m.fin);
    if (c.estado === 'pagada') return 'Pago ' + horaDe(m.cobro);
    return '';
  };
  const detalle = (c) => {
    const p = uno('pacientes', c.pacienteId);
    const t = tramosCita(c.marcas);
    const accion = accionCita(c);
    const total = t.total ?? minutosEntre(c.marcas.llegada, ahora());
    const actual = PASOS.findIndex(([k]) => !c.marcas[k]);
    const cerrada = ['perdida', 'cancelada'].includes(c.estado);
    const sol = diaDe(new Date(c.solicitada));
    const acceso = diasEntre(sol, c.dia);
    return `<section class="tarjeta"><div class="fila">${avatar(p.especie, 'g')}<span class="crece"><h2>${h(p.nombre)}</h2><span class="chico">${especieTexto(p)} · ${h(p.raza)} · ${h(dueno(p).nombre)}</span><span class="chico suave" style="display:block">Cita de las ${c.hora} · ${h(c.motivo)}</span></span>${total !== null && !cerrada ? `<span class="der"><b class="grande cel" style="white-space:nowrap">${total} min</b><span class="chico" style="display:block">${c.marcas.salida ? 'Tiempo total' : 'En la clínica'}</span></span>` : chipCita(c)}</div>
      ${cerrada ? '' : `<div style="margin:10px 0">${PASOS.map(([k, n, d, tramo], i) => `<div class="paso ${c.marcas[k] ? '' : 'falta'} ${i === actual && c.marcas.llegada ? 'actual' : ''}"><span class="punto">${c.marcas[k] ? icono('check') : ''}</span><span>${n}<small>${d}</small></span><span class="fin"><span class="num">${c.marcas[k] ? horaDe(c.marcas[k]) : i === actual && c.marcas.llegada ? 'En curso' : ''}</span>${c.marcas[k] ? (tramo ? chip(t[tramo] + ' min', 'celeste') : chip('Inicio', 'gris')) : '<span></span>'}</span></div>`).join('')}</div>`}
      <div class="nota" style="display:block;margin:10px 0"><b class="chico" style="color:var(--coral-osc)">Tiempo de acceso</b><br>${c.sinCita ? 'Paciente atendido sin cita previa.' : `Cita solicitada el ${fechaCorta(sol)} a las ${horaDe(c.solicitada)}, ${acceso === 0 ? 'para el mismo día' : acceso === 1 ? 'para el día siguiente' : `con ${acceso} días de espera`}.`}</div>
      <div class="fila envuelve"><a class="boton b-lin crece" href="#/pacientes/${p.id}">Ver historia</a>${accion}</div>
      ${!accion && ESPERANDO[c.estado] ? `<p class="suave" style="margin-top:10px">${ESPERANDO[c.estado]}</p>` : ''}
      ${c.estado === 'agendada' ? `<div class="fila entre" style="margin-top:13px"><button class="enlace" data-a="cita" data-v="${c.id}">Reprogramar</button>${c.dia <= hoy() ? `<button class="enlace" data-a="cerrar-cita" data-v="${c.id}" data-e="perdida">No asistió</button>` : ''}<button class="enlace" data-a="cerrar-cita" data-v="${c.id}" data-e="cancelada">Cancelar cita</button></div>` : ''}</section>`;
  };
  return {
    titulo: 'Agenda de citas', tituloMovil: elegida ? 'Recorrido del paciente' : 'Agenda', volver: elegida && ['#/agenda', 'Agenda'],
    sub: `${fechaLarga(V.dia)} · ${delDia.length} ${delDia.length === 1 ? 'cita' : 'citas'}`,
    html: `<div class="dual d-ag ${elegida ? 'con-detalle' : 'sin-detalle'}"><div>
      <div class="fila entre" style="margin-bottom:8px"><button class="enlace" data-a="semana" data-v="-7">Semana anterior</button>${V.dia !== hoy() ? '<button class="enlace" data-a="dia-hoy">Ir a hoy</button>' : ''}<button class="enlace" data-a="semana" data-v="7">Semana siguiente</button></div>
      <div class="semana">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const d = sumarDias(lunes, i); return `<button data-a="dia" data-v="${d}" aria-pressed="${d === V.dia}" aria-label="${fechaLarga(d)}">${DIAS[(i + 1) % 7].slice(0, 3)}<b>${Number(d.slice(8))}</b></button>`; }).join('')}</div>
      <div class="fila entre f-agenda" style="margin-bottom:12px"><div class="crece">${filtros('filtro-cita', [['todas', 'Todas'], ['agendada', 'Agendada'], ['en_sala', 'En sala'], ['en_consulta', 'En consulta'], ['caja', 'En caja'], ['finalizada', 'Cerradas']], V.filtroCita)}</div><button class="boton b-nar flota" data-a="cita" aria-label="Nueva cita">${icono('mas')} Nueva cita</button></div>
      <div class="pila" style="gap:8px">${lista.map((c) => { const p = uno('pacientes', c.pacienteId); return `<article class="tarjeta bn cita ${sel && sel.id === c.id ? 'sel' : ''}"><span class="hora num">${c.hora}</span>${avatar(p.especie)}<span><a class="tapa" href="#/agenda/${c.id}"><b>${h(p.nombre)}</b></a> <span class="meta"><span class="sep">· </span>${especieTexto(p)} · ${h(p.raza)} · ${h(dueno(p).nombre)}</span><span class="motivo">${h(c.motivo)}</span></span><span class="lado">${chipCita(c)}<span>${lado(c)}</span></span></article>`; }).join('')
      || `<div class="tarjeta">${vacio('agenda', delDia.length ? 'No hay citas con este filtro.' : 'No hay citas para este día.', !delDia.length && V.dia === hoy() && DB.clinica === 'demo' ? '<button class="boton b-lin" data-a="jornada">Cargar citas de ejemplo para hoy</button>' : '')}</div>`}</div></div>
      <div>${sel ? detalle(sel) : ''}</div></div>`,
  };
};

// ---------- Pacientes ----------
Vistas.pacientes = (id) => {
  const elegido = id && uno('pacientes', id);
  const q = sinTildes(V.q);
  const lista = pacientesOrden().filter((p) => !q || sinTildes([p.nombre, p.raza, dueno(p).nombre, p.microchip].join(' ')).includes(q));
  const duenos = todos('propietarios').filter((o) => !q || sinTildes([o.nombre, o.telefono, o.email, o.cedula].join(' ')).includes(q)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const activos = todos('pacientes').filter((p) => p.estado !== 'Dado de alta').length;
  const cirugia = todos('pacientes').filter((p) => p.estado === 'En cirugía').length;
  const enClinica = new Set(citasDe(hoy()).filter((c) => EN_CLINICA.includes(c.estado)).map((c) => c.pacienteId));
  const sel = elegido || lista.find((p) => enClinica.has(p.id)) || lista[0];
  const ficha = (p) => {
    const o = dueno(p);
    const ks = todos('consultas').filter((k) => k.pacienteId === p.id).sort((a, b) => b.inicio.localeCompare(a.inicio));
    const vac = p.vacuna && `${p.vacuna.nombre} · ${fechaCorta(p.vacuna.dia)}`;
    return `<div class="pila" style="gap:10px"><section class="tarjeta bn fila">${avatar(p.especie, 'g')}<span class="crece"><h2 style="font-size:19px">${h(p.nombre)}</h2><span class="chico">${especieTexto(p)} · ${h(p.raza)} · ${mesesDe(p)} meses</span><span class="chico" style="display:block">Peso ${num(p.pesoKg)} kg${p.microchip ? ' · Microchip ' + h(p.microchip) : ''}</span></span><span class="der">${chip(p.estado, ESTADOS_PACIENTE[p.estado])}<br><button class="enlace" style="margin-top:8px" data-a="paciente" data-v="${p.id}">Editar</button></span></section>
      <section class="tarjeta bc"><div class="fila entre"><span class="enlace" style="text-decoration:none">PROPIETARIO</span>${o.id ? `<button class="enlace" data-a="dueno" data-v="${o.id}">Editar</button>` : ''}</div><h2 style="margin:3px 0">${h(o.nombre)}</h2><p class="suave">${h([o.telefono, o.email].filter(Boolean).join(' · ')) || 'Sin datos de contacto'}</p>
        ${o.consentimiento ? `<p class="fila chico" style="color:var(--verde);gap:6px;margin-top:4px">${icono('escudo')}<b class="fuerte">Consentimiento de datos registrado el ${fechaCorta(o.consentimiento.fecha)}</b></p>` : `<p class="fila chico" style="color:var(--coral-osc);gap:6px;margin-top:4px">${icono('alerta')}<b class="fuerte">Falta registrar el consentimiento de datos</b></p>`}</section>
      <div class="rejilla r2"><div class="tarjeta dato mini"><span>Alergias</span><b ${p.alergias ? 'style="color:var(--coral-osc)"' : ''}>${h(p.alergias || 'Ninguna conocida')}</b></div><div class="tarjeta dato mini"><span>Próxima vacuna</span><b>${h(vac || 'Sin programar')}</b></div></div>
      <h2 style="margin-top:4px">Historial de consultas</h2>
      ${ks.map((k) => { const cont = `<span class="crece"><b class="fuerte">${h(k.motivo)}</b><span class="chico" style="display:block">${fechaCorta(diaDe(new Date(k.inicio)))} · ${h(k.vet)}</span></span>${k.estado === 'borrador' ? chip('En curso', 'rojo') : chip('Finalizada', 'gris')}`; return puede('consulta') ? `<a class="tarjeta fila" href="#/consulta/${k.id}">${cont}</a>` : `<div class="tarjeta fila">${cont}</div>`; }).join('') || '<p class="tarjeta suave">Todavía no tiene consultas.</p>'}
      <div class="fila">${puede('consulta') ? `<button class="boton b-nar crece" data-a="consulta-directa" data-v="${p.id}">Nueva consulta</button>` : ''}<button class="boton b-lin crece" data-a="cita" data-p="${p.id}">Agendar cita</button></div></div>`;
  };
  return {
    titulo: 'Pacientes y propietarios', tituloMovil: elegido ? '' : 'Pacientes', sub: 'Ficha clínica y datos del propietario', volver: elegido && ['#/pacientes', 'Pacientes'],
    html: `<div class="dual d-pa ${elegido ? 'con-detalle' : 'sin-detalle'}"><div class="pila">
      <div class="fila"><div class="con-lupa crece">${icono('buscar')}<input type="search" data-i="q" value="${h(V.q)}" placeholder="Buscar pacientes, raza o propietario" aria-label="Buscar pacientes, raza o propietario"></div><button class="boton b-nar flota" data-a="paciente" aria-label="Nuevo paciente">${icono('mas')} Nuevo paciente</button></div>
      <div class="fila entre envuelve">${filtros('ver-duenos', [['', 'Pacientes'], ['1', 'Propietarios']], V.verDuenos ? '1' : '')}<span class="fila chico"><span class="pildora">Casos activos <b class="nar" style="font-size:15px">${activos}</b></span><span class="pildora">En cirugía <b class="cel" style="font-size:15px">${cirugia}</b></span></span></div>
      <section class="${V.verDuenos ? 'tarjeta' : 'tarjeta suelta-m'}" id="lista-pac">${V.verDuenos
    ? duenos.map((o) => `<div class="fila entre" style="border-top:1px solid #ECEEE9;padding:10px 2px"><span class="crece"><b class="fuerte">${h(o.nombre)}</b><span class="chico suave" style="display:block">${h([o.telefono, o.email].filter(Boolean).join(' · '))}</span><span class="chico">${todos('pacientes').filter((p) => p.propietarioId === o.id).map((p) => h(p.nombre)).join(', ')}</span></span>${o.consentimiento ? chip('Con consentimiento', 'verde') : chip('Sin consentimiento', 'rojo')}<button class="enlace" data-a="dueno" data-v="${o.id}">Editar</button></div>`).join('') || vacio('usuario', 'No hay propietarios que mostrar.')
    : lista.length ? `<table class="tabla apilada"><thead><tr><th>Paciente</th><th>Raza</th><th>Peso</th><th>Propietario</th><th>Estado</th></tr></thead><tbody>${lista.map((p) => `<tr data-ir="#/pacientes/${p.id}" class="${sel && sel.id === p.id ? 'sel' : ''}"><td><a class="fila" href="#/pacientes/${p.id}">${avatar(p.especie)}${h(p.nombre)}</a></td><td>${h(p.raza)}</td><td class="num">${num(p.pesoKg, 1, 1)} kg</td><td data-r="Propietario:">${h(dueno(p).nombre)}</td><td class="arriba">${chip(p.estado, ESTADOS_PACIENTE[p.estado])}</td></tr>`).join('')}</tbody></table>`
      : vacio('usuario', V.q ? 'Ningún paciente coincide con la búsqueda.' : 'Todavía no hay pacientes registrados.', V.q ? '' : '<button class="boton b-nar" data-a="paciente">Registrar el primero</button>')}</section></div>
      <div>${sel ? ficha(sel) : ''}</div></div>`,
  };
};

// ---------- Consulta ----------
Vistas.consulta = (id) => {
  const k0 = id && uno('consultas', id);
  if (!k0) {
    const curso = todos('consultas').filter((k) => k.estado === 'borrador');
    const sala = citasDe(hoy()).filter((c) => c.estado === 'en_sala');
    const hechas = todos('consultas').filter((k) => k.estado === 'finalizada').sort((a, b) => b.inicio.localeCompare(a.inicio)).slice(0, 8);
    const fila = (p, motivo, der, href) => `<${href ? `a href="${href}"` : 'div'} class="tarjeta bc fila">${avatar(p.especie)}<span class="crece"><b class="fuerte">${h(p.nombre)}</b><span style="display:block">${h(motivo)}</span></span>${der}</${href ? 'a' : 'div'}>`;
    return { titulo: 'Consulta con historia clínica', tituloMovil: 'Consulta', sub: 'Pacientes en consulta y en sala de espera', html: `<div class="rejilla r2 apila"><div class="pila"><h2>En consulta</h2>${curso.map((k) => fila(uno('pacientes', k.pacienteId), k.motivo, chip('En consulta · ' + horaDe(k.inicio), 'rojo'), '#/consulta/' + k.id)).join('') || '<p class="tarjeta suave">No hay consultas abiertas.</p>'}
      <h2>En sala de espera</h2>${sala.map((c) => fila(uno('pacientes', c.pacienteId), `${c.motivo} · espera ${minutosEntre(c.marcas.registro, ahora())} min`, `<button class="boton b-nar" data-a="iniciar" data-v="${c.id}">Iniciar</button>`)).join('') || '<p class="tarjeta suave">No hay pacientes esperando.</p>'}</div>
      <div class="pila"><h2>Últimas consultas finalizadas</h2>${hechas.map((k) => fila(uno('pacientes', k.pacienteId), `${k.motivo} · ${fechaCorta(diaDe(new Date(k.inicio)))}`, chip('Finalizada', 'gris'), '#/consulta/' + k.id)).join('') || '<p class="tarjeta suave">Todavía no hay consultas finalizadas.</p>'}</div></div>` };
  }
  const abierta = k0.estado === 'borrador';
  if (abierta && (!V.borrador || V.borrador.id !== id)) { V.borrador = copia(k0); V.dosis = {}; }
  const k = abierta ? V.borrador : k0;
  const p = uno('pacientes', k.pacienteId);
  const q = todos('cuentas').find((x) => x.consultaId === id);
  const signo = (n, t, u, color, borde) => `<label class="tarjeta dato signo ${borde}"><span>${t}</span><span class="fila ${color}">${abierta ? `<input inputmode="decimal" data-signo="${n}" value="${decimal(k.signos[n])}" placeholder="0" size="4" aria-label="${t} en ${u}">` : `<b style="font-size:21px">${decimal(k.signos[n]) || 'Sin dato'}</b>`}<span>${u}</span></span></label>`;
  const soap = (n, letra, t, color, ayuda) => `<div class="tarjeta soap"><span class="letra" style="background:${color}">${letra}</span><div><label for="soap-${n}">${t}</label>${abierta ? `<textarea id="soap-${n}" data-soap="${n}" rows="1" placeholder="${ayuda}">${h(k[n])}</textarea>` : `<p>${h(k[n]) || 'Sin registro'}</p>`}</div></div>`;
  const productos = todos('productos').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const dosif = productos.filter(esDosificable);
  if (abierta && !V.dosis.productoId && dosif.length) elegirFarmaco((dosif.find((x) => x.id === 'metro') || dosif[0]).id, p);
  const d = V.dosis;
  return {
    titulo: 'Consulta con historia clínica', tituloMovil: 'Consulta', sub: `Formato SOAP · ${h(p.nombre)}`, volver: ['#/consulta', 'Consultas'],
    html: `<div class="dual d-co"><div class="pila" style="gap:10px">
      <div class="tarjeta fila entre"><span><b>${h(p.nombre)}</b> · ${especieTexto(p)} · ${num(p.pesoKg)} kg · Propietario: ${h(dueno(p).nombre)}</span>${abierta ? chip('En consulta · ' + horaDe(k.inicio), 'rojo') : chip('Finalizada · ' + fechaCorta(diaDe(new Date(k.inicio))), 'gris')}</div>
      ${p.alergias ? `<div class="nota">${icono('alerta')}<span><b>Alergias registradas:</b> ${h(p.alergias)}</span></div>` : ''}
      <div class="rejilla r4 signos" style="gap:10px">${signo('temp', 'Temperatura', '°C', 'nar', 'bn')}${signo('fc', 'Frec. cardíaca', 'lpm', 'cel', 'bc')}${signo('fr', 'Frec. respiratoria', 'rpm', 'cel', 'bc')}${signo('peso', 'Peso', 'kg', 'cor', 'br')}</div>
      ${soap('s', 'S', 'Subjetivo', 'var(--naranja)', 'Lo que cuenta el propietario')}${soap('o', 'O', 'Objetivo', 'var(--celeste)', 'Hallazgos del examen físico')}${soap('a', 'A', 'Evaluación', 'var(--coral)', 'Diagnóstico o sospecha')}${soap('p', 'P', 'Plan', 'var(--celeste-osc)', 'Tratamiento, indicaciones y control')}
      ${k0.tratamientos.map((t) => `<div class="tarjeta bc fila entre"><span><b class="fuerte">${h(t.nombre)}</b><br>${h(t.detalle)}</span>${chip(t.enCuenta ? 'En cuenta' : 'Registrado', t.enCuenta ? 'verde' : 'gris')}</div>`).join('')}
      ${k0.notas.map((n) => `<div class="nota info" style="display:block"><b>Nota de ${h(n.por)}</b> · ${fechaCorta(diaDe(new Date(n.fecha)))} ${horaDe(n.fecha)}<br>${h(n.texto)}</div>`).join('')}
      <div class="fila">${abierta ? `<button class="boton b-nar crece" data-a="finalizar" data-v="${id}">Finalizar consulta</button><button class="boton b-lin crece" data-a="guardar-borrador">Guardar borrador</button>` : `<button class="boton b-lin crece" data-a="nota" data-v="${id}">Agregar nota</button>${q && q.estado === 'abierta' && puede('caja') ? `<a class="boton b-nar crece" href="#/caja/${q.id}">Ir a cobro</a>` : ''}`}</div>
      ${abierta ? '<p class="chico suave" id="guardado">Los cambios se guardan solos en este navegador.</p>' : '<p class="chico suave">Una consulta finalizada no se modifica. Si falta algo se agrega como nota con fecha y autor.</p>'}</div>
    <div class="pila">${abierta ? `<section class="tarjeta pila"><div class="fila"><span class="osc">${icono('pastilla')}</span><h2>Calculadora de dosis</h2></div>
        ${dosif.length ? `${campo('Fármaco del inventario', `<select data-dosis="productoId">${opciones(dosif.map((x) => [x.id, x.nombre]), d.productoId)}</select>`)}
        <div class="fila entre chico suave" id="dosis-lote"></div>
        <div class="rejilla r3" style="gap:8px">${campo('Peso (kg)', `<input inputmode="decimal" data-dosis="peso" value="${decimal(d.peso)}">`)}${campo('Dosis (mg/kg)', `<input inputmode="decimal" data-dosis="dosis" value="${decimal(d.dosis)}" placeholder="0">`)}${campo('Conc. (mg/mL)', `<input value="${decimal(d.conc)}" readonly>`)}</div>
        <div id="dosis-res" aria-live="polite" class="pila"></div>
        <button class="boton b-cel ancho" data-a="agregar-dosis" data-v="${id}">Agregar a la consulta</button>
        <p class="chico suave">Resultado orientativo. Debe verificarlo un profesional clínico autorizado antes de aplicarlo.</p>` : vacio('caja3d', 'No hay fármacos en el inventario.', puede('inventario') && yo.rol === 'admin' ? '<a class="boton b-lin" href="#/inventario">Ir al inventario</a>' : '')}</section>` : ''}
      ${q ? `<section class="tarjeta bn"><div class="fila entre"><h2>Cuenta de la consulta</h2>${q.estado === 'pagada' ? chip('Pagada', 'verde') : chip('Se actualiza sola', 'celeste')}</div><div class="lineas" style="margin-top:6px">${q.items.map((i) => `<div class="fila entre"><span class="crece">${h(i.desc)}</span><b class="num">${dinero(i.precio)}</b>${abierta ? `<button class="quitar" data-a="quitar-item" data-v="${id}" data-i="${i.id}" aria-label="Quitar ${h(i.desc)}">${icono('cerrar')}</button>` : ''}</div>`).join('')}<div class="fila entre total"><b class="fuerte">Total</b><b class="num">${dinero(totalesCuenta(q.items, CFG().ivaPct).total)}</b></div></div>
        ${abierta ? `<form class="fila" data-f="agregar-item" data-v="${id}" style="margin-top:10px;align-items:flex-end"><span class="crece">${campo('Agregar servicio o insumo', `<select name="ref"><optgroup label="Servicios">${opciones(todos('servicios').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((s) => ['s:' + s.id, `${s.nombre} · ${dinero(s.precio)}`]))}</optgroup><optgroup label="Insumos">${opciones(productos.filter((x) => !esDosificable(x)).map((x) => ['p:' + x.id, `${x.nombre} · ${dinero(x.precio)}`]))}</optgroup></select>`)}</span><span style="width:62px">${campo('Cant.', '<input name="cant" inputmode="numeric" value="1">')}</span><button class="boton b-lin" style="padding:8px 11px" aria-label="Agregar a la cuenta">${icono('mas')}</button></form>` : ''}</section>` : ''}
      ${abierta ? `<section class="tarjeta"><h2>Otras herramientas</h2><div class="herr" style="grid-template-columns:repeat(3,1fr)">${HERRAMIENTAS.slice(1).map(([r, n, i]) => `<a href="#/herramientas/${r}">${icono(i)}${n}</a>`).join('')}</div></section>` : ''}</div></div>`,
  };
};

function elegirFarmaco(productoId, paciente) {
  const x = uno('productos', productoId);
  const f = farmacoPorId(x.farmacoId);
  V.dosis = { ...V.dosis, productoId, conc: x.conc, dosis: f ? f.dosis : NaN };
  if (paciente) V.dosis.peso = V.borrador && V.borrador.pacienteId === paciente.id && V.borrador.signos.peso > 0 ? V.borrador.signos.peso : paciente.pesoKg;
}

const PENICILINAS = /amoxi|penicil|ampici/;
function avisosFarmaco(nombre, farmacoId, dosis, p) {
  const f = farmacoPorId(farmacoId);
  const al = sinTildes(p.alergias);
  const nm = sinTildes(nombre);
  const graves = [];
  if (al && (al.split(/[,\s]+/).some((a) => a.length > 3 && nm.includes(a.replace(/s$/, ''))) || (PENICILINAS.test(al) && PENICILINAS.test(nm)))) graves.push(`${p.nombre} tiene registrada una alergia a ${p.alergias}.`);
  if (f && !f.especies.includes(p.especie)) graves.push(`El catálogo no incluye ${f.nombre} para esta especie.`);
  if (f && dosis > f.dosis * 1.5) graves.push(`La dosis supera en más de 50 % la de referencia, que es ${num(f.dosis, 3)} mg/kg.`);
  return graves;
}

function pintarDosis() {
  const res = $('#dosis-res');
  if (!res || !V.borrador) return;
  const d = V.dosis;
  const x = uno('productos', d.productoId);
  const p = uno('pacientes', V.borrador.pacienteId);
  const r = calcularDosis(d.peso, d.dosis, d.conc);
  const disp = disponibleDe(x.id);
  const rep = r.ok ? repartirLotes(lotesDe(x.id), r.mL, hoy()) : null;
  const sig = repartirLotes(lotesDe(x.id), 0.001, hoy()).partes[0];
  $('#dosis-lote').innerHTML = sig ? `<span>Lote ${h(sig.lote)} · vence ${fechaCorta(uno('lotes', sig.loteId).vence).slice(3)}</span>${chip(unidadesTexto(x, disp), bajoMinimo(x) ? 'rojo' : 'celeste')}` : chip('Sin existencias vigentes', 'rojo');
  const graves = avisosFarmaco(x.nombre, x.farmacoId, d.dosis, p);
  const sinDosis = Number.isNaN(d.dosis) && !farmacoPorId(x.farmacoId);
  res.innerHTML = `<div class="tarjeta bn resultado"><span>Volumen requerido<b class="nar num" style="display:block">${r.ok ? textoVolumen(r.mL) : '--'}</b></span><span>Dosis total<b class="cel num" style="display:block">${r.ok ? num(r.mg, 2) + ' mg' : '--'}</b></span></div>
    ${sinDosis ? '<p class="error">Este producto no tiene dosis de referencia en el catálogo. Escríbela según la ficha técnica.</p>' : r.errores.length ? `<p class="error">${r.errores.join(' ')}</p>` : ''}
    ${graves.map((g) => `<div class="nota">${icono('alerta')}<span>${h(g)}</span></div>`).join('')}
    ${rep ? rep.ok ? `<p class="chico">Al agregar el cálculo se descuentan ${textoVolumen(r.mL)} ${rep.partes.length > 1 ? `de los lotes ${rep.partes.map((y) => h(y.lote)).join(' y ')}` : `del lote ${h(rep.partes[0].lote)}`} y se carga <b>${dinero(x.precio * r.mL)}</b> a la cuenta de ${h(p.nombre)}.</p>` : `<p class="error">No alcanza el inventario. Disponible sin vencer: ${textoVolumen(rep.disponible)}.</p>` : ''}`;
  const b = $('[data-a="agregar-dosis"]');
  if (b) b.disabled = !(rep && rep.ok);
}

// ---------- Inventario ----------
const TIPOS_MOV = { salida: ['Salida automática', 'cambio', 'osc'], entrada: ['Entrada', 'descargar', 'verde-t'], devolucion: ['Devolución al lote', 'refrescar', 'osc'], conteo: ['Conteo físico', 'contar', 'cor'] };
function textoMovimiento(m) {
  const p = uno('productos', m.productoId);
  const c = esDosificable(p) && m.tipo !== 'entrada' ? `${num(m.cantidad, 3)} mL` : unidadesTexto(p, m.cantidad);
  return `${h(p.nombre)} · ${m.tipo === 'conteo' ? 'diferencia ' : ''}${c} · ${h(m.motivo)}`;
}
Vistas.inventario = () => {
  const al = alertas();
  const q = sinTildes(V.qInv);
  const filas = [];
  todos('productos').forEach((p) => { const ls = lotesDe(p.id); const vivos = ls.filter((l) => l.cantidad > 0); (vivos.length ? vivos : ls.slice(-1)).forEach((l) => filas.push({ p, l, bajo: bajoMinimo(p), vence: porVencer(l) })); });
  const ver = filas.filter((f) => (V.filtroInv === 'bajo' ? f.bajo : V.filtroInv === 'vence' ? f.vence : true) && (!q || sinTildes(f.p.nombre + ' ' + f.l.lote).includes(q)));
  const movs = todos('movimientos').sort((a, b) => b.fecha.localeCompare(a.fecha));
  const movimiento = (m) => { const [t, i, c] = TIPOS_MOV[m.tipo]; return `<div class="fila"><span class="${c}">${icono(i)}</span><span><b class="fuerte">${t}</b><span class="chico" style="display:block">${textoMovimiento(m)}</span><span class="chico suave">${fechaCorta(diaDe(new Date(m.fecha)))} ${horaDe(m.fecha)} · ${h(m.por)}</span></span></div>`; };
  const admin = yo.rol === 'admin';
  const nBajo = al.bajos.length; const nVen = al.vencen.length;
  return {
    titulo: 'Inventario', sub: 'Medicamentos e insumos con lotes y vencimientos',
    html: `<div class="dual d-in"><div class="pila">
      <div class="con-lupa">${icono('buscar')}<input type="search" data-i="qInv" value="${h(V.qInv)}" placeholder="Buscar producto o lote" aria-label="Buscar producto o lote"></div>
      <div class="fila entre"><div class="crece">${filtros('filtro-inv', [['todos', 'Todos'], ['bajo', 'Stock bajo'], ['vence', 'Por vencer'], ['mov', 'Movimientos']], V.filtroInv)}</div>${admin ? `<button class="boton b-nar flota" data-a="entrada" aria-label="Registrar entrada">${icono('mas')} Registrar entrada</button>` : ''}</div>
      ${V.filtroInv === 'mov' ? `<section class="tarjeta lineas">${movs.slice(0, 60).map(movimiento).join('') || '<p class="suave">Sin movimientos.</p>'}</section>`
    : ver.length ? `<section class="tarjeta suelta-m"><table class="tabla apilada"><thead><tr><th>Producto</th><th>Lote</th><th>Vence</th><th>Disponible</th><th>Mínimo</th><th>Estado</th>${admin ? '<th></th>' : ''}</tr></thead><tbody>${ver.map(({ p, l, bajo, vence }) => { const d = diasParaVencer(l); return `<tr class="${bajo ? 'f-bajo' : vence ? 'f-vence' : ''}"><td>${h(p.nombre)}</td><td data-r="Lote">${h(l.lote)}</td><td data-r="Vence" class="num">${vence ? fechaCorta(l.vence) : fechaCorta(l.vence).slice(3)}</td><td class="num" ${esDosificable(p) ? `title="${num(l.cantidad, 3)} mL"` : ''}>${unidadesTexto(p, l.cantidad)}${esDosificable(p) && redondear(l.cantidad / p.contenido, 3) % 1 ? `<span class="chico suave" style="display:block">${num(l.cantidad, 2)} mL</span>` : ''}</td><td data-r="Mínimo" class="num">${p.minimo}</td><td class="arriba">${d < 0 && l.cantidad > 0 ? chip('Vencido', 'rojo') : bajo ? chip('Stock bajo', 'rojo') : vence ? chip(`Vence en ${d} días`, 'amarillo') : chip('Normal', 'verde')}</td>${admin ? `<td><button class="enlace" data-a="contar" data-v="${l.id}">Contar</button></td>` : ''}</tr>`; }).join('')}</tbody></table></section>`
      : `<section class="tarjeta">${vacio('caja3d', filas.length ? 'Ningún producto coincide.' : 'El inventario está vacío.', !filas.length && admin ? '<button class="boton b-nar" data-a="entrada">Registrar la primera entrada</button>' : '')}</section>`}</div>
      <div class="pila"><div class="rejilla r2"><div class="tarjeta dato bn"><span>Productos</span><b class="nar">${S.productos.size}</b></div><div class="tarjeta dato br"><span>Stock bajo</span><b class="cor">${nBajo}</b></div></div>
        <section class="tarjeta br"><h2>Alertas</h2><p>${nBajo || nVen ? `${nBajo} ${nBajo === 1 ? 'producto' : 'productos'} con stock bajo y ${nVen} ${nVen === 1 ? 'lote' : 'lotes'} por vencer en menos de ${CFG().diasAviso} días.` : 'Sin alertas por ahora.'}</p></section>
        <section class="tarjeta"><h2 style="margin-bottom:6px">Movimientos recientes</h2><div class="lineas">${movs.slice(0, 4).map(movimiento).join('') || '<p class="suave">Sin movimientos.</p>'}</div></section></div></div>`,
  };
};

// ---------- Caja ----------
function reciboHtml(b) {
  const c = CFG();
  return `<section class="tarjeta recibo"><div class="fila entre envuelve"><span class="marca" style="padding:0">${icono('huella')} VetCalc <span class="etq-h">Hospital</span></span><span class="num chico fuerte">N.° ${b.numero}</span></div>
    <p class="chico" style="margin-top:8px">${h(c.nombre)}<br>RUC ${h(c.ruc)} · ${h(c.direccion)}<br>Fecha ${fechaCorta(b.dia)} ${horaDe(b.fecha)}<br>Cliente ${h(b.cliente)}${b.cedula ? ' · ' + h(b.cedula) : ''} · Paciente ${h(b.paciente)}<br>Pago ${h(b.metodo.toLowerCase())} · ${b.referencia}</p>
    <table><thead><tr><th>DETALLE</th><th>VALOR</th></tr></thead><tbody>${b.items.map((i) => `<tr><td>${h(i.desc)}</td><td class="num">${dinero(i.precio)}</td></tr>`).join('')}
      <tr class="fina"><td>Subtotal sin impuestos</td><td class="num">${dinero(b.base + b.sinIva)}</td></tr><tr class="fina"><td>IVA ${num(b.ivaPct)} % incluido</td><td class="num">${dinero(b.iva)}</td></tr><tr><td><b>Total</b></td><td class="num"><b>${dinero(b.total)}</b></td></tr></tbody></table>
    <p class="clave">Clave de acceso de prueba<br><span class="num">${b.clave}</span><br>RUC del proveedor del sistema: ${h(c.rucProveedor)}</p>
    <div class="fila" style="margin:9px 0">${chip('SRI simulado: autorizado', 'verde')}</div>
    <div class="nota"><b style="color:var(--coral-osc)">Documento de prueba, sin validez tributaria</b></div>
    <div class="fila" style="margin-top:12px"><button class="boton b-lin crece" data-a="xml" data-v="${b.id}">${icono('descargar')} Descargar</button><button class="boton b-lin crece" data-a="imprimir">Imprimir</button></div></section>`;
}
Vistas.caja = (id) => {
  const hoyCobros = todos('cobros').filter((b) => b.dia === hoy()).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const total = hoyCobros.reduce((s, b) => s + centavos(b.total), 0) / 100;
  const cobro = id && uno('cobros', id);
  const q = cobro ? uno('cuentas', cobro.cuentaId) : id && uno('cuentas', id);
  const pagado = cobro || (q && todos('cobros').find((b) => b.cuentaId === q.id));
  const pend = todos('citas').filter((c) => ['por_cobrar', 'pagada'].includes(c.estado)).sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
  const deHoy = `<section class="tarjeta bc"><div class="fila entre"><h2>Cobros de hoy</h2><b class="nar num" style="font:700 15px Inter">${dinero(total)}</b></div><div class="lineas" style="margin-top:6px">${hoyCobros.map((b) => `<a class="fila entre" href="#/caja/${b.id}"><span><b class="num">${horaDe(b.fecha)}</b> ${h(b.paciente)} · ${h(b.metodo)}</span><b class="num">${dinero(b.total)}</b></a>`).join('') || '<p class="suave">Todavía no hay cobros.</p>'}</div></section>`;
  if (!q) return {
    titulo: 'Caja', sub: 'Cuentas por cobrar y cobros del día',
    html: `<div class="dual d-ca"><div class="pila"><h2>Cuentas pendientes</h2>${pend.map((c) => { const p = uno('pacientes', c.pacienteId); const x = cuentaDeCita(c.id); return `<a class="tarjeta bn fila" href="#/caja/${x.id}">${avatar(p.especie)}<span class="crece"><b class="fuerte">${h(p.nombre)}</b><span class="chico" style="display:block">${h(dueno(p).nombre)} · ${h(c.motivo)}</span></span><span class="der"><b class="num">${dinero(totalesCuenta(x.items, CFG().ivaPct).total)}</b><br>${chipCita(c)}</span></a>`; }).join('') || `<div class="tarjeta">${vacio('cartera', 'No hay cuentas por cobrar. Aparecen aquí cuando el veterinario finaliza una consulta.')}</div>`}</div><div>${deHoy}</div></div>`,
  };
  const p = uno('pacientes', q.pacienteId);
  const c = uno('citas', q.citaId);
  const tot = totalesCuenta(q.items, CFG().ivaPct);
  const proc = V.proceso && V.proceso.cuentaId === q.id ? V.proceso : null;
  const metodos = [['Efectivo', 'efectivo'], ['Tarjeta de prueba', 'tarjeta'], ['Transferencia', 'cambio']];
  return {
    titulo: 'Cobro y comprobante', tituloMovil: 'Cobro', sub: 'Pago con pasarela simulada', volver: ['#/caja', 'Caja'],
    html: `<div class="dual d-ca"><div class="pila"><section class="tarjeta bn"><div class="fila entre"><h2>Cuenta de ${h(p.nombre)}</h2><span class="chico">${h(dueno(p).nombre)}</span></div><div class="lineas" style="margin-top:6px">${q.items.map((i) => `<div class="fila entre"><span>${h(i.desc)}</span><b class="num">${dinero(i.precio)}</b></div>`).join('')}<div class="fila entre total"><b class="fuerte">${pagado ? 'Total cobrado' : 'Total a cobrar'}</b><b class="num" style="font-size:24px">${dinero(tot.total)}</b></div></div></section>
      ${pagado ? `<div class="nota ok" role="status">${icono('check')}<span><b>Pago aprobado</b><br><span class="chico suave">Referencia ${pagado.referencia} · ${horaDe(pagado.fecha)}</span></span></div>
        <div class="fila"><a class="boton b-lin crece" href="#/caja">Otra cuenta</a>${c.estado === 'pagada' ? `<button class="boton b-nar crece" data-a="salida" data-v="${c.id}">Registrar salida</button>` : `<a class="boton b-sua crece" href="#/agenda/${c.id}">Ver recorrido</a>`}</div>`
    : c.estado !== 'por_cobrar' ? `<div class="nota info">La consulta todavía está abierta. Se podrá cobrar cuando el veterinario la finalice.</div>`
      : `<div class="fila entre"><h2>Método de pago</h2><span class="etq">PASARELA SIMULADA</span></div>
        <div class="pila" role="radiogroup" aria-label="Método de pago">${metodos.map(([m, i]) => `<label class="metodo">${icono(i)}${m}<input type="radio" name="metodo" data-metodo="${m}" ${V.metodo === m ? 'checked' : ''} ${proc && proc.espera ? 'disabled' : ''}></label>`).join('')}</div>
        ${V.metodo === 'Tarjeta de prueba' ? campo('Respuesta que simulará el banco', `<select data-prueba>${opciones([['aprobada', 'Tarjeta aprobada'], ['rechazada', 'Tarjeta rechazada'], ['fondos', 'Fondos insuficientes']], V.prueba)}</select>`) : ''}
        ${proc && proc.error ? `<div class="nota" role="alert">${icono('alerta')}<span><b>Pago rechazado.</b> ${h(proc.error)} La cuenta sigue pendiente.</span></div>` : ''}
        <button class="boton b-nar ancho" data-a="cobrar" data-v="${q.id}" ${proc && proc.espera ? 'disabled' : ''}>${proc && proc.espera ? `<span class="gira"></span> ${proc.espera}` : `Cobrar ${dinero(tot.total)}`}</button>`}
      <div class="solo-esc">${deHoy}</div></div>
      <div>${pagado ? reciboHtml(pagado) : `<section class="tarjeta">${vacio('archivo', 'El comprobante de prueba aparece aquí al aprobar el pago.')}</section>`}</div></div>`,
  };
};

// ---------- Reportes ----------
const filasTiempos = () => todos('tiempos').filter((t) => V.origen === 'todos' || !t.ejemplo);
Vistas.reportes = () => {
  const cfg = CFG();
  const todas = filasTiempos();
  const t = todas.filter((x) => !x.perdida);
  const m = (k) => { const v = promedio(t.map((x) => x[k])); return v === null ? null : Math.round(v); };
  const v = { registro: m('registro'), espera: m('espera'), consulta: m('consulta'), cobro: (() => { const x = promedio(t.map((y) => y.cobro + y.salida)); return x === null ? null : Math.round(x); })(), total: m('total') };
  const max = Math.max(...Object.values(cfg.antes).slice(0, 5), v.total || 0);
  const comp = (k, n) => {
    const a = cfg.antes[k]; const b = v[k]; const d = b === null ? null : b - a;
    return `<section class="tarjeta"><div class="fila entre"><h2>${n}</h2>${d === null ? chip('Sin datos', 'gris') : chip(`${d < 0 ? '−' : d > 0 ? '+' : ''}${Math.abs(d)} min`, d < 0 ? 'verde' : d > 0 ? 'rojo' : 'gris')}</div><div class="barra-h suave"><i style="width:${(a / max) * 78}%;background:#BFC4BA"></i>${a} min</div>${b === null ? '' : `<div class="barra-h"><i style="width:${(b / max) * 78}%;background:var(--naranja)"></i><b>${b} min</b></div>`}</section>`;
  };
  const perdidas = todas.length ? Math.round((todas.filter((x) => x.perdida).length / todas.length) * 100) : null;
  const completos = t.filter((x) => x.dia !== hoy());
  const dias = new Set(completos.map((x) => x.dia)).size;
  const vets = Math.max(1, todos('usuarios').filter((u) => u.rol === 'vet' && u.activo).length);
  const porVet = dias ? Math.round(completos.length / dias / vets) : null;
  const acceso = promedio(t.map((x) => x.acceso));
  const usos = new Map();
  todos('movimientos').filter((x) => x.tipo === 'salida' && (V.origen === 'todos' || !x.ejemplo)).forEach((x) => usos.set(x.productoId, (usos.get(x.productoId) || 0) + 1));
  const top = [...usos].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const real = (x) => V.origen === 'todos' || !x.ejemplo;
  let cuerpo;
  if (V.rep === 'tiempos') cuerpo = `<div class="ley"><span><i style="background:#BFC4BA"></i>Antes del sistema</span><span><i style="background:var(--naranja)"></i>Con VetCalc Hospital</span></div>${comp('espera', 'Espera en sala')}${comp('registro', 'Registro en recepción')}${comp('consulta', 'Consulta')}${comp('cobro', 'Cobro y salida')}${comp('total', 'Tiempo total en la clínica')}<p class="chico suave">Promedios de ${t.length} atenciones registradas. Los valores de antes del sistema se cambian en Ajustes cuando exista una medición real.</p>`;
  else if (V.rep === 'inventario') {
    const conteos = todos('movimientos').filter((x) => x.tipo === 'conteo' && real(x));
    const exactos = conteos.filter((x) => x.cantidad === 0).length;
    const valor = todos('lotes').reduce((s, l) => s + l.cantidad * uno('productos', l.productoId).precio, 0);
    const sinCobro = conteos.filter((x) => x.cantidad < 0).reduce((s, x) => s + x.valor, 0);
    const abiertas = todos('cuentas').filter((x) => x.estado === 'abierta').reduce((s, x) => s + totalesCuenta(x.items, cfg.ivaPct).total, 0);
    const dato = (n, x, d, b) => `<section class="tarjeta dato ${b}"><span>${n}</span><b>${x}</b><p class="chico suave">${d}</p></section>`;
    cuerpo = dato('Conteos sin diferencia', conteos.length ? Math.round((exactos / conteos.length) * 100) + ' %' : 'Sin conteos', conteos.length ? `${exactos} de ${conteos.length} conteos físicos coinciden con el sistema.` : 'Usa el botón Contar del inventario para comparar el sistema con la percha.', 'bc')
      + dato('Faltantes sin cobrar', dinero(sinCobro), 'Valor de las diferencias negativas encontradas en los conteos.', 'br') + dato('Consumos aún no cobrados', dinero(abiertas), 'Suma de las cuentas abiertas en este momento.', 'bn') + dato('Valor del inventario', dinero(valor), 'Existencias a precio de venta con IVA.', 'bc');
  } else {
    const cs = todos('cobros').filter(real); const ing = cs.reduce((s, b) => s + b.base + b.sinIva, 0);
    const iva = cs.reduce((s, b) => s + b.iva, 0);
    const compras = todos('movimientos').filter((x) => x.tipo === 'entrada' && real(x)).reduce((s, x) => s + (x.costo || 0), 0);
    const gastos = todos('gastos').reduce((s, x) => s + x.valor, 0);
    const res = ing - compras - gastos;
    cuerpo = `<section class="tarjeta"><div class="fila entre"><h2>Resultado registrado</h2><button class="enlace" data-a="gasto">Registrar gasto</button></div><div class="lineas" style="margin-top:6px">${[['Ingresos sin IVA', ing], ['Compras de inventario', -compras], ['Otros gastos', -gastos]].map(([n, x]) => `<div class="fila entre"><span>${n}</span><b class="num">${dinero(x)}</b></div>`).join('')}<div class="fila entre total"><b class="fuerte">Resultado</b><b class="num">${dinero(res)}</b></div></div><p class="chico suave" style="margin-top:8px">IVA cobrado por declarar: ${dinero(iva)}.</p></section>
      <section class="tarjeta"><h2>Cobros por método</h2><div class="lineas" style="margin-top:6px">${['Efectivo', 'Tarjeta de prueba', 'Transferencia'].map((x) => `<div class="fila entre"><span>${x}</span><b class="num">${dinero(cs.filter((b) => b.metodo === x).reduce((s, b) => s + b.total, 0))}</b></div>`).join('')}</div></section>
      <section class="tarjeta"><h2>Últimos comprobantes</h2><div class="lineas" style="margin-top:6px">${cs.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 10).map((b) => `<a class="fila entre" href="#/caja/${b.id}"><span>${b.numero}<br><span class="chico suave">${fechaCorta(b.dia)} · ${h(b.paciente)}</span></span><b class="num">${dinero(b.total)}</b></a>`).join('') || '<p class="suave">Sin cobros.</p>'}</div></section>`;
  }
  const cambio = (a, b, s) => (b === null ? `${a}${s}` : `${a}${s} → ${b}${s}`);
  return {
    titulo: { tiempos: 'Reportes de tiempos', inventario: 'Reportes de inventario', caja: 'Reportes de caja' }[V.rep], tituloMovil: 'Reportes', sub: 'Antes del sistema y con VetCalc Hospital', volver: ['#/inicio', 'Inicio'],
    html: `<div class="dual d-pa"><div class="pila"><div class="fila entre envuelve">${filtros('rep', [['tiempos', 'Tiempos'], ['inventario', 'Inventario'], ['caja', 'Caja']], V.rep)}${V.origen === 'todos' && DB.clinica === 'demo' ? '<span class="etq">DATOS DE EJEMPLO</span>' : ''}</div>
      ${DB.clinica === 'demo' ? campo('Registros que se incluyen', `<select data-origen>${opciones([['todos', 'Datos de ejemplo y registros propios'], ['reales', 'Solo lo registrado con el sistema']], V.origen)}</select>`) : ''}${cuerpo}</div>
      <div class="pila"><section class="tarjeta dato bc"><span>Citas perdidas</span><b>${cambio(cfg.antes.perdidas, perdidas, ' %')}</b></section><section class="tarjeta dato bc"><span>Pacientes por veterinario</span><b>${cambio(cfg.antes.porVet, porVet, '')} al día</b></section><section class="tarjeta dato bn"><span>Tiempo de acceso a la cita</span><b>${acceso === null ? 'Sin datos' : `${num(acceso, 0)} ${Math.round(acceso) === 1 ? 'día' : 'días'}`}</b></section>
        <section class="tarjeta"><h2>Productos más usados</h2>${top.map(([id, n]) => `<div class="uso" style="margin-top:8px"><div class="fila entre chico"><span>${h(uno('productos', id).nombre)}</span><b>${n} ${n === 1 ? 'uso' : 'usos'}</b></div><i style="width:${(n / top[0][1]) * 100}%"></i></div>`).join('') || '<p class="suave">Sin salidas registradas.</p>'}</section>
        <section class="tarjeta"><h2 style="margin-bottom:9px">Exportar y respaldar</h2><div class="fila"><button class="boton b-lin crece" data-a="csv">${icono('descargar')} Exportar CSV</button><button class="boton b-lin crece" data-a="respaldo">${icono('candado')} Respaldo</button></div></section></div></div>`,
  };
};

// ---------- Herramientas ----------
const consultaParaHerramienta = () => (V.borrador && uno('consultas', V.borrador.id) && uno('consultas', V.borrador.id).estado === 'borrador' ? uno('consultas', V.borrador.id) : todos('consultas').find((k) => k.estado === 'borrador') || null);
Vistas.herramientas = (cual = 'dosis') => {
  const k = consultaParaHerramienta();
  const pk = k && uno('pacientes', k.pacienteId);
  const pacientes = [['', 'Sin paciente registrado'], ...pacientesOrden().map((p) => [p.id, `${p.nombre} · ${num(p.pesoKg)} kg`])];
  const nav = filtros('herramienta', HERRAMIENTAS.map(([r, n]) => [r, n]), cual);
  const guardar = (a) => `<div class="fila envuelve">${k ? `<button class="boton b-nar crece" data-a="${a}" data-v="${k.id}">Agregar a la consulta de ${h(pk.nombre)}</button>` : ''}<button class="boton b-lin crece" data-a="${a}">Guardar en el historial</button></div>`;
  const hist = todos('calculos').sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 8);
  const ladoHist = `<section class="tarjeta"><h2>Historial de cálculos</h2><div class="lineas" style="margin-top:6px">${hist.map((c) => `<div class="fila entre"><span><b class="fuerte">${h(c.tipo)}</b> · ${h(c.paciente)}<br><span class="chico">${h(c.resumen)}</span><br><span class="chico suave">${fechaCorta(diaDe(new Date(c.fecha)))} ${horaDe(c.fecha)}</span></span><button class="quitar" data-a="borrar-calculo" data-v="${c.id}" aria-label="Eliminar cálculo">${icono('basura')}</button></div>`).join('') || '<p class="suave">Los cálculos que guardes aparecen aquí.</p>'}</div></section>`;
  let izq; let titulo;
  if (cual === 'convertir') {
    const c = CONVERSIONES[V.conv]; titulo = 'Convertidor de unidades';
    izq = `${filtros('conv', Object.entries(CONVERSIONES).map(([x, y]) => [x, y.nombre]), V.conv)}<section class="tarjeta pila"><div class="rejilla r2">${campo(c.a, `<input inputmode="decimal" id="cv-a" data-conv="ida" placeholder="0">`)}${campo(c.b, `<input inputmode="decimal" id="cv-b" data-conv="vuelta" placeholder="0">`)}</div><div class="nota info">${c.nota}</div></section>`;
  } else if (cual === 'fluidos') {
    titulo = 'Fluidoterapia';
    if (!V.fluidos.especie) V.fluidos = { pacienteId: pk ? pk.id : '', especie: pk ? pk.especie : 'canine', peso: pk ? pk.pesoKg : NaN, etapa: 'adulto', deshidratacion: 5, tasa: TASAS_MANTENIMIENTO[pk ? pk.especie : 'canine'].adulto, perdidas: 0, horas: 24, goteo: 15 };
    const f = V.fluidos;
    izq = `<section class="tarjeta pila">${campo('Paciente', `<select data-fl="pacienteId">${opciones(pacientes, f.pacienteId)}</select>`)}<div class="rejilla r2">${campo('Especie', `<select data-fl="especie">${opciones(Object.entries(ESPECIES), f.especie)}</select>`)}${campo('Etapa', `<select data-fl="etapa">${opciones([['adulto', 'Adulto'], ['neonato', 'Neonato'], ['geriatrico', 'Geriátrico']], f.etapa)}</select>`)}${campo('Peso (kg)', `<input inputmode="decimal" data-fl="peso" value="${decimal(f.peso)}">`)}${campo('Horas de tratamiento', `<input inputmode="decimal" data-fl="horas" value="${decimal(f.horas)}">`)}${campo('Mantenimiento (mL/kg/día)', `<input inputmode="decimal" data-fl="tasa" value="${decimal(f.tasa)}">`)}${campo('Pérdidas (mL)', `<input inputmode="decimal" data-fl="perdidas" value="${decimal(f.perdidas)}">`)}</div>${campo(`Deshidratación: <span id="fl-d">${f.deshidratacion}</span> %`, `<input type="range" min="0" max="15" step="1" data-fl="deshidratacion" value="${f.deshidratacion}">`)}${campo('Factor de goteo (gotas/mL)', `<select data-fl="goteo">${opciones([10, 15, 20, 60].map((x) => [x, x]), f.goteo)}</select>`)}</section><div id="fl-res" class="pila" aria-live="polite"></div>${guardar('guardar-fluidos')}`;
  } else if (cual === 'anestesia') {
    titulo = 'Anestesia';
    if (!V.anestesia.asa) V.anestesia = { pacienteId: pk ? pk.id : '', peso: pk ? pk.pesoKg : NaN, asa: 'II', usa: { acepromazine: true, butorphanol: true, propofol: true } };
    const a = V.anestesia;
    izq = `<section class="tarjeta pila">${campo('Paciente', `<select data-an="pacienteId">${opciones(pacientes, a.pacienteId)}</select>`)}<div class="rejilla r2">${campo('Peso (kg)', `<input inputmode="decimal" data-an="peso" value="${decimal(a.peso)}">`)}${campo('Estado ASA', `<select data-an="asa">${opciones(['I', 'II', 'III', 'IV', 'V'].map((x) => [x, 'Clase ' + x]), a.asa)}</select>`)}</div></section><section class="tarjeta"><h2>Premedicación e inducción</h2><div class="lineas" id="an-res" style="margin-top:6px"></div></section><section class="tarjeta bc"><h2>Mantenimiento de referencia</h2><p>Isoflurano de 1,5 a 2,5 %. Oxígeno a 2,8 L/min en la inducción y 0,8 L/min en el mantenimiento.</p><p id="an-fl" class="fuerte"></p></section>${guardar('guardar-anestesia')}`;
  } else {
    titulo = 'Calculadora de dosis';
    if (!V.suelta) V.suelta = { pacienteId: pk ? pk.id : '', farmaco: 'amoxicillin', peso: pk ? pk.pesoKg : NaN, dosis: 10, conc: 50 };
    const d = V.suelta;
    izq = `<section class="tarjeta pila">${campo('Fármaco del catálogo', `<select data-su="farmaco">${opciones(FARMACOS.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((f) => [f.id, f.nombre]), d.farmaco)}</select>`)}${campo('Paciente', `<select data-su="pacienteId">${opciones(pacientes, d.pacienteId)}</select>`)}<div class="rejilla r3">${campo('Peso (kg)', `<input inputmode="decimal" data-su="peso" value="${decimal(d.peso)}">`)}${campo('Dosis (mg/kg)', `<input inputmode="decimal" data-su="dosis" value="${decimal(d.dosis)}">`)}${campo('Conc. (mg/mL)', `<input inputmode="decimal" data-su="conc" value="${decimal(d.conc)}">`)}</div></section><div id="su-res" class="pila" aria-live="polite"></div><button class="boton b-lin ancho" data-a="guardar-dosis">Guardar en el historial</button><p class="chico suave">Para descontar del inventario y cargar a la cuenta usa la calculadora que está dentro de la consulta.</p>`;
  }
  return { titulo, sub: 'Herramientas clínicas de VetCalc', volver: k ? ['#/consulta/' + k.id, `Consulta de ${h(pk.nombre)}`] : ['#/inicio', 'Inicio'], html: `<div class="dual"><div class="pila">${nav}${cual === 'convertir' ? '' : AVISO_CLINICO}${izq}</div><div>${ladoHist}</div></div>` };
};

const resultadoFluidos = () => calcularFluidos(V.fluidos);
const resultadoAnestesia = () => PROTOCOLO_ANESTESIA.filter((f) => V.anestesia.usa[f.id]).map((f) => ({ ...f, ...calcularDosis(V.anestesia.peso, f.dosis, f.conc) }));
function pintarHerramienta() {
  if ($('#su-res')) {
    const d = V.suelta; const r = calcularDosis(d.peso, d.dosis, d.conc); const p = uno('pacientes', d.pacienteId); const f = farmacoPorId(d.farmaco);
    $('#su-res').innerHTML = `<div class="tarjeta bn resultado"><span>Volumen requerido<b class="nar" style="display:block">${r.ok ? textoVolumen(r.mL) : '--'}</b></span><span>Dosis total<b class="cel" style="display:block">${r.ok ? num(r.mg, 2) + ' mg' : '--'}</b></span></div>${r.ok ? '' : `<p class="error">${r.errores.join(' ')}</p>`}${p ? avisosFarmaco(f.nombre, f.id, d.dosis, p).map((g) => `<div class="nota">${icono('alerta')}<span>${h(g)}</span></div>`).join('') : ''}`;
  }
  if ($('#fl-res')) {
    const r = resultadoFluidos();
    $('#fl-d').textContent = V.fluidos.deshidratacion;
    $('#fl-res').innerHTML = r.ok ? `<div class="rejilla r3"><div class="tarjeta dato bn"><span>Total</span><b class="nar">${num(r.total, 1)} mL</b></div><div class="tarjeta dato bc"><span>Velocidad</span><b class="cel">${num(r.mlHora, 1)} mL/h</b></div><div class="tarjeta dato br"><span>Goteo</span><b class="cor">${num(r.gotasMin, 0)} gtt/min</b></div></div><section class="tarjeta"><div class="lineas"><div class="fila entre"><span>Déficit</span><b>${num(r.deficit, 1)} mL</b></div><div class="fila entre"><span>Mantenimiento</span><b>${num(r.mantenimiento, 1)} mL</b></div><div class="fila entre"><span>Pérdidas</span><b>${num(r.perdidas, 1)} mL</b></div></div></section>${r.avisos.map((a) => `<div class="nota info">${a}</div>`).join('')}` : `<p class="error">${r.errores.join(' ')}</p>`;
  }
  if ($('#an-res')) {
    const a = V.anestesia;
    $('#an-res').innerHTML = PROTOCOLO_ANESTESIA.map((f) => { const r = calcularDosis(a.peso, f.dosis, f.conc); return `<label class="fila"><input type="checkbox" data-usa="${f.id}" ${a.usa[f.id] ? 'checked' : ''}><span class="crece"><b class="fuerte">${f.nombre}</b><br><span class="chico suave">${f.fase} · ${num(f.dosis, 3)} mg/kg · ${f.conc} mg/mL</span></span><span class="der">${r.ok ? `<b>${textoVolumen(r.mL)}</b><br><span class="chico">${num(r.mg, 2)} mg</span>` : '--'}</span></label>`; }).join('');
    $('#an-fl').textContent = a.peso > 0 ? `Fluidos estimados para una hora: ${num(a.peso * 5, 1)} mL` : 'Escribe el peso para calcular.';
  }
}

// ---------- Ajustes ----------
Vistas.ajustes = () => {
  const c = CFG(); let cuerpo;
  if (V.ajuste === 'clinica') cuerpo = `<form class="tarjeta pila" data-f="clinica"><h2>Datos de la clínica</h2>${campo('Nombre', `<input name="nombre" value="${h(c.nombre)}" required>`)}<div class="rejilla r2">${campo('RUC de prueba', `<input name="ruc" value="${h(c.ruc)}" inputmode="numeric" pattern="[0-9]{13}" title="13 dígitos" required>`)}${campo('RUC del proveedor del sistema', `<input name="rucProveedor" value="${h(c.rucProveedor)}" inputmode="numeric" pattern="[0-9]{13}" title="13 dígitos" required>`)}${campo('IVA (%)', `<input name="ivaPct" inputmode="decimal" value="${decimal(c.ivaPct)}" required>`)}${campo('Avisar vencimiento con (días)', `<input name="diasAviso" inputmode="numeric" value="${c.diasAviso}" required>`)}</div>${campo('Dirección', `<input name="direccion" value="${h(c.direccion)}">`)}<h2>Medición antes del sistema</h2><p class="chico suave">Los valores iniciales son de ejemplo. Reemplázalos con los tiempos medidos en la clínica.</p><div class="rejilla r2">${[['registro', 'Registro (min)'], ['espera', 'Espera (min)'], ['consulta', 'Consulta (min)'], ['cobro', 'Cobro y salida (min)'], ['total', 'Tiempo total (min)'], ['perdidas', 'Citas perdidas (%)'], ['porVet', 'Pacientes por veterinario']].map(([k, n]) => campo(n, `<input name="a_${k}" inputmode="decimal" value="${decimal(c.antes[k])}" required>`)).join('')}</div><p class="error" role="alert"></p><button class="boton b-nar">Guardar cambios</button></form>`;
  else if (V.ajuste === 'usuarios') cuerpo = `<section class="tarjeta"><div class="fila entre"><h2>Usuarios de la clínica</h2><button class="boton b-nar" data-a="usuario">${icono('mas')} Nuevo usuario</button></div><div class="lineas" style="margin-top:8px">${todos('usuarios').map((u) => `<div class="fila entre"><span class="crece"><b class="fuerte">${h(u.nombre)}</b><span class="chico suave" style="display:block">${h(u.email)} · ${ROLES[u.rol].nombre}</span></span>${u.activo ? chip('Activo', 'verde') : chip('Inactivo', 'gris')}<button class="enlace" data-a="usuario" data-v="${u.id}">Editar</button></div>`).join('')}</div></section>`;
  else if (V.ajuste === 'precios') cuerpo = `<section class="tarjeta"><div class="fila entre"><h2>Servicios</h2><button class="boton b-nar" data-a="servicio">${icono('mas')} Nuevo servicio</button></div><p class="chico suave">Los precios son de ejemplo e incluyen IVA.</p><div class="lineas" style="margin-top:8px">${todos('servicios').map((s) => `<div class="fila entre"><span class="crece">${h(s.nombre)}</span><b class="num">${dinero(s.precio)}</b>${chip(s.iva ? `IVA ${num(c.ivaPct)} %` : 'IVA 0 %', 'gris')}<button class="enlace" data-a="servicio" data-v="${s.id}">Editar</button></div>`).join('')}</div></section><section class="tarjeta"><h2>Productos</h2><div class="lineas" style="margin-top:8px">${todos('productos').map((p) => `<div class="fila entre"><span class="crece">${h(p.nombre)}</span><b class="num">${esDosificable(p) ? '$' + num(p.precio, 4, 2) + ' por mL' : dinero(p.precio)}</b><button class="enlace" data-a="producto" data-v="${p.id}">Editar</button></div>`).join('') || '<p class="suave">Se crean al registrar una entrada en el inventario.</p>'}</div></section>`;
  else if (V.ajuste === 'actividad') cuerpo = `<section class="tarjeta"><h2>Registro de actividad</h2><div class="lineas" style="margin-top:8px">${todos('auditoria').sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 100).map((x) => `<div><b class="fuerte">${h(x.accion)}</b><span class="chico suave" style="display:block">${fechaCorta(diaDe(new Date(x.fecha)))} ${horaDe(x.fecha)} · ${h(x.por)} · ${h(x.rol)}</span></div>`).join('') || '<p class="suave">Sin actividad.</p>'}</div></section>`;
  else cuerpo = `<section class="tarjeta pila"><h2>Respaldo</h2><p>El respaldo guarda en un archivo todos los datos de la clínica, menos los usuarios y sus contraseñas. Al restaurarlo se reemplaza lo que exista en este navegador.</p><div class="fila envuelve"><button class="boton b-lin" data-a="respaldo">${icono('descargar')} Crear respaldo</button><label class="boton b-lin">${icono('subir')} Restaurar<input type="file" accept=".json,application/json" data-restaurar hidden></label></div></section><section class="tarjeta pila"><h2>Registro de animales</h2><p>Lista de pacientes con microchip, propietario y contacto en CSV.</p><button class="boton b-lin" style="justify-self:start" data-a="csv-animales">${icono('descargar')} Exportar animales</button></section><section class="tarjeta pila br"><h2>${DB.clinica === 'demo' ? 'Volver a los datos de ejemplo' : 'Vaciar la clínica'}</h2><p>Borra lo registrado en este navegador para ${h(c.nombre)} y ${DB.clinica === 'demo' ? 'carga de nuevo la demostración con la fecha de hoy' : 'la deja vacía'}.</p><button class="boton b-sua" style="justify-self:start" data-a="reiniciar">${icono('refrescar')} ${DB.clinica === 'demo' ? 'Restablecer ejemplo' : 'Vaciar'}</button></section>`;
  return { titulo: 'Ajustes', sub: h(c.nombre), volver: ['#/inicio', 'Inicio'], html: `<div class="pila" style="max-width:720px">${filtros('ajuste', [['clinica', 'Clínica'], ['usuarios', 'Usuarios'], ['precios', 'Precios'], ['actividad', 'Actividad'], ['datos', 'Datos']], V.ajuste)}${cuerpo}</div>` };
};
