// Recorre las 6 misiones de writer-gp-maqueta.html.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
const URL = BASE + 'writer-gp-maqueta.html';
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
    const txt = (await page.textContent('#runmsg')).slice(0, 160);
    const ok = cls.includes(esperado);
    console.log(`${ok ? 'OK ' : 'FALLA'} ${etiqueta} → ${txt}`);
    if (!ok) process.exitCode = 1;
  };
  const mision = m => page.selectOption('#mision', m);
  const estilar = async (i, estilo) => { await page.locator('.para').nth(i).click(); await page.selectOption('#stylecombo', estilo); };
  const esperados = doc => page.evaluate(d => DOCS[d].raw.map(r => r[1]), doc);
  const editarEstilo = async (nombre, f) => {
    await page.click(`[aria-label="Editar el estilo ${nombre}"]`);
    await f();
    await page.click('#sf-save');
  };

  // M1
  await mision('m1');
  await ver('bad', 'M1 sin estilos');
  const e1 = await esperados('informe');
  for (let i = 0; i < e1.length; i++) if (e1[i] !== 'Cuerpo de texto') await estilar(i, e1[i]);
  await ver('ok', 'M1');
  await page.click('#btn-next');
  // M2
  console.log('   misión:', await page.inputValue('#mision'));
  await page.locator('.para').nth(2).click(); await page.click('#btn-toc');
  await page.click('#btn-head'); await page.click('#btn-foot');
  await ver('bad', 'M2 con «Página X»');
  await page.click('#btn-foot');
  await ver('ok', 'M2');
  console.log('   páginas:', await page.$$eval('.page', p => p.length), '| pie:', await page.textContent('.page .pfoot'), '| filas del sumario:', await page.$$eval('.tocrow', r => r.length));
  await page.screenshot({ path: SHOT + 'writer-m2.png' });
  // M3
  await mision('m3');
  await editarEstilo('Título general', () => page.selectOption('#sf-align', 'center'));
  await editarEstilo('Título 1', async () => { await page.click('#sf-swatches .sw[title="Azul institucional"]'); await page.fill('#sf-size', '16'); });
  await editarEstilo('Cuerpo de texto', async () => { await page.selectOption('#sf-align', 'justify'); await page.selectOption('#sf-font', 'sans'); });
  await page.locator('.para').nth(4).click(); await page.click('#btn-bold');
  await ver('bad', 'M3 con formato directo');
  await page.click('#btn-clean');
  await ver('ok', 'M3');
  // M4
  await mision('m4');
  const e4 = await esperados('resolucion');
  for (let i = 0; i < e4.length; i++) if (e4[i] !== 'Cuerpo de texto') await estilar(i, e4[i]);
  await ver('bad', 'M4 sin el artículo nuevo');
  console.log('   números:', await page.$$eval('.lnum', n => n.map(x => x.textContent.trim()).join(' | ')));
  const idx2 = await page.evaluate(() => D().paras.findIndex((p, i, a) => a.filter((q, j) => j <= i && q.styleName === 'Artículo').length === 2 && p.styleName === 'Artículo'));
  await page.locator('.para').nth(idx2).click();
  await page.click('#btn-addpara');
  await page.fill('.para textarea', 'Facúltase a la Dirección de Recursos Humanos a dictar las normas complementarias.');
  await page.press('.para textarea', 'Enter');
  console.log('   números:', await page.$$eval('.lnum', n => n.map(x => x.textContent.trim()).join(' | ')));
  await ver('ok', 'M4');
  await page.screenshot({ path: SHOT + 'writer-m4.png' });
  // M5
  await mision('m5');
  // camino 1: escrito a mano (debe fallar)
  await page.locator('.para').nth(3).dblclick();
  const ta = page.locator('.para textarea');
  const txt = await ta.inputValue();
  await ta.fill(txt.replace('[LEGAJO]', '<legajo>').replace('[APELLIDO Y NOMBRE]', '<apellido_nombre>'));
  await page.press('.para textarea', 'Enter');
  await page.locator('.para').nth(4).click();
  for (const [c, m] of [['tipo', '[TIPO]'], ['fecha_inicio', '[FECHA DE INICIO]'], ['dias', '[DÍAS]']]) {
    await page.click(`#fieldbtns button[data-campo="${c}"]`);
    await page.click(`#ch-list button:has-text("Reemplazar ${m}")`);
  }
  await ver('bad', 'M5 con campos escritos a mano');
  await page.click('#btn-reset');
  // camino 2: con el panel (y uno desde el cuadro de texto)
  await page.locator('.para').nth(3).click();
  for (const [c, m] of [['apellido_nombre', '[APELLIDO Y NOMBRE]'], ['legajo', '[LEGAJO]']]) {
    await page.click(`#fieldbtns button[data-campo="${c}"]`);
    await page.click(`#ch-list button:has-text("Reemplazar ${m}")`);
  }
  await page.locator('.para').nth(4).dblclick();
  const v = await page.locator('.para textarea').inputValue();
  const pos = v.indexOf('[TIPO]') + 2;
  await page.evaluate(p => { const t = document.querySelector('.para textarea'); t.setSelectionRange(p, p); }, pos);
  await page.click('#fieldbtns button[data-campo="tipo"]');
  await page.press('.para textarea', 'Enter');
  await page.locator('.para').nth(4).click();
  for (const [c, m] of [['fecha_inicio', '[FECHA DE INICIO]'], ['dias', '[DÍAS]']]) {
    await page.click(`#fieldbtns button[data-campo="${c}"]`);
    await page.click(`#ch-list button:has-text("Reemplazar ${m}")`);
  }
  console.log('   plantilla:', (await page.locator('.para').nth(4).textContent()).slice(0, 140));
  await ver('bad', 'M5 sin combinar');
  await page.click('#btn-prev'); await page.click('#mb-sig');
  console.log('   vista previa:', (await page.locator('.para').nth(4).textContent()).slice(0, 140));
  await page.click('#btn-merge');
  console.log('   cartas:', await page.$$eval('.page', p => p.length), '|', await page.textContent('#mergebar'));
  await ver('ok', 'M5');
  await page.screenshot({ path: SHOT + 'writer-m5.png' });
  // M6
  await mision('m6');
  console.log('   aviso:', (await page.textContent('#runmsg')).slice(0, 80), '| formato directo:', await page.textContent('#health'));
  await page.click('#btn-cleanall');
  const e6 = await esperados('instructivo');
  for (let i = 0; i < e6.length; i++) {
    const actual = await page.evaluate(i => D().paras[i].styleName, i);
    if (actual !== e6[i]) await estilar(i, e6[i]);
  }
  await ver('bad', 'M6 con números a mano');
  for (let i = 0; i < e6.length; i++) {
    if (e6[i] !== 'Numeración 1') continue;
    await page.locator('.para').nth(i).dblclick();
    const t = await page.locator('.para textarea').inputValue();
    await page.fill('.para textarea', t.replace(/^\d+\)\s*/, ''));
    await page.press('.para textarea', 'Enter');
  }
  console.log('   pasos:', await page.$$eval('.lnum', n => n.map(x => x.textContent.trim()).join(' ')));
  await ver('ok', 'M6');
  console.log('   progreso:', await page.textContent('#progreso'));
  await page.screenshot({ path: SHOT + 'writer-m6.png' });
  // persistencia
  await page.reload(); await page.keyboard.press('Escape');
  console.log('   tras recargar:', await page.textContent('#progreso'), '| misión:', await page.inputValue('#mision'));
  await mision('m4');
  console.log('   resolución guardada:', await page.$$eval('.lnum', n => n.length), 'artículos');

  const movil = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  movil.on('pageerror', e => errores.push('movil: ' + e.message));
  movil.on('dialog', d => d.accept());
  await movil.goto(URL); await movil.keyboard.press('Escape');
  await movil.selectOption('#mision', 'm5');
  const ancho = await movil.evaluate(() => document.documentElement.scrollWidth);
  console.log('   ancho a 360 px:', ancho, ancho <= 360 ? 'OK' : 'SCROLL HORIZONTAL');
  await movil.screenshot({ path: SHOT + 'writer-movil.png' });
  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de JS');
  if (errores.length) process.exitCode = 1;
  await browser.close();
})();
