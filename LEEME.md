# VetCalc Hospital

Prototipo de gestión para clínicas veterinarias que une la agenda, la historia clínica, el inventario, la caja y los reportes. Está hecho con HTML, CSS y JavaScript, no necesita instalar paquetes ni compilar, y guarda los datos en el navegador con IndexedDB. Por eso funciona igual en la computadora y en Vercel, sin servidor ni claves de API.

## Perfiles de prueba

La contraseña de los tres es `demo1234`. En la pantalla de ingreso también se puede tocar el nombre del perfil para llenar los datos.

| Perfil | Email | Módulos |
|---|---|---|
| Administrador | admin@vetcalc.demo | Todos y Ajustes |
| Veterinario | veterinario@vetcalc.demo | Inicio, Agenda, Pacientes, Consulta, Inventario |
| Recepción | recepcion@vetcalc.demo | Inicio, Agenda, Pacientes, Caja |

## Probar en la computadora

1. Extrae el ZIP en una carpeta. No lo abras desde dentro del ZIP.
2. Haz doble clic en `index.html`.

Para probar también la instalación y el uso sin conexión hace falta abrirlo con un servidor local. Con Node instalado, abre una terminal en la carpeta, ejecuta `npx serve` y entra a la dirección que aparece. La extensión Live Server de VS Code también sirve.

## Recorrido de prueba

1. Entra como Administrador y abre Consulta, luego Luna.
2. La calculadora ya tiene metronidazol, 28,5 kg y 15 mg/kg. Debe dar 8,55 mL y 427,5 mg.
3. Pulsa Agregar a la consulta. El lote L2407 baja a 111,45 mL y la cuenta sube a $24,50.
4. Pulsa Finalizar consulta. Se abre el cobro.
5. Elige Tarjeta rechazada y cobra. La cuenta debe seguir pendiente.
6. Cambia a Tarjeta aprobada y cobra. Aparece el comprobante 001-001-000000015 y la caja del día llega a $184,50.
7. Pulsa Registrar salida. La agenda muestra el recorrido completo con los minutos de cada tramo.
8. Abre otra pestaña como Recepción y agenda una cita. La primera pestaña se actualiza sola.

Para empezar de cero está el botón Restablecer ejemplo en Ajustes, sección Datos. La opción Clínica Nueva sin datos de la pantalla de ingreso permite probar el sistema vacío.

## Pruebas de los cálculos

Con Node instalado, desde la carpeta del proyecto:

```
node --test pruebas/calculos.test.js
```

## Subir a Vercel sin Git

1. Inicia sesión en Vercel y entra a https://vercel.com/drop
2. Arrastra la carpeta extraída.
3. Elige tu equipo, escribe el nombre `vetcalc-hospital` y pulsa Deploy.

Para publicar una versión nueva en el mismo enlace, arrastra la carpeta sobre ese proyecto dentro del panel de Vercel.

## Subir a Vercel con GitHub

1. Crea un repositorio nuevo, distinto al de la versión 1.0.
2. Dentro de la carpeta ejecuta:

```
git init
git add .
git commit -m "VetCalc Hospital, primer prototipo"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/vetcalc-hospital.git
git push -u origin main
```

3. En https://vercel.com/new importa el repositorio. En Framework Preset elige Other, deja vacío el comando de compilación y pulsa Deploy.

Desde ese momento cada `git push` publica la versión nueva.

## Qué es simulado

- El pago con tarjeta no se conecta a ningún banco y no pide números de tarjeta.
- El comprobante tiene una clave de 49 dígitos en ambiente de pruebas, pero no se firma ni se envía al SRI y no tiene validez tributaria.
- Los pacientes, precios, tiempos y la medición antes del sistema son datos de ejemplo.

## Límites del prototipo

- Los datos viven en el navegador de cada equipo. Dos computadoras no comparten información y borrar los datos del sitio elimina lo registrado. El respaldo de Reportes permite pasarlos a otro equipo.
- El ingreso separa los perfiles para la demostración, pero no protege los datos frente a alguien con acceso al equipo. No se deben registrar datos reales de propietarios.
- Las dosis del catálogo son las de la versión 1.0 y deben confirmarse con la ficha del producto antes de usarse en un paciente.

## Archivos

| Archivo | Contenido |
|---|---|
| `js/calculos.js` | Fórmulas, lotes, IVA y clave de acceso |
| `js/datos.js` | Datos de ejemplo |
| `js/db.js` | Base de datos local |
| `js/negocio.js` | Permisos, citas, inventario y cobros |
| `js/vistas.js` | Pantallas |
| `js/app.js` | Navegación, formularios y botones |
| `js/fondo.js` | Animales del fondo y cada cuánto cambian |
| `css/app.css` | Diseño |
| `img/fondo/CREDITOS.md` | Autores de las fotos añadidas |
| `sw.js` | Uso sin conexión |
| `vercel.json` | Cabeceras de seguridad para Vercel |
