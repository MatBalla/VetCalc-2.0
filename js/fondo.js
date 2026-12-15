// Animales del fondo. Hay tres lugares y cada cierto tiempo uno cambia con un fundido suave.
// Cada animal va donde su recorte se ve natural: arriba se asoman, en el centro van enteros
// y abajo salen desde el borde de la pantalla.
const Fondo = {
  CADA: 7000,
  lugares: {
    arriba: ['gato', 'mono', 'patito', 'canario', 'gato-sentado', 'gato-naranja'],
    centro: ['vaca', 'tortuga', 'cerdo', 'pato', 'cabritos', 'gallina', 'cordero', 'cuy', 'gato-pelota'],
    abajo: ['perro', 'caballo', 'guacamayo', 'gatito', 'alpaca', 'conejo', 'perro2', 'hamster', 'gato-negro'],
  },
  estado: {},
  turno: 0,

  iniciar() {
    const capa = document.createElement('div');
    capa.id = 'fondo';
    capa.setAttribute('aria-hidden', 'true');
    Object.entries(Fondo.lugares).forEach(([lugar, lista]) => {
      const caja = document.createElement('div');
      caja.className = 'lugar ' + lugar;
      const [a, b] = [new Image(), new Image()];
      a.alt = ''; b.alt = '';
      a.src = `img/fondo/${lista[0]}.webp`;
      a.className = 'visible';
      a.dataset.animal = lista[0];
      caja.append(a, b);
      capa.append(caja);
      // El primero es el de siempre y los demás salen en un orden distinto cada vez
      const resto = lista.slice(1).sort(() => Math.random() - 0.5);
      Fondo.estado[lugar] = { visible: a, oculta: b, cola: [...resto, lista[0]] };
    });
    document.body.prepend(capa);
    const quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!quieto) setInterval(() => { if (!document.hidden) Fondo.cambiar(); }, Fondo.CADA);
  },

  async cambiar() {
    const nombres = ['centro', 'abajo', 'arriba'];
    const e = Fondo.estado[nombres[Fondo.turno++ % 3]];
    const animal = e.cola.shift();
    e.cola.push(animal);
    e.oculta.src = `img/fondo/${animal}.webp`;
    e.oculta.dataset.animal = animal;
    // Se espera a que la imagen esté lista. Si no carga, se queda el animal actual
    try { await e.oculta.decode(); } catch { return; }
    e.oculta.className = 'visible';
    e.visible.className = '';
    [e.visible, e.oculta] = [e.oculta, e.visible];
  },
};
Fondo.iniciar();
