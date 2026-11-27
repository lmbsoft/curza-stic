// Prueba de brazo-ii.html: carga, IK, desafíos manuales y por programa.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
const URL = BASE + 'brazo-ii.html';
const SHOT = OUT + '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errores = [];
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errores.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto(URL); await page.waitForTimeout(1200);
  await page.screenshot({ path: SHOT + 'brazo-menu.png' });
  const espera = ms => page.waitForTimeout(ms);
  const sim = async (seg) => { const t0 = await page.evaluate(() => __brazo.tSim); for (let k = 0; k < 400; k++) { await page.waitForTimeout(60); const t = await page.evaluate(() => __brazo.tSim); if (t - t0 >= seg) return; } };
  const cerrarModales = () => page.evaluate(() => document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')));
  await cerrarModales();
  // IK ida y vuelta
  const ikTest = await page.evaluate(() => { const B = __brazo; const out = []; for (const p of [[0.3, 0.1, 0.4], [-0.25, 0.2, 0.45], [0.1, 0.35, 0.55], [-0.52, 0.06, 0.42], [0.53, 0.06, 0.42], [0.45, 0.09, 0.2]]) { const q = B.ik(p[0], p[1], p[2], -90, 0); if (!q) { out.push(p + ' → inalcanzable'); continue; } const f = B.fk(q); out.push(p.join(',') + ' → err ' + (Math.hypot(f.T[0] - p[0], f.T[1] - p[1], f.T[2] - p[2]) * 1000).toFixed(2) + ' mm'); } return out; });
  console.log('IK:', ikTest.join(' | '));
  const mover = (x, y, z, pitch = -90) => page.evaluate(([x, y, z, pitch]) => { const B = __brazo; const q = B.ik(x, y, z, pitch, B.Q.j5); if (!q) return 'inalcanzable'; const ok = B.aplicarQ(q, false); return ok ? 'ok' : 'choque'; }, [x, y, z, pitch]);
  // camino en línea recta en pasos de 1 cm (como el modo cartesiano)
  const ir = async (x, y, z) => { const r = await page.evaluate(([x, y, z]) => { const B = __brazo; const f = B.fk(B.Q); const p0 = f.T; const d = Math.hypot(x - p0[0], y - p0[1], z - p0[2]); const n = Math.max(1, Math.ceil(d / 0.01)); for (let k = 1; k <= n; k++) { const t = k / n; const q = B.ik(p0[0] + (x - p0[0]) * t, p0[1] + (y - p0[1]) * t, p0[2] + (z - p0[2]) * t, -90, B.Q.j5); if (!q) return 'inalcanzable en ' + k; if (!B.aplicarQ(q, false)) return 'choque en ' + k; } return 'ok'; }, [x, y, z]); return r; };
  const pinza = async v => { await page.evaluate(v => { __brazo.PZ.obj = v; }, v); await sim(0.8); };
  const estado = () => page.evaluate(() => ({ prog: document.getElementById('mb-prog').textContent, res: document.querySelector('#ov-res').classList.contains('show') ? document.getElementById('rs-t').textContent + ' ' + document.getElementById('rs-st').textContent : '' }));
  const iniciar = async i => { await cerrarModales(); await page.evaluate(i => __brazo.armarDesafio(__brazo.DES[i]), i); await sim(0.8); };
  const sube = async (h = 0.2) => { const f = await page.evaluate(() => __brazo.fk(__brazo.Q).T); return ir(f[0], h, f[2]); };

  // B1: tocar esferas (con IK cualquiera)
  await iniciar(0);
  for (const p of [[0.3, 0.25, 0.3], [-0.35, 0.12, 0.4], [0.05, 0.5, 0.28]]) { await page.evaluate(p => { const B = __brazo; const q = B.ik(p[0], p[1], p[2], -60, 0) || B.ik(p[0], p[1], p[2], -90, 0) || B.ik(p[0], p[1], p[2], 0, 0); B.aplicarQ(q, false); }, p); await sim(0.1); }
  await sim(0.3); console.log('B1', JSON.stringify(await estado()));
  // B2: coordenadas con la pinza hacia abajo
  await iniciar(1); await espera(1500);
  for (const p of [[0.3, 0.1, 0.4], [-0.25, 0.2, 0.45], [0.1, 0.35, 0.55]]) { console.log('   ir', p.join(','), await ir(...p)); await sim(0.1); }
  await sim(0.3); console.log('B2', JSON.stringify(await estado()));
  // B3: trasplante manual
  await iniciar(2);
  const plantas = await page.evaluate(() => __brazo.OBJ.filter(o => o.tipo === 'planta').map(o => [o.x, o.y, o.z]));
  const macetas = await page.evaluate(() => __brazo.ESTACION.macetas.map(m => [m.x, m.z]));
  for (let i = 0; i < plantas.length; i++) {
    const [x, y, z] = plantas[i], [mx, mz] = macetas[i];
    await sube(0.2); await ir(x, 0.2, z); await pinza(1); const b = await ir(x, y + 0.025, z); await pinza(0);
    const ag = await page.evaluate(() => !!__brazo.agarrado);
    await ir(x, 0.2, z); await ir(mx, 0.2, mz); const c = await ir(mx, 0.07, mz); await pinza(1); await espera(400);
    console.log('   plantín', i + 1, 'bajar:', b, '| agarrado:', ag, '| sobre maceta:', c, '|', (await estado()).prog);
  }
  await page.screenshot({ path: SHOT + 'brazo-b3.png' });
  await espera(900); console.log('B3', JSON.stringify(await estado()));
  // B4: programa de ejemplo + puntos
  await iniciar(3);
  const pl0 = await page.evaluate(() => { const o = __brazo.OBJ.find(o => o.tipo === 'planta'); return [o.x, o.y, o.z]; });
  const m0 = await page.evaluate(() => [__brazo.ESTACION.macetas[0].x, __brazo.ESTACION.macetas[0].z]);
  await page.evaluate(() => __brazo.setPuntos([]));
  await sube(0.2); await ir(pl0[0], 0.2, pl0[2]); await page.evaluate(() => __brazo.guardarPunto());
  await ir(pl0[0], pl0[1] + 0.025, pl0[2]); await page.evaluate(() => __brazo.guardarPunto());
  await ir(pl0[0], 0.2, pl0[2]); await ir(m0[0], 0.2, m0[1]); await page.evaluate(() => __brazo.guardarPunto());
  await ir(m0[0], 0.07, m0[1]); await page.evaluate(() => __brazo.guardarPunto());
  await ir(m0[0], 0.2, m0[1]);
  await page.evaluate(() => { __brazo.setPrograma(__brazo.PISTAS.b4()); __brazo.RUN.vel = 4; __brazo.iniciarPrograma(); });
  for (let k = 0; k < 40; k++) { await espera(1000); const e = await estado(); const m = await page.textContent('#r-msg'); if (e.res || m.includes('⛔') || m.includes('terminado')) { console.log('   programa:', m); break; } }
  await page.screenshot({ path: SHOT + 'brazo-b4.png' });
  console.log('B4', JSON.stringify(await estado()));
  // B5: clasificación con programa
  await iniciar(4);
  await page.evaluate(() => __brazo.setPuntos([]));
  const sz = await page.evaluate(() => { const C = __brazo.ESTACION.cinta; return [C.x, C.zs]; });
  const caj = await page.evaluate(() => __brazo.ESTACION.cajones.map(k => [k.c, k.x, k.z]));
  await sube(0.22); await ir(sz[0], 0.2, sz[1]); await page.evaluate(() => __brazo.guardarPunto());
  console.log('   bajar al fruto:', await ir(sz[0], 0.062 + 0.032, sz[1])); await page.evaluate(() => __brazo.guardarPunto());
  await ir(sz[0], 0.2, sz[1]);
  for (const c of ['rojo', 'verde', 'marron']) { const k = caj.find(x => x[0] === c); await ir(k[1], 0.1, k[2]); await page.evaluate(() => __brazo.guardarPunto()); await ir(k[1], 0.2, k[2]); }
  console.log('   puntos:', await page.evaluate(() => __brazo.PUNTOS().map(p => p.n).join(',')));
  await page.evaluate(() => { __brazo.setPrograma(__brazo.PISTAS.b5()); __brazo.RUN.vel = 4; __brazo.iniciarPrograma(); });
  for (let k = 0; k < 60; k++) { await espera(1000); const e = await estado(); const m = await page.textContent('#r-msg'); if (e.res || m.includes('⛔') || m.includes('terminado')) { console.log('   programa:', m, e.prog); break; } }
  await page.screenshot({ path: SHOT + 'brazo-b5.png' });
  console.log('B5', JSON.stringify(await estado()));
  // B6: paletizado manual
  await iniciar(5);
  const slots = await page.evaluate(() => __brazo.ESTACION.slots.map(s => [s.x, s.y, s.z]));
  const carga = await page.evaluate(() => [__brazo.ESTACION.carga.x, __brazo.ESTACION.carga.z]);
  for (let i = 0; i < 6; i++) {
    await sube(0.22); await ir(carga[0], 0.22, carga[1]); await pinza(1); await ir(carga[0], 0.025 + 0.03, carga[1]); await pinza(0);
    const ag = await page.evaluate(() => !!__brazo.agarrado);
    await ir(carga[0], 0.22, carga[1]); const s = slots[i]; await ir(s[0], 0.22, s[2]); const b = await ir(s[0], s[1] + 0.035, s[2]); await pinza(1); await espera(900);
    console.log('   caja', i + 1, 'agarrada:', ag, '| bajar:', b, '|', (await estado()).prog);
  }
  await espera(900); console.log('B6', JSON.stringify(await estado()));
  await page.screenshot({ path: SHOT + 'brazo-b6.png' });
  // B7: Hanoi (7 movimientos)
  await iniciar(6);
  const postes = await page.evaluate(() => __brazo.ESTACION.postes.map(p => [p.x, p.z]));
  const alto = { 0: 3, 1: 0, 2: 0 };
  const moverDisco = async (a, b) => { const [ax, az] = postes[a], [bx, bz] = postes[b];
    const ytop = 0.012 + (alto[a] - 1) * 0.022; await sube(0.2); await ir(ax, 0.2, az); await pinza(1); await ir(ax, ytop + 0.012, az); await pinza(0);
    const ag = await page.evaluate(() => !!__brazo.agarrado);
    await ir(ax, 0.2, az); await ir(bx, 0.2, bz); const yd = 0.012 + alto[b] * 0.022; const r = await ir(bx, yd + 0.03, bz); await pinza(1); await espera(700); alto[a]--; alto[b]++; return ag + '/' + r; };
  for (const [a, b] of [[0, 2], [0, 1], [2, 1], [0, 2], [1, 0], [1, 2], [0, 2]]) console.log('   disco', a, '→', b, await moverDisco(a, b), (await estado()).prog);
  await espera(900); console.log('B7', JSON.stringify(await estado()));
  await page.screenshot({ path: SHOT + 'brazo-b7.png' });
  // choque contra la mesa
  await iniciar(0); const ch = await ir(0, 0.0, 0.45); console.log('choque mesa:', ch);
  // B8: la garra
  await iniciar(7);
  const jug = await page.evaluate(() => __brazo.OBJ.filter(o => o.tipo === 'juguete').slice(0, 3).map(o => [o.x, o.y, o.z]));
  const tob = await page.evaluate(() => [__brazo.ESTACION.tobogan.x, __brazo.ESTACION.tobogan.z]);
  for (const [x, y, z] of jug) { await sube(0.2); await ir(x, 0.2, z); await pinza(1); await ir(x, y + 0.03, z); await pinza(0); await ir(x, 0.2, z); await ir(tob[0], 0.2, tob[1]); await pinza(1); await espera(700); }
  console.log('B8 parcial', JSON.stringify(await estado()));
  await page.screenshot({ path: SHOT + 'brazo-b8.png' });
  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de JS');
  await browser.close();
})();
