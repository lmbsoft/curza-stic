// Recorre las 8 misiones de bi-gp-1-fuentes.html con Playwright.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
const path = require('path');
const URL = BASE + 'bi-gp-1-fuentes.html';

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errores.push('console: ' + m.text()); });
  await page.goto(URL);
  await page.keyboard.press('Escape');

  const ver = async (esperado, etiqueta) => {
    await page.click('#btn-verificar');
    const cls = await page.getAttribute('#veredicto', 'class');
    const txt = (await page.textContent('#veredicto')).slice(0, 110);
    const ok = cls.includes(esperado);
    console.log(`${ok ? 'OK ' : 'FALLA'} ${etiqueta} → [${cls.replace('veredicto ', '')}] ${txt}`);
    if (!ok) process.exitCode = 1;
  };
  const sel = (id, v) => page.selectOption(id, v);
  const chip = n => page.click(`.campo:has(.nom:text-is("${n}")) .tchip`);
  const aggCampo = (n, v) => page.selectOption(`.campo:has(.nom:text-is("${n}")) select`, v);
  const fuente = f => page.click(`#fuentes button[data-f="${f}"]`);

  // M1
  await ver('mal', 'M1 sin resumen');
  await sel('#sel-dim', 'area'); await sel('#sel-met', 'dias');
  console.log('   agg automática:', await page.inputValue('#sel-agg'), '| nota:', (await page.textContent('#nota-calidad')).trim());
  await ver('bien', 'M1');
  // M2
  await ver('mal', 'M2 sin corregir');
  await chip('costo_dia');
  await ver('mal', 'M2 métrica con SUMA');
  await aggCampo('costo_dia', 'PROMEDIO');
  await ver('bien', 'M2');
  // M3
  await sel('#sel-resp', 'Obras Públicas'); await ver('mal', 'M3 respuesta incorrecta');
  await sel('#sel-resp', 'Servicios Públicos'); await ver('bien', 'M3');
  // M4
  await fuente('expedientes');
  await sel('#sel-dim', 'area'); await sel('#sel-met', 'dias_resolucion'); await sel('#sel-agg', 'MEDIANA');
  await ver('mal', 'M4 sin mirar PROMEDIO');
  await sel('#sel-agg', 'PROMEDIO');
  const filasProm = await page.$$eval('#resumen tbody tr', trs => trs.map(t => t.innerText.replace(/\s+/g, ' ')).slice(0, 2));
  console.log('   PROMEDIO:', filasProm.join(' | '));
  await sel('#sel-agg', 'MEDIANA');
  const filasMed = await page.$$eval('#resumen tbody tr', trs => trs.map(t => t.innerText.replace(/\s+/g, ' ')).slice(0, 2));
  console.log('   MEDIANA :', filasMed.join(' | '));
  await sel('#sel-resp', 'Obras Públicas'); await ver('bien', 'M4');
  // M5
  await sel('#sel-agg', 'PROMEDIO');
  await ver('mal', 'M5 sin probar ceros');
  await page.check('#chk-cero');
  const obrasCero = await page.$$eval('#resumen tbody tr', trs => trs.map(t => t.innerText.replace(/\s+/g, ' ')).find(t => t.startsWith('Obras')));
  console.log('   con ceros:', obrasCero, '|', (await page.textContent('#nota-calidad')).trim());
  await ver('mal', 'M5 con ceros activos');
  await page.uncheck('#chk-cero');
  await sel('#sel-resp', '7'); await ver('bien', 'M5');
  // M6
  await fuente('licencias');
  await sel('#sel-dim', 'fecha_inicio'); await sel('#sel-met', 'dias');
  await ver('mal', 'M6 sin agrupar por mes');
  await page.check('#chk-mes');
  await sel('#sel-resp', 'Junio'); await ver('bien', 'M6');
  // M7
  await sel('#sel-dim', 'area'); await sel('#sel-met', 'legajo');
  console.log('   legajo como métrica → agg', await page.inputValue('#sel-agg'), '| primera fila:', (await page.$$eval('#resumen tbody tr', t => t[0].innerText.replace(/\s+/g, ' '))));
  await ver('mal', 'M7 legajo todavía métrica');
  await chip('legajo');
  await sel('#sel-met', 'legajo');
  console.log('   legajo como dimensión → agg', await page.inputValue('#sel-agg'));
  await sel('#sel-resp', '5'); await ver('bien', 'M7');
  // M8
  await fuente('personal');
  await sel('#sel-dim', 'situacion'); await sel('#sel-met', 'edad'); await sel('#sel-agg', 'PROMEDIO');
  console.log('   hint override:', (await page.textContent('#agg-hint')).trim());
  await sel('#sel-resp', '51,5'); await ver('bien', 'M8');
  console.log('   modal final visible:', await page.isVisible('#ov-fin'));

  // Persistencia: recargar y ver que queda completa
  await page.reload(); await page.keyboard.press('Escape');
  console.log('   tras recargar:', (await page.textContent('#m-num')).trim(), '| fuente activa:', await page.getAttribute('#fuentes button.act', 'data-f'));

  // Celular
  const movil = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 });
  const p2 = await movil.newPage();
  p2.on('pageerror', e => errores.push('movil pageerror: ' + e.message));
  await p2.goto(URL); await p2.keyboard.press('Escape');
  const ancho = await p2.evaluate(() => document.documentElement.scrollWidth);
  console.log('   ancho de página a 360 px:', ancho, ancho <= 360 ? 'OK' : 'SCROLL HORIZONTAL');
  await p2.screenshot({ path: OUT + 'bi1-movil.png', fullPage: true });
  await page.screenshot({ path: OUT + 'bi1-escritorio.png' });

  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de JS');
  if (errores.length) process.exitCode = 1;
  await browser.close();
})();
