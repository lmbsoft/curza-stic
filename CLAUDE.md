# Notas del proyecto (para retomar ajustes)

Sitio estático de simuladores educativos del Seminario de TIC (CURZA, UNComa), publicado con GitHub Pages desde la rama `main`. Este archivo resume cómo está armado lo que se agregó en noviembre de 2026 y las convenciones acordadas, para poder hacer ajustes sin volver a investigar todo.

## Convenciones acordadas

- **No se modifican los simuladores existentes.** Las versiones nuevas son archivos nuevos y en `index.html` solo se agregan tarjetas (debajo o al lado de las originales).
- Cada simulador es **un solo archivo HTML autónomo**: CSS y JS adentro, sin dependencias externas, funciona sin conexión. Los 3D usan WebGL puro.
- Textos en **español rioplatense** (voseo). Los datos y lugares de los casos son **ficticios** (Municipalidad / valle de Bahía Serena).
- Nombres de funciones y menús **tal como los muestra LibreOffice en español** (verificados con las traducciones oficiales): REDONDEAR (no REDONDEO), DIAS (no DIFDÍAS), MAYUSC, DIA, DIA.LAB, DIAS.LAB, AÑOS, MEDIANA, SI.ERROR; «Filtro estándar», «Sin duplicados»; en la dinámica, Suma, Recuento, Promedio, Mediana, Máximo y Mínimo; en Writer, «Título general», «Numeración 1», «Numeración y bolos», «Recuento de páginas», «Incluir total de páginas», «Campos de combinación de correspondencia», «Editar documentos individuales».
- Flujo de trabajo: se desarrolla en una rama, se prueba (ver `pruebas/README.md`) y, cuando el usuario lo pide, se publica con *fast-forward* a `main`. Pages despliega solo.
- Los videos quedan para otra etapa.

## Qué se agregó

| Tarjeta en el índice | Archivo(s) | Contenido |
|---|---|---|
| Estudio de informes · Caso 2 (gestión pública y RRHH) | `bi-gp-1-fuentes.html`, `bi-gp-2-informes.html`, `bi-gp-3-interactivo.html`, `bi-gp-datos/` | 8 + 8 + 9 misiones estilo Looker Studio; tablas en CSV, TSV y XLSX |
| Ofimática · Caso 2 | `writer-gp-maqueta.html` (6 misiones), `calc-gp-1-formulas.html` (14), `calc-gp-2-datos.html` (12), `ofimatica-gp-archivos/` | Documentos de RRHH, liquidación y plazos, registro de licencias; archivos CSV, TSV, ODS, TXT, ODT y DOCX |
| Dron II · Valle de Bahía Serena (al lado del modo libre) | `modo-libre-ii.html` | FPV 3D: 9 misiones con estrellas, paseo libre y álbum de 12 postales |
| Brazo robótico II · Celda de trabajo (al lado del original) | `brazo-ii.html` | Brazo de 5 ejes: 8 desafíos y taller libre |

Claves de `localStorage` (para borrar progreso o evitar choques con otros simuladores): `simdron.bigp1.`, `simdron.bigp2.`, `simdron.bigp3.`, `ofimatica.calcgp1.*`, `ofimatica.calcgp2.*`, `ofimatica.writergp.*`, `simdron2.progreso`, `simdron2.visto`, `brazo2.*` (progreso y trabajo por desafío).

## Datos de los casos (no editar a mano)

Los datos se generan con scripts que además **verifican que cada misión siga siendo cierta** y los insertan en los HTML entre las marcas `/*@@DATOS-INICIO@@*/` y `/*@@DATOS-FIN@@*/`:

```bash
python3 bi-gp-datos/generar_datos.py                      # caso BI: tablas e inserción en bi-gp-*
python3 ofimatica-gp-archivos/generar_archivos.py         # ofimática: datos, inserción y archivos ODS/ODT/DOCX
python3 ofimatica-gp-archivos/generar_archivos.py --sin-archivos   # solo insertar datos (sin LibreOffice)
```

- Se corren desde la raíz. `--resumen` imprime las cifras clave. Después, borrar `bi-gp-datos/__pycache__` y `ofimatica-gp-archivos/__pycache__`.
- El de ofimática importa el de BI: las licencias, los expedientes y el personal son los mismos en los dos casos.
- Los ODS y ODT salen de LibreOffice (`soffice --headless`); los DOCX y XLSX, de `python-docx` y `openpyxl`.
- Si se cambia un dato y una misión deja de cumplirse, el script lo dice y no inserta nada.

## Dron II (`modo-libre-ii.html`)

- Coordenadas en metros: x hacia el este, y hacia arriba, z hacia el sur (el norte es −z). El valle mide 2,2 km (±1100 m). Rumbo 0 = norte.
- El relieve sale de `altura(x,z)` (río `zr`, barda `zb`, costa `xcost`, pueblo `TOWN`); el dibujo y los choques usan la misma malla (`hT`).
- `MISIONES` (arreglo) define cada misión: clima, hora, viento, base, objetivos (`despegar`, `altura`, `giro`, `fotos`, `pregunta`, `aterrizar`, `aros`), umbrales de estrellas y lección. Los puntos fotografiables están en `POIS` (álbum) y en `poisMision()` (misiones).
- Clima en `CLIMAS`, hora en `HORAS`, bases de despegue en `BASES`.

## Brazo robótico II (`brazo-ii.html`)

- Medidas en metros, mesa en y = 0, base del robot en el origen, adelante = +z. Brazo: hombro a 0,30 m, brazo 0,40, antebrazo 0,36, pinza 0,15. Límites de cada eje en `LIM`; posición inicial en `HOME`.
- `fk()` y `ik()` (cinemática directa e inversa, codo arriba). El modo cartesiano mantiene la pinza a −90°.
- `DES` (arreglo) define los desafíos; `armarDesafio()` arma estaciones, objetos y superficies; `verificar()` decide cuándo se completan. Programas de ejemplo en `PISTAS`.
- El programa se ejecuta con generadores (`ejecutar`, `moverArt`, `moverLin`): cada `yield` es un cuadro de simulación.

## Pruebas

Ver `pruebas/README.md`. Todas pasaban al publicar (noviembre de 2026).
