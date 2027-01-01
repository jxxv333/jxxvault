// Ayudas comunes de las pruebas (Playwright + Chromium). Las lanza tests/run.mjs, que levanta un servidor con la app.
// Los datos de prueba son inventados y se generan aquí: nunca se guardan datos de verdad en el repo.
let pw;
try { pw = require("playwright"); }
catch (e) { console.error("Falta Playwright: npm i -D playwright && npx playwright install chromium"); process.exit(2); }
const fs = require("fs"), os = require("os"), path = require("path");

const BASE = process.env.JXX_BASE || "http://localhost:8765/";
// JXX_HOY="2027-01-01T09:30" npm test → todo como si fuera ese día (el 1, el 31, un 29 de febrero…), aquí y en la app
const HOY = process.env.JXX_HOY || "", ahora = Date.now.bind(Date);
function reloj(d) { const D = Date; globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + d); } static now() { return D.now() + d; } }; }
if (HOY) reloj(new Date(HOY).getTime() - ahora());
let fails = 0;
function ok(cond, msg) { console.log((cond ? "OK    " : "FALLO ") + msg); if (!cond) { fails++; process.exitCode = 1; } }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "jxx-"));
const PW = "prueba1234";

// meses relativos a hoy, para que las pruebas sigan valiendo con el tiempo
function ymOff(k) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + k); return d.toISOString().slice(0, 7); }
function day(ym, dd) { return ym + "-" + String(dd).padStart(2, "0"); }

// una copia sin cifrar (formato antiguo, que la app sigue importando) con 4 meses de datos inventados
function demo() {
  const shops = [["Supermercado Sol", 42.3], ["Gasolinera Norte", 55], ["Cine Central", 18.5], ["Librería Luna", 23.9],
    ["Restaurante Mar", 64.2], ["Farmacia Plaza", 12.75], ["Tienda Ropa Azul", 89.99]];
  const gastos = []; let n = 0;
  for (let m = -3; m <= 0; m++) {
    const ym = ymOff(m), today = new Date().getDate(), last = m === 0 ? Math.max(1, today - 1) : 27;
    shops.forEach(([desc, amt], i) => {
      const dd = Math.min(last, 2 + i * 4);
      gastos.push({ id: "x" + n++, d: day(ym, dd), desc, amt: +(amt + m).toFixed(2), k: "out", ccy: "EUR", t: "CARD_PAYMENT" });
    });
    gastos.push({ id: "x" + n++, d: day(ym, 1), desc: "Telefonía Ejemplo", amt: 30, k: "out", ccy: "EUR", t: "CARD_PAYMENT" });
    gastos.push({ id: "x" + n++, d: day(ym, 1), desc: "Top-up by *0000", amt: 1200, k: "in", ccy: "EUR", t: "TOPUP" });
  }
  // el último día de cada mes pasado, un traspaso que es del mes siguiente
  for (let m = -3; m <= -1; m++) { const ym = ymOff(m), [y, mo] = ym.split("-").map(Number);
    gastos.push({ id: "x" + n++, d: day(ym, new Date(y, mo, 0).getDate()), desc: "Transfer to Ana Prueba", amt: 400, k: "out", ccy: "EUR", t: "TRANSFER" }); }
  // dos compras en una tienda de todo, el mismo día: cada una puede ir a su categoría
  const hoy = day(ymOff(0), Math.max(1, new Date().getDate() - 1));
  gastos.push({ id: "x" + n++, d: hoy, desc: "Amazon", amt: 75.36, k: "out", ccy: "EUR", t: "CARD_PAYMENT" });
  gastos.push({ id: "x" + n++, d: hoy, desc: "Amazon", amt: 12.99, k: "out", ccy: "EUR", t: "CARD_PAYMENT" });
  // redondeos que Revolut invierte en bitcoin: son inversión, no gasto
  [[1, "out"], [0.64, "out"], [0.3, "out"], [-0.49, "excl"]].forEach(([amt, k]) =>
    gastos.push({ id: "x" + n++, d: hoy, desc: "Transfer to Revolut Digital Assets Europe Ltd", amt, k, ccy: "EUR", t: "TRANSFER" }));
  return { app: "jxxvault", version: 6, data: {
    q: { spx: 0, gold: 10, btc: 0.01, silver: 0, fiat: 0, dep: 0 }, cur: "EUR",
    banks: [{ id: "b1", name: "Cuenta de prueba", amount: 1500, cur: "EUR" }],
    pos: [{ id: "p1", sym: "VUAA", kind: "etf", q: 10, avg: 100, ccy: "EUR", cEur: 1000 }, { id: "p2", sym: "AAPL", kind: "stock", q: 3, avg: 180, ccy: "USD" }],
    income: [-3, -2, -1, 0].map((m, i) => ({ id: "i" + i, month: ymOff(m), concept: "Nómina", amount: 2000, cur: "EUR" })),
    gastos } };
}
function demoFile() { const f = path.join(tmp, "demo.json"); fs.writeFileSync(f, JSON.stringify(demo())); return f; }

