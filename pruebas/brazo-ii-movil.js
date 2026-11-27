const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + 'brazo-ii.html'); await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + 'brazo-movil-menu.png' });
  await page.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); __brazo.armarDesafio(__brazo.DES[4]); });
  await page.waitForTimeout(1500);
  await page.click('.tab[data-tab="prg"]'); await page.click('#mb-hint'); await page.waitForTimeout(500);
  console.log('ancho', await page.evaluate(() => document.documentElement.scrollWidth), errs.length ? errs : 'sin errores');
  await page.screenshot({ path: OUT + 'brazo-movil.png' });
  await browser.close();
})();
