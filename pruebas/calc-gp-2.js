// Recorre las 12 misiones de calc-gp-2-datos.html.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
const URL = BASE + 'calc-gp-2-datos.html';
const SHOT = OUT + '';
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errores = [];
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('dialog', d => d.accept());
  page.on('console', m => { if (m.type() === 'error') errores.push('console: ' + m.text()); });
  await page.goto(URL);
  await page.keyboard.press('Escape');
  const ver = async (esperado, etiqueta) => {
    await page.click('#btn-check');
    const cls = await page.getAttribute('#runmsg', 'class');
    const txt = (await page.textContent('#runmsg')).slice(0, 150);
    const ok = cls.includes(esperado);
    console.log(`${ok ? 'OK ' : 'FALLA'} ${etiqueta} → ${txt}`);
    if (!ok) process.exitCode = 1;
  };
  const escribir = async (ref, txt) => { await page.click('#cell-' + ref); await page.fill('#fbar', txt); await page.press('#fbar', 'Enter'); };
  const llenar = (de, a) => page.evaluate(([d, h]) => { const p = r => ({ c: r.charCodeAt(0) - 65, r: parseInt(r.slice(1)) - 1 }); fillTo(p(d), p(h)); render(); saveState(); }, [de, a]);
  const mision = async m => { await page.selectOption('#mision', m); };
  const val = ref => page.textContent('#cell-' + ref);
  const dinamica = async (o) => {
    await page.click('#btn-pivot');
    await page.selectOption('#pv-r1', o.r1);
    await page.selectOption('#pv-r2', o.r2 || '');
    await page.selectOption('#pv-c', o.col || '');
    await page.selectOption('#pv-d', o.d);
    await page.selectOption('#pv-fn', o.fn);
    await page.selectOption('#pv-d2', o.d2 || '');
    if (o.fn2) await page.selectOption('#pv-fn2', o.fn2);
    await page.click('#pv-ok');
  };
  const resp = v => page.selectOption('#sel-resp', v);

  // M1
  await mision('m1');
  await escribir('H1', 'Costo'); await escribir('H2', '=F2*G2'); await llenar('H2', 'H46'); await escribir('H48', '=SUMA(H2:H46)');
  console.log('   H8 y H48 con el s/d:', await val('H8'), '|', await val('H48'));
  await ver('bad', 'M1 con el error');
  await escribir('F8', '2');
  await page.evaluate(() => { cells['H48'].fmt = 'cur'; render(); });
  console.log('   total corregido:', await val('H48'));
  await ver('ok', 'M1');
  console.log('   Siguiente visible:', await page.isVisible('#btn-next'));
  await page.click('#btn-next');
  console.log('   misión actual:', await page.inputValue('#mision'));
  // M2
  await page.click('#btn-autof');
  await page.click('[data-afc="4"]');
  const casillas = await page.$$('#af-list input');
  for (const c of casillas) { const v = await c.getAttribute('value'); if (v !== 'Accidente de trabajo') await c.uncheck(); }
  await page.click('#af-ok');
  await ver('ok', 'M2');
  // M3
  await mision('m3');
  await page.click('#btn-stdf');
  await page.selectOption('#sf-f1', 'Área'); await page.selectOption('#sf-o1', '='); await page.fill('#sf-v1', 'Servicios Públicos');
  await page.selectOption('#sf-join', 'Y'); await page.selectOption('#sf-f2', 'Días'); await page.selectOption('#sf-o2', '>='); await page.fill('#sf-v2', '5');
  await page.click('#sf-ok');
  await ver('ok', 'M3');
  // M4
  await mision('m4');
  await dinamica({ r1: 'Área', d: 'Días', fn: 'Suma' });
  await ver('bad', 'M4 sin respuesta');
  await resp('Obras Públicas'); await ver('bad', 'M4 respuesta incorrecta');
  await resp('Servicios Públicos'); await ver('ok', 'M4');
  // M5
  await mision('m5');
  await dinamica({ r1: 'Tipo', col: 'Mes', d: 'Días', fn: 'Suma' });
  console.log('   columnas:', await page.evaluate(() => pivotOut.cols.join(',')));
  await ver('ok', 'M5');
  // M6
  await mision('m6');
  await dinamica({ r1: 'Área', d: 'Días', fn: 'Suma' });
  await ver('bad', 'M6 con Total');
  await page.uncheck('#ch-tot'); await page.fill('#ch-title', 'Días de licencia por área');
  await ver('ok', 'M6');
  await page.screenshot({ path: SHOT + 'calc2-m6.png' });
  // M7
  await mision('m7');
  await page.click('#btn-sort');
  await page.selectOption('#so-f1', 'Área'); await page.selectOption('#so-d1', 'asc');
  await page.selectOption('#so-f2', 'Días'); await page.selectOption('#so-d2', 'desc');
  await page.click('#so-ok');
  console.log('   primeras filas:', await page.evaluate(() => [2, 3, 4, 5].map(r => cellText(3, r - 1) + ' ' + cellText(5, r - 1)).join(' | ')));
  await ver('ok', 'M7');
  // M8
  await mision('m8');
  await dinamica({ r1: 'Área', d: 'Días', fn: 'Suma' });
  await page.click('#pv-filter');
  for (const c of await page.$$('#pf-list input')) { const v = await c.getAttribute('value'); if (!['Obras Públicas', 'Servicios Públicos'].includes(v)) await c.uncheck(); }
  await page.click('#pf-ok');
  await ver('ok', 'M8');
  // M9
  await mision('m9');
  await dinamica({ r1: 'Tipo', d: 'Legajo', fn: 'Recuento', d2: 'Días', fn2: 'Promedio' });
  console.log('   M9 dinámica:', await page.evaluate(() => pivotOut.rows.map(r => r.label + ' ' + r.vals.map(v => Math.round(v * 100) / 100).join('/')).join(' | ')));
  await resp('Accidente de trabajo'); await ver('ok', 'M9');
  // M10
  await mision('m10');
  await dinamica({ r1: 'Legajo', d: 'Días', fn: 'Suma' });
  await resp('45'); await ver('bad', 'M10 con 45');
  await resp('29'); await ver('ok', 'M10');
  // M11
  await mision('m11');
  await page.evaluate(() => { sel = { c: 5, r: 1 }; range = { c0: 5, r0: 1, c1: 5, r1: 45 }; render(); });
  await page.click('#btn-cond');
  console.log('   rango sugerido:', await page.inputValue('#cf-rango'));
  await page.selectOption('#cf-op', '>='); await page.fill('#cf-v', '10'); await page.selectOption('#cf-est', 'rojo');
  await page.click('#cf-ok');
  console.log('   ', (await page.textContent('#runmsg')).slice(0, 90), '| celdas rojas:', await page.$$eval('td.cf-rojo', t => t.length));
  await resp('Accidente de trabajo'); await ver('ok', 'M11');
  // M12
  await mision('m12');
  await page.click('#btn-csv'); await page.click('#csv-caso');
  console.log('   importado:', (await page.textContent('#runmsg')).slice(0, 100), '| B2:', await val('B2'), '| título:', await page.textContent('#datos-tit'));
  await dinamica({ r1: 'area', d: 'dias_resolucion', fn: 'Promedio' });
  await resp('Obras Públicas'); await ver('bad', 'M12 con Promedio');
  await dinamica({ r1: 'area', d: 'dias_resolucion', fn: 'Mediana' });
  await ver('ok', 'M12');
  console.log('   progreso:', await page.textContent('#progreso'));
  await page.screenshot({ path: SHOT + 'calc2-m12.png' });

  // CSV con comillas y punto y coma
  await mision('libre');
  await page.evaluate(() => importarTexto('﻿nombre;nota;comentario\n"Pérez, Ana";8;"dijo ""hola"""\nGómez;7,5;\n', 'prueba.csv'));
  console.log('   CSV comillas:', await val('A2'), '|', await val('B3'), '|', await val('C2'), '|', (await page.textContent('#runmsg')).slice(0, 80));
  // persistencia
  await page.reload(); await page.keyboard.press('Escape');
  console.log('   tras recargar:', await page.textContent('#progreso'), '| A2:', await val('A2'));

  const movil = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  movil.on('pageerror', e => errores.push('movil: ' + e.message));
  movil.on('dialog', d => d.accept());
  await movil.goto(URL); await movil.keyboard.press('Escape');
  await movil.selectOption('#mision', 'm4');
  const ancho = await movil.evaluate(() => document.documentElement.scrollWidth);
  console.log('   ancho a 360 px:', ancho, ancho <= 360 ? 'OK' : 'SCROLL HORIZONTAL');
  await movil.screenshot({ path: SHOT + 'calc2-movil.png' });
  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de JS');
  if (errores.length) process.exitCode = 1;
  await browser.close();
})();
