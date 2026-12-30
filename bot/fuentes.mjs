// Única puerta a la red: precios públicos, solo lectura, sin cuenta ni claves.
export const H4 = 4 * 3600e3;
// Las 24 criptos grandes de enero de 2023. Lista fija a propósito: elegir hoy las que han subido falsearía el histórico.
export const MONEDAS = ["BTC","ETH","BNB","XRP","ADA","DOGE","MATIC","DOT","LTC","SHIB","TRX","SOL","UNI","AVAX","LINK","ATOM","ETC","XLM","BCH","ALGO","NEAR","FIL","VET","ICP"];

// Velas de 4 horas ya cerradas y en curso: [apertura, abre, máximo, mínimo, cierra]
export async function velas(sim, desde, hasta = Date.now()) {
  const out = [];
  for (let t = desde; t <= hasta;) {
    const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${encodeURIComponent(sim)}USDT&interval=4h&limit=1000&startTime=${t}&endTime=${hasta}`, { cache: "no-store", signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error("Binance respondió " + r.status);
    const j = await r.json();
    for (const k of j) out.push([k[0], +k[1], +k[2], +k[3], +k[4]]);
    if (j.length < 1000) break;
    t = j.at(-1)[0] + 1;
  }
  return out;
}
export async function todas(desde, hasta) {
  const datos = {}, cola = [...MONEDAS];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let s; (s = cola.shift());) datos[s] = await velas(s, desde, hasta); }));
  return datos;
}

// Bolsa: histórico fijo de la carpeta + cierres recientes que publica el robot del repo en la rama «datos».
const m = typeof location === "undefined" ? null : location.hostname.match(/^([\w-]+)\.github\.io$/);
const REPO = m && location.pathname.split("/")[1] ? m[1] + "/" + location.pathname.split("/")[1] : "jxxv333/jxxvault";
const json = async (u) => { const r = await fetch(u, { cache: "no-cache", signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("respuesta " + r.status); return r.json(); };
export async function bolsa() {
  const reciente = (s) => json(`https://raw.githubusercontent.com/${REPO}/datos/h/${s}.json`).catch(() => null);
  const [base, spy, qqq] = await Promise.all([json("bolsa.json"), reciente("SPY"), reciente("QQQ")]);
  return { base, spy, qqq };
}
