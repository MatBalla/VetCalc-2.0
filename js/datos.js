// Datos de ejemplo. Todas las personas, precios y tiempos son inventados.

const CLAVE_DEMO = 'demo1234';
const USUARIOS_DEMO = [
  { id: 'u-admin', nombre: 'Dra. Paredes', email: 'admin@vetcalc.demo', rol: 'admin' },
  { id: 'u-vet', nombre: 'Dr. Molina', email: 'veterinario@vetcalc.demo', rol: 'vet' },
  { id: 'u-recep', nombre: 'Sofía Vera', email: 'recepcion@vetcalc.demo', rol: 'recepcion' },
];

const Semilla = {
  base(clinica) {
    const c = [];
    const put = (t, v) => c.push({ t, v });
    put('config', {
      id: 'clinica', nombre: clinica.nombre, ruc: '9999999999001', direccion: 'Quito, Ecuador', ivaPct: 15,
      secuencial: clinica.id === 'demo' ? 15 : 1, rucProveedor: '9999999999001', diasAviso: 30,
      antes: { registro: 6, espera: 18, consulta: 28, cobro: 14, total: 66, perdidas: 14, porVet: 9 },
    });
    USUARIOS_DEMO.forEach((u) => {
      const sal = nuevoId();
      put('usuarios', { ...u, activo: true, sal, clave: resumenClave(CLAVE_DEMO, sal) });
    });
    [['s-consulta', 'Consulta general', 20], ['s-control', 'Control', 12], ['s-vacuna', 'Aplicación de vacuna', 8],
      ['s-desp', 'Desparasitación', 10], ['s-cirugia', 'Esterilización', 80], ['s-lab', 'Examen de sangre', 25]]
      .forEach(([id, nombre, precio]) => put('servicios', { id, nombre, precio, iva: true }));
    return c;
  },

  demo() {
    const c = [];
    const put = (t, v) => { c.push({ t, v }); return v; };
    const H = hoy();
    const enHora = (dia, hora) => { const [x, y] = hora.split(':'); const f = new Date(dia + 'T12:00:00'); f.setHours(+x, +y, 0, 0); return f.toISOString(); };

    const duenos = [['o1', 'Carla Pazmiño', '0991234567', 'carla@ejemplo.com'], ['o2', 'María Torres', '0990000002', 'maria@ejemplo.com'],
      ['o3', 'Juan Pérez', '0990000003', 'juan@ejemplo.com'], ['o4', 'Andrés Salazar', '0990000004', 'andres@ejemplo.com'],
      ['o5', 'Lucía Vega', '0990000005', 'lucia@ejemplo.com'], ['o6', 'Rosa Cevallos', '0990000006', 'rosa@ejemplo.com'],
      ['o7', 'Diego Ruiz', '0990000007', 'diego@ejemplo.com'], ['o8', 'Elena Mora', '0990000008', 'elena@ejemplo.com'],
      ['o9', 'Pablo Ríos', '0990000009', 'pablo@ejemplo.com']];
    duenos.forEach(([id, nombre, telefono, email], i) => put('propietarios', {
      id, nombre, telefono, email, cedula: '',
      consentimiento: ['o5', 'o7'].includes(id) ? null : { fecha: sumarDias(H, -i), por: 'Sofía Vera' },
    }));

    const pac = (id, nombre, especie, sexo, raza, meses, pesoKg, propietarioId, estado, extra = {}) => put('pacientes', {
      id, nombre, especie, sexo, raza, nacimiento: sumarDias(H, -Math.round(meses * 30.44)), pesoKg, propietarioId, estado,
      pesos: [{ dia: sumarDias(H, -280), kg: redondear(pesoKg * 0.98, 1) }, { dia: sumarDias(H, -120), kg: pesoKg }],
      alergias: '', vacuna: null, microchip: '', creado: sumarDias(H, -280), ...extra,
    });
    pac('p1', 'Luna', 'canine', 'H', 'Labrador', 60, 28.5, 'o1', 'Estable', { vacuna: { nombre: 'Rabia', dia: sumarDias(H, 38) } });
    pac('p2', 'Michi', 'feline', 'M', 'Siamés', 30, 4.2, 'o2', 'Estable', { vacuna: { nombre: 'Rabia', dia: H } });
    pac('p3', 'Rocky', 'canine', 'M', 'Labrador', 84, 31, 'o3', 'En cirugía');
    pac('p4', 'Firulais', 'canine', 'M', 'Mestizo', 48, 12.5, 'o4', 'Observación');
    pac('p5', 'Nala', 'canine', 'H', 'Mestiza', 20, 9.8, 'o5', 'Estable');
    pac('p6', 'Bruno', 'canine', 'M', 'Schnauzer', 72, 9.1, 'o4', 'Estable');
    pac('p7', 'Pelusa', 'feline', 'H', 'Mestiza', 10, 3.8, 'o6', 'Estable');
    pac('p8', 'Thor', 'canine', 'M', 'Pastor alemán', 54, 34.2, 'o7', 'Estable', { alergias: 'Meloxicam' });
    pac('p9', 'Kira', 'canine', 'H', 'Beagle', 40, 11.3, 'o8', 'Estable');
    pac('p10', 'Simba', 'feline', 'M', 'Mestizo', 66, 5.1, 'o9', 'Estable');

    const prod = (id, nombre, farmacoId, conc, unidad, plural, contenido, minimo, precio, lote, vence, unidades) => {
      put('productos', { id, nombre, farmacoId, conc, unidad, plural, contenido, minimo, precio, iva: true });
      put('lotes', { id: 'l-' + id, productoId: id, lote, vence, cantidad: unidades * contenido });
    };
    // contenido en mL por unidad cuando el producto se dosifica, precio por mL o por unidad
    prod('metro', 'Metronidazol 50 mg/mL', 'metronidazole', 50, 'frasco', 'frascos', 20, 4, 0.5263, 'L2407', sumarDias(H, 100), 6);
    prod('amoxi', 'Amoxicilina 50 mg/mL', 'amoxicillin', 50, 'frasco', 'frascos', 20, 4, 0.6, 'A1103', sumarDias(H, 280), 2);
    prod('melo', 'Meloxicam 1,5 mg/mL', 'meloxicam', 1.5, 'frasco', 'frascos', 10, 3, 1.2, 'M0856', sumarDias(H, 20), 8);
    prod('dexa', 'Dexametasona 4 mg/mL', 'dexamethasone', 4, 'frasco', 'frascos', 10, 3, 1, 'D2201', sumarDias(H, 340), 1);
    prod('propo', 'Propofol 10 mg/mL', 'propofol', 10, 'frasco', 'frascos', 20, 2, 0.9, 'P0912', sumarDias(H, 190), 5);
    prod('ringer', 'Suero Ringer 500 mL', null, 0, 'bolsa', 'bolsas', 1, 6, 4, 'R3345', sumarDias(H, 430), 14);
    prod('iver', 'Ivermectina 1 %', null, 10, 'frasco', 'frascos', 50, 3, 0.4, 'I0718', sumarDias(H, 160), 7);
    prod('rabia', 'Vacuna antirrábica', null, 0, 'dosis', 'dosis', 1, 5, 12, 'V5521', sumarDias(H, 45), 10);
    prod('trama', 'Tramadol 50 mg/mL', 'tramadol', 50, 'frasco', 'frascos', 10, 2, 0.8, 'T0420', sumarDias(H, 250), 4);
    prod('jeringa', 'Jeringas 5 mL', null, 0, 'unidad', 'unidades', 1, 50, 0.35, 'J1190', sumarDias(H, 740), 120);

    // Movimientos de los días anteriores
    const uso = (productoId, n, cantidad, salto) => {
      for (let i = 0; i < n; i++) put('movimientos', {
        id: `m-${productoId}-${i}`, fecha: enHora(sumarDias(H, -1 - ((i * salto) % 13)), `${9 + (i % 8)}:${(i * 7) % 60}`),
        tipo: 'salida', productoId, loteId: 'l-' + productoId, cantidad, motivo: 'consulta de ejemplo', por: 'Dr. Molina', ejemplo: true,
      });
    };
    uso('metro', 18, 4.5, 1); uso('rabia', 12, 1, 2); uso('melo', 9, 1.4, 3);
    put('movimientos', { id: 'm-ringer-e', fecha: enHora(sumarDias(H, -1), '17:20'), tipo: 'entrada', productoId: 'ringer', loteId: 'l-ringer', cantidad: 10, costo: 25, motivo: 'compra', por: 'Dra. Paredes', ejemplo: true });

    // Consultas anteriores de Luna, para que la ficha tenga historial
    const previa = (id, dias, motivo, s, o, a, p) => put('consultas', {
      id, citaId: null, pacienteId: 'p1', motivo, inicio: enHora(sumarDias(H, -dias), '10:00'), vet: 'Dr. Molina', estado: 'finalizada',
      signos: { temp: 38.4, fc: 92, fr: 20, peso: dias > 200 ? 27.9 : 28.5 }, s, o, a, p, tratamientos: [], notas: [],
    });
    previa('k-1', 116, 'Vacunación anual', 'Acude para su refuerzo anual.', 'Examen físico sin alteraciones.', 'Paciente apta para vacunación.', 'Se aplica la vacuna y se programa el siguiente refuerzo.');
    previa('k-2', 280, 'Control de peso', 'Control de rutina.', 'Peso 27,9 kg y condición corporal adecuada.', 'Peso dentro de lo esperado.', 'Mantener la dieta actual.');

    // Registro de tiempos de los últimos 10 días laborables
    let dia = H;
    for (let d = 0; d < 10; d++) {
      do { dia = sumarDias(dia, -1); } while (new Date(dia + 'T12:00:00').getDay() === 0);
      for (let i = 0; i < 11; i++) {
        const o = ((i * 4 + d) % 11) - 5;
        const registro = 3 + Math.trunc(o / 4);
        const espera = 9 + o;
        const consulta = 27 - o * 2;
        const cobro = 7 + Math.trunc(o / 3);
        const salida = 2 - Math.trunc(o / 5);
        put('tiempos', { id: `t-${d}-${i}`, dia, registro, espera, consulta, cobro, salida, total: registro + espera + consulta + cobro + salida, acceso: 3 + Math.trunc(o / 3), perdida: false, ejemplo: true });
      }
      put('tiempos', { id: `t-${d}-x`, dia, perdida: true, ejemplo: true });
    }
    return c.concat(Semilla.jornada());
  },

  // Agenda de hoy con los pacientes de ejemplo. También sirve para otro día de demostración
  jornada() {
    const c = [];
    const put = (t, v) => { c.push({ t, v }); return v; };
    const H = hoy();
    const ya = Date.now();
    const hace = (min) => new Date(ya - min * 60000).toISOString();
    const pre = H + '-';
    const cita = (n, hora, pacienteId, motivo, estado, marcas = {}) => put('citas', {
      id: pre + 'c' + n, dia: H, hora, pacienteId, motivo, estado, marcas,
      solicitada: new Date(new Date(sumarDias(H, -3) + 'T16:20:00')).toISOString(), ejemplo: estado !== 'agendada',
    });
    // Atención ya cerrada: los minutos se cuentan desde que se cargan los datos
    const cerrada = (n, hora, pacienteId, motivo, salio, t, items, metodo, sec) => {
      const total = t.reduce((a, b) => a + b, 0);
      const m = { llegada: hace(salio + total) };
      ['registro', 'inicio', 'fin', 'cobro', 'salida'].reduce((ac, k, i) => { const s = ac - t[i]; m[k] = hace(salio + s); return s; }, total);
      cita(n, hora, pacienteId, motivo, 'finalizada', m);
      const cuentaId = pre + 'q' + n;
      put('cuentas', { id: cuentaId, citaId: pre + 'c' + n, pacienteId, estado: 'pagada', items });
      const tot = totalesCuenta(items, 15);
      const numero = '001-001-' + String(sec).padStart(9, '0');
      const p = { p6: ['Bruno', 'Andrés Salazar'], p9: ['Kira', 'Elena Mora'], p10: ['Simba', 'Pablo Ríos'] }[pacienteId];
      put('cobros', { id: pre + 'b' + n, dia: H, fecha: m.cobro, cuentaId, pacienteId, paciente: p[0], cliente: p[1], items, ...tot, ivaPct: 15, metodo,
        referencia: 'SIM-' + String(sec).padStart(6, '0'), numero, clave: claveAcceso({ dia: H, ruc: '9999999999001', serie: '001001', secuencial: sec }), por: 'Sofía Vera', ejemplo: true });
      put('tiempos', { id: pre + 'c' + n, dia: H, ...tramosCita(m), acceso: 3, perdida: false, ejemplo: true });
    };
    const it = (desc, precio) => ({ id: nuevoId(), desc, precio, iva: true, tipo: 'servicio' });
    cerrada(1, '07:30', 'p10', 'Examen de sangre y limpieza', 95, [3, 9, 27, 7, 2], [it('Consulta general', 20), it('Examen de sangre', 25), it('Limpieza dental', 50)], 'Transferencia', 12);
    cerrada(2, '08:00', 'p9', 'Control general y examen', 60, [4, 12, 29, 8, 2], [it('Consulta general', 20), it('Examen de sangre', 25)], 'Tarjeta de prueba', 13);
    cerrada(3, '08:30', 'p6', 'Control de peso', 35, [2, 6, 25, 6, 2], [it('Consulta general', 20)], 'Efectivo', 14);

    cita(4, '09:00', 'p1', 'Vómito y falta de apetito', 'en_consulta', { llegada: hace(20), registro: hace(17), inicio: hace(8) });
    put('consultas', {
      id: pre + 'k4', citaId: pre + 'c4', pacienteId: 'p1', motivo: 'Vómito y falta de apetito', inicio: hace(8), vet: 'Dr. Molina', estado: 'borrador',
      signos: { temp: 38.6, fc: 96, fr: 22, peso: 28.5 },
      s: 'Vómito ocasional desde ayer, apetito disminuido y consumo normal de agua.',
      o: 'Temperatura 38,6 °C, frecuencia cardíaca 96 lpm, mucosas rosadas, abdomen sin dolor a la palpación.',
      a: 'Gastroenteritis leve, sin signos de deshidratación.',
      p: 'Dieta blanda por 3 días, control en 72 horas y tratamiento con metronidazol.',
      tratamientos: [], notas: [],
    });
    put('cuentas', { id: pre + 'q4', citaId: pre + 'c4', consultaId: pre + 'k4', pacienteId: 'p1', estado: 'abierta', items: [it('Consulta general', 20)] });
    cita(5, '09:30', 'p2', 'Vacunación anual', 'en_sala', { llegada: hace(10), registro: hace(7) });
    cita(6, '10:00', 'p3', 'Revisión posoperatoria', 'agendada');
    cita(7, '10:30', 'p5', 'Desparasitación', 'agendada');
    cita(8, '11:00', 'p8', 'Control de cojera', 'agendada');
    cita(9, '11:30', 'p7', 'Esterilización', 'agendada');
    return c;
  },
};
