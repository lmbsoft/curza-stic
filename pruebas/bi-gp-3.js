// Recorre las 9 misiones de bi-gp-3-interactivo.html con Playwright.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
const URL = BASE + 'bi-gp-3-interactivo.html';
const SHOT = OUT + '';

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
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
    console.log(`${ok ? 'OK ' : 'FALLA'} ${etiqueta} → ${txt}`);
    if (!ok) process.exitCode = 1;
  };
  const resp = (i, v) => page.selectOption('#sel-resp-' + i, v);
  const kpis = async () => (await page.$$eval('.kpi', ks => ks.map(k => k.innerText.replace(/\s+/g, ' ')))).join(' | ');
  const edicion = () => page.click('#sw-edicion');
  const vista = () => page.click('#sw-vista');
  const pag = p => page.click('#pg-' + p);
  const crearFx = async (nombre, a, op, b) => {
    await page.fill('#fx-nombre', nombre);
    await page.selectOption('#fx-a', a); await page.selectOption('#fx-op', op); await page.selectOption('#fx-b', b);
    await page.click('#fx-crear');
  };

  // M1
  await ver('mal', 'M1 sin control');
  await page.check('#ctl-area');
  await ver('bien', 'M1');
  // M2
  await page.selectOption('#f-area', 'Obras Públicas');
  await ver('mal', 'M2 todavía en Edición');
  await vista();
  console.log('   Trámites/Obras:', await kpis());
  await pag('ausentismo');
  console.log('   Ausentismo/Obras:', await kpis());
  await resp(0, '48'); await resp(1, '89'); await ver('mal', 'M2 (b) incorrecta');
  await resp(1, '79'); await ver('bien', 'M2');
  // M3
  await edicion(); await pag('tramites');
  await crearFx('atraso', 'plazo_dias', '-', 'dias_resolucion');
  await ver('mal', 'M3 resta al revés');
  await page.click('#fx-del');
  await crearFx('atraso', 'dias_resolucion', '-', 'plazo_dias');
  await ver('mal', 'M3 con filtro de área puesto');
  await page.selectOption('#f-area', '');
  const filasTram = await page.$$eval('.tarjeta.ancha table tbody tr', trs => trs.map(t => t.innerText.replace(/\s+/g, ' ')).join(' | '));
  console.log('   tabla por trámite:', filasTram);
  await resp(0, 'Permiso de obra'); await ver('bien', 'M3');
  // M4
  await page.check('#ctl-periodo');
  await pag('ausentismo');
  await page.fill('#f-desde', '2026-06-01'); await page.dispatchEvent('#f-desde', 'change');
  await page.fill('#f-hasta', '2026-07-31'); await page.dispatchEvent('#f-hasta', 'change');
  console.log('   invierno:', await kpis());
  await resp(0, '116'); await ver('bien', 'M4');
  // M5
  await crearFx('costo', 'dias', '*', 'costo_dia');
  await ver('mal', 'M5 con período puesto');
  await page.click('#btn-limpiar');
  console.log('   sin filtros:', await kpis());
  const opciones = await page.$$eval('#sel-resp-0 option', os => os.map(o => o.textContent).slice(1).join(' / '));
  console.log('   opciones de costo:', opciones);
  const costo = await page.$eval('.kpi.fx .num', n => n.textContent);
  await resp(0, costo); await ver('bien', 'M5 (' + costo + ')');
  // M6
  await page.check('#ctl-tipo');
  await vista();
  await page.selectOption('#f-tipo', 'Enfermedad'); console.log('   Enfermedad:', await kpis());
  await page.selectOption('#f-tipo', 'Accidente de trabajo'); console.log('   Accidente:', await kpis());
  await resp(0, 'Enfermedad'); await resp(1, 'Enfermedad'); await ver('mal', 'M6 (b) incorrecta');
  await resp(1, 'Accidente de trabajo'); await ver('bien', 'M6');
  // M7
  await page.selectOption('#f-tipo', '');
  await page.selectOption('#f-area', 'Legales');
  console.log('   Legales SIN umbral:', await kpis(), '| detalle:', (await page.$$eval('.tarjeta.ancha', c => c[c.length - 1].innerText.replace(/\s+/g, ' '))).slice(0, 120));
  await edicion();
  await ver('mal', 'M7 sin privacidad');
  await page.check('input[name=detalle][value=area]');
  await ver('mal', 'M7 sin umbral');
  await page.check('#ctl-umbral');
  console.log('   Legales CON umbral:', (await page.textContent('.tarjeta.ancha .t-body')).replace(/\s+/g, ' ').trim());
  await ver('bien', 'M7');
  await page.selectOption('#f-area', '');
  const barrasArea = await page.$$eval('.tarjeta', cs => cs.find(c => c.innerText.includes('POR AGENTE')).innerText.replace(/\s+/g, ' '));
  console.log('   por agente (con umbral):', barrasArea.slice(0, 200));
  // M8
  for (const [op, etiqueta] of [['restringido', 'solo vos'], ['enlace-lector', 'enlace lector'], ['enlace-editor', 'enlace editor']]) {
    await page.click('#btn-compartir'); await page.check(`#permiso input[value="${op}"]`); await page.click('#btn-aplicar-comp');
    await ver('mal', 'M8 ' + etiqueta);
  }
  await page.click('#btn-compartir');
  console.log('   alerta del modal:', (await page.textContent('#alerta-comp')).slice(0, 90));
  await page.check('#permiso input[value="personas"]'); await page.click('#btn-aplicar-comp');
  await ver('bien', 'M8');
  // M9
  await pag('tramites'); await page.check('#ctl-canal'); await vista();
  await page.selectOption('#f-canal', 'Web'); const web = await kpis();
  await page.selectOption('#f-canal', 'Presencial'); const pres = await kpis();
  console.log('   Web:', web, '\n   Presencial:', pres);
  await resp(0, 'Servicios Públicos'); await resp(1, 'Web'); await resp(2, 'Obras Públicas');
  await ver('mal', 'M9 (a) totales en vez de por agente');
  await resp(0, 'Obras Públicas'); await ver('bien', 'M9');
  console.log('   modal final:', await page.isVisible('#ov-fin'));
  await page.keyboard.press('Escape');
  await pag('ausentismo');
  await page.screenshot({ path: SHOT + 'bi3-escritorio.png', fullPage: false });

  await page.reload(); await page.keyboard.press('Escape');
  console.log('   tras recargar:', (await page.textContent('#m-num')).trim(), '| página:', await page.getAttribute('#pg-ausentismo', 'aria-pressed'), '| compartido:', (await page.textContent('#lienzo')).length > 0);

  const movil = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  movil.on('pageerror', e => errores.push('movil: ' + e.message));
  await movil.goto(URL); await movil.keyboard.press('Escape');
  await movil.check('#ctl-area'); await movil.check('#ctl-periodo'); await movil.click('#pg-ausentismo');
  const ancho = await movil.evaluate(() => document.documentElement.scrollWidth);
  console.log('   ancho a 360 px:', ancho, ancho <= 360 ? 'OK' : 'SCROLL HORIZONTAL');
  await movil.screenshot({ path: SHOT + 'bi3-movil.png', fullPage: true });

  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de JS');
  if (errores.length) process.exitCode = 1;
  await browser.close();
})();
