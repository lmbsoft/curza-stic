# Pruebas automáticas

Scripts de [Playwright](https://playwright.dev/) que recorren las misiones de los simuladores agregados en noviembre de 2026 y verifican que se puedan completar, que no haya errores de JavaScript y que no haya scroll horizontal en un teléfono (360 px).

## Requisitos

- Node.js y Playwright con Chromium (`npm i -D playwright` y `npx playwright install chromium`; en las sesiones en la nube de Claude Code ya vienen instalados).
- Se corren **desde la raíz del repositorio**: `node pruebas/calc-gp-1.js`.
- Las capturas van a la carpeta temporal del sistema (`curza-stic-capturas`) o a la que indique la variable `CAPTURAS`.

## Qué prueba cada una

| Script | Simulador | Tarda | Qué verifica |
|---|---|---|---|
| `indice.js` | `index.html` | segundos | Que todas las tarjetas apunten a archivos existentes |
| `bi-gp-1.js`, `bi-gp-2.js`, `bi-gp-3.js` | Estudio de informes, caso 2 | ~1 min c/u | Las misiones de las tres etapas, con respuestas correctas e incorrectas |
| `bi-gp-datos.js` | `bi-gp-datos/index.html` | segundos | Descargas existentes, botón copiar, 360 px |
| `calc-gp-1.js` | Planilla · Liquidación y plazos | ~1 min | Las 14 misiones y el motor (errores que se propagan, VERDADERO/FALSO, moneda) |
| `calc-gp-2.js` | Planilla · Registro de licencias | ~1 min | Las 12 misiones, dinámicas, CSV con comillas, persistencia |
| `writer-gp.js` | Procesador · Documentos de RRHH | ~1 min | Las 6 misiones, combinación de correspondencia |
| `ofimatica-archivos.js` | `ofimatica-gp-archivos/index.html` | segundos | Los 39 enlaces de descarga y el portapapeles |
| `ofimatica-movil.js` | las tres de ofimática | segundos | Capturas a 360 px |
| `dron-ii-carga.js` | Dron II | segundos | Que cargue WebGL, despegue y vuele |
| `dron-ii-misiones.js` | Dron II | ~5 min | Las 9 misiones, fotos, álbum, zona restringida |
| `dron-ii-vuelo.js`, `dron-ii-choques.js` | Dron II | ~1 min | Vuelo con teclado, RTH, choque, caída al agua |
| `dron-ii-movil.js` | Dron II | segundos | Retrato y apaisado en teléfono |
| `brazo-ii.js` | Brazo robótico II | ~15 min | Cinemática inversa y los desafíos 1 a 4 y 6 a 8 |
| `brazo-ii-clasificacion.js` | Brazo robótico II | ~5 min | El desafío 5 completo con el programa de ejemplo |
| `brazo-ii-movil.js` | Brazo robótico II | segundos | Disposición a 360 px |

Una prueba pasa cuando todas sus líneas empiezan con `OK` (o muestran el resultado esperado) y termina con `Sin errores de JS`.

## Notas para los simuladores en 3D

- Se lanzan con `--use-angle=swiftshader --enable-unsafe-swiftshader` para tener WebGL sin placa de video. Así anda lento (5 a 18 cuadros por segundo) y **el tiempo simulado avanza más despacio que el real**: por eso las pruebas del brazo esperan tiempo simulado (`__brazo.tSim`) y no milisegundos.
- Los dos simuladores exponen un objeto para las pruebas: `window.__dron` (estado del dron, misiones, `iniciarMision`, `sacarFoto`, `evaluarFoto`…) y `window.__brazo` (`Q`, `fk`, `ik`, `aplicarQ`, `armarDesafio`, `PZ` para la pinza, `setPuntos`, `setPrograma`, `PISTAS`…). Las pruebas ubican el dron o el brazo directamente y después dejan correr la simulación.
