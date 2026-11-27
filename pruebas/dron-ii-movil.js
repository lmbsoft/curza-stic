const { BASE, OUT, RAIZ } = require('./comun');
const { chromium, devices } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [nom, vp] of [['retrato', { width: 360, height: 740 }], ['apaisado', { width: 740, height: 360 }]]) {
    const page = await (await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE + 'modo-libre-ii.html'); await page.waitForTimeout(1500);
    await page.screenshot({ path: OUT + 'dron-' + nom + '-menu.png' });
    await page.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); __dron.iniciarMision(__dron.MISIONES[2]); const D = __dron.D; Object.assign(D, { motores: true, enSuelo: false, huboVuelo: true }); D.y += 40; });
    await page.waitForTimeout(1200);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    await page.screenshot({ path: OUT + 'dron-' + nom + '.png' });
    console.log(nom, 'ancho', w, errs.length ? errs : 'sin errores');
  }
  await browser.close();
})();
