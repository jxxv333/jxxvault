// Revolut automático en la APK simulada: activar, apuntar avisos (gastos, inversión, lo que no es gasto), «Por revisar»,
// que el extracto no duplique lo apuntado y el extracto compartido desde Revolut.
const { ok, browser, page, login, tab, lista, cierra, settings, nativeMock, demoFile, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } });
  await p.addInitScript(nativeMock);
  await login(p, { native: true, demo: true }); await tab(p, "gastos");
  const rows = (q) => p.locator("#gList .grow", { hasText: q });
  ok(await p.isVisible(".au-promo"), "en la APK se ofrece Revolut automático");
  await p.click(".au-promo [data-auto]"); await p.waitForTimeout(200);
  await p.click("#sheet button[type=submit]"); await p.waitForTimeout(1500);
  ok(!!(await p.evaluate(() => __cap.key)), "al activar, el móvil recibe la clave pública");
  ok(/Listo/.test(await p.textContent("#au-st")), "con permiso dice «Listo»");
  if (!(await p.isVisible("#au-acc"))) await p.click("#au-how summary"); await p.click("#au-acc"); ok((await p.evaluate(() => __cap.opened)).join() === "abrirAcceso", "abre los ajustes de notificaciones");
  await p.click("#sheet [data-x]"); await p.waitForTimeout(200);
  ok(!(await p.isVisible(".au-promo")), "ya activado, sin anuncio");
  await settings(p); ok(await p.textContent("#autoVal") === "Activado" && await p.isVisible("#shareHint"), "Ajustes: «Activado» y la pista de Compartir");
  await p.click("#setvX"); await p.waitForTimeout(150);
  await lista(p); const n0 = await p.locator("#gList .grow").count(); ok(n0 > 0, "gastos de antes: " + n0);   // con la lista abierta: lo que entra sale solo
  await p.evaluate(async () => {
    await __aviso("Mercadona Prueba", "Has pagado 23,45 € en Mercadona Prueba. Saldo: 512,10 €");
    await __aviso("Revolut", "Has gastado 12,50 € en Bar Roma 🛒");
    await __aviso("Revolut", "Has enviado 40 € a Luis Prueba");
    await __aviso("Luis Prueba", "Te ha enviado 50 €");
    await __aviso("Revolut", "Bitcoin ha subido un 5 % y cuesta 90.000 €");
    await __aviso("Tienda Uno", "Pago rechazado de 8 €");
    await __aviso("Revolut", "Has comprado 1,00 € de Bitcoin");
    await __aviso("Revolut", "Movimiento de 9,99 € en tu cuenta");
    await __cbs["Captura.avisos"]({});
  });
  await p.waitForFunction(() => __cap.queue.length === 0, null, { timeout: 8000 }); await p.waitForTimeout(500);
  ok(await p.locator("#gList .grow").count() === n0 + 3, "tres gastos nuevos: " + (await p.locator("#gList .grow").count() - n0));
  ok(await rows("Mercadona Prueba").count() === 1 && /Supermercado/.test(await rows("Mercadona Prueba").textContent()), "el comercio, con su categoría");
  ok(await rows("Bar Roma").count() === 1, "«Has gastado … en Bar Roma» sin el emoji");
  ok(await rows("Luis Prueba").count() === 1, "un envío es una transferencia a esa persona");
  ok(/pagos? de Revolut apuntados?/.test(await p.textContent("#toast")), "lo dice abajo: " + await p.textContent("#toast"));
  ok(await p.locator(".au-inbox li").count() === 1 && /9,99/.test(await p.textContent(".au-inbox")), "lo dudoso va a «Por revisar»");
  await cierra(p); await p.evaluate(() => { const d = document.querySelector(".au-inbox"); d.scrollIntoView(); });
  await p.click(".au-inbox [data-inadd]"); await p.waitForTimeout(250);
  ok(await p.inputValue("#n-amt") === "9,99", "la hoja viene rellena con el importe");
  await p.fill("#n-name", "Kiosko"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
  await lista(p); ok(!(await p.locator(".au-inbox").count()) && await rows("Kiosko").count() === 1, "apuntado y fuera de «Por revisar»");
  // una descripción en el de Mercadona: tiene que sobrevivir al extracto
  await lista(p); await rows("Mercadona Prueba").click(); await p.waitForTimeout(250);
  ok(/Aviso de Revolut/.test(await p.textContent("#sheet")) && await p.locator("#sheet [data-del]").count() === 1, "la ficha enseña el aviso y se puede borrar");
  await p.fill("#g-note", "Cena del viernes"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300); await cierra(p);
  // el mismo aviso otra vez no duplica
  await p.evaluate(async () => { const at = Date.now() - 60000; await __aviso("Cafe Dos", "Has pagado 3 € en Cafe Dos", at); await __aviso("Cafe Dos", "Has pagado 3 € en Cafe Dos", at); await __cbs["Captura.avisos"]({}); });
  await p.waitForTimeout(900);
  await lista(p); ok(await rows("Cafe Dos").count() === 1, "el mismo aviso dos veces cuenta una");
  // el extracto, compartido desde Revolut: trae el movimiento del banco y no lo duplica
  const d = new Date(), pad = (x) => String(x).padStart(2, "0"), today = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const csv = "Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\n" +
    [["MERCADONA PRUEBA 123", -23.45], ["Bar Roma", -12.5], ["Transfer to Luis Prueba", -40], ["Cafe Dos", -3], ["Panaderia Nueva", -4.2]]
      .map(([n, a]) => `CARD_PAYMENT,Current,${today} 10:00:00,${today} 10:00:00,${n},${a},0,EUR,COMPLETED,100`).join("\n");
  await p.evaluate((csv) => { __cap.file = { name: "extracto.csv", data: btoa(unescape(encodeURIComponent(csv))) }; __cbs["Captura.archivo"]({}); }, csv);
  await p.waitForSelector("#sheet[open] .lead", { timeout: 8000 });
  ok(/4 ya estaban apuntados/.test(await p.textContent("#sheet")), "el extracto compartido dice lo que ya estaba: " + (await p.textContent("#sheet")).match(/\d+ ya estaba[^.]*/)?.[0]);
  await p.click("#sheet button[type=submit]"); await p.waitForTimeout(600);
  await p.evaluate(() => { if (sheet.open) sheet.close(); }); await p.waitForTimeout(200);
  ok(await rows(/mercadona/i).count() === 1 && /Cena del viernes/.test(await rows(/mercadona/i).textContent()), "una sola vez, con su descripción");
  ok(!/automático/.test(await rows("Bar Roma").textContent()) && await rows("Panaderia Nueva").count() === 1, "manda el extracto y entra lo que faltaba");
  // atajo del icono
  await p.evaluate(() => { __cap.action = "gasto"; __cbs["Captura.accion"]({}); }); await p.waitForTimeout(900);
  ok(await p.textContent("#sheetTitle") === "Apuntar" && await p.isVisible("#n-amt"), "el atajo del icono abre «Apuntar» en Gasto");
  await p.click("#sheet [data-x]");
  // redondeo comprado: a Inversión y ahorro, no a gastos
  await p.click('#mSum .iv[data-go="iSec"]'); await p.waitForTimeout(450);
  const enInv = await p.textContent("#iBody"); await lista(p); ok(!(await rows("Bitcoin").count()) && await rows("Bar Roma").count() === 1 && /Bitcoin/i.test(enInv), "comprar bitcoin es inversión"); await cierra(p);
  // importar una copia, que entren un pago y un gasto a mano, y deshacer: vuelve lo de antes sin perder lo nuevo
  await p.evaluate(() => { document.getElementById("backupMsg").textContent = ""; }); await p.setInputFiles("#importFile", demoFile());
  await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent), null, { timeout: 15000 }); await p.waitForTimeout(300);
  await p.evaluate(async () => { await __aviso("Revolut", "Has pagado 7,77 € en Kiosco Entremedias"); await __cbs["Captura.avisos"]({}); }); await p.waitForTimeout(700);
  await p.click("#addBtn"); await p.waitForTimeout(150); await p.fill("#n-amt", "5"); await p.fill("#n-name", "A mano Entremedias"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
  await lista(p); ok(await rows("Entremedias").count() === 2 && await rows("Panaderia Nueva").count() === 0, "tras importar, entran un pago y uno a mano");
  await p.evaluate(() => document.getElementById("undoImp").click()); await p.waitForFunction(() => /Han vuelto/.test(document.getElementById("backupMsg").textContent), null, { timeout: 10000 }); await p.waitForTimeout(300);
  await lista(p); ok(await rows("Entremedias").count() === 2 && await rows("Panaderia Nueva").count() === 1 && /más 2 gastos/.test(await p.textContent("#backupMsg")), "al deshacer no se pierde lo que entró entre medias: " + await p.textContent("#backupMsg"));
  // APK sin el servicio de avisos (JXX_AVISOS=no): no se ofrece, pero compartir el extracto sigue funcionando
  const q = await page(b, { viewport: { width: 360, height: 780 } }); await q.addInitScript(nativeMock); await q.addInitScript(() => { window.JXX_SIN_AVISOS = true; });
  await login(q, { native: true, demo: true }); await tab(q, "gastos");
  ok(!(await q.isVisible(".au-promo")), "sin el servicio de avisos no se ofrece Revolut automático");
  await settings(q); ok(!(await q.isVisible("#autoGrp")) && await q.isVisible("#shareHint"), "ni sale en Ajustes, y se puede compartir el extracto"); await q.click("#setvX");
  await q.evaluate((csv) => { __cap.file = { name: "extracto.csv", data: btoa(unescape(encodeURIComponent(csv))) }; __cbs["Captura.archivo"]({}); }, csv);
  await q.waitForSelector("#sheet[open] .lead", { timeout: 8000 }); ok(true, "el extracto compartido se abre");
  await done(b, [p, q]);
})();
