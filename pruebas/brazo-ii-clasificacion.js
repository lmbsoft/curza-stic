// Desafío 5 (clasificación de frutos) con el programa de ejemplo, de punta a punta.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 760, height: 560 } })).newPage();
  const errores = [];
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('dialog', d => d.accept());
  await page.goto(BASE + 'brazo-ii.html'); await page.waitForTimeout(1000);
  await page.evaluate(() => document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')));
  const sim = async (seg) => { const t0 = await page.evaluate(() => __brazo.tSim); for (let k = 0; k < 600; k++) { await page.waitForTimeout(60); const t = await page.evaluate(() => __brazo.tSim); if (t - t0 >= seg) return; } };
  const ir = (x, y, z) => page.evaluate(([x, y, z]) => { const B = __brazo; const f = B.fk(B.Q); const p0 = f.T; const d = Math.hypot(x - p0[0], y - p0[1], z - p0[2]); const n = Math.max(1, Math.ceil(d / 0.01)); for (let k = 1; k <= n; k++) { const t = k / n; const q = B.ik(p0[0] + (x - p0[0]) * t, p0[1] + (y - p0[1]) * t, p0[2] + (z - p0[2]) * t, -90, B.Q.j5); if (!q) return 'inalc ' + k; if (!B.aplicarQ(q, false)) return 'choque ' + k; } return 'ok'; }, [x, y, z]);
  const guardar = () => page.evaluate(() => __brazo.guardarPunto());
  await page.evaluate(() => __brazo.armarDesafio(__brazo.DES[4])); await sim(0.5);
  await page.evaluate(() => __brazo.setPuntos([]));
  const sz = await page.evaluate(() => { const C = __brazo.ESTACION.cinta; return [C.x, C.zs]; });
  const caj = await page.evaluate(() => __brazo.ESTACION.cajones.map(k => [k.c, k.x, k.z]));
  const f0 = await page.evaluate(() => __brazo.fk(__brazo.Q).T);
  await ir(f0[0], 0.22, f0[2]); await ir(sz[0], 0.2, sz[1]); await guardar();
  await ir(sz[0], 0.094, sz[1]); await guardar(); await ir(sz[0], 0.2, sz[1]);
  for (const c of ['rojo', 'verde', 'marron']) { const k = caj.find(x => x[0] === c); await ir(k[1], 0.2, k[2]); await ir(k[1], 0.1, k[2]); await guardar(); await ir(k[1], 0.2, k[2]); }
  await page.evaluate(() => { __brazo.setPrograma(__brazo.PISTAS.b5()); __brazo.RUN.vel = 4; __brazo.iniciarPrograma(); });
  for (let k = 0; k < 400; k++) {
    await page.waitForTimeout(1000);
    const e = await page.evaluate(() => ({ prog: document.getElementById('mb-prog').textContent, msg: document.getElementById('r-msg').textContent, res: document.querySelector('#ov-res').classList.contains('show') ? document.getElementById('rs-t').textContent + ' ' + document.getElementById('rs-st').textContent + ' | ' + document.getElementById('rs-txt').textContent : '' }));
    if (k % 20 === 0) console.log('  ', k, 's', e.prog, '|', e.msg);
    if (e.res || e.msg.includes('⛔')) { console.log('B5', JSON.stringify(e)); break; }
  }
  await page.screenshot({ path: OUT + 'brazo-b5-fin.png' });
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'Sin errores de JS');
  await browser.close();
})();
