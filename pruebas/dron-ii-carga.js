// Prueba básica de modo-libre-ii.html: carga, WebGL, capturas y lógica de misiones.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
const URL = BASE + 'modo-libre-ii.html';
const SHOT = OUT + '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 760 } })).newPage();
  const errores = [];
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errores.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());
  const t0 = Date.now();
  await page.goto(URL);
  await page.waitForTimeout(1500);
  console.log('carga en', Date.now() - t0, 'ms');
  const gl = await page.evaluate(() => !!document.querySelector('.glerr'));
  console.log('sin WebGL?', gl);
  await page.screenshot({ path: SHOT + 'dron-menu.png' });
  // paseo libre
  await page.click('#mlist .mitem');
  await page.click('#cl-go');
  await page.waitForTimeout(600);
  await page.screenshot({ path: SHOT + 'dron-suelo.png' });
  // despegar y volar
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(2500); await page.keyboard.up('ArrowUp');
  await page.keyboard.down('KeyW'); await page.waitForTimeout(2500); await page.keyboard.up('KeyW');
  const st = await page.evaluate(() => { const D = __dron.D; return { y: D.y.toFixed(1), x: D.x.toFixed(1), z: D.z.toFixed(1), mot: D.motores, bat: D.bat.toFixed(1) }; });
  console.log('estado tras volar:', JSON.stringify(st));
  await page.screenshot({ path: SHOT + 'dron-vuelo.png' });
  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de JS');
  await browser.close();
})();
