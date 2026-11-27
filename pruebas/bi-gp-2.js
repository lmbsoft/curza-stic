// Recorre las 8 misiones de bi-gp-2-informes.html con Playwright.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
const URL = BASE + 'bi-gp-2-informes.html';
const SHOT = OUT + '';

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 950 } })).newPage();
  const errores = [];
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errores.push('console: ' + m.text()); });
  await page.goto(URL);
  await page.keyboard.press('Escape');

  const ver = async (esperado, etiqueta) => {
    await page.click('#btn-verificar');
    const cls = await page.getAttribute('#veredicto', 'class');
    const txt = (await page.textContent('#veredicto')).slice(0, 105);
    const ok = cls.includes(esperado);
    console.log(`${ok ? 'OK ' : 'FALLA'} ${etiqueta} → ${txt}`);
    if (!ok) process.exitCode = 1;
  };
  const ed = async (cfg) => { for (const [id, v] of cfg) { await page.selectOption('#' + id, v); } };
  const nueva = () => page.click('#btn-nueva');
  const borrarTodas = async () => { while (await page.$('.t-del')) await page.click('.t-del'); };
  const resp = v => page.selectOption('#sel-resp', v);

  // M1
  await ver('mal', 'M1 lienzo vacío');
  await nueva();
  await ver('mal', 'M1 tarjeta por defecto (edad PROMEDIO)');
  await ed([['ed-met', 'legajo']]);
  console.log('   agg al elegir legajo:', await page.inputValue('#ed-agg'), '| valor:', await page.textContent('.tarjeta.sel .num'));
  await ver('bien', 'M1');
  // M2
  await nueva(); await ed([['ed-tipo', 'barras'], ['ed-dim', 'area'], ['ed-met', 'legajo']]);
  await resp('12'); await ver('bien', 'M2');
  // M3
  await nueva(); await ed([['ed-tipo', 'torta'], ['ed-dim', 'situacion'], ['ed-met', 'legajo']]);
  console.log('   leyenda:', (await page.textContent('.tarjeta.sel .g-t-leg')).replace(/\s+/g, ' '));
  await resp('45 %'); await ver('mal', 'M3 porcentaje incorrecto');
  await resp('55 %'); await ver('bien', 'M3');
  // M4 (la trampa)
  await nueva(); await ed([['ed-tipo', 'torta'], ['ed-fuente', 'licencias'], ['ed-dim', 'fecha_inicio'], ['ed-met', 'dias']]);
  console.log('   aviso circular:', (await page.textContent('.tarjeta.sel .t-warn')).trim());
  console.log('   consigna dice:', (await page.textContent('#m-obj')).match(/(\d+) porciones/)[0]);
  await ver('mal', 'M4 circular imposible todavía');
  await ed([['ed-tipo', 'serie']]);
  await ver('mal', 'M4 serie sin agrupar por mes');
  await page.check('#chk-mes');
  const meses = await page.$$eval('.tarjeta.sel svg text', ts => ts.map(t => t.textContent).join(' '));
  console.log('   serie por mes:', meses);
  await ver('bien', 'M4');
  // M5
  await nueva(); await ed([['ed-tipo', 'tabla'], ['ed-fuente', 'expedientes'], ['ed-dim', 'tramite'], ['ed-met', 'dias_resolucion']]);
  console.log('   agg por defecto dias_resolucion:', await page.inputValue('#ed-agg'));
  const filas = await page.$$eval('.tarjeta.sel tbody tr', trs => trs.map(t => t.innerText.replace(/\s+/g, ' ')).join(' | '));
  console.log('   tabla:', filas);
  await resp('48'); await ver('bien', 'M5');
  // M6
  await ver('mal', 'M6 sin título');
  await page.fill('#inp-titulo', 'Tablero de personal — enero a agosto 2026');
  await ver('bien', 'M6');
  // M7
  await nueva(); // 6 tarjetas
  await nueva(); // lleno → aviso
  console.log('   con lienzo lleno:', (await page.textContent('#veredicto')).slice(0, 70));
  await borrarTodas();
  await nueva(); await ed([['ed-fuente', 'expedientes'], ['ed-met', 'dias_resolucion']]);
  await nueva(); await ed([['ed-tipo', 'barras'], ['ed-fuente', 'expedientes'], ['ed-dim', 'canal'], ['ed-met', 'dias_resolucion']]);
  const canales = await page.$$eval('.tarjeta.sel .g-b-fila', fs => fs.map(f => f.innerText.replace(/\s+/g, ' ')).join(' | '));
  console.log('   canal:', canales);
  await resp('Web'); await ver('bien', 'M7');
  // M8
  await nueva(); await ed([['ed-fuente', 'expedientes'], ['ed-met', 'expediente']]);
  await nueva(); await ed([['ed-tipo', 'torta'], ['ed-fuente', 'expedientes'], ['ed-dim', 'estado'], ['ed-met', 'expediente']]);
  await nueva(); await ed([['ed-tipo', 'tabla'], ['ed-fuente', 'expedientes'], ['ed-dim', 'area'], ['ed-met', 'dias_resolucion']]);
  await resp('Hacienda'); await ver('mal', 'M8 respuesta incorrecta');
  await resp('Obras Públicas'); await ver('bien', 'M8');
  console.log('   modal final:', await page.isVisible('#ov-fin'));
  await page.keyboard.press('Escape');
  await page.screenshot({ path: SHOT + 'bi2-escritorio.png' });

  // teclado: Enter sobre una tarjeta la selecciona
  await page.focus('.tarjeta:not(.sel)');
  await page.keyboard.press('Enter');
  console.log('   teclado selecciona tarjeta:', await page.$eval('.tarjeta.sel', e => e === document.activeElement || e.contains(document.activeElement)));

  await page.reload(); await page.keyboard.press('Escape');
  console.log('   tras recargar:', (await page.textContent('#m-num')).trim(), '| tarjetas:', await page.$$eval('.tarjeta', t => t.length), '| título:', await page.inputValue('#inp-titulo'));

  const movil = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  movil.on('pageerror', e => errores.push('movil: ' + e.message));
  await movil.goto(URL); await movil.keyboard.press('Escape');
  await movil.click('#btn-nueva'); await movil.selectOption('#ed-tipo', 'torta');
  const ancho = await movil.evaluate(() => document.documentElement.scrollWidth);
  console.log('   ancho a 360 px:', ancho, ancho <= 360 ? 'OK' : 'SCROLL HORIZONTAL');
  await movil.screenshot({ path: SHOT + 'bi2-movil.png', fullPage: true });

  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de JS');
  if (errores.length) process.exitCode = 1;
  await browser.close();
})();