// una foto JPEG cualquiera (un dibujo), para los tickets
async function jpeg(page, name) {
  const f = path.join(tmp, name || "ticket.jpg");
  const p2 = await page.context().newPage();
  await p2.setContent('<div style="width:600px;height:800px;background:linear-gradient(#fff,#ccc);font:40px sans-serif;padding:40px">TICKET 12,50 €</div>');
  await p2.screenshot({ path: f, type: "jpeg", clip: { x: 0, y: 0, width: 600, height: 800 } }); await p2.close();
  return f;
}

// importa unos datos (el contenido de «data» de una copia sin cifrar)
async function importa(p, data) {
  const f = path.join(tmp, "imp" + Math.random().toString(36).slice(2) + ".json"); fs.writeFileSync(f, JSON.stringify({ app: "jxxvault", version: 6, data }));
  await p.setInputFiles("#importFile", f); await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent), null, { timeout: 15000 });
}
// un año inventado, de enero a diciembre de 2026: nómina, alquiler, móvil, supermercado, cafés y algún capricho
function anio() {
  const gastos = [], income = []; let n = 0;
  const g = (d, desc, amt, o) => gastos.push(Object.assign({ id: "a" + n++, d, desc, amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }, o || {}));
  for (let m = 1; m <= 12; m++) {
    const ym = "2026-" + String(m).padStart(2, "0");
    g(day(ym, 1), "Alquiler Inventado", 600, { t: "TRANSFER", cat: "hogar" }); g(day(ym, 5), "Telefonía Ejemplo", 20, { cat: "hogar" });
    [3, 10, 17, 24].forEach((d, i) => g(day(ym, d), "Mercadona", 40 + i * 5 + m)); [6, 13, 20].forEach((d) => g(day(ym, d), "Cafetería Luna", 3.5));
    g(day(ym, 15), "Tienda " + "ABCDEFGHIJKL"[m - 1], 60 + m, { cat: "compras" });
    income.push({ id: "n" + m, month: ym, d: day(ym, 28), concept: "Nómina", amount: 1800, cur: "EUR" });
  }
  gastos.reverse();
  return { q: { spx: 0, gold: 0, btc: 0, silver: 0, fiat: 0, dep: 0 }, cur: "EUR", v41: true, banks: [{ id: "b1", name: "Cuenta", amount: 6000, cur: "EUR" }], pos: [], income, gastos };
}

async function browser() { return pw.chromium.launch(); }
async function page(b, opts) {
  const { hoy, ...o } = opts || {}, c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, acceptDownloads: true }, o));
  const p = await c.newPage(); p.errs = []; p.setDefaultTimeout(15000);
  if (hoy || HOY) await p.addInitScript(reloj, new Date(hoy || HOY).getTime() - ahora());   // la app cree que es ese día; el reloj sigue andando
  p.on("pageerror", (e) => p.errs.push(e.message)); p.on("dialog", (d) => d.accept());
  return p;
}
// entra (la primera vez crea la cuenta) y, si se pide, importa los datos de prueba
async function login(p, o) {
  o = o || {};
  await p.goto(BASE + (o.native ? "www/index.html" : "index.html")); await p.waitForTimeout(300);
  await p.fill("#usr", "prueba"); await p.fill("#pw1", o.pw || PW);
  if (await p.isVisible("#pw2")) await p.fill("#pw2", o.pw || PW);
  await p.click("#lockBtn"); await p.waitForSelector("#lock", { state: "hidden" }); await p.waitForTimeout(400);
  if (o.demo) { await p.setInputFiles("#importFile", demoFile()); await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent), null, { timeout: 15000 }); }
}
async function reveal(p, pwd) {
  if (await p.getAttribute("#privBtn", "aria-pressed") === "true") {
    await p.click("#privBtn"); await p.fill("#rv-pw", pwd || PW); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(400);
  }
}
const tab = (p, t) => p.evaluate((t) => document.querySelector('.tabbar button[data-tab="' + t + '"]').click(), t).then(() => p.waitForTimeout(450));
// lo que se abre a pantalla completa: la lista de gastos, «Inversión» y las secciones de Análisis. cierra() vuelve a la pestaña
const pagina = (p) => p.evaluate(() => { const g = document.getElementById("pg"); return g.open ? g.dataset.k : ""; });
async function cierra(p) { if (await pagina(p)) { await p.click("#pgX"); await p.waitForTimeout(250); } }
async function lista(p) { if (await pagina(p) === "lista") return; await cierra(p); await p.click("#gBusca"); await p.waitForTimeout(420); }
async function fila(p, id) { await cierra(p); await p.click("#" + id + ">.card-h"); await p.waitForTimeout(420); }
const settings = (p) => p.evaluate(() => { const d = document.getElementById("setv"); if (!d.open) document.getElementById("setBtn").click(); }).then(() => p.waitForTimeout(250));

