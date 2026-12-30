// Única puerta a la red. Solo lectura de datos públicos; una función por servicio.
const SOL_USDC = "58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2";
const BASE = new Set(["So11111111111111111111111111111111111111112", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGkZwyTDt1v", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB"]);
const DIR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

async function json(url) {
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(12000), headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(new URL(url).hostname + " respondió " + r.status);
  return r.json();
}
const num = (x) => (x == null || !Number.isFinite(+x) ? null : +x);

// GeckoTerminal: direcciones de pares nuevos o en tendencia
export async function descubrir(lista, pagina = 1) {
  const j = await json(`https://api.geckoterminal.com/api/v2/networks/solana/${lista}?page=${pagina}`);
  return (j.data || []).map((x) => x?.attributes?.address).filter((a) => DIR.test(a));
}

// DexScreener: precio, liquidez y volumen, hasta 30 pares por llamada
export async function precios(dirs) {
  const pares = {}; let sol = null;
  const todas = [SOL_USDC, ...dirs.filter((d) => d !== SOL_USDC)], lotes = [];
  for (let i = 0; i < todas.length; i += 30) lotes.push(todas.slice(i, i + 30));
  for (const j of await Promise.all(lotes.map((l) => json("https://api.dexscreener.com/latest/dex/pairs/solana/" + l.join(","))))) {
    for (const p of j.pairs || []) {
      if (p.pairAddress === SOL_USDC) { sol = num(p.priceUsd); continue; }
      const mint = p.baseToken?.address;
      if (!DIR.test(mint) || BASE.has(mint)) continue;
      pares[p.pairAddress] = { par: p.pairAddress, mint, sim: String(p.baseToken.symbol || "?").slice(0, 14), precio: num(p.priceUsd), liq: num(p.liquidity?.usd),
        vol5: num(p.volume?.m5) || 0, vol1h: num(p.volume?.h1) || 0, compras5: num(p.txns?.m5?.buys) || 0, ventas5: num(p.txns?.m5?.sells) || 0,
        cambio5: num(p.priceChange?.m5) || 0, creado: num(p.pairCreatedAt) || 0 };
    }
  }
  return { pares, sol };
}

// RugCheck: veta cualquier token con un riesgo grave
export async function riesgo(mint) {
  const j = await json(`https://api.rugcheck.xyz/v1/tokens/${mint}/report/summary`);
  if (!Array.isArray(j.risks) && j.risks !== null) return "?";
  return j.rugged || (j.risks || []).some((x) => x.level === "danger") ? "veto" : "ok";
}
