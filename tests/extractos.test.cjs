// Extracto de acciones de Revolut (datos inventados): uno completo, uno parcial que se suma sin borrar lo anterior,
// «Deshacer», y que da igual por qué botón se elija el archivo.
const fs = require("fs"), path = require("path");
const { ok, browser, page, login, reveal, tab, settings, tmp, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } }), Y = new Date().getFullYear() - 1;
  const csv = (n, cab, filas) => { const f = path.join(tmp, n); fs.writeFileSync(f, [cab].concat(filas).join("\n")); return f; };
  const INV = "Date,Ticker,Type,Quantity,Price per share,Total Amount,Currency,FX Rate", CTA = "Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance";
  const a = csv("a.csv", INV, [`${Y}-03-04T10:00:00Z,AAPL,BUY - MARKET,3,USD 100.00,USD 300.00,USD,1.08`, `${Y}-05-04T10:00:00Z,NVDA,BUY - MARKET,9,USD 95.00,USD 855.00,USD,1.08`, `${Y}-08-10T10:00:00Z,NVDA,SELL - MARKET,2,USD 120.00,USD 240.00,USD,1.08`]);
  const a2 = csv("a2.csv", INV, [`${Y}-11-10T10:00:00Z,AAPL,BUY - MARKET,1,USD 200.00,USD 200.00,USD,1.05`]);
  const c = csv("c.csv", CTA, [`CARD_PAYMENT,Current,${Y}-11-03 10:11:12,${Y}-11-04 01:00:00,Tienda Inventada,-34.20,0.00,EUR,COMPLETED,100`]);
  await login(p); await tab(p, "cartera");
  const hoja = async (inp, f) => { await p.setInputFiles(inp, f); await p.waitForSelector("#sheet[open]"); await p.waitForTimeout(250); return p.innerText("#sheet"); };
  const importar = async () => { await p.click("#sheet button[type=submit]"); await p.waitForTimeout(450); };
  const filas = () => p.evaluate(() => [...document.querySelectorAll("#f-spx .subs .srow")].map((x) => x.textContent).join(" | "));
  let t = await hoja("#revFile", a);
  ok(/2 compras y 1 venta, del 4 de marzo al 10 de agosto/.test(t.replace(/ de \d{4}/g, "")), "resume lo que trae: " + t.split("\n")[1]);
  ok(await p.evaluate(() => sheet.scrollWidth <= sheet.clientWidth), "la hoja cabe en 360 px");
  await importar(); t = await filas(); ok(/3 acc/.test(t) && /7 acc/.test(t), "3 de Apple y 7 de NVIDIA: " + t);
  t = await hoja("#revFile", a2); ok(/Se suman a las 3 operaciones/.test(t) && /NVDA/.test(t) && /A 125 \$ de media/.test(t), "uno parcial se suma: precio medio 125 $");
  await importar(); t = await filas(); ok(/4 acc/.test(t) && /7 acc/.test(t), "4 de Apple y las 7 de NVIDIA siguen: " + t);
  await p.click("#toast button"); await p.waitForTimeout(400); t = await filas(); ok(/3 acc/.test(t) && /7 acc/.test(t), "«Deshacer» lo deja como antes");
  // con Ajustes abierto, «Deshacer» se ve encima y se puede tocar; al cerrar Ajustes, el aviso sigue
  await settings(p); await hoja("#revFile", a2); await importar(); await p.click("#toast button", { timeout: 3000 }); await p.waitForTimeout(300); t = await filas(); ok(/3 acc/.test(t), "«Deshacer» también desde Ajustes");
  await hoja("#revFile", a2); await importar(); await p.evaluate(() => setv.close()); await p.waitForTimeout(200); await p.click("#toast button", { timeout: 3000 }); await p.waitForTimeout(300); t = await filas(); ok(/3 acc/.test(t), "y si se cierra Ajustes, sigue ahí");
  t = await hoja("#gasFile", a2); ok(/Extracto de acciones/.test(t), "el de acciones por el botón de gastos va a acciones"); await p.click("#sheet [data-x]");
  t = await hoja("#revFile", c); ok(/Importar gastos/.test(t) && /1 movimiento nuevo, del 3 de noviembre/.test(t), "y el de la cuenta, a gastos");
  await p.click("#sheet [data-x]");
  t = await hoja("#gasFile", csv("x.csv", "a,b", ["1,2"])); ok(/No es el extracto/.test(t), "otro archivo: lo dice");
  await done(b, [p]);
})();