// la APK simulada: un window.Capacitor con los complementos que usa la app
function nativeMock() {
  window.__shared = []; window.__fs = []; window.__ln = []; window.__cbs = {}; window.androidBridge = { postMessage() {} };
  // Revolut automático: la cola de avisos, cerrada con la clave pública igual que lo hace Sobre.java
  window.__cap = { key: null, queue: [], granted: true, file: null, action: null, opened: [] };
  const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))), unb = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  window.__aviso = async (title, text, at) => {
    const pub = await crypto.subtle.importKey("spki", unb(window.__cap.key), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
    const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
    const aes = await crypto.subtle.importKey("raw", k, "AES-GCM", false, ["encrypt"]);
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, new TextEncoder().encode(JSON.stringify({ at: at || Date.now(), title, text })));
    window.__cap.queue.push({ k: b64(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, pub, k)), iv: b64(iv), ct: b64(ct) });
  };
  const M = (...n) => n.map((x) => ({ name: x, rtype: "promise" }));
  window.Capacitor = { PluginHeaders: [
    { name: "CapacitorHttp", methods: M("get", "request") }, { name: "Filesystem", methods: M("writeFile", "readdir", "deleteFile") },
    { name: "Share", methods: M("share") }, { name: "LocalNotifications", methods: M("schedule", "cancel", "requestPermissions", "checkPermissions") },
    { name: "App", methods: [...M("minimizeApp", "exitApp"), { name: "addListener", rtype: "callback" }, { name: "removeListener", rtype: "promise" }] },
    { name: "NativeBiometric", methods: M("isAvailable", "setData", "getSecureData", "deleteData", "verifyIdentity") }, { name: "SystemBars", methods: M("setStyle") },
    { name: "Captura", methods: [...M("estado", "activar", "desactivar", "leer", "quitar", "archivo", "accion", "abrirAcceso", "abrirFicha", "guardar", "reescribir", "abrirRevolut", "toque"), { name: "addListener", rtype: "callback" }, { name: "removeListener", rtype: "promise" }] }],
    nativePromise: (p, m, o) => window.__native(p, m, o),
    nativeCallback: (p, m, o, cb) => { window.__cbs[p + "." + (o && o.eventName)] = cb; return "cb1"; } };
  window.__native = async (p, m, o) => {
    if (p === "CapacitorHttp") return { status: 0, headers: {}, data: "" };
    if (p === "Filesystem") { window.__fs.push([m, o]); if (m === "readdir") return { files: [] }; if (m === "writeFile" && o.path === "copia-tmp.json") window.__tmp = o.data; if (m === "writeFile") return { uri: "file:///cache/" + o.path }; return {}; }
    if (p === "Share") { window.__shared.push(o); return {}; }
    if (p === "LocalNotifications") { window.__ln.push([m, o]); if (m === "requestPermissions") return { display: window.__perm || "granted" }; return {}; }
    if (p === "App" || p === "SystemBars") return;
    if (p === "Captura") {
      const c = window.__cap;
      if (m === "estado") return { permiso: c.granted, activo: !!c.key, ultimo: c.queue.length ? Date.now() : 0 };
      if (m === "activar") { c.key = o.clave; return {}; }
      if (m === "desactivar") { c.key = null; c.queue = []; return {}; }
      if (m === "leer") return { avisos: c.queue.slice() };
      if (m === "quitar") { c.queue.splice(0, o.n); return {}; }
      if (m === "archivo") { const f = c.file; c.file = null; return f || {}; }
      if (m === "accion") { const a = c.action; c.action = null; return a ? { accion: a } : {}; }
      // la copia fuera del móvil: __sitio dice qué pasa en el selector de Android ({donde, fija}, "cancel" o "error")
      if (m === "guardar") { const s = window.__sitio || { donde: "Google Drive", fija: true }; if (s === "cancel") throw new Error("canceled"); if (s === "error") throw new Error("No se pudo escribir la copia");
        window.__fuera = (window.__fuera || []).concat({ name: o.name, data: window.__tmp }); return { uri: "content://drive/doc/1", donde: s.donde, fija: !!(s.fija && o.fija) }; }
      if (m === "reescribir") { if (window.__sitio === "error") throw new Error("No se pudo actualizar la copia"); window.__fuera = (window.__fuera || []).concat({ destino: o.destino, data: window.__tmp }); return {}; }
      if (m === "toque") { window.__toques = (window.__toques || []).concat(o.t); return {}; }
      if (m === "abrirRevolut" && window.__sinRevolut) throw new Error("no está");
      c.opened.push(m); return {};
    }
    if (p === "NativeBiometric") { if (m === "isAvailable") return { isAvailable: false }; return; }
    throw new Error("sin simular: " + p + "." + m);
  };
  window.__back = () => window.__cbs["App.backButton"] && window.__cbs["App.backButton"]({ canGoBack: false });
}

async function done(b, pages) {
  const errs = [].concat(...(pages || []).map((p) => p.errs));
  ok(!errs.length, "sin errores de JavaScript" + (errs.length ? ": " + errs.join(" | ") : ""));
  await b.close();
  if (fails) console.log(fails + " fallo(s)");
}

module.exports = { pw, ok, BASE, PW, tmp, ymOff, demo, demoFile, anio, importa, day, jpeg, reloj, browser, page, login, reveal, tab, pagina, cierra, lista, fila, settings, nativeMock, done };
