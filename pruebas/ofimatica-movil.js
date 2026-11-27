const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [f, m] of [['writer-gp-maqueta.html', 'm5'], ['calc-gp-1-formulas.html', 'm7'], ['calc-gp-2-datos.html', 'm4']]) {
    const p = await (await b.newContext({ viewport: { width: 360, height: 740 } })).newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(BASE + '' + f); await p.keyboard.press('Escape');
    await p.selectOption('#mision', m);
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    console.log(f, 'ancho', w, errs.length ? errs : 'sin errores');
    await p.screenshot({ path: OUT + f.replace('.html', '') + '-movil.png' });
  }
  await b.close();
})();
