// Recorre las 14 misiones de calc-gp-1-formulas.html.
const { BASE, OUT, RAIZ } = require('./comun');
const { chromium } = require('playwright');
const URL = BASE + 'calc-gp-1-formulas.html';
const SHOT = OUT + '';

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errores = [];
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('dialog', d => d.accept());
  page.on('console', m => { if (m.type() === 'error') errores.push('console: ' + m.text()); });
  await page.goto(URL);
  await page.keyboard.press('Escape');

  const ver = async (esperado, etiqueta) => {
    await page.click('#btn-check');
    const cls = await page.getAttribute('#runmsg', 'class');
    const txt = (await page.textContent('#runmsg')).slice(0, 120);
    const ok = cls.includes(esperado);
    console.log(`${ok ? 'OK ' : 'FALLA'} ${etiqueta} → ${txt}`);
    if (!ok) process.exitCode = 1;
  };
  const escribir = async (ref, txt) => {
    await page.click('#cell-' + ref);
    await page.fill('#fbar', txt);
    await page.press('#fbar', 'Enter');
  };
  const llenar = (de, a) => page.evaluate(([d, h]) => {
    const p = r => ({ c: r.charCodeAt(0) - 65, r: parseInt(r.slice(1)) - 1 });
    fillTo(p(d), p(h)); render(); saveState();
  }, [de, a]);
  const formato = async (de, a, boton) => {
    await page.evaluate(([d, h]) => {
      const p = r => ({ c: r.charCodeAt(0) - 65, r: parseInt(r.slice(1)) - 1 });
      const A = p(d), B = p(h); sel = { c: A.c, r: A.r }; range = { c0: A.c, r0: A.r, c1: B.c, r1: B.r }; render();
    }, [de, a]);
    await page.click(boton);
  };
  const mision = async m => { await page.selectOption('#mision', m); };
  const val = ref => page.textContent('#cell-' + ref);

  // M1
  await mision('m1');
  await escribir('B2', '850000'); await escribir('B3', 'Paredes'); await escribir('B4', '01/03/2004');
  await ver('bad', 'M1 sin porcentaje');
  await escribir('B5', '11%'); await ver('ok', 'M1');
  console.log('   botón Siguiente visible:', await page.isVisible('#btn-next'));
  await page.click('#btn-next');
  // M2
  console.log('   misión actual:', await page.inputValue('#mision'));
  await escribir('B3', '=B2*11%'); await ver('ok', 'M2 (' + await val('B3') + ')');
  // M3
  await mision('m3');
  await escribir('B10', '=SUMA(B2:B8)'); await escribir('B11', '=PROMEDIO(B2:B8)'); await escribir('B12', '=MAX(B2:B8)');
  await ver('ok', 'M3 (' + await val('B11') + ')');
  // M4 — con la manija de verdad (mouse)
  await mision('m4');
  await escribir('D2', '=B2*C2');
  await page.click('#cell-D2');
  const h = await page.$('#handle'); const hb = await h.boundingBox();
  const d6 = await (await page.$('#cell-D6')).boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down();
  await page.mouse.move(d6.x + d6.width / 2, d6.y + d6.height / 2, { steps: 8 }); await page.mouse.up();
  console.log('   D6 tras arrastrar:', await val('D6'), '| fórmula:', await page.evaluate(() => cells['D6'] && cells['D6'].raw));
  await ver('ok', 'M4');
  // M5
  await mision('m5');
  await escribir('C2', '=B2*F1'); await llenar('C2', 'C6');
  await ver('bad', 'M5 sin $ (C3 apunta a F2)');
  console.log('   C3 sin fijar:', await val('C3'));
  await escribir('C2', '=B2*$F$1'); await llenar('C2', 'C6');
  await ver('ok', 'M5 (' + await val('C6') + ')');
  // M6
  await mision('m6');
  await escribir('D2', '=C2-B2'); await llenar('D2', 'D4');
  await escribir('C6', '=B2+45');
  await ver('bad', 'M6 sin formato fecha');
  await formato('C6', 'C6', '#btn-fdate');
  await ver('ok', 'M6 (' + await val('C6') + ')');
  // M7
  await mision('m7');
  await escribir('D2', '=DIA.LAB(B2;C2;$F$2:$F$4)'); await llenar('D2', 'D4');
  await formato('D2', 'D4', '#btn-fdate');
  await escribir('B7', '=DIAS.LAB(B2;B6;$F$2:$F$4)');
  console.log('   vencimientos:', await val('D2'), await val('D3'), await val('D4'), '| hábiles:', await val('B7'));
  await ver('ok', 'M7');
  // M8
  await mision('m8');
  await escribir('D2', '=C2/B2'); await llenar('D2', 'D5');
  await ver('bad', 'M8 sin formato %');
  await formato('D2', 'D5', '#btn-fpct');
  await ver('ok', 'M8 (' + await val('D3') + ')');
  // M9
  await mision('m9');
  await escribir('D2', '=SI(C2>=10;"Larga";"Corta")'); await llenar('D2', 'D7');
  await escribir('F2', '=CONTAR.SI(B2:B7;"Enfermedad")'); await escribir('F3', '=SUMAR.SI(B2:B7;"Enfermedad";C2:C7)');
  await ver('ok', 'M9 (' + await val('F2') + ' / ' + await val('F3') + ')');
  // M10
  await mision('m10');
  await escribir('D2', '=MAYUSC(A2)&", "&B2'); await llenar('D2', 'D5');
  await escribir('E2', '=EXTRAE(C2;4;8)'); await llenar('E2', 'E5');
  await ver('ok', 'M10 (' + await val('D4') + ' · ' + await val('E4') + ')');
  // M11 — primero con el nombre viejo REDONDEO para ver la pista
  await mision('m11');
  await escribir('D2', '=AÑOS(C2;HOY();0)'); await llenar('D2', 'D4');
  await escribir('E2', '=REDONDEO(B2*2%*D2;0)');
  console.log('   pista REDONDEO:', (await page.textContent('#runmsg')).slice(0, 90), '| celda:', await val('E2'));
  await escribir('E2', '=REDONDEAR(B2*2%*D2;0)'); await llenar('E2', 'E4');
  await ver('ok', 'M11 (' + await val('D2') + ' años → ' + await val('E2') + ')');
  // M12
  await mision('m12');
  await escribir('D2', '=SI(Y(B2=0;C2<=2);"Corresponde";"No corresponde")'); await llenar('D2', 'D5');
  await escribir('E2', '=SI(O(B2>=3;C2>=5);"Entrevista";"")'); await llenar('E2', 'E5');
  await ver('ok', 'M12');
  // M13
  await mision('m13');
  await escribir('B2', '=$A2*B$1'); await llenar('B2', 'D2'); await llenar('B2', 'B5'); await llenar('C2', 'C5'); await llenar('D2', 'D5');
  await ver('ok', 'M13 (' + await val('D5') + ')');
  // M14
  await mision('m14');
  await escribir('G2', '=BUSCARV($G$1;A2:D6;2;0)'); await escribir('G3', '=BUSCARV($G$1;A2:D6;4;0)');
  await ver('ok', 'M14 (' + await val('G2') + ' ' + await val('G3') + ')');
  await escribir('G1', 'C09'); console.log('   código inexistente:', await val('G2'), await val('G3'));
  await ver('ok', 'M14 con #N/D');
  console.log('   progreso:', await page.textContent('#progreso'));

  // motor: propagación de errores y lógicos
  await mision('libre');
  await escribir('A2', '=1/0'); await escribir('A3', '=A2+1'); await escribir('A4', '=SUMA(A2:A3)'); await escribir('A5', '=2<3'); await escribir('A6', '=SI.ERROR(A2;0)');
  console.log('   motor: =1/0 →', await val('A2'), '| =A2+1 →', await val('A3'), '| SUMA →', await val('A4'), '| =2<3 →', await val('A5'), '| SI.ERROR →', await val('A6'));
  await escribir('B2', '1500'); await formato('B2', 'B2', '#btn-fmoney');
  await page.reload(); await page.keyboard.press('Escape');
  console.log('   moneda tras recargar:', await val('B2'), '| progreso:', await page.textContent('#progreso'));
  await page.screenshot({ path: SHOT + 'calc1-escritorio.png' });

  const movil = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  movil.on('pageerror', e => errores.push('movil: ' + e.message));
  await movil.goto(URL); await movil.keyboard.press('Escape');
  await movil.selectOption('#mision', 'm7');
  const ancho = await movil.evaluate(() => document.documentElement.scrollWidth);
  console.log('   ancho a 360 px:', ancho, ancho <= 360 ? 'OK' : 'SCROLL HORIZONTAL');
  await movil.screenshot({ path: SHOT + 'calc1-movil.png' });

  console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de JS');
  if (errores.length) process.exitCode = 1;
  await browser.close();
})();
