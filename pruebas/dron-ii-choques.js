const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + 'modo-libre-ii.html'); await page.waitForTimeout(1200);
  await page.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); __dron.iniciarLibre(); const D = __dron.D; Object.assign(D, { x: -540, z: -509, y: 30, motores: true, enSuelo: false, huboVuelo: true, vx: 0, vy: 0, vz: -9 }); });
  await page.waitForTimeout(900); console.log('popup:', await page.textContent('#popup'));
  await page.waitForTimeout(3200); console.log('tras choque:', await page.textContent('#popup'), await page.evaluate(() => [__dron.D.x | 0, __dron.D.z | 0, __dron.D.bat | 0]));
  // misión: choque = misión fallida
  await page.evaluate(() => { __dron.iniciarMision(__dron.MISIONES[1]); const D = __dron.D; Object.assign(D, { x: -540, z: -509, y: 30, motores: true, enSuelo: false, huboVuelo: true, vx: 0, vy: 0, vz: -9 }); });
  await page.waitForTimeout(3600); console.log('misión:', await page.textContent('#res-t'), '|', (await page.textContent('#res-txt')).slice(0, 60));
  // agua
  await page.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); __dron.iniciarLibre(); const D = __dron.D; Object.assign(D, { x: 0, z: 20, y: 1.2, motores: true, enSuelo: false, huboVuelo: true, vx: 0, vy: -5, vz: 0 }); });
  await page.keyboard.down('ArrowDown'); await page.waitForTimeout(1500); await page.keyboard.up('ArrowDown'); console.log('agua:', await page.textContent('#popup'), await page.evaluate(() => __dron.D.y.toFixed(2)));
  console.log(errs.length ? errs : 'sin errores');
  await browser.close();
})();
