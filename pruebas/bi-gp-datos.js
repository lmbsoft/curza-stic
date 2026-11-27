const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  const err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error') err.push(m.text()); });
  await p.goto(BASE + 'bi-gp-datos/index.html');
  console.log('tablas:', await p.$$eval('.tabla-caso h3', h => h.map(x => x.textContent).join(' | ')));
  console.log('conteos:', await p.$$eval('.tabla-caso .cnt', h => h.map(x => x.textContent).join(' | ')));
  await p.click('[data-copiar="licencias"]');
  console.log('toast:', await p.textContent('#toast'));
  // los enlaces de descarga apuntan a archivos que existen
  const fs = require('fs');
  const hrefs = await p.$$eval('a[download]', as => as.map(a => a.getAttribute('href')));
  console.log('descargas:', hrefs.map(h => h + (fs.existsSync(RAIZ + '/bi-gp-datos/' + h) ? ' ✓' : ' ✗ FALTA')).join(', '));
  await p.screenshot({ path: OUT + 'datos.png' });
  const m = await (await b.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  await m.goto(BASE + 'bi-gp-datos/index.html');
  console.log('ancho 360:', await m.evaluate(() => document.documentElement.scrollWidth));
  console.log(err.length ? 'ERRORES: ' + err.join('; ') : 'Sin errores de JS');
  await b.close();
})();
