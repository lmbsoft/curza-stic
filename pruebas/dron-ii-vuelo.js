const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + 'modo-libre-ii.html'); await page.waitForTimeout(1200);
  await page.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); __dron.iniciarLibre(); });
  const st = () => page.evaluate(() => { const D = __dron.D; return `pos(${D.x.toFixed(0)},${D.y.toFixed(1)},${D.z.toFixed(0)}) v=${(Math.hypot(D.vx, D.vz) * 3.6).toFixed(0)}km/h vy=${D.vy.toFixed(1)} bat=${D.bat.toFixed(1)} mot=${D.motores} suelo=${D.enSuelo} rth=${D.rth ? D.rth.fase : '-'}`; });
  console.log('inicio', await st());
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(4000); await page.keyboard.up('ArrowUp'); console.log('subir 4s', await st());
  await page.keyboard.down('KeyW'); await page.waitForTimeout(5000); console.log('avanzar 5s', await st()); await page.keyboard.up('KeyW');
  await page.waitForTimeout(2500); console.log('soltar 2.5s', await st());
  await page.keyboard.press('KeyH');
  for (let k = 0; k < 12; k++) { await page.waitForTimeout(2500); const s = await st(); console.log('RTH', s); if (s.includes('mot=false')) break; }
  // choque en paseo libre
  await page.evaluate(() => { const D = __dron.D; Object.assign(D, { x: -540, z: -509, y: 30, motores: true, enSuelo: false, huboVuelo: true, vx: 0, vy: 0, vz: -9 }); });
  await page.waitForTimeout(800); console.log('popup', await page.textContent('#popup'));
  await page.waitForTimeout(3000); console.log('tras choque', await st());
  console.log(errs.length ? errs : 'sin errores');
  await browser.close();
})();
