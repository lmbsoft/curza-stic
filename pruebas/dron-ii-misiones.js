// Recorre las 9 misiones de modo-libre-ii.html ubicando el dron en cada objetivo.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
const URL = BASE + 'modo-libre-ii.html';
const SHOT = OUT + '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 700 } })).newPage();
  const errores = [];
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errores.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto(URL);
  await page.waitForTimeout(1200);
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); }));
  console.log('fps (swiftshader):', fps);
  await page.evaluate(() => document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')));
  const espera = ms => page.waitForTimeout(ms);
  const iniciar = async i => { await page.evaluate(i => { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); __dron.iniciarMision(__dron.MISIONES[i]); }, i); await espera(300); };
  // ubica el dron mirando a pos desde una dirección (ang: 0 = desde el norte, 90 = desde el este…)
  const apuntar = (pos, dist, alt, angDeg, extra = {}) => page.evaluate(([pos, dist, alt, angDeg, extra]) => {
    const D = __dron.D, a = angDeg * Math.PI / 180;
    D.x = pos[0] + Math.sin(a) * dist; D.z = pos[2] - Math.cos(a) * dist; D.y = alt;
    Object.assign(D, { motores: true, enSuelo: false, huboVuelo: true, vx: 0, vy: 0, vz: 0, caida: 0 });
    D.yaw = __dron.yawHacia(D.x, D.z, pos[0], pos[2]); D.gim = Math.atan2(pos[1] - D.y, Math.max(dist, 0.01));
    Object.assign(D, extra);
  }, [pos, dist, alt, angDeg, extra]);
  const foto = async () => { await page.evaluate(() => __dron.sacarFoto()); await espera(700); return page.textContent('#popup'); };
  const aterrizarEn = async (x, z) => { await page.evaluate(([x, z]) => { const D = __dron.D; D.x = x; D.z = z; D.y = __dron.sueloEn(x, z, 999) + 0.15; Object.assign(D, { enSuelo: true, huboVuelo: true, vx: 0, vy: 0, vz: 0, motores: true }); }, [x, z]); await espera(500); };
  const estado = () => page.evaluate(() => { const M = __dron.MIS; return M ? { i: M.i, fin: M.fin, fotos: Object.keys(M.fotos) } : null; });
  const resultado = async (et) => { await espera(1200); const r = await page.evaluate(() => ({ abierto: document.querySelector('#ov-res').classList.contains('show'), t: document.querySelector('#res-t').textContent, s: document.querySelector('#res-stars').textContent })); console.log((r.abierto && r.t.startsWith('✅') ? 'OK ' : 'FALLA') + ' ' + et + ' → ' + r.t + ' ' + r.s); if (!(r.abierto && r.t.startsWith('✅'))) process.exitCode = 1; };
  const pos = (expr) => page.evaluate(expr);

  // M1
  await iniciar(0);
  const home = await pos(() => [__dron.D.x, __dron.D.y, __dron.D.z]);
  await page.evaluate(() => { const D = __dron.D; Object.assign(D, { motores: true, enSuelo: false, huboVuelo: true }); D.y += 3; });
  await espera(400);
  await page.evaluate(() => { __dron.D.y += 30; }); await espera(400);
  await page.evaluate(() => { __dron.D.giroAcum = 7; }); await espera(400);
  console.log('   M1 objetivos:', JSON.stringify(await estado()));
  await aterrizarEn(home[0], home[2]);
  await resultado('M1');

  // M2
  await iniciar(1);
  const P = await pos(() => ({ puente: __dron.POIS.puente.pos, muni: __dron.POIS.municipalidad.pos, tanque: __dron.POIS.tanque.pos }));
  await apuntar(P.puente, 400, 30, 90); console.log('   lejos:', await foto());
  await apuntar(P.puente, 120, 30, 90); console.log('   puente:', await foto());
  await apuntar(P.muni, 100, 40, 180); console.log('   municipalidad:', await foto());
  await apuntar(P.tanque, 80, 45, 90); console.log('   tanque:', await foto());
  console.log('   M2:', JSON.stringify(await estado()));
  await page.screenshot({ path: SHOT + 'dron-m2.png' });
  await aterrizarEn(home[0], home[2]);
  await resultado('M2');

  // M3
  await iniciar(2);
  const parcelas = await pos(() => __dron.PARCELAS.filter(p => p.letra).map(p => ({ L: p.letra, x: (p.x0 + p.x1) / 2, z: (p.z0 + p.z1) / 2 })));
  const p0 = parcelas[0]; const g0 = await page.evaluate(([x, z]) => __dron.hT(x, z), [p0.x, p0.z]);
  await apuntar([p0.x, g0, p0.z], 60, g0 + 60, 180); console.log('   oblicua:', await foto());
  for (const p of parcelas) {
    const g = await page.evaluate(([x, z]) => __dron.hT(x, z), [p.x, p.z]);
    await apuntar([p.x, g, p.z], 0.01, g + 62, 0, { gim: -Math.PI / 2, yaw: 0 });
    console.log('   parcela ' + p.L + ':', await foto());
  }
  await page.screenshot({ path: SHOT + 'dron-m3-cenital.png' });
  await espera(900);
  const preg = await page.evaluate(() => document.querySelector('#ov-preg').classList.contains('show'));
  console.log('   pregunta abierta:', preg);
  await page.screenshot({ path: SHOT + 'dron-m3-pregunta.png' });
  await page.click('#pr-ops button:has-text("Parcela A")'); console.log('   respuesta A:', await page.textContent('#pr-msg'));
  await page.click('#pr-ops button:has-text("Parcela C")'); await espera(2200);
  const homeC = await pos(() => [__dron.BASES.chacras.x, __dron.BASES.chacras.z]);
  await aterrizarEn(homeC[0], homeC[1]);
  await resultado('M3');

  // M4
  await iniciar(3);
  const enf = await pos(() => { const a = __dron.ENFERMO; return [a.x, a.y + a.h * 0.62, a.z]; });
  await apuntar(enf, 20, enf[1] + 6, 180); console.log('   árbol:', await foto());
  await aterrizarEn(home[0], home[2]);
  await resultado('M4');

  // M5 (primero, entrar a la zona = falla)
  await iniciar(4);
  await apuntar([-310, 8, -430], 110, 30, 180); console.log('   escenario:', await foto());
  const homeP = await pos(() => [__dron.BASES.plaza.x, __dron.BASES.plaza.z]);
  await aterrizarEn(homeP[0], homeP[1]);
  await resultado('M5');
  await iniciar(4);
  await apuntar([-310, 8, -400], 10, 60, 180); await espera(3000);
  const fz = await page.evaluate(() => ({ t: document.querySelector('#res-t').textContent, txt: document.querySelector('#res-txt').textContent }));
  console.log('   zona restringida →', fz.t, '|', fz.txt.slice(0, 70));

  // M6
  await iniciar(5);
  const falla = await pos(() => __dron.MIS.def.pois.falla.pos);
  await apuntar(falla, 25, falla[1], 90); console.log('   desde el este:', await foto());
  await apuntar(falla, 25, falla[1], 270); console.log('   falla:', await foto());
  await page.screenshot({ path: SHOT + 'dron-m6.png' });
  const homeM = await pos(() => [__dron.BASES.meseta.x, __dron.BASES.meseta.z]);
  await aterrizarEn(homeM[0], homeM[1]);
  await resultado('M6');

  // M7
  await iniciar(6);
  await page.evaluate(() => __dron.setVista('persecucion')); await apuntar([-500, 60, 100], 1, 80, 0); await espera(400);
  await page.screenshot({ path: SHOT + 'dron-m7-carga.png' });
  await aterrizarEn(-596, 760);
  await resultado('M7');

  // M8
  await iniciar(7);
  const exc = await pos(() => __dron.MIS.def.pois.excursionista.pos);
  await apuntar(exc, 30, exc[1] + 14, 0); console.log('   sin térmica:', await foto());
  await page.screenshot({ path: SHOT + 'dron-m8-niebla.png' });
  await page.evaluate(() => { __dron.D.termica = true; }); console.log('   con térmica:', await foto());
  await page.screenshot({ path: SHOT + 'dron-m8-termica.png' });
  await aterrizarEn(homeC[0], homeC[1]);
  await resultado('M8');

  // M9
  await iniciar(8);
  const aros = await pos(() => __dron.MIS.aros.map(a => [a.x, a.y, a.z, a.fx, a.fz]));
  for (const [x, y, z, fx, fz] of aros) {
    await page.evaluate(([x, y, z, fx, fz]) => { const D = __dron.D; Object.assign(D, { x: x - fx * 3, y, z: z - fz * 3, motores: true, enSuelo: false, huboVuelo: true, vx: 0, vy: 0, vz: 0 }); D.yaw = Math.atan2(fx, -fz); }, [x, y, z, fx, fz]);
    await espera(250);
    await page.evaluate(([x, y, z, fx, fz]) => { const D = __dron.D; D.x = x + fx * 3; D.z = z + fz * 3; }, [x, y, z, fx, fz]);
    await espera(250);
  }
  await page.screenshot({ path: SHOT + 'dron-m9.png' });
  await resultado('M9');

  // choque
  await iniciar(1);
  await page.evaluate(() => { const D = __dron.D; Object.assign(D, { x: -540, z: -509, y: 30, motores: true, enSuelo: false, huboVuelo: true, vx: 0, vy: 0, vz: -9 }); });
  await espera(3200);
  console.log('   choque contra el tanque →', await page.textContent('#res-t'), '|', (await page.textContent('#res-txt')).slice(0, 60));
  // álbum
  await page.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); __dron.iniciarLibre(); });
  const faro = await page.evaluate(() => __dron.POIS.faro.pos);
  await apuntar(faro, 90, faro[1] + 10, 270); console.log('   faro:', await foto());
  await page.click('#btn-album'); await espera(300);
  console.log('   álbum:', await page.textContent('#al-txt'), '| fotos con imagen:', await page.$$eval('#al-fotos figure:not(.falta)', f => f.length));
  await page.screenshot({ path: SHOT + 'dron-album.png' });
  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de JS');
  await browser.close();
})();
