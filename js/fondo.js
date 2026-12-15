// Animales del fondo. Hay tres lugares y en cada uno se turnan varios animales con un fundido suave.
// Cambian los tres al entrar a otro apartado y, si la persona se queda en el mismo, uno cada cierto tiempo.
// Arriba van los que se asoman, en el centro los de cuerpo entero y abajo los que salen desde el borde.
const Fondo = {
  CADA: 7000,
  FUNDIDO: 1300,
  lugares: {
    arriba: ['gato', 'mono', 'patito', 'canario', 'gato-sentado', 'gato-naranja'],
    centro: ['vaca', 'tortuga', 'cerdo', 'pato', 'cabritos', 'gallina', 'cordero', 'cuy', 'gato-pelota'],
    abajo: ['perro', 'caballo', 'guacamayo', 'gatito', 'alpaca', 'conejo', 'perro2', 'hamster', 'gato-negro'],
  },
  estado: {},
  turno: 0,
  reloj: null,

  // Para no juntar dos animales parecidos en la misma pantalla
  familia: (a) => (a.startsWith('gat') ? 'gato' : a.startsWith('perro') ? 'perro' : a.startsWith('pat') ? 'pato' : a),
  ruta: (a) => `img/fondo/${a}.webp`,

  mezclar(lista) {
    const l = [...lista];
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  },

  iniciar() {
    const capa = document.createElement('div');
    capa.id = 'fondo';
    capa.setAttribute('aria-hidden', 'true');
    Object.entries(Fondo.lugares).forEach(([lugar, lista]) => {
      const caja = document.createElement('div');
      caja.className = 'lugar ' + lugar;
      capa.append(caja);
      Fondo.estado[lugar] = { caja, cola: Fondo.mezclar(lista), animal: '', pedido: 0 };
    });
    document.body.prepend(capa);
    Fondo.cambiarTodos();
    // Las demás imágenes se cargan después, para que el cambio de apartado sea inmediato
    window.addEventListener('load', () => setTimeout(() => {
      Object.values(Fondo.lugares).flat().forEach((a) => { new Image().src = Fondo.ruta(a); });
    }, 800));
  },

  cambiarTodos() {
    ['arriba', 'centro', 'abajo'].forEach(Fondo.cambiar);
    clearInterval(Fondo.reloj);
    Fondo.reloj = setInterval(() => {
      if (!document.hidden) Fondo.cambiar(['centro', 'abajo', 'arriba'][Fondo.turno++ % 3]);
    }, Fondo.CADA);
  },

  async cambiar(lugar) {
    const e = Fondo.estado[lugar];
    const otros = Object.values(Fondo.estado).filter((x) => x !== e && x.animal).map((x) => Fondo.familia(x.animal));
    const i = Math.max(0, e.cola.findIndex((a) => !otros.includes(Fondo.familia(a))));
    const [animal] = e.cola.splice(i, 1);
    e.cola.push(animal);
    e.animal = animal;
    const pedido = ++e.pedido;
    const img = new Image();
    img.alt = '';
    img.dataset.animal = animal;
    img.src = Fondo.ruta(animal);
    // Se espera a que la imagen esté lista. Si no carga, se queda el animal actual
    try { await img.decode(); } catch { return; }
    if (pedido !== e.pedido) return;
    const anteriores = [...e.caja.children];
    e.caja.append(img);
    img.getBoundingClientRect();
    img.className = 'visible';
    anteriores.forEach((x) => { x.className = ''; setTimeout(() => x.remove(), Fondo.FUNDIDO + 100); });
  },
};
Fondo.iniciar();
