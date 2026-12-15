// Utilidades de texto, fecha, número y descarga

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

// Todo dato que escribe una persona pasa por aquí antes de llegar al HTML
const h = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const icono = (n, cls = '') =>
  `<svg class="ico ${n === 'huella' ? 'ico-lleno' : ''} ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;

const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const copia = (o) => JSON.parse(JSON.stringify(o));
const dos = (n) => String(n).padStart(2, '0');

const diaDe = (f) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
const hoy = () => diaDe(new Date());
const ahora = () => new Date().toISOString();
const sumarDias = (dia, n) => {
  const [a, m, d] = dia.split('-').map(Number);
  return diaDe(new Date(a, m - 1, d + n));
};
const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
const horaDe = (iso) => { const f = new Date(iso); return dos(f.getHours()) + ':' + dos(f.getMinutes()); };

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fechaLarga = (dia) => {
  const f = new Date(dia + 'T12:00:00');
  return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}`;
};
const fechaCorta = (dia) => (dia ? dia.slice(0, 10).split('-').reverse().join('/') : '');

// Decimales con coma y enteros sin separador de miles
const num = (n, max = 2, min = 0) => {
  let t = Number(n || 0).toFixed(max);
  if (max > min) t = t.replace(new RegExp(`(\\.\\d{${min}}\\d*?)0+$`), '$1').replace(/\.$/, '');
  return t.replace('.', ',');
};
const dinero = (n) => (n < 0 ? '−$' : '$') + Math.abs(Number(n || 0)).toFixed(2).replace('.', ',');
const leerNum = (t) => {
  const s = String(t ?? '').trim().replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
};
const textoVolumen = (v) => num(v, 3, 2) + ' mL';
const sinTildes = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// SHA-256 propio porque crypto.subtle no existe al abrir el archivo por red local
function sha256(texto) {
  const K = sha256.K || (sha256.K = (() => {
    const k = [];
    for (let n = 2; k.length < 64; n++) {
      let primo = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) { primo = false; break; }
      if (primo) k.push(((Math.cbrt(n) % 1) * 4294967296) | 0);
    }
    return k;
  })());
  let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const b = [...new TextEncoder().encode(texto)];
  const largo = b.length * 8;
  b.push(0x80);
  while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(Math.floor(largo / 2 ** (8 * i)) & 255);
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let p = 0; p < b.length; p += 64) {
    const w = [];
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = (b[p + i * 4] << 24) | (b[p + i * 4 + 1] << 16) | (b[p + i * 4 + 2] << 8) | b[p + i * 4 + 3];
      else {
        const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
    }
    let [a, c, d, e, f, g, i2, j] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (j + (rot(f, 6) ^ rot(f, 11) ^ rot(f, 25)) + ((f & g) ^ (~f & i2)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
      j = i2; i2 = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0;
    }
    H = [a, c, d, e, f, g, i2, j].map((x, i) => (x + H[i]) | 0);
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
const resumenClave = (clave, sal) => {
  let r = sal + clave;
  for (let i = 0; i < 1500; i++) r = sha256(sal + r);
  return r;
};

function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// CSV para Excel en español: separa con punto y coma y neutraliza fórmulas
function csv(filas) {
  const celda = (v) => {
    let t = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(t) && !/^-?\d+(,\d+)?$/.test(t)) t = "'" + t;
    return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  return '﻿' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
}

if (typeof module !== 'undefined') module.exports = { num, dinero, leerNum, sha256, csv, sumarDias, diasEntre, h };
